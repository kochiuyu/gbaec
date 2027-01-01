import { stonework } from './lake-bridges.js';
import { surveyToScene, SCALE } from './survey-building.js';
import { plaza, drive, ramp, forecourt, garden, hillside, hostelSteps, hostelBranch } from './moore-site.js';

const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
const up=([x,z,y],h)=>[x,z,y+h];
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const normal=(a,b)=>[(b[1]-a[1])/length(a,b),(a[0]-b[0])/length(a,b)];
const cream=0xefeae0, edge=0xd7d6cc, stone=0xc4bbae, grout=0xa9a39d, metal=0x748487;
function edges(points,r) {
  return points.map((p,i)=>{
    const [a,b]=normal(points[i-1]||p,i?p:points[1]);
    const [c,d]=normal(points[i+1]?p:points[i-1],points[i+1]||p);
    const f=r/(1+a*c+b*d);
    return [-1,1].map(side=>[p[0]+side*(a+c)*f,p[1]+side*(b+d)*f,p[2]]);
  });
}

export function addMooreCourt(THREE,parent) {
  const group=new THREE.Group();
  group.name='pommerenke-court';
  const {face,beam,post,finish}=stonework(THREE,group,'moore-court');
  const glass=[];
  function rail(a,b,glazed=true) {
    const n=Math.ceil(length(a,b)/1.48);
    for (let i=0;i<=n;i++) post(mix(a,b,i/n),.058,1.07,metal);
    for(const level of [.83,1.06]) beam(up(a,level),up(b,level),.059,.051,metal);
    if (glazed) {
      const l=up(a,.02),r=up(b,.02),u=up(b,1.05),v=up(a,1.05);
      for(const [e,s,h] of [l,r,u,l,u,v]) {
        const [x,z]=surveyToScene(e,s);
        glass.push(x,(h-12)*SCALE,z);
      }
    } else beam(up(a,.38),up(b,.38),.042,.042,metal);
  }
  function path(points,width,kind='path',guards=false) {
    const rows=edges(points,width/2);
    const depth=kind==='bridge' ? .55 : .4;
    for(let i=1;i<rows.length;i++) {
      const [a,b]=rows[i-1],[c,d]=rows[i];
      face(kind,kind==='bridge'?edge:0xd3ccc1,a,b,d,c);
      if(kind==='bridge') face(null,grout,...[a,c,d,b].map(p=>up(p,-depth)));
      for (const [l,r] of [[a,c],[b,d]]) {
        face(null,cream,l,r,up(r,-depth),up(l,-depth));
        if (guards) rail(l,r);
      }
    }
  }
  // Horizontal treads follow the direction of travel. Keep the glass
  // on the outside of the nosings, including along the level landings.
  function flight(a,b,w,count,filled=false,glazed=true,ends=[0,0]) {
    const [[l,r],[u,v]]=edges([a,b],w/2);
    const step=(b[2]-a[2])/count;
    for (let i=0;i<count;i++) {
      const f=(p,q)=>mix(p,q,i/count),g=(p,q)=>mix(p,q,(i+1)/count);
      const A=f(l,u), B=f(r,v), C=g(l,u), D=g(r,v);
      face(null,grout,A,B,up(B,step),up(A,step));
      face('steps',i%2?0xd7cfc2:0xded7c9,up(A,step),up(B,step),D,C);
      beam(up(A,step+.009),up(B,step+.009),.05,.012,0x969489);
    }
    for(const [x,y] of [[l,u],[r,v]]) {
      const p=up(x,step),q=up(y,step);
      beam(up(p,-.17),up(q,-.17),.19,.57,cream);
      if (filled) face(null,0x958f89,x,y,[y[0],y[1],10.75],[x[0],x[1],10.75]);
      rail(mix(p,q,ends[0]/length(a,b)),mix(q,p,ends[1]/length(a,b)),glazed);
    }
    face(null,grout,...[l,u,v,r].map(p=>up(p,-.28)));
  }
  function paving(a,b,c,d,kind='path') {
    const rows=Math.ceil(Math.max(length(a,c),length(b,d))/1.45);
    const cols=Math.ceil(Math.max(length(a,b),length(c,d))/1.16);
    const row=t=>[mix(a,c,t),mix(b,d,t)];
    const shades=[0xdbcfc0,0xd7ccbd,0xd9d0c2,0xe0d7c9,0xdcd2c6];
    for (let i=0;i<rows;i++) {
      const [u,v]=row(i/rows),[x,y]=row((i+1)/rows);
      for(let j=0;j<cols;j++) {
        const p=j/cols,q=(j+1)/cols;
        face(kind,shades[(i*31+j*17+i*j)%5],mix(u,v,p),mix(u,v,q),mix(x,y,q),mix(x,y,p));
      }
    }
  }
  const surface=(x,s)=>[x,s,plaza(s)];
  paving(surface(450,2030),surface(469,2019),surface(457,2043),surface(479,2043));
  paving(surface(469,2019),surface(490,2029),surface(479,2043),surface(490,2043));
  paving(surface(490,2029),surface(505,2031),surface(490,2043),surface(505,2043));
  paving(surface(457,2043),surface(505,2043),surface(460,2048.4),surface(502,2048.4),'bridge');
  // The centre of the circular court rests over the underground driveway.
  const rim=(side,s)=>surface(drive(s)+side*3.45,s);
  paving(surface(460,2048.4),rim(-1,2048.4),surface(468,2069.3),rim(-1,2066));
  paving(rim(1,2048.4),surface(502,2048.4),rim(1,2066),[501,2067.4,10.13]);
  path(forecourt,2.28);
  path(garden.slice(0,5),2.55);
  flight(garden[5],garden[4],2.55,18,false,false);
  path(hillside.slice(0,2),1.85);
  for(let i=2;i<hillside.length;i++) flight(hillside[i-1],hillside[i],1.85,
    Math.round((hillside[i][2]-hillside[i-1][2])/.171),false,false);

  // Main stair from the plaza. A broad rest divides two flights. The
  // east deck continues through the annex to the road behind Chung Chi Tang.
  const foot=[487.2,2036.1,11.15],head=[476.2,2025,15.02];
  const low=[481.7,2030.55,13.36],high=[479.75,2028.55,13.36];
  flight(foot,low,4.35,14,true);
  path([low,high],4.35,'steps',true);
  flight(high,head,4.35,10,true);
  const turn=[479.5,2020.1,15.02], elbow=[534.6,2034.5,15.02];
  const span=[head,turn,[488.9,2029.9,15.02],[505.8,2031.8,15.02],elbow,
    [535.2,2027.4,15.18],[536.2,2025.4,15.28]];
  path(span,3.16,'bridge');
  const sides=edges(span,1.58);
  for(let i=2;i<sides.length;i++) for(const side of [0,1]) {
    const a=sides[i-1][side],b=sides[i][side];
    if (i===3 && side===1) continue; // inside the east wing
    if (i===5 && side===0) continue; // open end of the T
    rail(i===2?mix(a,b,.18):a,b);
  }
  path([[534.45,2036,15.02],[534.2,2038.5,15.02]],3.16,'bridge',true);
  rail([532.63,2038.34,15.02],[535.77,2038.66,15.02]);
  flight(turn,[472.6,2013.1,19],3.1,24);
  path([[472.6,2013.1,19],[470.2,2010.6,19]],3.1,'bridge',true);
  // Set the switchback flights back from the cross landing by half
  // their width. Leave both ends of its rail open for the turns.
  const corner=[463,2003,23],bend=[459.2,2006.9,23];
  const row=edges([corner,bend],1.55);
  path([mix(corner,bend,-.28),mix(bend,corner,-.28)],3.42,'bridge');
  for(const side of [0,1]) rail(mix(row[0][side],row[1][side],.34),mix(row[0][side],row[1][side],.66));
  flight([470.2,2010.6,19],[464.06,2004.14,23],3.1,24);
  flight([458.18,2005.73,23],[452.46,1999.16,26.916],3.1,23);
  for (const [x,z] of [[488.9,2029.9],[508.9,2032.1],[519,2033],[530,2034]]) {
    post([x,z,10],.66,4.5,edge);
    beam([x-.11,z+1.34,14.36],[x+.11,z-1.34,14.36],.82,.45,cream);
  }
  for(const steps of [hostelSteps,hostelBranch]) {
    for(let i=1;i<steps.length;i++) {
      let a=steps[i-1],b=steps[i];
      // A full-width landing where the western flight leaves the main
      // route prevents its first tread cutting across the lower flight.
      if (i===1 && steps===hostelSteps) {
        const end=b;
        b=[...mix(b,a,1.34/length(a,b)).slice(0,2),end[2]];
        path([b,end],2.1,'steps');
      } else if (i===1) {
        const start=a;
        a=[...mix(a,b,1.35/length(a,b)).slice(0,2),start[2]];
        path([start,a],2.1,'steps');
      }
      flight(a,b,2.1,Math.round((b[2]-a[2])/.17),false,false,
        [i===1 && steps===hostelSteps ? 0 : 1, i===1 ? 1 : .45]);
    }
  }
  addDrive({face,beam,post});
  annex({face,beam,post});
  plantCourt(THREE,group,{face,beam,post});
  finish();
  if(glass.length) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(glass,3));
    geometry.computeVertexNormals();
    const guards=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
      color:0x9cc4b4,transparent:true,opacity:.39,depthWrite:false,side:THREE.DoubleSide}));
    guards.name='moore-court-glass';
    guards.userData.hasOpenings=true;
    group.add(guards);
  }
  parent.add(group);
}

