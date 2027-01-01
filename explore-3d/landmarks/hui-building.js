import { SCALE, surveyToScene, box, extrudeLocalRing } from './survey-building.js';
import { COURT_DATUM } from './teaching-site.js';
import { stonework } from './lake-bridges.js';
import { railTube } from './library-rails.js';

// Survey 272259. Local u follows the long wall down the service lane,
// v runs across the building towards Chung Chi Road. Heights in mPD.
const angle = Math.atan2(23,14), c = Math.cos(angle), s = Math.sin(angle);
const xy = (u,v) => [326+c*u+s*v, 2267+s*u-c*v];
const local = ([e,t]) => [e-326,t-2267];
const tile = 0xcabeb7, rose = 0xd5b6b1;

function approaches(THREE,root,corner,door,sill) {
  const {face,beam,post,finish}=stonework(THREE,root,'hui-approaches');
  const p=(u,z,h)=>[...xy(u,-z),h+COURT_DATUM];
  const up=([e,t,h],dh)=>[e,t,h+dh];
  const stone=0xc1b8ab, edge=0xa59b93, metal=0x7b8587;
  function slab(type,tint,a,b,d,f) {
    face(type,tint,a,b,d,f);
    for (const [l,r] of [[a,b],[b,d],[d,f],[f,a]])
      face(null,edge,l,up(l,-.57),up(r,-.57),r);
  }
  // Fill the recess under the column on the lower court. Keep a flat
  // strip at the glazing and meet the rising walk on Chung Chi Road.
  const apron=(q,h=26.25)=>[...q,h+COURT_DATUM];
  const joint=apron([349.07,2274.86]), bend=apron([349.62,2274.72]);
  const floor=apron([347.72,2278.81]);
  const cream=0xd7d3cb;
  face('path',cream,apron(corner),floor,joint,apron(door));
  face('path',cream,floor,apron(sill,26.55),apron([351.2,2278.32],26.82),bend);
  face('path',cream,floor,bend,joint,joint);

  // Red brick apron, wrapping the bend in the upper lane. Split it
  // around the stair so the walking mesh has no extra floor underneath.
  const runs=[[-9.5,30.79,4.35],[-1.6,30.5,3.45],[1.18,30.5,3.35],
    [9.88,30.13,3.15],[15.64,30,3.28],[26.8,29.38,3.45],[29.8,29.28,3.52]];
  for(let i=1;i<runs.length;i++) {
    const [a,h,k]=runs[i-1], [b,y,m]=runs[i];
    const z=i===2 || i===3 ? 2.32 : -.09;
    const l=p(a,k,h),r=p(b,m,y);
    slab('path',0xb37d6b,p(a,z,h),l,r,p(b,z,y));
    beam(up(l,-.065),up(r,-.065),.16,.14,stone);
  }
  // Three short risers and the parallel ramp share one landing.
  for (let i=0;i<3;i++) {
    const u=-1.6+i*.32, h=30.5+(i+1)*.16;
    slab('steps',stone,p(u,0,h),p(u,2.32,h),p(u+.32,2.32,h),p(u+.32,0,h));
    beam(p(u,.04,h+.005),p(u,2.31,h+.005),.048,.01,edge);
  }
  slab('path',stone,p(-.64,0,30.98),p(-.64,2.32,30.98),p(1.18,2.32,30.98),p(1.18,0,30.98));
  slab('path',stone,p(1.18,0,30.98),p(1.18,2.32,30.98),p(9.88,2.32,30.13),p(9.88,0,30.13));
  // The two street views show a returned two-bar guard at the kerb
  // and one grip on brackets against the wall. The five bays continue
  // down the ramp. Diameters and offsets are photographic estimates.
  const tube=(line,r,tint=metal)=>railTube(THREE,
    (colour,a,b,c,d=c)=>face(null,colour,a,b,c,d),line,r,tint);
  const ramp=u=>30.98-(u-1.18)*.85/8.7;
  const outer=(u,h)=>p(u,2.25,h);
  // Follow the three nosings. The last tread is level with the landing.
  const bar=h=>[outer(-1.88,30.66+h),outer(-1.6,30.66+h),
    outer(-.96,30.98+h),outer(1.18,30.98+h),outer(9.88,30.13+h)];
  tube([...bar(.90).reverse(),outer(-1.93,31.54),outer(-1.95,31.49),
    outer(-1.95,31.19),outer(-1.93,31.14),...bar(.46)],.021);
  function upright(u,h,top=h+.90) {
    tube([outer(u,h),outer(u,top)],.022);
    post(outer(u,h),.083,.018,metal);
  }
  upright(-1.48,30.66,31.62);
  upright(-.87,30.98);
  for(let i=0;i<=5;i++) {
    const u=1.18+8.7*i/5;
    upright(u,ramp(u));
  }
  // Turn into the wall at both ends without crossing the doorway.
  tube([p(1.08,0,31.88),p(1.08,.09,31.88),p(1.12,.13,31.88),
    p(1.18,.13,31.88),p(9.88,.13,31.03),p(9.95,.13,31.03),
    p(9.99,.09,31.03),p(9.99,0,31.03)],.022);
  for(let i=0;i<7;i++) {
    const u=1.33+1.4*i,h=ramp(u)+.90;
    tube([p(u,0,h-.08),p(u,.098,h-.08),p(u,.13,h-.05),p(u,.13,h)],.012);
    tube([p(u,0,h-.08),p(u,.014,h-.08)],.033);
  }
  // White bollards on the brick apron stop short of the stair approach.
  for (const u of [-7.72,-5.41,-3.1]) {
    const t=(u+9.5)/7.9,h=30.79-.29*t,z=4.12-.9*t;
    tube([p(u,z,h),p(u,z,h+.81)],.036,cream);
  }
  finish();
}

