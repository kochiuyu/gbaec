/** The reclaimed strip between the end of the Tolo survey and Science
 * Park. Survey coordinates stay in metres until the coastline transform.
 * Source extents and ground level assumptions are in PAK-SHEK-KOK.md. */
import * as THREE from 'three';
import { batch, offset, rectangle, windows } from './ma-on-shan.js';
import survey from './data/pak-shek-kok.json' with { type: 'json' };

function points(row) {
  const line=[];
  for (let x=0,z=0,i=0;i<row.length;i+=2) {
    x+=row[i]; z+=row[i+1];
    line.push([x/10,z/10]);
  }
  return line;
}

const stone=0xe0d6c4, cream=0xf3e8d4, charcoal=0x46515b;
const finishes=[0xedd9c3,0xf2ede3,0xe0ddd6,0xe0d2be,0xf0ece1,0xe1e6ec,0xdae2da,0xe4d3bd];
const gardens=[0x82a65e,0x6e984f,0x89a964,0x799558,0x6e954d,0x87a95a,0x75994e,0x80a159];
const clamp=t=>Math.max(0,Math.min(1,t));

function residences(parent,deck,{slab,strip}) {
  const walls=batch(parent,'pak-shek-kok-facades',windows());
  survey.parcels.forEach((row,i)=>slab(deck,points(row),-6,.58,gardens[i],0x9d927e));
  for(const row of survey.lawns) deck.face(points(row),.63,0x69994a);
  for(const [drive,row] of survey.drives) {
    const half=drive?1.28:.84;
    strip(deck,points(row),-half,half,()=>drive ? .68 : .72,drive?0x94908a:stone);
  }
  // These podiums have separate survey rings. Don't let private pool
  // terraces become aerial picks or walk starts on the public roads.
  for(const [rise,row] of survey.bases) slab(deck,points(row),-.2,rise/10,0xb8bf95,0xc1b49e);
  for(const [rise,play,row] of survey.water) {
    const ring=points(row), y=rise/10+.085;
    deck.face(ring,y,play?0xd7946e:0x318ea6);
    strip(deck,[...ring,ring[0]],-.13,.47,()=>y+.07,cream);
  }

  for(const [height,base,storeys,group,plant,row] of survey.blocks) {
    const r=points(row), top=height/10, sill=base/10;
    const paint=finishes[group], edge=group===0?0xa69683:0x848c90;
    const roof=top-(plant.length?1.68:.48);
    slab(deck,r,-2,sill,stone,0xc0b39f);
    walls.sides(r,sill,roof-.34,paint,[paint,edge,0xb1c6cd]);
    slab(deck,r,roof-.34,roof,0xc5c4bb,cream);
    if (!plant.length) continue;
    // Balcony bands and recessed ends at the long windows.
    for(let i=0;i<r.length;i++) {
      const [x,z]=r[i], [e,s]=r[(i+1)%r.length];
      const span=Math.hypot(e-x,s-z);
      if(span<7 || storeys<5) continue;
      const inset=.42/span;
      const line=[[x+(e-x)*inset,z+(s-z)*inset],[e-(e-x)*inset,s-(s-z)*inset]];
      for(let j=1;j<storeys;j+=3) {
        const y=sill+(roof-sill)*j/storeys;
        // Both sides are visible around projecting corners.
        const p=offset(line,.26), q=offset(line,-.26);
        deck.panel(p[0],p[1],y-.19,y,cream);
        deck.panel(q[0],q[1],y-.19,y,cream);
      }
    }
    // Roof service cores stay inside the largest inscribed circle.
    const [u,v,d,angle]=plant, x=u/10,z=v/10,w=d/10,yaw=angle/100;
    slab(deck,rectangle(x,z,w*1.45,w,yaw),roof,top,0xeae7d8,edge);
    deck.face(rectangle(x,z,w*1.14,.55*w,yaw),top+.045,0x6c8085);
  }
  walls.finish();
}

