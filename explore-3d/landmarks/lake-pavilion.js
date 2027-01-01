// Lions Pavilion, refurbished in 2026. Chung Chi Campus Newsletter, PDF p.8
// https://www.ccc.cuhk.edu.hk/attachment/publication/1789746182IsfJa.pdf#page=8
// The approach and two granite risers are visible in CUHKRoundPavilion.JPG
// on Wikimedia Commons. Survey metres above Hong Kong Principal Datum.
import { SCALE, surveyToScene } from './survey-building.js';
import { lakeHeight } from './lake-site.js';

const centre = [496.3,2120.5];
const floor = 4.96;
const turn = Math.PI*2;
const entrance = 11*turn/360;
const radius = 1.9;
const radial = (a,r) => [Math.sin(a)*r,-Math.cos(a)*r];
const posts = Array.from({length:6}, (_,i) => entrance+(i+.5)*turn/6);

// Lands Department pedestrian network. End at the open centre. The south
// approach bends west and meets the lakeside walk well before the palms.
// Route IDs 150007144, 150006870, 150007338, 150007502 respectively.
export const PAVILION_PATHS = [
  [[496.3,2110.4],[497.1,2112.8],[497.5,2115.7],centre],
  [[506.6,2119.4],centre],
  [[494.3,2130.1],[495.7,2128.3],[496.1,2127.2],[496.5,2126],[496.5,2124.7],[496.4,2123.2],centre],
  [[486.7,2121.6],centre],
];

// An open pavilion. Only the individual column bases obstruct passage.
export const PAVILION_WALLS = posts.map(a => {
  const [x,z] = radial(a,radius);
  return Array.from({length:8}, (_,i) => {
    const [u,v] = radial(i*turn/8,.237);
    return [centre[0]+x+u,centre[1]+z+v];
  });
});

// Use the same triangles to draw and walk the curved edge of each step.
// The lighter stones on the four paths have staggered joints.
function paving(THREE, group) {
  const positions=[], colours=[];
  function face(colour,a,b,c,d) {
    const tint=new THREE.Color(colour);
    for (const p of d ? [a,b,c,a,c,d] : [a,b,c]) {
      positions.push(...p);
      colours.push(tint.r,tint.g,tint.b);
    }
  }
  const at=(a,r,y) => [r*Math.sin(a),y,-r*Math.cos(a)];
  for (let i=0;i<60;i++) {
    const a=i*turn/60,b=(i+1)*turn/60;
    face(0xd8cabe,[0,0,0],at(b,2.26,0),at(a,2.26,0));
    // Two fitted rises of 15 cm. The pad diameter comes from the CEDD
    // elevation transition around the 4.95–4.97 mPD interior.
    for (const [r,inner,y,base] of [[2.46,2.26,0,-.15],[2.82,2.46,-.15,-.43]]) {
      face(i%3===1?0xc3b6a8:0xcfc1b1,at(a,inner,y),at(b,inner,y),at(b,r,y),at(a,r,y));
      face(0xa69583,at(a,r,y),at(b,r,y),at(b,r,base),at(a,r,base));
    }
  }
  for (const line of PAVILION_PATHS) {
    const points=line.map(([e,s]) => [e-centre[0],s-centre[1]]);
    const offsets=points.map(([x,z],i) => {
      const [ax,az]=points[Math.max(i-1,0)], [bx,bz]=points[Math.min(i+1,points.length-1)];
      const len=Math.hypot(bx-ax,bz-az);
      return [(bz-az)/len,(ax-bx)/len];
    });
    for (let i=1;i<points.length;i++) {
      const [x,z]=points[i-1], [u,v]=points[i];
      const [dx,dz]=offsets[i-1], [du,dv]=offsets[i];
      const point=(t,w,y)=>[x+(u-x)*t+w*(dx+(du-dx)*t),y,z+(v-z)*t+w*(dz+(dv-dz)*t)];
      const h=-.30;
      face(0x897c6e,point(0,-.74,h),point(1,-.74,h),point(1,.74,h),point(0,.74,h));
      for (const side of [-.74,.74]) {
        face(0x968877,point(0,side,h),point(1,side,h),point(1,side,h-.13),point(0,side,h-.13));
      }
      const rows=Math.max(1,Math.round(Math.hypot(u-x,v-z)/.39));
      for (let row=0;row<rows;row++) {
        if (Math.hypot(x+(u-x)*row/rows,z+(v-z)*row/rows)<2.4) break;
        const joints=row%2 ? [-.74,-.37,.37,.74] : [-.74,0,.74];
        for (let j=1;j<joints.length;j++) {
          const l=joints[j-1]+.016,r=joints[j]-.016,t=(row+.042)/rows,q=(row+.958)/rows;
          const stone=[0xd5c6b4,0xc8baac,0xcfc1b3][(j+row+i)%3];
          face(stone,point(t,l,h+.004),point(q,l,h+.004),point(q,r,h+.004),point(t,r,h+.004));
        }
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geo.computeVertexNormals();
  const deck=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide}));
  deck.name='lions-pavilion-stonework';
  deck.userData.walkDeck='path';
  deck.receiveShadow=true;
  group.add(deck);
}

