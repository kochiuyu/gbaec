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
  return group;
}
