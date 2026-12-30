/** Small practice pitches outside the three full-size court banks.
 * Site axes and bounds from OSM 230088370, 230131247 and 1316872000
 * checked against Lands Department aerials. Lines and equipment are
 * illustrative, particularly under the tree canopy beside the residences.
 */
import * as THREE from 'three';
import { paveSlab } from './campus-asphalt.js';
import { HYATT_DECK } from './landmarks/hyatt-drive.js';
import { PRACTICE_FIELDS, surveyToScene } from './campus.js';

export function campusRecreation(campus) {
  const group=new THREE.Group(), paints=new Map();
  group.name='campus-practice-pitches';
  const steel=0x345953, chalk=0xefeede;
  function material(color) {
    if (!paints.has(color)) paints.set(color,new THREE.MeshLambertMaterial({color}));
    return paints.get(color);
  }
  for (const {name,e,s,angle,w,d} of PRACTICE_FIELDS) {
    const g=new THREE.Group(), [x,z]=surveyToScene(e,s);
    g.name=name;
    g.scale.setScalar(.55);
    g.rotation.y=-angle;
    g.position.set(x,0,z);
    group.add(g);
    const box=(x,y,z,w,h,d,color)=>{
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));
      m.position.set(x,y,z);
      g.add(m);
      return m;
    };
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const grade=(u,v)=>campus.userData.getTerrainY(
      ...surveyToScene(e+cos*u-sin*v,s+sin*u+cos*v))/.55;
    if (name==='haddon-practice-turf') {
      // Archery and woodball share a grass strip south of the track.
      // Match the existing sloped walkable terrain at metre intervals.
      const grass=new THREE.PlaneGeometry(w,d,60,10).rotateX(-Math.PI/2);
      const p=grass.attributes.position;
      for(let i=0;i<p.count;i++) p.setY(i,grade(p.getX(i),p.getZ(i))+.065);
      grass.computeVertexNormals();
      g.add(new THREE.Mesh(grass,material(0x80ad67)));
      // Open safety screen at the west end. Leave both long sides open.
      const u=.3-w/2, high=grade(u,0)+3, span=d-1;
      for(let i=-2;i<=2;i++) {
        const v=i*span/4, y=grade(u,v);
        box(u,(y+high)/2,v,.1,high-y,.1,steel);
      }
      for(let j=0;j<8;j++) box(u,high-j*.36,0,.04,.045,span,steel);
      continue;
    }

    // Both residence pitches back onto hillside paths on the uphill
    // (+v) side. Low retaining walls support the downhill sideline.
    const grades=[grade(-w/2,-d/2),grade(-w/2,d/2),grade(w/2,-d/2),grade(w/2,d/2)];
    const top=Math.max(...grades)+.09, height=top-Math.min(...grades)+.22;
    g.position.y=top*.55;
    box(0,-height/2,0,w-.04,height-.1,d-.04,0x98968a);
    box(0,-.08,0,w,.16,d,0x928679).userData.walkDeck='terrace';
    const tennis=name==='residence-mini-tennis', a=w/2-.68,b=d/2-.65;
    box(0,.01,0,w-.25,.02,d-.25,tennis?0x567e68:0x788684);
    for(const k of [-1,1]) {
      box(0,.03,k*b,2*a,.016,.08,chalk);
      box(k*a,.03,0,.08,.016,2*b,chalk);
    }
    for(let i=-2;i<=2;i++) box(i*(w-.3)/4,.56,.14-d/2,.08,1.12,.08,steel);
    for(const h of [.55,1.1]) box(0,h,.14-d/2,w-.22,.06,.06,steel);
    if (tennis) {
      for(const k of [-1,1]) {
        box(k*a*.54,.03,0,.08,.016,2*b,chalk);
        box(0,.5,k*(b+.25),.09,1,.09,steel);
      }
      box(0,.03,0,a*1.08,.016,.08,chalk);
      for(let j=0;j<4;j++) box(0,.19+j*.2,0,.04,.04,2*b+.5,steel);
      box(0,.96,0,.07,.075,2*b+.5,chalk);
    } else {
      box(a-2.2,.03,0,4.32,.016,3.54,0xaa715f);
      box(a-4.4,.04,0,.08,.018,3.6,chalk);
      for(const k of [-1,1]) box(a-2.2,.04,k*1.8,4.4,.018,.08,chalk);
      const arc=new THREE.Mesh(new THREE.RingGeometry(1.76,1.84,24,1,Math.PI/2,Math.PI),material(chalk));
      arc.rotation.x=-Math.PI/2;
      arc.position.set(a-4.4,.046,0);
      g.add(arc);
      box(a+.38,1.58,0,.14,3.16,.14,steel);
      box(a-.22,3.16,0,1.28,.13,.14,steel);
      box(a-.87,3.37,0,.09,1.02,1.66,chalk);
      box(a-.96,3.05,0,.14,.055,.13,0xcb502a);
      const rim=new THREE.Mesh(new THREE.TorusGeometry(.23,.027,5,16),material(0xcb502a));
      rim.rotation.x=Math.PI/2;
      rim.position.set(a-1.15,3.05,0);
      g.add(rim);
    }
  }
  group.add(hotelGarden(campus,material));
  return group;
}