// The driveway drops below the paving. Wall copings follow the pavement
// rather than the ramp, leaving a clear, level pedestrian crossing above.
function addDrive({face,beam,post}) {
  const floor=(x,s)=>[drive(s)+x,s,ramp(s)];
  const top=(x,s)=>[drive(s)+x,s,plaza(s)+(s<2048.4?-.35:.24)];
  for(const [s,t] of [[2043.35,2048.4],[2048.4,2065.95]]) {
    face('path',s<2048?0x68696a:0xb6aea3,floor(-3.45,s),floor(3.45,s),floor(3.45,t),floor(-3.45,t));
    for(const x of [-3.45,3.45]) {
      const a=top(x,s),b=top(x,t);
      face(null,cream,floor(x,s),a,b,floor(x,t));
      beam(a,b,.35,.18,edge);
      beam(up(floor(x,s),.08),up(floor(x,t),.08),.41,.18,grout);
      if(s>2048) for(let i=1;i<12;i++) {
        const p=mix(a,b,i/12),q=mix(floor(x,s),floor(x,t),i/12);
        post(q,.035,p[2]-q[2],grout);
      }
    }
  }
  // Splayed concrete apron up to the edge of the asphalt.
  face('path',0xbfbbb2,floor(-3.5,2065.93),floor(3.5,2065.93),[491.65,2068.98,10.08],[483.6,2069.6,10.16]);
  face('path',stone,[468,2069.3,10.18],[483.95,2066,10.3],[483.6,2069.6,10.16],[469.4,2072.1,10.58]);
  face('path',stone,[drive(2066)+3.45,2066,plaza(2066)],[501,2067.4,10.13],[491.65,2068.98,10.08],[491.65,2068.98,10.08]);
  const gate=x=>floor(x,2043.35);
  face(null,0x282929,gate(-3.45),gate(3.45),up(gate(3.45),3.3),up(gate(-3.45),3.3));
  for(let i=0;i<14;i++) beam(up(gate(-3.45),i*.21),up(gate(3.45),i*.21),.08,.06,0x444646);
  beam([drive(2048.4)-3.6,2048.4,10.74],[drive(2048.4)+3.6,2048.4,10.74],.36,.36,cream);
  for(let i=0;i<26;i++) {
    const s=2049+i*.63;
    beam(up(floor(-3.15,s),.012),up(floor(3.15,s),.012),.038,.013,0x97928e);
  }
  for (const x of [-3.42,3.42]) {
    post(floor(x,2065.2),.12,1.03,metal);
    for (const h of [.57,.85]) post(up(floor(x,2065.2),h),.128,.12,cream);
  }
}