function trees(parent,beam) {
  const mesh=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1),
    new THREE.MeshLambertMaterial(),survey.trees.length/2);
  const crown=[0x51803e,0x396c45,0x6a8c42,0x467848,0x709451];
  const matrix=new THREE.Matrix4(), shade=new THREE.Color();
  for(let i=0;i<mesh.count;i++) {
    const x=survey.trees[2*i],z=survey.trees[2*i+1],r=1.68+(i%9)*.17;
    const h=1.77*r+1;
    beam([x,.24,z],[x,h,z],.27,0x855939);
    mesh.setMatrixAt(i,matrix.makeScale(r,r*.81,r).setPosition(x,h,z));
    mesh.setColorAt(i,shade.setHex(crown[i%crown.length]));
  }
  mesh.name='pak-shek-kok-gardens';
  mesh.userData.noCast=true;
  parent.add(mesh);
}

// These public carriageways already have asphalt in campus-roads.js.
// Their north ends cross the campus walking limit so register the
// centre lanes on the harbour side without drawing a second road.
function roadLinks(indexPath) {
  function lane(h,line) {
    const a=offset(line,-1.7), b=offset(line,1.7);
    for(let i=1;i<line.length;i++) {
      indexPath([a[i-1],b[i-1],b[i],a[i]].map(([x,z])=>[x,z,h]));
    }
  }
  lane(.2,[[37.8,723.3],[56.2,736.1],[82.9,754.7],[93.7,762],[104.8,769.1],[135.1,788.2],[166.3,808]]);
  lane(.2,[[33.3,729.7],[101.2,777.1],[169.1,824.6]]);
  lane(3.33,[[314.5,868.4],[381.7,776.7],[391.5,765.1],[438.1,702.6],[461.2,671.7],[466.9,661.6]]);
  lane(3.33,[[480.9,674.6],[471.4,681.1],[450.9,708.9],[405.6,769.2],[393.5,785.3],[376,808.8]]);
  lane(3.33,[[450.9,708.9],[465.6,719.1],[475.9,726.5]]);
  lane(3.33,Array.from({length:29},(_,i)=>[481.45+14.6*Math.cos(i*Math.PI/14),660.05+14.6*Math.sin(i*Math.PI/14)]));
}

// NP168, Bak Shek Kok Landing. Keep the public walkway between the
// waterside columns and the benches, with returns to the promenade.
// The inset from the quay edge leaves the boarding steps out of bounds.
function landing(deck,{slab,beam,indexPath}) {
  const quay=[[411,505.5],[397.3,522.7],[446.8,561.7],[460.5,544.5]];
  const roof=[[417.3,521.4],[445.4,543],[439,551.4],[410.8,529.8]];
  const copper=0x5f8d8c;
  slab(deck,quay,-1.9,1.02,0xd9bc9a,0xab9985);
  const yaw=.661, c=Math.cos(yaw), s=Math.sin(yaw);
  const at=(x,z)=>[428.1+c*x-s*z,536.4+s*x+c*z];
  for(const v of [-4.56,4.56]) {
    for(let j=-16;j<=16;j+=8) {
      const [x,z]=at(j,v);
      beam([x,1.02,z],[x,5.64,z],.32,cream);
    }
  }
  slab(deck,roof,5.52,5.82,copper,0xeddbcc);
  for(let k=-15;k<=15;k+=3) {
    const [x,z]=at(k,0);
    deck.face(rectangle(x,z,2.94,7.6,yaw),5.91,k%2?0x86adae:0x709c9a);
  }
  for(const [x,z] of [[427.5,531.3],[424.2,534.1],[419.6,530.4]]) {
    for(const side of [-.69,.69]) {
      const [e,f]=[x+c*side,z+s*side];
      beam([e,1,f],[e,1.43,f],.11,charcoal);
    }
    slab(deck,rectangle(x,z,1.85,.55,yaw),1.41,1.51,cream);
  }
  // Keep the opening at the ladder. The rails terminate at each end
  // of the seaward edge, without cutting the walking approaches.
  const rim=[quay[1],quay[0],quay[3],quay[2]];
  for(let j=1;j<rim.length;j++) {
    const [x,z]=rim[j-1], [u,v]=rim[j];
    const count=Math.ceil(Math.hypot(u-x,v-z)/2.8);
    for(let i=0;i<=count;i++) {
      const a=i/count,b=(i+1)/count,e=x+(u-x)*a,f=z+(v-z)*a;
      beam([e,1.01,f],[e,2.04,f],.085,cream);
      if(i===count || (j===2 && Math.abs(e-436.7)<2)) continue;
      for(const h of [1.48,2.04]) beam([e,h,f],[x+(u-x)*b,h,z+(v-z)*b],.085,cream);
    }
  }
  const walk=[[402,533.5],[410,524.6],[443.5,550.6],[435.7,559.7]];
  const a=offset(walk,-1.36), b=offset(walk,1.36);
  for(let i=1;i<walk.length;i++) {
    const ring=[a[i-1],b[i-1],b[i],a[i]].map(([x,z])=>[x,z,1.045]);
    deck.face(ring,0,stone);
    indexPath(ring);
  }
}

