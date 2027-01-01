/** Canopies set back from the driving line. See data/cuhk-shelters.md. */
import { box, surveyToScene } from './survey-building.js';

// Each row spans the two eaves in survey metres. The last pair, where
// present, is the pavement edge of the adjoining raised boarding lane.
const piazza = [
  [508,2371, 511,2374, 506,2368.5],
  [511,2368, 514,2371, 510.5,2366.5],
  [515,2365, 517,2368, 514.5,2364.5],
  [518.6,2364, 520.3,2367.3, 518.3,2362.5],
  [522.3,2363, 523.7,2366.6, 522.1,2360.5],
  [526,2362, 527,2366, 526,2358.5],
];

// The folded roof follows the path between the stair and station entrance.
// Keep the western columns outside the turn onto LandsD link 150008576.
const stationWalk = [
  [553.9,2346.2, 559.1,2349.1],
  [550.55,2349.9, 557.1,2352.8],
  [548.8,2353.7, 555,2356.3],
  [548.15,2358.8, 554.7,2358.1],
  [548.75,2363, 555.5,2361.7],
  [549.25,2367.2, 556.6,2365.8],
  [549.55,2371.4, 557.7,2370],
];

// The station uses a local datum. Match the visible west forecourt
// (y=.10) and carry it past both edges of the rectangular base slab.
// LandsD links 150008604 and 150008576 meet at grade at the zebra.
const plazaY = .125;

// Match the glazed projections on the south face of the YIA west wing.
// The door and its step-free approach pass between the middle supports.
const yasumoto = [
  [640,2114, 639,2110.1, 633,2114.5],
  [643.6,2112.5, 642.6,2108.7, 636,2117.5],
  [647.3,2111.2, 646.3,2107.5, 639,2120.5],
  [652,2109.7, 651,2106.2, 642,2123],
  [654.7,2108.8, 653.7,2105.5, 645,2125.6],
];