// This two-storey wing and the walkway behind it were represented by
// the same solid shed. Keep the tall rear opening clear for the deck.
function annex({face,beam,post}) {
  const at=(x,z,h)=>[491.5+x*.994-z*.111,2030.2+x*.111+z*.994,h];
  const band=(a,b,z,y,h,d,col)=>beam(at(a,z,y),at(b,z,y),d,h,col);
  band(0,14.45,4.26,12.72,3.23,5.27,0x475555);
  band(0,14.45,4.26,14.56,.5,5.5,cream);
  band(0,14.45,4.27,16.49,3.35,5.25,0xb08a6a);
  band(-.23,14.68,3.31,18.15,.36,7.91,cream);
  for(const x of [.08,14.37]) {
    beam(at(x,1.65,14.6),at(x,7.05,14.6),.24,7.1,cream);
    post(at(x,1.81,11.12),.34,7,cream);
  }
  for(let j=0;j<13;j++) {
    const x=.18+j*1.17;
    post(at(x,7.04,11.13),j%4===0?.23:.077,3.39,cream);
    if(j%4===0) post(at(x,7.15,14.55),.24,3.65,cream);
    if(j===12) continue;
    band(x+.04,x+1.1,6.98,16.52,1.61,.14,0x465963);
    for (const h of [15.68,16.54,17.36]) band(x,x+1.17,7.05,h,.065,.11,edge);
    post(at(x,7.05,15.68),.073,1.66,edge);
  }
  for(const h of [14.96,15.23,15.5,17.55,17.81]) band(.19,14.3,6.96,h,.081,.09,0x986f50);
  for(const x of [0,14.4]) beam(at(x,-.57,17.97),at(x,7.28,17.97),.29,.52,cream);
  // Fair-faced parapet and low plant on the flat roof.
  for (const z of [-.55,7.14]) band(-.16,14.62,z,18.4,.33,.16,cream);
  for (const x of [2,4,10]) band(x,x+1.5,2.7,18.52,.46,1.1,grout);
}