// Taper the green barrel tiles into the finial and roll the eaves over
// the red soffit. The number of tile courses is an estimate from the rim.
function roof(THREE, group) {
  const profile=[[3.15,3.55],[3.16,3.66],[2.75,3.75],[2.3,3.87],
    [1.85,4.01],[1.46,4.16],[1.09,4.34],[.78,4.54],[.52,4.76],[.29,5.02],[.13,5.26]];
  const ridges=54, count=ridges*6;
  const positions=[],colours=[],index=[];
  const green=[0x548460,0x416e50,0x719462,0x85a96a,0x689657,0x4b7450].map(c=>new THREE.Color(c));
  for (let j=0;j<profile.length;j++) {
    const [r,h]=profile[j];
    for (let i=0;i<count;i++) {
      const [x,z]=radial(i*turn/count,r);
      const dy=[0,.009,.063,.083,.063,.009][i%6]*r/3.15;
      positions.push(x,h+dy,z);
      const colour=green[i%6];
      colours.push(colour.r,colour.g,colour.b);
      if (!j) continue;
      const a=(j-1)*count+i,b=(j-1)*count+(i+1)%count;
      index.push(a,a+count,b,b,a+count,b+count);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const tiles=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.56,side:THREE.DoubleSide,
  }));
  tiles.castShadow=tiles.receiveShadow=true;
  tiles.name='lions-pavilion-glazed-tiles';
  group.add(tiles);

  // The circular end tiles project just past the curved apron.
  const caps=new THREE.InstancedMesh(new THREE.CylinderGeometry(.077,.084,.18,9),
    new THREE.MeshStandardMaterial({color:0x668754,roughness:.56}),ridges);
  for (let i=0;i<ridges;i++) {
    const a=(i+.5)*turn/ridges;
    const [x,z]=radial(a,3.09);
    const frame=new THREE.Matrix4().makeRotationY(-a);
    frame.multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2-.19));
    caps.setMatrixAt(i,frame.setPosition(x,3.67,z));
  }
  caps.receiveShadow=true;
  group.add(caps);
}

function plaque(THREE,group,red) {
  const sign=new THREE.Group();
  const [x,z]=radial(entrance,2.16);
  sign.position.set(x,2.99,z);
  sign.rotation.order='YXZ';
  sign.rotation.y=Math.PI-entrance;
  sign.rotation.x=.27;
  sign.add(new THREE.Mesh(new THREE.BoxGeometry(.67,.94,.105),red));
  if (typeof document!=='undefined') {
    const canvas=document.createElement('canvas');
    canvas.width=256;
    canvas.height=384;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#165447';
    ctx.fillRect(0,0,256,384);
    ctx.fillStyle='#f7c656';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font='bold 104px "Noto Serif CJK TC", "PMingLiU", serif';
    [...'獅子亭'].forEach((glyph,i)=>ctx.fillText(glyph,128,82+111*i));
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(.55,.83),new THREE.MeshBasicMaterial({map}));
    panel.position.z=.054;
    sign.add(panel);
  }
  group.add(sign);
}

// The bays have open red lattice transoms with a shallow arch beneath.
// Use short tangent lengths around the circular drum, all in one batch.
function lattice(THREE,group,red) {
  const pieces=[];
  const trim=(a,r,y,w,h,d)=>{
    const [x,z]=radial(a,r);
    const frame=new THREE.Matrix4().makeRotationY(-a);
    frame.scale(new THREE.Vector3(w,h,d));
    pieces.push(frame.setPosition(x,y,z));
  };
  for (const a of posts) {
    for (const [y,w,d] of [[3.17,.22,.56],[3.23,.32,.67],[3.29,.42,.79]]) {
      trim(a,2.16,y,w,.063,d);
    }
    for (const side of [-1,1]) {
      for (let j=0;j<4;j++) {
        trim(a+side*(.105+.034*j),radius,2.42-(4-j)*.033,.072,(4-j)*.066,.15);
      }
    }
    const pitch=turn/6/4;
    for (let i=0;i<4;i++) {
      const mid=a+(i+.5)*pitch;
      for (const y of [2.435,2.96]) trim(mid,1.89,y,.51,.066,.11);
      trim(mid-pitch/2,radius,2.7,.046,.5,.081);
      trim(mid,radius,2.7,.04,.24,.068);
      for (const side of [-1,1]) {
        trim(mid+side*.058,radius,2.7+side*.115,.235,.036,.075);
        trim(mid+side*.067,radius,2.7+side*.185,.036,.155,.075);
      }
    }
  }
  const rails=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),red,pieces.length);
  pieces.forEach((matrix,i)=>rails.setMatrixAt(i,matrix));
  rails.castShadow=rails.receiveShadow=true;
  rails.name='lions-pavilion-lattice';
  group.add(rails);
}

