import { handrailTube } from './teaching-rail.js';
// Coordinate system of the three linked buildings. x increases down
// the slope towards Ho Tim Hall. s follows the spine towards Wong Foo Yuan.
import { COURT_DATUM, laneLevel } from './teaching-site.js';
import { stonework } from './lake-bridges.js';
import { SCALE, surveyToScene } from './survey-building.js';

const tile=0xe5e7e8, granite=0xc9bfb1, steel=0xa3a9ab, grey=0x93959b;
const half=3.45;
// Paired loops straddle a single row of uprights on each side of the
// central lane. Ring and tube dimensions are approximate survey metres.
const axis=1.15, radius=.12, grip=.048, heightAboveNosing=.93;
const up=([e,s,h],d)=>[e,s,h+d];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const point=(x,s,h)=>[284+.8660254*x+.5*s,2213.5-.5*x+.8660254*s,h+COURT_DATUM];

// LandsD basemap and 7NE22C DSM. Both stairs stop on a 27.3 m deck
// before the last short climb to the 28.6 m lobby. Individual risers
// and steel sections are estimates from the profiles and photos 49/51.
export function addTeachingCourts(THREE,parent) {
  const group=new THREE.Group();
  group.name='teaching-courts';
  const {face,beam,post,finish}=stonework(THREE,group,'teaching-courts');
  const leaves=[];
  const globeShape=new THREE.SphereGeometry(.207*SCALE,10,6);
  const lampWhite=new THREE.MeshStandardMaterial({color:0xf2edcc});
  const tube=handrailTube(face,steel,grip);
  function guard(a,b) {
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.6);
    for(let i=0;i<=n;i++) post(mix(a,b,i/n),.06,1.08,steel);
    tube(up(a,1.09),up(b,1.09),.065);
    beam(up(a,.84),up(b,.84),.048,.044,steel);
    beam(up(a,.23),up(b,.23),.065,.055,tile);
    face(null,0x80b2ac,up(a,.25),up(a,1.07),up(b,1.07),up(b,.25));
  }
  // Breaks in the cross-court 7NE22C surface profiles. The lower
  // landing at Wong Foo Yuan begins uphill of the one at Sino.
  for(const [centre,grade,foot,ledge,rest,mid,top,upperFoot,lower,upper] of [
    [-20.7,24.35,35.4,32.45,25.74,30.7,27.6,25.9,10,10],
    [20.35,24.25,34.35,31.95,25.53,30.25,27.05,25.6,8,11],
  ]) {
    const p=(x,s,h)=>point(x,centre+s,h);
    const cross=(x,s,t,h,w,d,col)=>beam(p(x,s,h),p(x,t,h),w,d,col);
    function deck(x,u,s,t,h,kind='bridge') {
      const a=p(x,s,h),b=p(x,t,h),c=p(u,t,h),d=p(u,s,h);
      face(kind,granite,a,b,c,d);
      face(null,grey,...[a,d,c,b].map(v=>up(v,-.42)));
      for (const [l,r] of [[a,b],[b,c],[c,d],[d,a]])
        face(null,tile,l,up(l,-.42),up(r,-.42),r);
      const rows=Math.round((u-x)/1.5);
      for(let j=1;j<rows;j++)
        cross(x+j*(u-x)/rows,s,t,h+.003,.015,.009,0xa39c91);
    }
    function stair(x,u,base,height,count) {
      const rise=(height-base)/count;
      for(let i=0;i<count;i++) {
        const a=x+(u-x)*i/count,b=x+(u-x)*(i+1)/count,y=base+i*rise;
        const l=p(a,-half,y),r=p(a,half,y);
        face(null,0xb0a79a,l,r,up(r,rise),up(l,rise));
        face('steps',i%2?0xe2dcd0:0xd5cfc6,up(l,rise),up(r,rise),p(b,half,y+rise),p(b,-half,y+rise));
        cross(a-.02,-half,half,y+rise+.006,.047,.012,grey);
      }
      face(null,grey,p(x,-half,base-.29),p(u,-half,height-.29),
        p(u,half,height-.29),p(x,half,base-.29));
      // Follow the nosings, then level off over the last tread. At
      // each rest the wall rails continue and the central pairs return.
      const run=(x-u)/count;
      const first=[x,base+rise+heightAboveNosing];
      const last=[u+run,height+heightAboveNosing];
      for(const side of [-1,1]) {
        const edge=side*half, wall=side*(half-.24), centreline=side*axis;
        // The tiled cheek rises past the grip at the two ends.
        beam(p(x,edge,base+.48),p(u,edge,height+.48),.25,1.64,tile);
        const line=(s,q)=>p(q[0],s,q[1]);
        tube(line(wall,first),line(wall,last));
        for(const off of [-radius,radius]) {
          const s=centreline+off;
          tube(line(s,first),line(s,last));
        }
        for(const i of [0,Math.floor(count/2),count-1]) {
          const left=x-i*run,level=base+(i+1)*rise+heightAboveNosing;
          // A crosshead joins each pair above a single post.
          const support=p(left,centreline,level-.043);
          tube(up(support,-heightAboveNosing-.11),support,.058);
          cross(left,centreline-radius,centreline+radius,level-.043,.048,.048,steel);
          // Each wall grip is fixed on short elbows, with no posts
          // in the two outer walking lanes.
          const bracket=p(left,wall,level-.096);
          tube(bracket,up(bracket,.096),.031);
          tube(bracket,p(left,edge,level-.096),.031);
        }
        for(const [[a,h],sign] of [[first,1],[last,-1]]) {
          const tip=a+.20*sign;
          for(const off of [-radius,radius])
            tube(p(a,centreline+off,h),p(tip,centreline+off,h));
          let prev=p(tip,centreline-radius,h);
          for(let j=1;j<=8;j++) {
            const angle=Math.PI*j/8;
            const next=p(tip+sign*radius*Math.sin(angle),centreline-radius*Math.cos(angle),h);
            tube(prev,next);
            prev=next;
          }
        }
      }
      return {first,last};
    }
    const low=stair(foot,ledge,grade,rest,lower);
    deck(mid,ledge,-half,half,rest,'steps');
    const middle=stair(mid,top,rest,27.3,upper);
    deck(upperFoot,top,-half,half,27.3,'steps');
    const high=stair(upperFoot,23.5,27.3,28.6,8);
    // Count the arrival platform as the head of the stair. The route
    // planner otherwise follows the car park below the bridge slab.
    deck(15,23.5,-half,half,28.6,'steps');
    face('steps',granite,p(foot-.001,-half,grade),p(36.18,-half,grade),
      p(36.18,half,grade),p(foot-.001,half,grade));
    for(const side of [-1,1]) {
      const wall=side*(half-.24);
      beam(p(top,side*half,27.78),p(upperFoot,side*half,27.78),.25,1.64,tile);
      for(const [a,b] of [[low.last,middle.first],[middle.last,high.first]]) {
        const bend=p(b[0]+.31,wall,a[1]);
        tube(p(a[0],wall,a[1]),bend);
        tube(bend,p(b[0],wall,b[1]));
      }
      for(const [x,h] of [low.first,high.last])
        tube(p(x,wall,h),p(x,side*half,h));
      // Raised decks with open parking below, pouring out from the
      // classroom wings on each side of the two flights.
      const outer=side*14.85,inner=side*half,notch=side*8.1;
      deck(15,23.5,inner,outer,28.6);
      deck(23.5,28.65,notch,outer,28.6);
      deck(23.5,28.65,inner,notch,27.3);
      deck(28.65,33.75,inner,outer,27.3);
      for(const [a,b] of [
        [[33.68,inner,27.3],[33.68,outer,27.3]],
        [[33.68,inner,27.3],[top,inner,27.3]],
        [[23.48,inner,28.6],[23.48,notch,28.6]],
        [[23.48,notch,28.6],[28.6,notch,28.6]],
        [[28.6,notch,28.6],[28.6,outer,28.6]],
      ]) guard(p(...a),p(...b));
      // Tile cheeks flank the lower two flights, rising to the
      // planters, with globe lamps above the glass on both sides.
      const flank=side*(half+.07);
      face(null,tile,p(33.75,flank,grade),p(33.75,flank,27.3),
        p(top,flank,27.3),p(top,flank,grade));
      beam(p(33.75,flank,27.76),p(top,flank,27.76),.29,1.1,tile);
      const lamp=p(27.52,side*3.82,27.3);
      post(lamp,.081,3.6,0x41444a);
      const globe=new THREE.Mesh(globeShape,lampWhite);
      const [gx,gz]=surveyToScene(...lamp);
      globe.position.set(gx,(lamp[2]-12+3.78)*SCALE,gz);
      group.add(globe);
      cross(33.69,inner,side*11.82,27.62,.47,.72,tile);
      for(let j=0;j<13;j++) {
        const t=side*(4.16+j*.76);
        leaves.push([p(34.03,t,grade+.39),.52,.41+.16*Math.sin(t),0x365531]);
      }
      for(const s of [side*4.3,side*10.9]) {
        for(const x of [32.4,23]) post(p(x,s,grade-.4),.48,(x>30?27.3:28.6)-grade,tile);
        // Small stepped beds, trailing vines and upright evergreens
        // under the lip of the deck, clear of the east pavement.
        const x=33.98;
        cross(x,s-1.02,s+1.02,grade+.08,.52,.22,tile);
        leaves.push([p(x,s,grade+.62),.51,.67,0x345a33]);
        leaves.push([p(x,s,grade+1.66),.39,1.53,0x1e452b]);
        for(let j=-3;j<=3;j++)
          leaves.push([p(33.81,s+j*.39,27.6-.19*Math.cos(4*j+s)),.32,.54,0x476231]);
      }
    }
  }
  // The north return of the Hui lobby has stepped rose-coloured
  // planters against the tiles. The lower row stops at the brick walk.
  const bed=(e,s,h)=>[e,s,h+COURT_DATUM];
  for(const [a,b,c,d] of [
    [bed(342.6,2266.9,26.69),bed(345,2267.58,26.69),bed(346.53,2264.1,26.69),bed(342,2263.2,26.69)],
    [bed(342,2263.2,26.21),bed(346.53,2264.1,26.21),bed(344.3,2258.65,26.21),bed(341.8,2258.65,26.21)],
  ]) {
    face(null,0x564633,a,b,c,d);
    for(const [u,v] of [[a,b],[b,c],[c,d],[d,a]])
      face(null,0xc59896,u,v,up(v,-1.58),up(u,-1.58));
    for(let j=0;j<4;j++) for(let k=0;k<4;k++) {
      const u=(j+.5)/4,v=(k+.5)/4;
      const q=mix(mix(a,b,u),mix(d,c,u),v), tall=j===1 && k%2===1;
      const h=tall ? 1.15+.13*k : .43+.06*((j+k)%3);
      leaves.push([up(q,h*.68),.68,h,tall?0x1f482c:[0x567534,0x426639,0x6f833d][(j+2*k)%3]]);
    }
  }
  // Shrubs along the top of the retaining wall below Li Wai Chun.
  for (let b=-8;b<=48;b+=1.14) {
    const a=-11.18-.36*Math.sin(b);
    const e=284+.8660254*a+.5*b, s=2213.5-.5*a+.8660254*b;
    leaves.push([bed(e,s,laneLevel(e,s)+3.54),1.23,.94+.23*Math.sin(b*2),
      b%3>1.5?0x476430:0x36572c]);
  }
  finish();
  const planting=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({flatShading:true}),leaves.length);
  leaves.forEach(([p,r,h,c],i)=>{
    const [x,z]=surveyToScene(...p);
    planting.setMatrixAt(i,new THREE.Matrix4().makeScale(r*SCALE,h*SCALE,r*SCALE)
      .setPosition(x,(p[2]-12)*SCALE,z));
    planting.setColorAt(i,new THREE.Color(c));
  });
  planting.name='teaching-courts-planters';
  planting.castShadow=true;
  group.add(planting);
  parent.add(group);
}
