// University Health Centre. CUHK campus directory photo 22 for the
// recessed doors, bilingual fascia, clerestories, fins and planting.
// Roof breaks and plant follow the 7-NE-22A surface model, in metres.
import { SCALE, surveyToScene, box, addMesh } from './survey-building.js';
import { clinic } from './clinic-site.js';

function entranceSign(THREE, group) {
  if (typeof document === 'undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle='#e9e8e5';
  ctx.fillRect(0,0,1024,256);
  ctx.textAlign='center';
  ctx.fillStyle='#303936';
  ctx.font='bold 78px sans-serif';
  ctx.fillText('大 學 保 健 醫 療 中 心',512,114,880);
  ctx.font='bold 54px serif';
  ctx.fillText('UNIVERSITY HEALTH CENTRE',512,191,900);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(4.4,1.1),new THREE.MeshStandardMaterial({map}));
  face.rotation.y=Math.PI;
  face.position.set(44.2,3.02,-2.99);
  addMesh(group,face,false);
}

export function buildClinic(THREE) {
  const g=new THREE.Group();
  g.name='university-health-centre';
  const [x,z]=surveyToScene(clinic.east,clinic.south);
  g.position.set(x,(clinic.floor-12)*SCALE,z);
  g.rotation.y=clinic.angle;
  g.scale.setScalar(SCALE);
  const mat=color=>new THREE.MeshStandardMaterial({color,roughness:.8});
  const wall=mat(0xd8d4c9), fin=mat(0xeeeae0), fascia=mat(0xe9e8e5);
  const base=mat(0xaaa399), glass=mat(0x435755), metal=mat(0x79817d);
  const roof=mat(0xc3c3bf), frame=mat(0x363b3c), brick=mat(0xb98b7b);
  const leaves=mat(0x345734), bright=mat(0x54743f);
  function block(m,u,y,v,w,h,d,cast=false) {
    return box(THREE,g,w,h,d,m,u,y,v,cast);
  }
  function wing(u0,u1,v0,v1,lower=false) {
    const bottom=lower ? -.25 : -.3;
    const u=(u0+u1)/2, v=(v0+v1)/2, w=u1-u0, d=v1-v0;
    if (!lower) block(base,u,bottom-1,v,w,2,d);
    block(wall,u,(6.42+bottom)/2,v,w,6.42-bottom,d,true);
    block(roof,u,6.48,v,w,.16,d);
    for(const side of [-1,1]) {
      block(fin,u,6.57,v+side*d/2,w+.22,.41,.17);
      block(fin,u+side*w/2,6.57,v,.16,.41,d);
    }
  }
  // The entrance is set back between two projections. Maintain an
  // exposed lower level where the western end sits above the rear lawn.
  wing(0,38.6,0,15.2,true);
  // LandsD 150007591 turns beneath the west end of the upper floors.
  // Recess the basement wall instead of stopping the walk at the corner.
  block(wall,20.4,-1.7,7.6,36.4,2.9,15.2,true);
  block(base,20.4,-4.15,7.6,36.4,2,15.2);
  block(wall,1.1,-1.7,3.05,2.2,2.9,6.1,true);
  block(base,1.1,-4.15,3.05,2.2,2,6.1);
  wing(38.6,48.6,1.24,15.2);
  wing(48.6,60,-3.8,15.2);
  wing(35.7,52,15.2,21.1);

  // The clinic rooms have narrow high windows below the screened floor.
  function windows(a,b,v,side,fins=false) {
    const n=Math.round((b-a)/1.65), pitch=(b-a)/n, u=(a+b)/2;
    block(glass,u,2.21,v+side*.03,b-a,.55,.07);
    block(glass,u,4.53,v+side*.03,b-a,1.91,.07);
    block(fin,u,3.53,v+side*.17,b-a,.13,.44);
    block(wall,u,6.04,v+side*.22,b-a+.4,.94,.63);
    for(let i=0;i<=n;i++) {
      const p=a+i*pitch;
      block(fin,p,2.2,v+side*.08,.072,.59,.12);
      block(fin,p,4.54,v+side*(fins ? .24 : .08),fins ? .17 : .09,2.09,fins ? .63 : .15);
      if(fins && (i%3===2 || i===n-2)) {
        block(base,p,2.23,v+side*.29,.84,.52,.54);
        block(frame,p,2.23,v+side*.57,.63,.37,.04);
      }
    }
  }
  windows(.8,6.7,0,-1,true);
  windows(11.5,35.9,0,-1,true);
  // The west door is raised above Clinic Road. The footway, return
  // flight and railings are indexed with the other clinic steps.
  block(glass,8.5,2.86,-.065,2.45,2.45,.15);
  for(const u of [7.27,8.2,9.15,9.74]) block(fin,u,2.86,-.15,.064,2.45,.08);
  block(wall,8.5,4.21,-.38,3.35,.29,.84,true);
  block(fin,8.5,4.18,-.86,3.49,.19,.22);
  for(const u of [8.1,8.3]) block(frame,u,2.73,-.21,.05,.49,.07);
  // Projecting bay immediately to the right of the porch in CUHK
  // photo 22. Its lower face slopes back above the planting bed.
  block(wall,37.32,2.57,-.47,2.47,2.17,.98);
  block(wall,37.32,1.27,-.43,2.47,.91,.59).rotation.x=-.77;
  block(glass,37.32,4.59,-.46,2.4,1.87,.92);
  block(fin,37.32,3.64,-.52,2.48,.09,1.02);
  for(const p of [36.12,36.92,37.72,38.52]) block(fin,p,4.6,-.94,.065,1.87,.08);
  block(wall,37.32,6.04,-.54,2.71,.94,1.1);
  block(fin,37.32,6.56,-.5,2.7,.13,1.14);
  windows(49.3,59.4,-3.8,-1,true);
  windows(.7,35.1,15.2,1);
  windows(36.4,51.3,21.1,1);
  windows(52.7,59.45,15.2,1);
  block(glass,12.8,-1.46,15.23,20.4,1.22,.07);
  for(let i=2;i<14;i++) block(fin,i*1.65,-1.46,15.3,.12,1.33,.13);
  for(const [end,side] of [[0,-1],[60,1]]) {
    for(const y of [2.17,4.55]) {
      block(glass,end+.035*side,y,7.4,.08,y<3 ? .58 : 1.76,12);
      for(let i=0;i<9;i++) block(fin,end+.09*side,y,1.4+i*1.5,.12,y<3 ? .64 : 1.84,.12);
    }
  }

  // From the 72.79 m carriageway to the 72.91 m threshold. The
  // directory photo shows a flush porch, with no flight at the doors.
  const slope=Math.atan2(.112,4.22);
  const apron=block(brick,43.6,-.064-.24*Math.cos(slope),-5.15+.24*Math.sin(slope),
    10,.48,Math.hypot(4.22,.112));
  apron.rotation.x=-slope;
  apron.userData.walkDeck='path';
  block(brick,43.6,-.248,-.87,10,.48,4.34).userData.walkDeck='path';
  block(fin,44.2,-.018,-.94,4.6,.036,4.2).userData.walkDeck='path';
  block(mat(0x813c36),44.2,.007,.21,2.4,.014,1.16);
  block(glass,43.6,2.86,1.19,9.82,5.67,.11);
  for(let i=0;i<=6;i++) block(fin,38.8+i*1.6,4.54,1.07,.085,2.31,.16);
  block(wall,43.6,6.03,.98,10,.88,.59);
  block(fascia,43.6,2.93,-.85,10.08,.85,4.16,true);
  const lamp=new THREE.MeshStandardMaterial({color:0xffedce,emissive:0xffc579,emissiveIntensity:.6});
  for(const u of [43,45.4]) block(lamp,u,2.49,-1.2,.34,.05,.34);
  for(const u of [39.3,40.1,40.9,41.7,46.7,47.5]) block(base,u,2.93,-2.94,.018,.85,.022);
  block(fascia,44.2,3.02,-2.79,4.4,1.13,.36);
  entranceSign(THREE,g);
  for(const side of [-1,1]) {
    block(fascia,44.2+side*1.84,1.25,-2.11,.48,2.5,.78,true);
    block(frame,44.2+side*1.36,1.23,1.04,.1,2.47,.15);
    block(fin,44.2+side*.17,1.1,.97,.04,.59,.07);
  }
  block(frame,44.2,1.23,1.05,.055,2.46,.13);
  block(frame,44.2,2.41,1.04,2.8,.1,.14);
  block(wall,47.62,1.26,-1.55,1.94,2.52,2.21);
  block(glass,47.62,1.42,-2.68,1.75,1.57,.08);

  // Low clipped hedge, with the two larger crowns visible in the DSM.
  block(leaves,27.6,.22,-2.08,27.4,1,.83);
  block(leaves,53.85,.21,-5.12,10.3,1,.83);
  const shrub=new THREE.DodecahedronGeometry(1,0);
  function crown(u,y,v,w,h,m) {
    const obj=addMesh(g,new THREE.Mesh(shrub,m));
    obj.position.set(u,y,v);
    obj.scale.set(w,h,w);
    obj.rotation.y=u;
  }
  for(let i=6;i<17;i++) crown(1.3+2.4*i,.38,-1.83,.71,.51,i%3?leaves:bright);
  for(let i=0;i<5;i++) crown(39+i*.44,.57,-1.73,.64,.98-.08*i,i%2?leaves:bright);
  const trunk=mat(0x644b34);
  for(const u of [24.7,33.7]) {
    block(trunk,u,2.58,-3.4,.39,5.95,.39,true);
    for (const dir of [-1,1]) block(trunk,u+.57*dir,4.29,-3.42,.24,3.1,.25).rotation.z=-.43*dir;
    crown(u,7.8,-3.4,3.45,3.8,leaves);
    crown(u-1.25,8.1,-4.3,2.43,2.77,bright);
    crown(u+1.37,6.7,-3.68,2.37,2.76,leaves);
  }

  // East mechanical yard and raised L-shaped roof monitor.
  block(wall,40,7.09,10.42,22.45,1.1,3.61,true);
  block(fin,40,7.7,10.42,22.8,.15,3.9);
  block(wall,32.1,7.71,7.79,6.37,2.36,2.63,true);
  block(fin,32.1,8.93,7.79,6.6,.15,2.8);
  for(const [u,v,w,d] of [[9,5.6,1.45,6.1],[13,8.4,6.8,.84],[54,1.12,6.42,.75]]) {
    block(metal,u,6.98,v,w,.87,d);
    block(fin,u,7.46,v,w+.1,.14,d+.1);
  }
  for(const [u,v] of [[5.7,7.9],[7.4,7.9],[51.2,3.7],[53,3.7],[54.8,3.7],
    [56.6,3.7],[52,-1.5],[54,-1.5],[56,-1.5],[58,-1.5]]) {
    block(base,u,7.18,v,1.58,1.3,1.58,true);
    block(metal,u,7.86,v,1.22,.08,1.22);
  }
  // Two dark, segmented arrays on the west and rear roofs in the
  // Lands Department orthophoto. Keep the parapets visible around them.
  const panel=mat(0x344657);
  block(metal,44.2,6.68,18.26,13.92,.22,3.84);
  for(let i=0;i<12;i++) for(const row of [-1,1])
    block(panel,37.85+1.15*i,6.83,18.26+row*.93,1.08,.09,1.78);
  block(metal,24.7,6.68,7.57,1.89,.22,8.28);
  for(let i=0;i<8;i++) block(panel,24.7,6.83,4+i*1.02,1.8,.09,.94);
  return g;
}
