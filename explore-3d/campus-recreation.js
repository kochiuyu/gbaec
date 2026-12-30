/** Small practice pitches outside the three full-size court banks.
 * Site axes and bounds from OSM 230088370, 230131247 and 1316872000
 * checked against Lands Department aerials. Lines and equipment are
 * illustrative, particularly under the tree canopy beside the residences.
 */
import * as THREE from 'three';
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

// South garden behind the hotel, between the turning head and the court.
// The walk and rectangular parterre follow ways 755564687–96. The small
// parking court east of the fence (804319415) climbs at its southern end.
function hotelGarden(campus,material) {
  const group=new THREE.Group();
  group.name='hyatt-south-garden';
  const [x,z]=surveyToScene(690,2690);
  group.position.set(x,0,z);
  group.scale.setScalar(.55);
  const path=0xd8cdb9, hedge=0x49703c;
  function piece(e,s,w,d,top,h,paint,angle=0) {
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(paint));
    m.position.set(e-690,top-h/2,s-2690);
    m.rotation.y=-angle;
    group.add(m);
    return m;
  }
  const pave=(e,s,w,d,a)=>{ piece(e,s,w,d,.206,.6,path,a).userData.walkDeck='terrace'; };
  // The garden walk meets the south corner of the podium. Keep the
  // short return clear of the neighbouring circular drive.
  pave(681,2659.7,2.6,12.2,-.12);
  pave(684.7,2652,10.8,2.75,-.39);
  pave(698.6,2650.64,21.6,3.9,-.131);
  pave(709.1,2652.5,2.4,7.2,-.06);
  pave(710.6,2656.4,4.9,2.35,.4);
  pave(691.35,2658.8,2.3,15.6,.02);
  // The hotel garden continues around the projecting west wing.
  pave(674.55,2651.3,13,2.32,.42);
  pave(665.2,2644.6,11.4,2.3,.96);
  pave(659.8,2637,9.6,2.18,.93);
  pave(654.8,2633,5.8,2.18,.04);
  for(const e of [674.4,677.9]) {
    piece(e,2657.1,2.7,.57,.76,1.1,0xa09b8c);
    piece(e,2657.1,2.85,.65,.85,.09,0x947450);
  }
  pave(681.6,2674,3.2,19);
  pave(690,2666.5,43.5,2.1,.02);
  pave(669,2674,2.4,16);
  pave(696,2674.1,30.6,1.8,.02);
  pave(710,2671,1.7,7);
  pave(681.4,2682.2,27,2.2,.02);
  pave(691.6,2689,1.8,12.8);
  for (const [e,s,w,d] of [[694,2669.2,19.4,1.6],[694,2672,20,1.1],[686,2678,4.3,4.7],
    [701,2676.5,17,1.1],[701,2688.3,16,1.2],[705.3,2682.4,1,10]]) {
    piece(e,s,w,d,.92,1.31,hedge,.02);
  }
  piece(699,2682.4,11.7,9.9,.15,.55,0x668949,.02).userData.walkDeck='terrace';
  // Dark timber pergola at the east end of the lawn.
  piece(714.1,2682.5,14,9.8,.18,.59,0xb5ae99,.02).userData.walkDeck='terrace';
  for (const e of [708.4,714,719.6]) for (const s of [2678.6,2686.5]) {
    piece(e,s,.24,.24,3.07,2.91,0x645540);
  }
  for(const s of [2678.6,2686.5]) piece(714,s,12.6,.25,3.17,.25,0x725e42);
  for(let j=-8;j<=8;j++) piece(714+j*.75,2682.55,.28,9.4,3.27,.18,0x8d815c);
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
    const m=new THREE.Mesh(plane,material(paint));
    if(!lift) m.userData.walkDeck='terrace';
    group.add(m);
  }
  strip(706.2,718.75,2688,2735,0x666664);
  // Way 804319414 continues under the garden. Model only the visible
  // threshold, with the shaded opening and green roof facing the bays.
  piece(712.8,2688.6,12.62,1.06,2.93,3.1,0x293337);
  for (const e of [706.72,712.5,718.64]) piece(e,2691.1,.44,5.26,2.97,3.1,0xb0ab9e);
  piece(712.75,2691,12.75,5.86,3.16,.34,0x9c9787);
  piece(712.75,2691,12.5,5.63,3.52,.37,hedge);
  for (const edge of [706.2,718.55]) strip(edge,edge+.2,2694,2735,0xd4cbbb,.046);
  for(let i=0;i<=12;i++) {
    const s=2699+i*2.62;
    strip(706.41,711.22,s,s+.11,0xeae4d3,.035);
  }
  // Green buffers separate the rail, parking, terrace and playing area.
  const crown=new THREE.IcosahedronGeometry(1,0);
  for (const [e,s,r] of [[666,2654,2.8],[684.9,2661,2.4],[698,2657,3.3],[704.4,2655,2.7],
    [660,2649,3.2],[665.8,2670,2.7],[674,2677.2,3.2],[671,2689,3.7],[678,2690.6,3.4],
    [674,2701,4.8],[673,2711,4.7],[673,2721,3.8],[678,2730,3.6],[701,2715,2.6],
    [702.5,2707,2.45],[703,2699,2],[704.3,2691,2.1],[721.6,2692,2.6],[722,2697,4.2],
    [724,2705,4.2],[724,2712,4.8],[721.5,2721,4.1],[721,2729,3.5],[696,2733,3.6],[659,2667,4.7],[662,2681,4.2],[664,2690,4.9],
    [666,2699,4.1],[667,2708,4.3],[697,2691,2.3],[727.5,2719,5.3],[732,2707,4.8]]) {
    const y=level(e,s);
    piece(e,s,.32,.32,y+r,r+.8,0x745943);
    const m=new THREE.Mesh(crown,material(r>4 ? 0x365e40 : r>3 ? 0x4c773b : 0x6b8947));
    m.scale.set(r,.83*r,r);
    m.position.set(e-690,y+1.14*r,s-2690);
    m.rotation.y=e;
    group.add(m);
  }
  return group;
}