export function buildHui(THREE,m,site,teachingSign) {
  const root=new THREE.Group();
  root.name=site.id;
  root.userData.ring=site.roofSurvey;
  const body=new THREE.Group(), [x,z]=surveyToScene(326,2267);
  body.position.set(x,(COURT_DATUM-12)*SCALE,z);
  body.scale.setScalar(SCALE);
  root.add(body);
  const paint=color=>new THREE.MeshStandardMaterial({color,roughness:.78});
  const ceramic=paint(tile), blush=paint(rose), pane=paint(0x536568), dark=paint(0x27383b);
  const alu=paint(0xabb2b0), frame=paint(0x554640), terrazzo=paint(0xe6e5e1);
  function block(ring,base,top,mat) {
    const mesh=extrudeLocalRing(THREE,ring.map(local),top-base,mat);
    mesh.position.y=base;
    body.add(mesh);
    return mesh;
  }
  function face(a,b) {
    const side=new THREE.Group();
    side.position.set(a[0]-326,0,a[1]-2267);
    side.rotation.y=Math.atan2(a[1]-b[1],b[0]-a[0]);
    body.add(side);
    const panel=(x,y,w,h,material,d=.055,z=d/2,cast=false)=>
      box(THREE,side,w,h,d,material,x,y,z,cast);
    const glass=(x,y,w,h,n,z=.04,glass=pane,metal=alu)=>{
      panel(x,y,w,h,glass,.04,z);
      panel(x,y-.27*h,w,.048,metal,.047,z+.03);
      for (let i=1;i<n;i++) panel(x+w*(i/n-.5),y,.052,h,metal,.048,z+.03);
    };
    return {side,panel,glass};
  }

  // 7NE22C surface returns. Keep the sawtooth podium at 34.1 and
  // the long teaching slab at 60.25. Only the two lift heads reach 65.
  const slab=(a,b,v,w)=>[xy(a,v),xy(b,v),xy(b,w),xy(a,w)];
  const plan=slab(-10.5,29.65,0,11.4);
  block(plan,22.25,60,terrazzo);
  block(plan,60,60.25,m.roof).name=site.id+'-roof';
  for (const [a,b,v,h] of [[-10.5,-7,3.55,62.6],[-7,-2,4.6,65.3],
    [5.65,14.9,4.1,63.2],[18.6,23.8,4.1,65.1],[23.8,29.65,2.9,62.7]]) {
    block(slab(a,b,.03,v),60.25,h-.13,terrazzo);
    block(slab(a,b,.03,v),h-.13,h,m.concrete);
  }
  for (const v of [.09,11.31]) block(slab(-10.5,29.65,v-.08,v+.08),60.25,60.72,terrazzo);
  for (const u of [-10.4,29.55]) block(slab(u-.08,u+.08,.1,11.3),60.25,60.72,terrazzo);

  // Recessed rose bays, projecting white sunshades with open grilles,
  // and the stair stack on the road side (CUHK photograph 48).
  const sw=face(plan[0],plan[1]), ne=face(plan[2],plan[3]);
  const end=face(plan[1],plan[2]), north=face(plan[3],plan[0]);
  // Dark panel banks separated by the pale cross aisles on the
  // orthophoto. Leave the roof strip behind the lift heads clear.
  for(const [a,b,v,rows] of [[.56,6.52,5.02,3],[14.77,25.38,4.6,2],
    [27.16,32.9,4.61,3],[33.1,39.38,3.55,2]]) {
    const bays=Math.round((b-a)/1.14), width=(b-a)/bays;
    for(let j=0;j<rows;j++) for(let k=0;k<bays;k++)
      sw.panel(a+(k+.5)*width,60.42,width-.045,.17,m.slate,1.69,-v-.87-j*1.76);
  }
  for(const x of [8.2,10.1,12]) {
    sw.panel(x,60.68,1.61,.86,m.concrete,2.4,-5.54,true);
    sw.panel(x,61.14,1.27,.08,pane,1.73,-5.54);
  }
  for(let j=0;j<8;j++) {
    const y=35.46+3.2*j;
    for (const [side,left,width,bays] of [[sw,12.1,19.6,5],[ne,15.6,22.8,6],[end,4.46,5.25,2]]) {
      const {panel,glass}=side, mid=left+width/2, pitch=width/bays;
      panel(mid,y,width,1.71,blush);
      for(let i=0;i<bays;i++) glass(left+(i+.5)*pitch,y,pitch-.45,1.72,3,.071);
      const w=side===end && j%3===1 ? width+1.68 : width;
      panel(mid,y+1.35,w,.17,terrazzo,1.01,.5,true);
      panel(mid,y+1.93,width,.13,terrazzo,.96,.48,true);
      for(let i=0;i<=bays*2;i++)
        panel(left+i*pitch/2,y+1.64,.094,.47,terrazzo,.96,.48);
      for(let i=j%3;i<bays;i+=4) {
        const x=left+pitch*(i+.73);
        panel(x,y+1.61,.74,.47,m.coping,.56,.49);
        panel(x,y+1.61,.55,.34,m.slate,.04,.79);
      }
    }
    sw.panel(9.22,y,5.75,1.71,blush);
    for (const a of [7.31,8.92,10.51]) sw.glass(a,y,1.18,1.71,2,.075);
    sw.panel(9.22,y+1.35,5.75,.16,terrazzo,.98,.49,true);
    sw.glass(2.84,y,1.36,1.66,2,.065);
    sw.glass(36.8,y,1.34,1.72,2,.068);
    ne.panel(10.8,y,6.4,3.2,terrazzo,.74,.36);
    ne.glass(10.8,y,6.36,1.9,6,.75);
    ne.glass(2.1,y,3.35,1.8,4,.068);
    ne.panel(2.1,y+1.12,3.74,.14,terrazzo,.72,.36,true);
    end.glass(2.35,y,1.18,1.22,2,.073);
    north.glass(5.8,y,6.2,1.58,5,.074);
    north.panel(5.8,y+1.1,6.82,.17,terrazzo,.82,.41,true);
  }
  for(const [side,u,w] of [[sw,2.84,1.41],[sw,36.8,1.46],[end,2.35,1.2],[ne,2.1,3.6]])
    side.panel(u,45.08,w,29.16,blush,.04);
  sw.panel(10.75,32.15,1.42,2.34,frame,.07);
  sw.panel(10.75,32.09,1.27,2.22,m.concrete,.11);
  sw.panel(10.49,32.36,.19,1.29,pane,.14);
  sw.panel(10.75,33.65,1.59,.29,m.slate);
  for(let i=0;i<5;i++) {
    sw.panel(16+i*3.1,32.68,.89,.88,alu);
    sw.panel(16+i*3.1,32.68,.74,.74,m.coping,.09);
    sw.panel(17.18+i*3.1,32.48,.79,.52,m.concrete,.44,.23);
    sw.panel(17.18+i*3.1,32.48,.54,.36,pane,.03,.47);
  }
  sw.panel(3.7,31.96,3.42,2.65,dark);
  sw.glass(3.7,31.96,3.34,2.54,3,.072);
  sw.panel(3.7,33.4,5.55,.19,terrazzo,1.11,.55,true);

  // The public lobby is at the inside corner of the eastern podium.
  // The upper room projects over the corner glazing on one round post.
  const ring=site.roofSurvey;
  const upper=[xy(25,10),...ring.slice(21),...ring.slice(0,8),xy(-8,10)];
  const door=[[349,2274.75],[344.8,2271.35]], sign=[345.5,2268.5];
  const corner=[346.9,2278.1], sill=[348.8,2279.6];
  const lower=[upper[0],ring[21],sill,corner,...door,sign,[342.6,2267.5],
    ring[2],...ring.slice(3,8),upper.at(-1)];
  block(lower,22.35,29.97,ceramic);
  block(upper,29.97,33.29,ceramic);
  block(upper,33.29,33.94,blush);
  block(upper,33.94,34.1,m.roof);
  block([xy(28.9,2.2),ring[16],ring[17],xy(28.9,11.35)],23.45,33.41,ceramic);
  block([xy(28.9,2.2),ring[16],ring[17],xy(28.9,11.35)],33.41,34.1,blush);
  for(const [a,b] of [[ring[21],ring[22]],[ring[22],ring[23]],[ring[1],ring[2]],[ring[16],ring[17]]]) {
    const {glass}=face(a,b);
    const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(const h of [27.98,32.19]) {
      if((a===ring[22] || a===ring[21]) && h<30) continue;
      for (const t of [.3,.7]) glass(span*t,h,1.24,1.92,2,.052);
    }
  }
  const sideWindow=face(ring[21],sill);
  sideWindow.glass(1.23,28,1.18,1.94,2);
  const cabinet=face(sign,[342.6,2267.5]);
  cabinet.panel(1.41,27.59,2.15,1.33,alu);
  for(const pos of [.76,1.41,2.06]) cabinet.panel(pos,27.59,.56,1.22,m.slate,.075);
  for(const pos of [.84,1.98]) cabinet.panel(pos,28.55,.19,.19,m.maroon,.11);
  const bay=face(ring[23],ring[1]);
  for(const [mid,w] of [[1.35,.49],[3.52,1.93],[5.65,.49]])
    bay.glass(mid,32.27,w,1.98,w>1?3:1,.046,dark);
  const column=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,3.78,14),m.coping);
  column.position.set(23.55,28.11,7.55);
  column.castShadow=true;
  body.add(column);
  teachingSign(THREE,face(door[1],sign).side,site.name,'許讓成樓',2.44,1.48,28.35,.026,.68,false);
  for (const [a,b] of [[corner,door[0]],door]) {
    const {glass,panel}=face(a,b);
    const w=Math.hypot(b[0]-a[0],b[1]-a[1]);
    glass(w/2,28.06,w,3.65,5,.045,dark,frame);
    panel(w/2,29.28,w,.47,pane,.015,.074);
    for (const y of [26.32,28.57,29.04,29.56]) panel(w/2,y,w,.068,frame,.05,.089);
    panel(w/2,29.88,w,.18,frame,.24,.08);
    if(a===door[0]) {
      for(const pos of [2.54,2.86]) panel(pos,27.32,.044,.59,m.metal,.067,.11);
    }
  }
  approaches(THREE,root,corner,door[0],sill);
  return root;
}
