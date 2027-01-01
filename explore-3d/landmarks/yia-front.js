// Lower YIA as seen from Pond Crescent. CEDD DSM 7NE22B gives 26.3 mPD
// on both terraces. The two lower doors open at the 10.4 mPD forecourt.
// Glazing, louvers and the red lecture theatre follow CUHK CDO TITB 01–03.
import { SCALE, box, extrudeLocalRing, addMesh } from './survey-building.js';

const sill=(10.4-12)*SCALE, terrace=(26.3-12)*SCALE;
const height=terrace-sill;
const asScene=(ring,toScene)=>ring.map(([e,s])=>toScene(e,s));

function surface(THREE,g,ring,bottom,h,material) {
  const mesh=extrudeLocalRing(THREE,ring,h,material,false);
  mesh.position.y=bottom;
  g.add(mesh);
}

function side(THREE,g,[x,z],[u,v]) {
  const plane=new THREE.Group();
  plane.position.set((x+u)/2,0,(z+v)/2);
  plane.rotation.y=Math.atan2(v-z,x-u);
  g.add(plane);
  return [plane,Math.hypot(x-u,z-v)];
}

function slidingDoors(THREE,g,m,w) {
  const lintel=1.72;
  box(THREE,g,w,lintel,.08,m.archGlass,0,lintel/2,.10,false);
  for(const i of [-2,-1,0,1,2])
    box(THREE,g,.04,lintel,.062,m.silver,i*w/4,lintel/2,.16,false);
  for(const h of [.06,1.38,lintel])
    box(THREE,g,w,.05,.065,m.silver,0,h,.16,false);
  for(const sign of [-1,1])
    box(THREE,g,.025,.38,.056,m.archMetal,sign*.084,.69,.205,false);
}

// The bus-stop canopy covers the low doors. The upper glazed projections
// stop on the escalator side of the building.
function awning(THREE,g,m,w,y,depth) {
  box(THREE,g,w,.044,depth,m.yiaCanopy,0,y,depth/2,false);
  box(THREE,g,w,.046,.056,m.silver,0,y,depth,false);
  for(const x of [-.46,0,.46])
    box(THREE,g,.046,.086,depth,m.silver,w*x,y-.058,depth/2,false);
}

function wingFaces(THREE,g,m,outline,from,to) {
  const h=to-from;
  for(let i=0;i<outline.length;i++) {
    const [wall,w]=side(THREE,g,outline[i],outline[(i+1)%outline.length]);
    if (i===10) {
      // The road return is a concrete flank with a vertical strip of
      // glazing and a dark pier. It has no wraparound window bands.
      box(THREE,wall,w,h,.062,m.archConcreteLite,0,from+h/2,.03,false);
      box(THREE,wall,w*.15,h,.06,m.yiaCharcoal,.424*w,from+h/2,.085,false);
      box(THREE,wall,w*.11,h,.06,m.wuGlass,.293*w,from+h/2,.085,false);
      for(const y of [from+h/2,to-.06])
        box(THREE,wall,w*.116,.083,.09,m.silver,.293*w,y,.12,false);
      // A single ivy-covered panel climbs from the bank to the roof,
      // to the left of the tall stair slot on the road return.
      if(from===0) box(THREE,wall,.735*w,height,.049,m.yiaIvy,-w*.132,height/2,.068,false);
      continue;
    }
    const front=i>=5, door=from===0 && i===8;
    const count=Math.max(1,Math.round(w/.98));
    box(THREE,wall,w-.012,h,.06,m.wuGlass,0,from+h/2,.042,false);
    for(let j=0;j<=count;j++) {
      const base=door?1.78:from;
      box(THREE,wall,.052,to-base,.084,m.silver,(j/count-.5)*w,(base+to)/2,.092,false);
    }
    for(let j=1;j<=4;j++){
      const y=from+j*h/4;
      if(door && j===1) continue;
      box(THREE,wall,w,j%2?.05:.12,.072,m.archMetal,0,y-.08,.10,false);
    }
    if(!front)continue;
    // High paired blades, then a break at the glazed doors. Narrow the
    // projection on the escalator edge to clear both balustrades.
    const depth=i===5||i===6?.21:.37;
    for(const f of [.26,.59,.77,.96]) {
      const y=from+f*h;
      if(y<2.37)continue;
      for(let j=0;j<count;j++)
        box(THREE,wall,w/count-.038,.057,depth,m.yiaLouver,((j+.5)/count-.5)*w,y,depth/2+.085,false);
    }
    if(door)slidingDoors(THREE,wall,m,w-.08);
    if(from===0 && i===6)awning(THREE,wall,m,w,3.65,1.85);
    if(from===0 && i===5)awning(THREE,wall,m,w,4.02,1.88);
  }
}

