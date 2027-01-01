import { SCALE, surveyToScene, box } from './survey-building.js';
import { stonework } from './lake-bridges.js';

// At the southeast corner of the entrance wing. X follows the long
// facade, Z points out across the brick court. Heights are in mPD.
const c=Math.cos(.2), s=Math.sin(.2);
const survey=(x,z)=>[644.52+c*x-s*z,2066.25+s*x+c*z];
const west=25.6, east=27.1;

function nameboard(THREE,group,x,y) {
  if(typeof document==='undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=384;
  canvas.height=72;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#1d2021';
  ctx.fillRect(0,0,384,72);
  ctx.font='bold 54px serif';
  ctx.textBaseline='middle';
  ctx.textAlign='center';
  ctx.fillStyle='#d4b896';
  ctx.fillText('應　林　堂',192,36);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.48,.46),
    new THREE.MeshStandardMaterial({map,roughness:.75}));
  sign.position.set(x,y,.224);
  group.add(sign);
}

// The college hostel photograph shows a short flight up to the bicycles,
// without a metal handrail. This is separate from the long hillside stair.
function sideSteps(THREE,root,body,m,offsetM) {
  const {face,beam,finish}=stonework(THREE,root,'ying-lin');
  const p=(x,z,h)=>[...survey(x,z),h+offsetM];
  const stone=0x79736e, edge=0xc7bcae, paving=0xa78674;
  const lane=(a,b,z,t,h,k=h)=>face('path',paving,p(a,z,h),p(a,t,h),p(b,t,k),p(b,z,k));
  lane(-29.32,1.79,1.25,0,west);
  // Close the apron above the curved, descending end of the drive.
  const skirt=(a,b,z,t,h)=>face(null,0x8f7b6b,p(a,z,h),p(b,t,h),p(b,t,h-1.2),p(a,z,h-1.2));
  skirt(-29.32,1.79,1.25,1.25,west);
  for(const x of [-29.32,1.79]) skirt(x,x,1.25,0,west);
  // 7NE22A/B give a difference of 1.5 m. Nine risers are estimated.
  const n=9, width=1.74, rise=(east-west)/n;
  for(let i=0;i<n;i++){
    const a=-2.65*i/n,b=-2.65*(i+1)/n,h=west+(i+1)*rise;
    const l=p(.09,a,h),r=p(width,a,h);
    face(null,stone,p(.09,a,h-rise),p(width,a,h-rise),r,l);
    face('steps',stone,l,p(.09,b,h),p(width,b,h),r);
    face(null,stone,r,p(width,b,h),p(width,b,west-.3),p(width,a,west-.3));
    beam(p(.09,a,h+.003),p(width,a,h+.003),.024,.008,edge);
  }
  beam(p(.06,0,west+.23),p(.06,-2.65,east+.13),.12,.44,edge);
  beam(p(width,0,west+.08),p(width,-2.65,east+.04),.115,.21,stone);
  lane(0,width,-2.65,-6.25,east);

  // Narrow platform above a weathered, sealed bank. Keep the bottom
  // edge behind the public footway. The coloured facets carry no deck.
  const terrace=x=>-2.65-(x-width)*.19;
  const bank=(x,j)=>p(x,terrace(x)+j*(2.77+.1*Math.cos(x*6)),east-j*1.85);
  const tones=[0x867b6c,0x8c8173,0x80766a,0x787263,0x827766];
  for(let i=0;i<17;i++){
    const a=width+i*.8,b=a+.8,z=terrace(a),t=terrace(b);
    face('path',0x938878,p(a,z,east),p(a,-6.25,east),p(b,-6.25,east),p(b,t,east));
    const l=bank(a,0),r=bank(b,0),u=bank(a,1),v=bank(b,1);
    face(null,stone,u,v,[v[0],v[1],v[2]-1.2],[u[0],u[1],u[2]-1.2]);
    const mid=bank(a+.4,.37+.18*Math.sin(i*4));
    mid[2]+=.08*Math.cos(i*7);
    for(const [j,[one,two]] of [[l,r],[r,v],[v,u],[u,l]].entries())
      face(null,tones[(i*3+j)%tones.length],one,two,mid,mid);
  }
  const end=width+17*.8,[e,s,h]=bank(end,1);
  face(null,stone,p(end,-6.25,east),bank(end,0),[e,s,h],p(end,-6.25,west-.35));
  face(null,stone,[e,s,h],[e,s,h-1.2],p(end,-6.25,west-1.55),p(end,-6.25,west-.35));

  // A small group of cycles parked against the raised wing. Keep the
  // handlebars and rims clear of the stair and the through path.
  const rim=new THREE.TorusGeometry(.323,.026,5,18);
  for(const [i,x] of [3.6,5.0,8.6].entries()){
    const paint=[0x39506a,0x782d32,0xc0b5a3][i];
    const cycle=new THREE.Group();
    cycle.position.set(x,east,-5.15);
    cycle.rotation.y=.3+i*.31;
    body.add(cycle);
    for (const f of [-1,1]) {
      const wheel=new THREE.Mesh(rim,m.core);
      wheel.position.set(0,.33,.52*f);
      cycle.add(wheel);
    }
    const at=(v,h)=>p(x+v*Math.sin(cycle.rotation.y),-5.15+v*Math.cos(cycle.rotation.y),east+h);
    const hub=at(-.52,.33), crank=at(-.04,.32), saddle=at(-.19,.84), stem=at(.34,.82);
    for(const [a,b] of [[hub,crank],[hub,saddle],[crank,saddle],[saddle,stem],[crank,stem],[at(.52,.33),at(.29,1.01)]])
      beam(a,b,.035,.04,paint);
    box(THREE,cycle,.17,.055,.23,m.core,0,.88,-.19,false);
    box(THREE,cycle,.51,.04,.05,m.core,0,1.01,.29,false);
  }
  finish();
}