export function pakShekKok(parent,deck,helpers) {
  const {strip,along,beam,indexPath,subdivide,harbourHeight}=helpers;
  residences(parent,deck,helpers);
  trees(parent,beam);
  roadLinks(indexPath);
  landing(deck,helpers);
  // Keep the footways level with the existing Fo Yin roundabout, the
  // lower Chong San carriageways and the established waterfront slab.
  const level=(x,z)=>{
    // The existing cycle path near Providence Bay is a little higher.
    const join=clamp((18-Math.hypot(x+77.4,z-192.2))/14);
    const north=Math.max(.9,harbourHeight(x,z)+.18,join*1.56,
      1.2-.03*Math.max(0,Math.hypot(x+24.9,z-447.5)-4));
    const quay=clamp((z-.756*x-255)/18);
    const east=clamp((x-310)/48);
    const west=clamp((z-.69*x-594)/94);
    return north+east*quay*(3.35-north)-(1-east)*west*(north-.24);
  };
  for(const [i,row] of survey.roads.entries()) {
    const r=i?2.3:3, line=subdivide(points(row),5);
    strip(deck,line,-r-.36,r+.36,(x,z)=>level(x,z)-.05,stone);
    strip(deck,line,-r,r,level,charcoal,true);
    if (!i) along(line,8,(x,z,a)=>{
      const mark=rectangle(x,z,3.2,.14,a).map(([e,s])=>[e,s,level(e,s)]);
      deck.face(mark,.052,cream);
    });
  }
  // The dropped crossing opposite The Horizon is marked by two
  // boundaries, leaving the connecting pavement clear between them.
  const crossing=[[276.4,542.8],[281.6,552.1]];
  for(const side of [-1.55,1.55]) {
    along(offset(crossing,side),1.05,(x,z,a)=>{
      deck.face(rectangle(x,z,.56,.22,a),level(x,z)+.12,cream);
    });
  }
  for(const [,width,cycling,row] of survey.walks) {
    const half=width/10,line=subdivide(points(row),3.7);
    const h=(x,z)=>level(x,z)+(cycling ? .04 : .08);
    strip(deck,line,-half,half,h,cycling?0xa45340:stone,true);
    if (cycling) along(line,6,(x,z,a)=>{
      const dash=rectangle(x,z,2.2,.11,a).map(([e,s])=>[e,s,h(e,s)]);
      deck.face(dash,.04,cream);
    });
    for(const side of [-half,half]) {
      const edge=offset(line,side);
      for(let j=1;j<edge.length;j++) {
        const a=edge[j-1], b=edge[j];
        const y=h(...a), v=h(...b);
        deck.panel([...a,y],[...b,v],-Math.max(y,v)-6,0,0xab9e8d);
      }
    }
  }
}