function shrubs(THREE,group) {
  // Gaps for the flagstones across the clipped hedge, and topiary in
  // two rows leading from the straight footbridge on the north bank.
  const bushes=[];
  for (let i=0;i<50;i++) {
    const [x,z]=radial(i*turn/50,3.25);
    if (Math.abs(x+z*(z<0 ? .245 : -.049))<1.24 || Math.abs(z+x*.107)<1.16) continue;
    const h=.45+.07*Math.sin(i*5);
    bushes.push([x,z,.47,h,i%4]);
  }
  for (const [e,s,r,h] of [[494.6,2112.25,.85,1.5],[498.47,2112,.77,1.49],
      [499.45,2113.8,.74,1.36],[500.72,2115.36,.72,1.19],[501.95,2117.13,.79,1.3]]) {
    bushes.push([e-centre[0],s-centre[1],r,h,4]);
  }
  const plants=new THREE.InstancedMesh(new THREE.SphereGeometry(1,9,6),
    new THREE.MeshStandardMaterial({roughness:1}),bushes.length);
  const greens=[0x708c3d,0x526f35,0x8a9c49,0x587c36,0x36582c];
  bushes.forEach(([x,z,r,h,k],i)=>{
    const frame=new THREE.Matrix4().makeRotationY(i*1.8);
    frame.scale(new THREE.Vector3(r,.62*h,r));
    plants.setMatrixAt(i,frame.setPosition(x,-.36+.4*h,z));
    plants.setColorAt(i,new THREE.Color(greens[k]));
  });
  plants.name='lions-pavilion-shrubs';
  plants.castShadow=plants.receiveShadow=true;
  group.add(plants);
}

export function addLionsPavilion(THREE,group) {
  const g=new THREE.Group();
  g.name='w4a-lions-pavilion';
  const [x,z]=surveyToScene(...centre);
  g.position.set(x,lakeHeight(floor),z);
  g.scale.setScalar(SCALE);
  group.add(g);
  const red=new THREE.MeshStandardMaterial({color:0xb52623,roughness:.68});
  const stone=new THREE.MeshStandardMaterial({color:0xc1b2a2});
  const green=new THREE.MeshStandardMaterial({color:0x436d46,roughness:.51});
  function turned(profile,segments,material,x=0,z=0) {
    const curve=profile.map(([r,y])=>new THREE.Vector2(r,y));
    const m=new THREE.Mesh(new THREE.LatheGeometry(curve,segments),material);
    m.position.set(x,0,z);
    m.castShadow=m.receiveShadow=true;
    g.add(m);
  }
  paving(THREE,g);
  for (const a of posts) {
    const [u,v]=radial(a,radius);
    turned([[.243,0],[.235,.035],[.19,.112],[.158,.112]],16,stone,u,v);
    turned([[.176,.108],[.172,2.92],[.193,2.965],[.193,3.14]],16,red,u,v);
  }
  // Inner ceiling, drum, outer underside and deep fascia.
  turned([[0,3.46],[1.61,3.46],[1.61,3.33],[1.72,3.33],[1.72,2.96],
    [2.05,2.96],[2.05,3.05],[2.01,3.07],[2.01,3.33],[2.79,3.33],
    [2.79,3.24],[3.06,3.24],[3.08,3.26],[3.12,3.59],[0,3.59]],60,red);
  roof(THREE,g);
  turned([[.18,5.15],[.18,5.23],[.14,5.27],[.18,5.30],[.18,5.36],
    [.125,5.39],[.17,5.72],[.15,5.83],[.095,5.88],[0,5.89]],18,green);
  lattice(THREE,g,red);
  plaque(THREE,g,red);
  shrubs(THREE,g);
  return g;
}