export function buildYingLin(THREE,m,site,offsetM=0) {
  const root=new THREE.Group(), body=new THREE.Group();
  root.name=site.id;
  root.userData.ring=site.roofSurvey;
  const [x,z]=surveyToScene(...survey(0,0));
  body.position.set(x,(offsetM-12)*SCALE,z);
  body.rotation.y=-.2;
  body.scale.setScalar(SCALE);
  root.add(body);
  const paint=color=>new THREE.MeshStandardMaterial({color,roughness:.78});
  const pink=paint(0xc68f86), ink=paint(0x202629), red=paint(0xa72735);
  const panes=[paint(0x374749),paint(0x465253),paint(0x334149)];
  const panel=(parent,w,h,d,material,x,y,z,shadow=false)=>
    box(THREE,parent,w,h,d,material,x,y,z,shadow);

  // The two three-storey wings differ by half a floor. The LandsD
  // plan is straight across the entrance. The notch is at its east end.
  function wing(a,b,back,front,floor,roof) {
    const mid=(a+b)/2,centre=(back+front)/2;
    panel(body,b-a,floor-21,front-back,m.stoneDark,mid,(floor+21)/2,centre,true);
    panel(body,b-a,roof-floor-.17,front-back,m.coping,mid,(floor+roof-.17)/2,centre,true);
    panel(body,b-a+.08,.17,front-back+.08,m.roof,mid,roof-.085,centre,true);
    for(const edge of [front,back]) panel(body,b-a,.26,.15,m.cream,mid,roof+.08,edge);
    for(const edge of [a,b]) panel(body,.15,.26,front-back,m.cream,edge,roof+.08,centre);
  }
  wing(-29.32,0,-10.4,0,west,35.5);
  wing(-4.75,21.35,-16.42,-6.25,east,37.1);

  // Photo 69 and the Chung Chi College hostel gallery show alternating
  // AC boxes in the fanlights, dark casements and pale concrete ribs.
  function facade(start,end,z,level,count,front,entrance=false) {
    const wall=new THREE.Group(),span=end-start,w=span/count;
    wall.position.set(front?start:end,level,z);
    if(!front) wall.rotation.y=Math.PI;
    body.add(wall);
    const pane=(x,y,width,height,mat,d=.05,z=d/2)=>panel(wall,width,height,d,mat,x,y,z);
    for(let j=0;j<=count;j++) pane(j*w,4.95,.255,10.03,m.coping,.235);
    for(let f=0;f<3;f++) {
      const y=f*3.12;
      pane(span/2,y+2.93,span,.39,m.cream,.105);
      for(let i=0;i<count;i++) {
        const center=(i+.5)*w,sign=i%2?1:-1;
        const wide=entrance && !f;
        if(wide && (i===count-1 || i===count-4)) continue;
        const width=w-(wide?.31:.95),h=wide?1.94:1.53;
        const sill=wide?.58:.86;
        pane(center,y+sill/2,w-.24,sill,pink,.081);
        pane(center,y+sill-.017,width+.1,.072,m.stonePale,.19);
        pane(center,y+sill+h/2,width,h,panes[(i+f*2)%3],.055);
        for(const a of [-.49,-.25,.25,.49]) pane(center+a*width,y+sill+h/2,.055,h,ink,.04,.077);
        for(const a of [.02,h-.47,h-.02]) pane(center,y+sill+a,width,.054,ink,.044,.08);
        if(!wide) {
          const u=center+sign*(width/2-.33);
          pane(u,y+2.18,.57,.41,m.metal,.43);
          pane(u,y+2.18,.46,.305,m.core,.023,.44);
        }
      }
    }
    for(let i=0;i<count;i++) pane((i+.5)*w,9.38,w-.24,.79,pink,.088);
    if(!entrance) return;

    // The double doors occupy the last bay. The projecting red valance
    // extends over the lobby windows, with a recess four bays from the end.
    const door=span-w/2;
    pane(door,1.455,w-.21,2.91,ink,.215);
    pane(door,1.207,w-.81,2.39,panes[0],.026,.224);
    for(const u of [-1.04,-.62,0,.62,1.04]) pane(door+u,1.2,.055,2.4,ink,.058,.25);
    pane(door,2.02,w-.81,.065,ink,.052,.25);
    for(const side of [-1,1]) {
      pane(door+side*.09,1.08,.032,.46,m.silver,.086,.32);
      pane(door+side*1.05,1.3,.16,1.53,red,.02,.29);
    }
    nameboard(THREE,wall,door,2.665);
    pane(span-3.5*w,1.315,w-.28,2.63,m.stonePale,.083);
    for(let i=1;i<=3;i++) {
      const a=span-(i-.5)*w;
      panel(wall,w+.02,.072,1.32,red,a,2.98,.61,true).rotation.x=.18;
      pane(a,2.793,w,.145,red,.048,1.247);
      pane(a,2.707,w,.038,m.cream,.05,1.247);
    }
    panel(wall,4*w,.07,1.14,red,2*w,2.97,.53,true).rotation.x=.18;
    pane(2*w,2.79,4*w,.166,red,.055,1.09);
  }
  facade(-29.32,0,0,west,8,true,true);
  facade(-29.32,-4.75,-10.4,west,7,false);
  facade(0,21.35,-6.25,east,6,true);
  facade(-4.75,21.35,-16.42,east,7,false);
  for(const [x,z,d,h] of [[0,-3.12,6.25,west],[-29.32,-5.2,10.4,west],[21.35,-11.335,10.17,east]]) {
    for(let i=0;i<3;i++) panel(body,.105,2.61,d-.35,pink,x,h+1.41+3.12*i,z);
  }
  // 7NE22A and B surface grids resolve the raised strip, stair core
  // and higher roof. The orthophoto shows solar arrays on the east only.
  for(const [a,b,z,d,h,top] of [[-27,-8,-7.23,2.21,35.5,37.58],
    [-8,0,-7.65,5.51,35.5,38.02],[-4.75,-.49,-13.93,4.8,37.1,39.7]]) {
    panel(body,b-a,top-h,d,m.roofWhite,(a+b)/2,(h+top)/2,z,true);
    panel(body,b-a+.19,.14,d+.19,m.hutRoof,(a+b)/2,top,z);
  }
  for(const [a,b,z] of [[-8,0,-4.92],[-4.75,21.35,-6.2],[-4.75,21.35,-16.35]]) {
    const level=z===-4.92?38.02:37.1;
    for(const up of [.59,1.08]) panel(body,b-a,.045,.04,m.silverLite,(a+b)/2,level+up,z);
    const n=Math.ceil((b-a)/2.2);
    for(let i=0;i<=n;i++) panel(body,.042,1.08,.042,m.silverLite,a+i*(b-a)/n,level+.54,z);
  }
  const solar=paint(0x344158);
  for(const [row,n] of [[-8.05,15],[-11.3,12],[-14.45,12]]) {
    const width=n*1.165;
    panel(body,width,.09,2.33,m.metal,20.19-width/2,37.31,row,true);
    for(let j=0;j<n;j++) panel(body,1.12,.075,2.19,solar,19.6-1.165*j,37.393,row);
  }
  sideSteps(THREE,root,body,m,offsetM);
  return root;
}