function plantCourt(THREE,group,{face,beam,post}) {
  const x=466.9,z=2036.3,base=11.15;
  const polar=(i,r,y)=>[x+Math.cos(i*Math.PI/8)*r,z+Math.sin(i*Math.PI/8)*r,base+y];
  for(let j=0;j<3;j++) {
    const r=4.04-j*.69,h=.18+j*.24;
    for(let i=0;i<16;i++) {
      const a=polar(i,r,h),b=polar(i+1,r,h);
      face(null,j===0?0xa99885:0x564235,a,b,up(b,-.25),up(a,-.25));
      for(let k=0;k<4;k++) {
        const R=r-.173*k;
        face(null,[0x795846,0x85644b,0x735441,0x89694e][k],
          polar(i,R,h),polar(i+1,R,h),polar(i+1,R-.173,h),polar(i,R-.173,h));
      }
      if(j===2) face(null,0x544039,polar(i,2,h),polar(i+1,2,h),[x,z,base+h],[x,z,base+h]);
    }
  }
  post([x,z,base],.76,6.2,0x544131);
  for(let i=0;i<3;i++) beam(polar(i*16/3,2.63,.75),polar(i*16/3,.3,3.1),.094,.12,metal);
  const leaves=new THREE.DodecahedronGeometry(1),m=new THREE.MeshStandardMaterial({roughness:1});
  const crowns=[];
  for(let i=0;i<12;i++) {
    const p=polar(i*16/12,3.6+.55*Math.cos(i*2),6.2+Math.sin(i*4)*1.4);
    beam([x,z,base+3.5+i%3*.52],p,.28,.26,0x4a3d32);
    crowns.push([...p,2.55,2.2]);
  }
  crowns.push([x,z,base+8.1,4.45,3.4]);
  // Low planting against the library and tall trees south of the annex.
  for (let i=0;i<3;i++) {
    const e=503.8+i*.66,s=2046+i*6.22;
    post([e,s,plaza(s)-1],.38,6.55,0x60523e);
    crowns.push([e,s,plaza(s)+6.1,3.6,3.8]);
  }
  for(let i=0;i<17;i++) crowns.push([501.5+.4*Math.cos(i),2045+i*1.21,plaza(2045+i*1.21)+.41,.88,.86]);
  const tree=new THREE.InstancedMesh(leaves,m,crowns.length);
  crowns.forEach(([a,b,h,r,y],i)=>{
    const [u,v]=surveyToScene(a,b);
    const world=new THREE.Matrix4().makeRotationY(i*2.41);
    world.scale(new THREE.Vector3(r*SCALE,y*SCALE,r*.94*SCALE));
    tree.setMatrixAt(i,world.setPosition(u,(h-12)*SCALE,v));
    tree.setColorAt(i,new THREE.Color([0x385a31,0x446836,0x56733a,0x305333,0x47652b][i%5]));
  });
  tree.name='pommerenke-courtyard-trees';
  tree.castShadow=true;
  tree.receiveShadow=true;
  group.add(tree);
}