export function addStopCanopies(THREE, root, surfaces) {
  const coping = new THREE.MeshStandardMaterial({ color:0xf3eee4, side:THREE.DoubleSide });
  const steel = new THREE.MeshStandardMaterial({ color:0xd9e0df, roughness:.44 });
  const glass = new THREE.MeshStandardMaterial({
    color:0x83bebe, roughness:.32, transparent:true, opacity:.78,
    side:THREE.DoubleSide, depthWrite:false,
  });
  const paving = new THREE.MeshStandardMaterial({ color:0xc6bbaa, side:THREE.DoubleSide });
  const axis = new THREE.Vector3(0,1,0);
  function point(e,s) {
    const [x,z] = surveyToScene(e,s);
    return new THREE.Vector3(x,surfaces.height(x,z)+.035,z);
  }
  function beam(group,a,b,size) {
    const mid = a.clone().lerp(b,.5);
    const bar = box(THREE,group,size,a.distanceTo(b),size,steel,mid.x,mid.y,mid.z);
    bar.quaternion.setFromUnitVectors(axis,b.clone().sub(a).normalize());
  }
  function sheet(group,name,vertices,material,cast = false) {
    const geometry = new THREE.BufferGeometry().setFromPoints(vertices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = name;
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    return geometry;
  }
  const toe = v => v.clone().setY(surfaces.terrain(v.x,v.z)-.1);
  function build(name,rows,peak) {
    const group = new THREE.Group();
    group.name = name;
    root.add(group);
    const raised = rows === piazza;
    const ribs = rows.map(([e,s,u,v,r,t]) => {
      const front = point(e,s), rear = point(u,v);
      const edge = r === undefined ? front : point(r,t);
      if (raised) front.y = rear.y = edge.y;
      if (rows === stationWalk) front.y = rear.y = plazaY;
      if (rows === yasumoto) front.y = rear.y = edge.y = (10.4-12)*.55+.012;
      return {front,rear,edge};
    });
    const level = Math.max(...ribs.flatMap(r => [r.front.y,r.rear.y]));
    const panes = [], floor = [], walls = [], parapet = [];
    function quad(target,a,b,c,d) { target.push(a,b,c,a,c,d); }
    for (const [i,r] of ribs.entries()) {
      const top = (raised ? r.edge.y : level) + 2.25;
      const a = r.front.clone().setY(top), b = r.rear.clone().setY(top);
      beam(group,a,b,.065);
      // Cantilever over the boarding edge. The station walkway has
      // paired columns flanking the central pedestrian route.
      for (const t of raised ? [.88] : rows === stationWalk ? [.035,.91] : [.13]) {
        const foot = r.front.clone().lerp(r.rear,t);
        const post = box(THREE,group,.107,top-foot.y+.08,.107,steel,
          foot.x,(foot.y+top)/2-.04,foot.z);
        post.name = 'canopy-post';
        const brace = foot.clone().setY(top-.37);
        beam(group,brace,a.clone().lerp(b,.5),.045);
      }
      r.a = a;
      r.b = b;
      if (!i) continue;
      const p = ribs[i-1];
      beam(group,p.a,a,.085);
      beam(group,p.b,b,.085);
      // A small central rise gives the entrance roof its repeated
      // pyramids. The shallower panels drain toward their eaves.
      const apex = p.a.clone().add(p.b).add(a).add(b).multiplyScalar(.25);
      apex.y += peak;
      for (const [left,right] of [[p.a,a],[a,b],[b,p.b],[p.b,p.a]]) {
        panes.push(left,right,apex);
        beam(group,left,apex,.036);
      }
      if (rows === yasumoto) {
        // The forecourt fans out from the glass to the stop pavement.
        // Keep an exact seam on the eave line beneath the uprights.
        quad(floor,p.edge,r.edge,r.front,p.front);
        quad(floor,p.front,r.front,r.rear,p.rear);
      } else quad(floor,p.edge,r.edge,r.rear,p.rear);
      if (raised) {
        quad(walls,p.rear,r.rear,toe(r.rear),toe(p.rear));
        // The low white parapet behind the queue follows the platform
        // grade. Leave the downhill end open towards the alighting bay.
        const rim = rib => {
          const outer = rib.rear.clone().setY(rib.rear.y+.38);
          const inner = outer.clone().lerp(rib.front,.065).setY(outer.y);
          return [outer,inner,inner.clone().setY(rib.rear.y)];
        };
        const [o,m,f] = rim(p), [u,n,g] = rim(r);
        quad(parapet,p.rear,r.rear,u,o);
        quad(parapet,o,u,n,m);
        quad(parapet,m,n,g,f);
        if (i === 1) quad(parapet,p.rear,o,m,f);
        if (i === ribs.length-1) quad(parapet,r.rear,u,n,g);
        if (i === 1) {
          // The boarding platform wraps around the last post. Its tip
          // extends southwest of the roof ring (OSM way 923320392).
          const end = point(509.5,2374.84).setY(p.edge.y);
          quad(walls,p.edge,end,toe(end),toe(p.edge));
          quad(walls,end,p.rear,toe(p.rear),toe(end));
          floor.push(p.edge,p.rear,end);
        }
      }
    }
    if (raised) {
      // The queue meets the drop-off on a filled apron. Sampling the
      // hillside beneath the station here left a trench below the
      // covered walk and an impassable step at the edge of the slab.
      let {edge,rear} = ribs.at(-1);
      for (const [e,s,u,v] of [
        [530,2356.4,531,2364.4], [534,2354.4,535,2362.8],
        [538,2352.5,539,2361.2], [542,2350.5,543,2360],
        [546,2348.9,546,2359.3],
      ]) {
        const a = point(e,s), b = point(u,v);
        a.y = b.y = Math.max(plazaY, a.y);
        quad(floor,edge,a,b,rear);
        quad(walls,rear,b,toe(b),toe(rear));
        edge = a;
        rear = b;
      }
      // Fan the last strip out to the crossing and share the exact
      // folded canopy edge. Leave the through aisle and kerb open.
      const at = (e,s) => point(e,s).setY(plazaY);
      const [north,turn,mid,south] = stationWalk.map(([e,s])=>at(e,s));
      const bend = at(549,2346.45), kerb = at(551.6,2343.45).setY(.03);
      const corner = at(555.35,2345.85), east = at(...stationWalk[0].slice(2));
      quad(floor,edge,mid,south,rear);
      quad(floor,edge,bend,turn,mid);
      quad(floor,bend,kerb,north,turn);
      floor.push(kerb,corner,north,corner,east,north);
      quad(walls,rear,south,toe(south),toe(rear));
      quad(walls,corner,east,toe(east),toe(corner));

      // The north pavement (545777839) comes up from the roundabout.
      // Join its two sides to the same landing as the zebra, instead
      // of ending the walk below the station's retaining face.
      const start = point(575.4,2314.5);
      const left = point(574.42,2313.82).setY(start.y);
      const right = point(576.38,2315.18).setY(start.y);
      quad(floor,left,right,corner,kerb);
      quad(walls,left,kerb,toe(kerb),toe(left));
      quad(walls,corner,right,toe(right),toe(corner));
    }
    if (rows === stationWalk) {
      const {front,rear}=ribs.at(-1);
      quad(floor,front,rear,point(557.8,2374.5),point(549.7,2375));
    }
    // Only the paved deck participates in height queries. Posts and
    // retaining faces are picked up by the normal Ground view wall test.
    sheet(group,name+'-roof',panes,glass);
    if (parapet.length) sheet(group,'queue-parapet',parapet,coping);
    if (walls.length) sheet(group,'retaining-wall',walls,paving);
    surfaces.add(sheet(group,'canopy-paving',floor,paving),'terrace');
  }
  build('pond-crescent-shelter',piazza,.085);
  build('station-piazza-walk',stationWalk,.47);
  build('yasumoto-queue',yasumoto,.08);

  // Area 39. CUHK's two original bays face the short east wall of
  // Lo Kwee-Seong (survey 168968). The photo shows a single projecting
  // entrance roof. Keep both kerbs and the turning circle open.
  function area39() {
    const group = new THREE.Group();
    group.name = 'area39-entrance';
    root.add(group);
    const deck = surfaces.height(...surveyToScene(-7.2,841),Infinity,'campus-roads');
    // East face from [-18,830] to [-15,860]. Start just inside the wall
    // so the roof and pavement meet it even after vertex quantisation.
    const vertex = (e,s,y) => {
      const [x,z] = surveyToScene(e,s);
      return new THREE.Vector3(x,deck+y,z);
    };
    const at = (s,offset,y) => vertex(-18 + (s-830)*.1 + offset,s,y);
    // The photo published by CUHK in July 2026 shows a deep white fascia with sloping
    // returns, ten glazed bays and a portal across the central four.
    const north = at(836,-.15,2.52), south = at(854,-.15,2.52);
    const a = at(836,2.95,2.52), b = at(854,2.95,2.52);
    const returns = [];
    for (const [s,tip,back] of [[836,a,north],[854,b,south]]) {
      const foot = at(s,.48,1.52);
      returns.push(back,tip,foot);
      beam(group,tip,foot,.14);
      beam(group,back,tip,.14);
    }
    sheet(group,'area39-entrance-roof',[north,a,b,north,b,south],coping,true);
    sheet(group,'area39-returns',returns,coping,true);
    beam(group,a,b,.17);

    const glass = new THREE.MeshStandardMaterial({color:0x365664,roughness:.32,side:THREE.DoubleSide});
    const doors = new THREE.MeshStandardMaterial({color:0x112830,roughness:.24,side:THREE.DoubleSide});
    const pane = [];
    for (let i=0; i<=10; i++) {
      const s = 836 + 1.8*i;
      const sill = at(s,.55,.08), top = at(s,.55,2.51);
      if (i) {
        const prev = at(s-1.8,.55,.08), high = at(s-1.8,.55,2.51);
        pane.push(prev,sill,top,prev,top,high);
      }
      beam(group,sill,top,.045);
      if (i===3 || i===7) beam(group,at(s,.75,.08),at(s,.75,1.68),.17);
      if (i===5) beam(group,at(s,.72,.08),at(s,.72,1.68),.035);
    }
    const left = at(841.4,.7,.08), right = at(848.6,.7,.08);
    const l = at(841.4,.7,1.65), r = at(848.6,.7,1.65);
    sheet(group,'entrance-glazing',pane,glass);
    sheet(group,'entrance-doors',[left,right,r,left,r,l],doors);
    beam(group,at(836,.56,1.74),at(854,.56,1.74),.055);
    beam(group,l,r,.17);

    // Ground falls away below the loop. Extend the forecourt to the
    // asphalt, tucking its last few centimetres below the driving deck.
    const floor = [], walls = [];
    let last;
    for (const [s,e] of [
      [830,-12.1],[832,-9.4],[834,-6.75],[835,-5.5],[836,-6],[838,-7.45],
      [840,-8.7],[842,-10.1],[844,-10.95],[846,-11.3],[848,-11.3],
      [850,-10.95],[852,-10.2],[854,-8.9],[856,-6.8],[856.55,-6.23],
      [857,-6.35],[858,-6.65],[860,-7.45],
    ]) {
      const wall = at(s,-.2,.105);
      const edge = vertex(e,s,-.025);
      const lip = vertex(e-.65,s,.055);
      if (last) {
        floor.push(last.wall,wall,lip,last.wall,lip,last.lip,
          last.lip,lip,edge,last.lip,edge,last.edge);
      }
      if (s === 830 || s === 860) walls.push(wall,edge,toe(edge),wall,toe(edge),toe(wall));
      last = {wall,lip,edge};
    }
    sheet(group,'retaining-wall',walls,paving);
    const brick = new THREE.MeshStandardMaterial({color:0xbe806e,side:THREE.DoubleSide});
    surfaces.add(sheet(group,'canopy-paving',floor,brick),'terrace');
  }
  area39();
}
