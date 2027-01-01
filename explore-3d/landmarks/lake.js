// Lake Ad Excellentiam and the Chung Chi Philosophy Path.
import { addLakeSteps } from './lake-steps.js';
import { addLakeEast, EAST_WALLS } from './lake-east.js';
import { surveyToScene, SCALE } from './survey-building.js';
import { lakeHeight, WATER, shore, lakeDistance } from './lake-site.js';
import { addBridges, stonework } from './lake-bridges.js';
import { addLionsPavilion, PAVILION_WALLS } from './lake-pavilion.js';
import { addLakeLawn } from './lake-lawn.js';
import { addYingCourt } from './ying-court.js';
import { addYingPlanting } from './ying-planting.js';
import { lakePlanting } from './lake-trees.js';

function lakeWater(THREE,group,parts,random) {
  const shape=new THREE.Shape();
  const {beam,post}=parts;
  for(let i=0;i<shore.length;i++) {
    const a=shore[i],b=shore[(i+1)%shore.length];
    const [x,z]=surveyToScene(...a);
    if(i) shape.lineTo(x,-z);
    else shape.moveTo(x,-z);
    const len=Math.hypot(a[0]-b[0],a[1]-b[1]);
    const point=(t,h)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,h];
    // Narrow masonry margins. Blocks align with the water, not with the
    // independent meanders of the public walk several metres inland.
    const cap=(a[0]<512 && a[1]>2106 && a[1]<2136)?4.28:4.05;
    beam(point(0,3.52),point(1,3.52),.32,(cap-3.52)*2,0x726f5f);
    const n=Math.ceil(len/1.45);
    for(let j=0;j<n;j++) {
      beam(point(j/n,cap),point((j+1)/n,cap),.415,.109,j%3?0xaba18f:0xb4aa96);
    }
  }
  shape.closePath();
  // Keep the surface on one plane with small wind ripples. Break up its
  // colour toward the tree-lined banks without another overlapping pool.
  // Use a coarse shore-distance field to tint the wooded inlets olive
  // and the open water blue-green. No reflection render pass on phones.
  const grid=96,side=512, depth=new Float32Array((grid+1)**2);
  for(let j=0;j<=grid;j++) for(let i=0;i<=grid;i++)
    depth[j*(grid+1)+i]=-lakeDistance(414+2*i,2272-2*j);
  const pixels=new Uint8Array(side*side*4);
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5;
  let seed=3451;
  for(let z=0;z<side;z++) {
    const v=z*grid/side, j=Math.floor(v),t=v-j;
    for(let x=0;x<side;x++) {
      const u=x*grid/side, i=Math.floor(u),a=u-i;
      const k=j*(grid+1)+i, l=k+grid+1;
      const d=(depth[k]*(1-a)+depth[k+1]*a)*(1-t)+(depth[l]*(1-a)+depth[l+1]*a)*t;
      const wave=Math.sin(2.68*z+1.9*Math.sin(x*.31+z*.07))+noise();
      const bank=Math.max(0,1-Math.max(0,d+wave*.85)/14);
      const light=wave*6+noise()*15+bank*(Math.sin(x*.42+wave*.6)+Math.cos(x*.15+z*.03))*6;
      const o=(z*side+x)*4;
      pixels[o]=63+10*bank+light;
      pixels[o+1]=117-20*bank+light;
      pixels[o+2]=119-59*bank+light;
      pixels[o+3]=255;
    }
  }
  const map=new THREE.DataTexture(pixels,side,side);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipMapLinearFilter;
  map.colorSpace=THREE.SRGBColorSpace;
  const [west,south]=surveyToScene(414,2272);
  map.repeat.setScalar(1/(192*SCALE));
  map.offset.set(-west*map.repeat.x,south*map.repeat.y);
  map.needsUpdate=true;
  const water=new THREE.Mesh(new THREE.ShapeGeometry(shape),
    new THREE.MeshStandardMaterial({map,roughness:.36,metalness:.05}));
  water.name='excellentiam-water';
  water.rotateX(-Math.PI/2);
  water.position.y=lakeHeight(WATER);
  water.receiveShadow=true;
  water.userData.noCast=true;
  group.add(water);

  // White plume and falling jets over the aerator east of the island.
  const fountain=new THREE.Group();
  fountain.name='excellentiam-fountain';
  const [x,z]=surveyToScene(542,2138.5);
  fountain.position.set(x,lakeHeight(WATER),z);
  fountain.scale.setScalar(SCALE);
  group.add(fountain);
  const mist=new THREE.MeshStandardMaterial({color:0xe2f7ef,transparent:true,opacity:.56,depthWrite:false,side:THREE.DoubleSide});
  for (const [r,h] of [[.24,7.4],[.48,6.3],[.69,5.3]]) {
    const jet=new THREE.Mesh(new THREE.CylinderGeometry(r,.12,h,9,1,true),mist);
    jet.position.y=h/2;
    jet.userData.noCast=true;
    fountain.add(jet);
  }
  const drops=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.06),mist,640);
  for(let i=0;i<drops.count;i++){
    const t=random(),a=random()*Math.PI*2,r=t*(.8+random()*1.48),h=4.3+random()*3.6;
    const m=new THREE.Matrix4().makeScale(.55+random(),1.4+random()*2,.6+random());
    m.setPosition(Math.cos(a)*r,.1+4*h*t*(1-t),Math.sin(a)*r);
    drops.setMatrixAt(i,m);
  }
  drops.userData.noCast=true;
  fountain.add(drops);
  for(const r of [1.34,1.76,2.05,2.71,3.32]) {
    const ring=new THREE.Mesh(new THREE.RingGeometry(r-.13/r,r,48),mist);
    ring.rotation.x=-Math.PI/2;
    ring.position.y=.024;
    ring.userData.noCast=true;
    fountain.add(ring);
  }

  // Lotus beds flank the western leg. Keep the central reach open.
  const pads=[];
  for(const [e,s,w,d,n] of [[557,2161.8,7,3,180],[562.4,2172,6.9,5.3,210],
    [592.3,2141.1,4.7,2,55],[436,2137.3,6,3,92]]) {
    for(let i=0;i<n;i++) {
      const a=random()*Math.PI*2,t=Math.sqrt(random());
      const u=e+t*w*Math.cos(a),v=s+t*d*Math.sin(a);
      if(lakeDistance(u,v)>-.58 || (u>545 && Math.abs(v-2171.6+(u-547.4)*.358)<1.49)) continue;
      const [x,z]=surveyToScene(u,v),r=(.13+random()*.22)*SCALE;
      pads.push(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(random()*.44,random()*6,random()*.31))
        .scale(new THREE.Vector3(r,.028*SCALE,r))
        .setPosition(x,lakeHeight(WATER+.04+random()*.24),z));
      if(i%5===0)post([u,v,WATER],.026,.14,0x5b753d);
    }
  }
  const leaves=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,.79,1,9),new THREE.MeshStandardMaterial(),pads.length);
  leaves.name='excellentiam-lotus';
  pads.forEach((m,i)=>{
    leaves.setMatrixAt(i,m);
    leaves.setColorAt(i,new THREE.Color([0x637b32,0x416332,0x789745,0x678537,0x81963c][i%5]));
  });
  group.add(leaves);
  for(const [a,b] of [[[549.4,2156.6],[563.5,2159]],[[563.5,2159],[566.7,2164]],
    [[569,2166],[569.8,2178]],[[569.8,2178],[559.2,2180.2]]]) {
    beam([...a,3.52],[...b,3.52],.063,.18,0x51664c);
    for(let i=0;i<6;i++) post([a[0]+(b[0]-a[0])*i/6,a[1]+(b[1]-a[1])*i/6,3.29],.07,.43,0x594f3e);
  }
}

export function lakeWalls(root) {
  return root.getObjectByName('excellentiam-garden').userData.walls;
}

export function addLake(THREE,root,getGroundY) {
  const group=new THREE.Group();
  group.name='excellentiam-garden';
  const walls=group.userData.walls=[...PAVILION_WALLS,...EAST_WALLS];
  const ground=(x,s)=>getGroundY(...surveyToScene(x,s))/SCALE+12;
  const parts=stonework(THREE,group);
  let seed=233;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  lakeWater(THREE,group,parts,random);
  addBridges(parts,walls,ground);
  addLionsPavilion(THREE,group);
  addLakeEast(THREE,group,getGroundY,parts);
  addLakeSteps(THREE,parts,walls,ground);
  addLakeLawn(THREE,group,getGroundY);
  lakePlanting(THREE,group,parts,ground,random);
  addYingCourt(parts,ground);
  addYingPlanting(THREE,group,parts,ground);
  parts.finish();
  root.add(group);
}