// LandsD imagery and the roof panorama show three beds off the longer
// lawn. The slab and glass edge enclose both the paths and the garden.
function garden(THREE,g,m,ring,addTree) {
  const court=new THREE.Group();
  court.position.set(ring[0][0],height,ring[0][1]);
  court.rotation.y=Math.atan2(6,15);
  g.add(court);
  function slab(x,z,w,d,h,mat) {
    box(THREE,court,w*SCALE,h,d*SCALE,mat,x*SCALE,h/2,z*SCALE,false);
  }
  slab(12,3.4,22,5.9,.07,m.lawn);
  slab(15.5,-.92,16,2.7,.07,m.lawn);
  for (const x of [4.2,9.6,15,20.4]) addTree(THREE,m,court,x*SCALE,.07,4.3*SCALE,.69);
  for (const x of [5.8,12.2,18.6]) {
    slab(x,11.15,4.7,6.85,.07,m.lawn);
    slab(x,11.6,4.7,.18,.24,m.white);
    for(const sign of [-1,1])slab(x+sign*2.35,13.04,.16,3.05,.24,m.white);
  }
  for(let i=0;i<ring.length;i++) {
    const [edge,w]=side(THREE,g,ring[i],ring[(i+1)%ring.length]);
    box(THREE,edge,w,.56,.036,m.atriumGlass,0,height+.28,-.12,false);
    box(THREE,edge,w,.043,.042,m.silver,0,height+.58,-.12,false);
    const n=Math.ceil(w/1.24);
    for(let j=0;j<n;j++)
      box(THREE,edge,.033,.58,.043,m.silver,w*(j/n-.5),height+.29,-.12,false);
  }
}

export function addYiaWest(THREE,g,m,toScene,base,addTree) {
  const entry=new THREE.Group();
  entry.name='yia-west-entrance';
  entry.position.y=sill;
  g.add(entry);
  const ring=asScene(base,toScene),split=height/2;
  surface(THREE,entry,ring,-.42,height+.3,m.yiaCharcoal);
  surface(THREE,entry,ring,height-.12,.12,m.yiaPavers);
  wingFaces(THREE,entry,m,ring,0,split);
  wingFaces(THREE,entry,m,ring,split,height);
  garden(THREE,entry,m,ring,addTree);
}

// At the southern corner the radial brise-soleil wraps the curved end,
// then turns to vertical blades on the stair side. Leave an opening at
// street level facing the foot of the stair.
export function addYiaAtrium(THREE,g,m,toScene) {
  const drum=new THREE.Group();
  drum.name='yia-south-atrium';
  drum.position.y=sill;
  g.add(drum);
  const ring=[];
  for(let i=0;i<=16;i++) {
    const a=(i/16-.12)*Math.PI;
    ring.push(toScene(674.2+6.45*Math.cos(a),2120.8+6.45*Math.sin(a)));
  }
  // The returns stay east of LandsD stair 150008127 and clear the
  // upper path 150008264 at its turn towards the tower.
  ring.push(toScene(667.5,2117.6),toScene(668.1,2112.3),toScene(672.6,2107.5),
    toScene(674.7,2102.3),toScene(679,2103.4),toScene(682.4,2109.3));
  surface(THREE,drum,ring,0,height-.18,m.atriumGlass);
  surface(THREE,drum,ring,-.56,.58,m.concreteLite);
  surface(THREE,drum,ring,height-.18,.18,m.yiaPavers);
  for(let i=0;i<ring.length;i++) {
    const [wall,w]=side(THREE,drum,ring[i],ring[(i+1)%ring.length]);
    const stair=i>=16 && i<=20;
    const n=stair?Math.ceil(w/.44):1;
    for(let j=0;j<n;j++) {
      const x=w*(j/n-.5);
      box(THREE,wall,.05,height,.058,m.yiaFin,x,height/2,.03,false);
      if(stair)box(THREE,wall,.082,height-2.3,.235,m.yiaLouver,x,height/2+1.10,.12,false);
    }
    box(THREE,wall,w,.062,.11,m.yiaCharcoal,0,2.11,.052,false);
    if(!stair) {
      for(let j=0;j<12;j++)
        box(THREE,wall,w+.08,.061,.24,m.yiaLouver,0,2.32+j*.54,.099,false);
    }
    if(i===17) {
      slidingDoors(THREE,wall,m,w-.18);
      awning(THREE,wall,m,w,2.04,.95);
    }
  }

  // The tapered theatre is suspended over a sheltered lobby. CDO TITB-02
  // shows a timber soffit with white raking columns beneath the red shell.
  const [x,z]=toScene(674.2,2115.4);
  const pod=new THREE.Group();
  pod.position.set(x,5.25,z);
  pod.rotation.z=.21;
  pod.rotation.x=-.17;
  drum.add(pod);
  function cylinder(parent,top,bottom,h,material,x,y,z,n=22) {
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,h,n),material);
    mesh.position.set(x,y,z);
    return addMesh(parent,mesh,false);
  }
  cylinder(pod,2.98,2.27,4.9,m.yiaRed,0,0,0);
  cylinder(pod,2.25,2.25,.108,m.yiaSoffit,0,-2.45,0);
  for(let j=1;j<=3;j++) {
    const r=2.27+j*.71/4;
    cylinder(pod,r+.01,r+.01,.025,m.yiaRedDeep,0,4.9*(j/4-.5),0);
  }
  for(const [u,v,rake] of [[-1.64,-.68,.19],[-1.08,1.25,.27],[.8,1.62,.07],[1.62,-.7,0]]) {
    const col=cylinder(drum,.108,.12,3.86,m.white,x+u,1.89,z+v,10);
    col.rotation.z=rake;
  }
  // The roof is a paved terrace behind a glass guard, as seen in the
  // upper walkway panorama. Keep it low where the tower projects above.
  for(let i=0;i<ring.length;i++){
    const [wall,w]=side(THREE,drum,ring[i],ring[(i+1)%ring.length]);
    box(THREE,wall,w,.56,.04,m.atriumGlass,0,height+.28,-.09,false);
    box(THREE,wall,w,.042,.04,m.silver,0,height+.58,-.09,false);
  }
}