// The Lands Department 3D Visualisation Map shows terraces at 15.309 and 11.983 mPD. Its east
// switchback lands at 13.811 mPD while the western stair lands at 13.83.
// Keep the surveyed differences relative to the fitted driveway height.
function hotelGarden(campus,material) {
  const group=new THREE.Group();
  group.name='hyatt-south-garden';
  const [x,z]=surveyToScene(690,2690);
  group.position.set(x,0,z);
  group.scale.setScalar(.55);
  const path=0xd8cdb9, hedge=0x49703c;
  const upper=HYATT_DECK/.55, lower=upper-(15.309-11.983);
  function piece(e,s,w,d,top,h,paint,angle=0) {
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(paint));
    m.position.set(e-690,top-h/2,s-2690);
    m.rotation.y=-angle;
    group.add(m);
    return m;
  }

  // Terrace and ramp sections use the same scene axes as the hotel
  // turning head. Each [east, north, south, height] row spans the paving.
  const top=HYATT_DECK-.035, base=lower*.55, bend=HYATT_DECK-(15.309-13.811)*.55;
  function box(u,v,w,d,y,h,color) {
    return piece(690+(u-x)/.55,2690+(v-z)/.55,w/.55,d/.55,y/.55,h/.55,color);
  }
  function deck(rows,paint,kind='terrace',bottom=-.38) {
    const surface=new THREE.PlaneGeometry(1,1,rows.length-1);
    const pos=surface.attributes.position;
    for (const [i,[u,n,s,y]] of rows.entries()) {
      pos.setXYZ(i,(u-x)/.55,y/.55,(n-z)/.55);
      pos.setXYZ(i+rows.length,(u-x)/.55,y/.55,(s-z)/.55);
    }
    surface.computeVertexNormals();
    const floor=new THREE.Mesh(surface,material(paint));
    floor.userData.walkDeck=kind;
    group.add(floor);
    // Retain each edge down to the underlying level. Vertical faces
    // are separate from the indexed top, including the parking portal.
    const edge=rows.map(([u,n,,y])=>[u,n,y]).concat(rows.map(([u,,s,y])=>[u,s,y]).reverse());
    edge.reverse();
    edge.push(edge[0]);
    const wall=new THREE.PlaneGeometry(1,1,edge.length-1);
    const v=wall.attributes.position;
    for (const [i,[u,w,y]] of edge.entries()) {
      v.setXYZ(i,(u-x)/.55,y/.55,(w-z)/.55);
      v.setXYZ(i+edge.length,(u-x)/.55,bottom/.55,(w-z)/.55);
    }
    wall.computeVertexNormals();
    group.add(new THREE.Mesh(wall,material(0x978979)));
  }
  const lawn=0x709458;
  deck([[9,123,130,base],[12,122,139.2,base],[24,122,139.55,base],[38.3,122,140.4,base]],lawn);
  deck([[38.3,122,140.4,base],[46.15,122,140.5,base]],lawn,'bridge',base-.32);
  box(42.2,138.75,7.76,3.3,base-.18,.15,0x625b54);
  deck([[46.15,122,140.5,base],[52.35,123,140.5,base],[54.35,123,128,base]],lawn);
  deck([[11.2,111,121,top],[13.2,109,124.7,top],[23.08,109,124.7,top],[23.12,109,127.12,top],
    [24,109,127.65,top],[26,110,127.65,top],[26.05,110,125.19,top],[28.05,114,125.2,top],[28.12,119.95,125.2,top],
    [29.6,120,125.2,top],[39.9,120,125.19,top],[41,120,125.25,top],
    [42.25,120,127.05,top],[44.2,123,128.7,top],[46,126,129.42,top],
    [48,128,129.66,top],[51,127.8,129.5,top],[54.3,124.5,127.44,top]],lawn);

  // Follow the two planted edges and the landings visible on the
  // aerial. Leave the western end open for the separate stair flights.
  deck([[11.2,110,112,top+.02],[16,113.6,115.6,top+.02],
    [20.5,117.4,119.4,top+.02],[23.7,119.6,121.45,top+.02],
    [26.8,119.5,121.5,top+.02],[29.3,117.3,120,top+.02]],path,'terrace',top-.3);
  deck([[22.5,120,122,top+.025],[23.4,120,126.9,top+.025],
    [25.7,120,127.35,top+.025],[26.1,120,127.35,top+.025]],path,'terrace',top-.29);
  const mid=HYATT_DECK-(15.309-13.83)*.55;
  function stairs(a,b,y0,y1,count) {
    const w=(b-a)/count;
    for(let i=0;i<count;i++) {
      box(a+(i+.5)*w,125.73,w,1.78,y0+(y1-y0)*(i+1)/count,2,path).userData.walkDeck='steps';
    }
  }
  box(17.15,125.73,2.42,1.78,base+.025,.28,path).userData.walkDeck='terrace';
  stairs(18.35,20.1,base,mid,11);
  box(20.9,125.73,1.6,1.78,mid,1.35,path).userData.walkDeck='steps';
  stairs(21.7,23.32,mid,top,9);
  deck([[26,125.19,126.62,top+.02],[39.8,125.19,126.62,bend]],path,'terrace',base-.1);
  box(40.75,127.58,1.94,4.78,bend,1.25,path).userData.walkDeck='terrace';
  deck([[27.25,128.5,129.97,base+.055],[39.8,128.5,129.97,bend]],path,'terrace',base-.1);
  box(32.9,127.56,13.6,1.72,base+.56,.68,hedge);
  box(32.9,123.35,13.5,3.33,top+.33,.44,hedge);
  box(17.45,122.85,9.3,3.36,top+.36,.48,hedge);

  // Follow the visible metal handrails at the stair and switchback.
  // Counts of individual treads and posts are estimated beneath foliage.
  function rail(a,b,y0,y1,v) {
    const count=Math.ceil((b-a)/1.25), steel=0x565f5d;
    for (let i=0;i<=count;i++) {
      const t=i/count;
      box(a+(b-a)*t,v,.055,.055,y0+(y1-y0)*t+.61,.73,steel);
    }
    for (const rise of [.36,.64]) {
      const bar=box((a+b)/2,v,Math.hypot(b-a,y1-y0),.055,(y0+y1)/2+rise,.052,steel);
      bar.rotation.z=Math.atan2(y1-y0,b-a);
    }
  }
  for (const v of [124.88,126.58]) {
    rail(18.35,20.1,base,mid,v);
    rail(20.1,21.7,mid,mid,v);
    rail(21.7,23.32,mid,top,v);
  }
  for (const v of [125.23,126.58]) rail(26.1,39.8,top,bend,v);
  for (const v of [128.55,129.93]) rail(27.25,39.8,base,bend,v);
  box(41.64,127.62,.14,4.63,bend+.61,.69,0xad9f8c);
  box(24.7,127.45,2.8,.17,top+.61,.68,0xad9f8c);
  for(const [x2,y] of [[20.1,mid],[23.32,top]]) {
    box(x2-.045,125.73,.07,1.65,y+.009,.015,0xa09787);
  }

  // Lower parterre and timber pergola above the visitor parking.
  // Survey coordinates follow OSM 755564687–96 and court 804319415.
  const pave=(e,s,w,d,a=0)=>{ piece(e,s,w,d,lower+.07,.42,path,a).userData.walkDeck='terrace'; };
  pave(666.7,2673.5,2.95,17);
  pave(681.8,2673.6,3.3,19,.02);
  pave(693,2674.2,30.6,2,.02);
  pave(678.9,2682.2,26,2.2,.02);

  for (const [e,s,w,d] of [[674,2671.5,10,4],[674,2678,10,5],[686,2678,4.3,4.7],
    [701,2676.5,17,1.1],[701,2688.3,16,1.2],[691,2691.9,10,1.2]]) {
    piece(e,s,w,d,lower+.91,1,hedge,.02);
  }
  pave(693.3,2683.1,1.45,12);
  pave(705.1,2683.1,1.45,12);
  piece(699,2682.4,10.5,9.9,lower+.06,.55,0x668949,.02).userData.walkDeck='terrace';
  piece(714.1,2682.5,14,9.8,lower+.08,.59,0xb5ae99,.02).userData.walkDeck='terrace';
  // Trim around the raised lawn and parapet above the tennis fence.
  box(19.4,138.75,14.4,.95,base+.36,.4,hedge);
  box(32.45,139.52,11.72,1.15,base+.36,.4,hedge);
  box(49,139.68,6,1.1,base+.36,.4,hedge);
  box(48,130.39,8.5,.58,base+.34,.39,hedge);
  for (const e of [708.4,714,719.6]) for (const s of [2678.6,2686.5]) {
    piece(e,s,.24,.24,lower+3.07,3.01,0x645540);
  }
  for(const s of [2678.6,2686.5]) piece(714,s,12.6,.25,lower+3.17,.25,0x725e42);
  for(let j=-8;j<=8;j++) piece(714+j*.75,2682.55,.28,9.4,lower+3.27,.18,0x8d815c);

  // The short parking apron disappears beneath the planted deck. Drape
  // its edges and bay dividers over identical samples of the south bank.
  const level=(e,s)=>Math.max(.19,campus.userData.getTerrainY(...surveyToScene(e,s))/.55+.096);
  function strip(left,right,from,to,paint,lift=0) {
    const rows=Math.ceil((to-from)/1.2), plane=new THREE.PlaneGeometry(1,1,2,rows);
    const p=plane.attributes.position;
    for (let i=0;i<p.count;i++) {
      const s=from+(to-from)*Math.floor(i/3)/rows;
      const e=left+(right-left)*(i%3)/2-(s-2694)*.039;
      p.setXYZ(i,e-690,level(e,s)+lift,s-2690);
    }
    plane.computeVertexNormals();
    const m=new THREE.Mesh(plane,lift ? material(paint) : paveSlab(THREE,plane));
    if(!lift) m.userData.walkDeck='terrace';
    group.add(m);
  }
  strip(706.2,718.75,2688,2735);
  // Way 804319414 continues under the garden. Model only the visible
  // threshold, with the shaded opening and green roof facing the bays.
  piece(712.8,2688.6,12.62,1.06,lower,lower+.3,0x293337);
  for (const e of [706.72,712.5,718.64]) piece(e,2691.1,.44,5.26,lower-.1,lower+.1,0xb0ab9e);
  piece(712.75,2693.6,12.75,.84,.35+lower,.37,hedge);
  for (const edge of [706.2,718.55]) strip(edge,edge+.2,2694,2735,0xd4cbbb,.046);
  for(let i=0;i<=12;i++) {
    const s=2699+i*2.62;
    strip(706.41,711.22,s,s+.11,0xeae4d3,.035);
  }
  // Green buffers separate the rail, parking, terrace and playing area.
  const crown=new THREE.IcosahedronGeometry(1,0);
  for (const [e,s,r] of [[666,2654,2.8],[686.8,2662.4,2.4],[698,2662.4,3.3],[704.4,2662.4,2.7],
    [660,2649,3.2],[663.3,2670,2.7],[674,2677.2,3.2],[671,2689,3.7],[678,2690.6,3.4],
    [674,2701,4.8],[674.6,2710,4.4],[660,2721,3.8],[665,2730,3.6],[701,2715,2.6],
    [702.5,2707,2.45],[703,2699,2],[704.3,2691,2.1],[721.6,2692,2.6],[722,2697,4.2],
    [724,2705,4.2],[724,2712,4.8],[721.5,2721,4.1],[721,2729,3.5],[696,2733,3.6],[659,2667,4.7],[662,2681,4.2],[664,2690,4.9],
    [668.8,2698,4.1],[653,2708,4.3],[697,2691,2.3],[727.5,2719,5.3],[732,2707,4.8]]) {
    const y=s<2663 ? upper : s<2694 ? lower : level(e,s);
    piece(e,s,.32,.32,y+r,r+.8,0x745943);
    const m=new THREE.Mesh(crown,material(r>4 ? 0x365e40 : r>3 ? 0x4c773b : 0x6b8947));
    m.scale.set(r,.83*r,r);
    m.position.set(e-690,y+1.14*r,s-2690);
    m.rotation.y=e;
    group.add(m);
  }
  return group;
}
