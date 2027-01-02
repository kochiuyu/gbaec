// University Station, campus side. See data/university-station.md for
// surveyed control points, photographic references and fitted dimensions.
import * as THREE from 'three';
import graph from '../data/cuhk-walks.json' with { type: 'json' };
import { PLAZA_DROP } from './station-datum.js';

const scale = .55, yaw = -.316;
const A = [558,2372.8], grade = .15-PLAZA_DROP;
// The public passage (OSM 1228641962) uses the same endpoints as
// bridge-passages.js. The small blue ticket portal is beside it.
const start = graph.nodes[3361], end = graph.nodes[3362];
const dx=end[0]-start[0], ds=end[1]-start[1], length=Math.hypot(dx,ds);
const angle=-Math.atan2(ds,dx);
const bend=(start[0]-A[0])*Math.cos(yaw)-(start[1]-A[1])*Math.sin(yaw);
const aisle=(start[0]-A[0])*Math.sin(yaw)+(start[1]-A[1])*Math.cos(yaw);
export function passageOffset(x,z) {
  return ((z-50-(start[1]-2529)*scale)*dx - (x-(start[0]-636)*scale)*ds)/length;
}

// Share the same breaks between the outer curtain and the tiled P1 wall.
// D opens at the very end of the platform. C faces the upper ticket hall.
export function westWallRuns(stretch) {
  const start = stretch.findIndex(p => p.z >= -49.3);
  const end = stretch.findIndex(p => p.z >= -44.2);
  return [stretch.slice(3,start+1), stretch.slice(end)].filter(run => run.length>1);
}

// Half-bond pavers run parallel to the track. Repeat a small, deterministic
// tile instead of creating thousands of brick meshes under the canopy.
function pavers() {
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({color:0x999688});
  const c=document.createElement('canvas');
  c.width=c.height=512;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#706d65';
  ctx.fillRect(0,0,512,512);
  const colours=[['#a7a29b','#afa99f','#a1998d'],['#808c80','#8c998a','#879080']];
  for(let row=0;row<16;row++) for(let i=-1;i<8;i++) {
    const green = row%8>=4;
    const band = colours[green && (i+row+9)%3!==0 ? 1 : 0];
    ctx.fillStyle=band[(row*5+i*i+2*i+5)%3];
    ctx.fillRect(row*32+1,i*64+32*(row%2)+1,30,62);
  }
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(15.16/1.6,35/1.6);
  tex.anisotropy=4;
  return new THREE.MeshStandardMaterial({map:tex,roughness:.91});
}

export function addCampusJunction(access, mats, stretch, toScene, signs) {
  // Local metres, +X through Exit A, -Z up the flight at C.
  const group = new THREE.Group();
  group.name='university-campus-entrances';
  const [ax,az]=toScene(...A);
  group.position.set(ax,grade,az);
  group.rotation.y=yaw;
  group.scale.setScalar(scale);
  access.add(group);
  const upper=(westWallRuns(stretch)[1][0].y+.44-grade)/scale;
  const white=mats.canopyWhite, steel=mats.canopySilver, stone=mats.stairConcrete;
  const blue=mats.stairBlue, dark=mats.escalatorTread, yellow=mats.escalatorYellow;
  const wall=mats.hallWall, floor=mats.concrete, glass=mats.tealGlass;
  const material = color => new THREE.MeshStandardMaterial({color,roughness:.68});
  const cream=material(0xe3dbcd), timber=material(0x796254), green=material(0x477339);
  const mint=material(0x83a24f), brick=material(0x8f5e4b), black=mats.handrail;
  const lamp=new THREE.MeshBasicMaterial({color:0xfffae9});
  const led=new THREE.MeshBasicMaterial({color:0x42deb2});
  function part(geo,mat,name,deck) {
    const o=new THREE.Mesh(geo,mat);
    o.name='university-'+name;
    o.receiveShadow=true;
    if(deck) o.userData.walkDeck=deck;
    group.add(o);
    return o;
  }
  function box(x,y,z,w,h,d,mat,name='trim',deck) {
    const o=part(new THREE.BoxGeometry(w,h,d),mat,name,deck);
    o.position.set(x,y,z);
    return o;
  }
  function slab(x,z,w,d,top,mat=floor,name='landing',deck='path',h=.14) {
    return box(x,top-h/2,z,w,h,d,mat,name,deck);
  }
  function bar(a,b,r,mat=steel) {
    const u=new THREE.Vector3(...a), v=new THREE.Vector3(...b);
    const o=part(new THREE.CylinderGeometry(r,r,u.distanceTo(v),8),mat,'rail');
    o.position.lerpVectors(u,v,.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.sub(u).normalize());
    return o;
  }
  function sign(tex,x,y,z,w,h,angle,name) {
    const o=part(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}),'sign-'+name);
    o.rotation.y=angle;
    o.position.set(x,y,z);
    box(x-.053*Math.sin(angle),y,z-.053*Math.cos(angle),w+.04,h+.04,.10,dark).rotation.y=angle;
  }
  function slope(x,width,z0,z1,y0,y1,thickness,mat,name,deck) {
    const pitch=Math.atan((y0-y1)/(z1-z0));
    const m=box(x,(y0+y1)/2-thickness/2,(z0+z1)/2,width,thickness*Math.cos(pitch),
      Math.hypot(y1-y0,z1-z0),mat,name,deck);
    m.rotation.x=pitch;
    m.position.z-=thickness*Math.sin(pitch)*Math.cos(pitch)/2;
    return m;
  }
  function guide(x,y,z,w,d) {
    box(x,y+.009,z,w,.018,d,yellow,'tactile');
    for(const off of [-.09,-.03,.03,.09]) {
      const across=w>d;
      box(x+(across?0:off),y+.02,z+(across?off:0),across?w:.017,.006,across?.017:d,cream);
    }
  }
  function gates(x,y,z,n) {
    for(let i=0;i<=n;i++) {
      const at=z+(i-n/2)*1.28;
      box(x,y+.495,at,1.66,.99,.30,dark,'fare-gate');
      box(x,y+1.01,at,1.69,.068,.315,steel);
      box(x-.45,y+1.061,at,.42,.05,.27,mats.tealFrame);
      box(x-.53,y+1.093,at,.15,.018,.18,yellow);
      box(x-.839,y+.78,at,.025,.27,.24,wall);
      box(x-.856,y+.78,at,.015,.073,.15,led);
      box(x+.84,y+.79,at,.02,.1,.19,led);
      box(x,y+.72,at,.14,.41,.53,mats.escalatorGlass);
    }
  }

  // Continue the surveyed folded walkway across the slab edge. The lower
  // passage has its own floor under the bridge, independent of P1 overhead.
  slab(-3.67,-6,15.16,35,0,pavers(),'station-brick-court','terrace',.18);
  slab(-1.45,-24,10.8,4,-.01,stone);
  slab(-1,10,10,9,-.01,stone);
  const west=-Math.PI/2;
  const entry=2.23;
  const first=group.children.length;
  for(const [a,b] of [[-2.1,-.92],[.92,14.5],[-5.18,-4.9]]) {
    box(.11,1.45,(a+b)/2,.22,2.9,b-a,wall,'exit-a-panel');
    box(-.012,.10,(a+b)/2,.025,.2,b-a,steel);
  }
  box(.11,2.565,-1.5,.22,.67,7,wall);
  for(const z of [-4.9,-2.1,-.92,.92]) {
    box(-.03,entry/2,z,.18,entry,.065,steel,'jamb');
    box(.17,entry/2,z,.10,entry,.07,dark);
  }
  sign(signs.name,-.16,2.515,0,2.8,.5,west,'exit-a');
  sign(signs.customer,-.16,2.51,-3.5,2.53,.48,west,'customer');
  sign(signs.A,-.07,1.57,1.63,.43,.43,west,'a');
  // Adjacent notice case and the black display above the blue panels.
  box(-.05,1.57,2.15,.088,.44,.44,steel);
  box(-.10,1.56,2.15,.018,.33,.39,white);
  box(-.10,2.36,2.94,.16,.36,1.79,dark);
  box(-.185,2.36,2.94,.018,.117,1.16,mats.liftBlue);
  for(const z of [-1.63,-1.29,2.6]) {
    box(-.036,1.57,z,.04,.19,.17,white);
    box(-.06,1.57,z,.02,.077,.077,brick);
  }
  for(let i=0;i<6;i++) {
    const z=2.8+1.72*i;
    box(-.02,1.48,z,.04,2.78,.032,steel);
    box(-.04,1.67,z+.79,.10,1.1,1.27,cream);
    for(let k=0;k<6;k++) box(-.10,1.25+k*.16,z+.79,.045,.065,1.28,wall);
  }
  guide(-4,0,0,8,.30);
  guide(-.32,.007,0,.6,1.8);
  slab(5.95,6.2,11.9,16.5,.009,cream,'a-concourse');
  for(const z of [-1.3,1.3,4.1]) box(5.9,.019,z,11.75,.014,.23,timber);
  box(5.95,1.46,14.42,11.9,2.92,.18,wall);
  box(11.85,1.46,6.2,.18,2.92,16.5,wall);
  box(5.9,2.97,4.81,12,.22,19.6,white,'exit-a-roof');
  // Parapet, channels and grouped grilles on the flat lower roof.
  for(const x of [0,11.79]) box(x,3.17,4.81,.14,.28,19.6,stone);
  for(const z of [-4.9,14.53]) box(5.9,3.17,z,11.82,.28,.14,stone);
  for(const z of [-2.25,1.82,7.31,13.8]) box(5.9,3.11,z,11.6,.06,.17,steel);
  for(const [x,z,w,d] of [[3,10,3.94,4.8],[7.5,10,4.48,4.8],[10,3.3,2.5,6.7]]) {
    box(x,3.32,z,w,.51,d,wall);
    box(x,3.59,z,w-.15,.052,d-.15,dark);
    for(let k=1;k<12;k++) box(x,3.64,z+d*(k/12-.5),w,.08,.088,steel);
  }
  for(const x of [1.1,3.4,5.7,8,10.3]) box(x,2.81,4,.13,.08,11,lamp);
  gates(4.5,.018,.64,3);
  box(4.5,1.42,9.32,.28,2.84,10.35,wall);
  for(const z of [.0,1.28,2.56]) {
    box(3.55,2.4,z,.19,.30,.82,dark);
    box(3.445,2.4,z,.025,.09,.19,led);
  }
  const door=new THREE.Group();
  door.name='university-exit-a';
  door.add(...group.children.slice(first));
  door.position.z=aisle+3.5;
  group.add(door);

  // Skylights over the forecourt. The columns stand outside the direct
  // lines to the gates, the separate public aisle and the C stair.
  for(const z of [-10.5,-6.52,-1.32,3.11,8.4,13.4,18.45]) {
    bar([-2.84,0,z],[-2.84,3.22,z],.113,white);
    box(-2.92,3.01,z,6.55,.19,.14,white);
    for(const side of [-1,1]) bar([-2.84,2.75,z],[-2.84+side*.74,3.1,z],.052,white);
  }
  for(const [x,w,mat] of [[-4.42,3.22,cream],[-2.12,1.39,mats.escalatorGlass],[-.53,1.8,white]]) {
    box(x,3.19,3.98,w,.11,29.09,mat,'forecourt-roof').castShadow=true;
    box(x-w/2,3.08,3.98,.12,.26,29.09,white);
  }
  for(let z=-9;z<18;z+=1.15) box(-4.4,3.26,z,3.22,.065,.06,steel);
  for(const z of [-8,-3,2,7,12,17]) box(-3.73,2.96,z,.12,.075,1.9,lamp);

  // The covered junction spans the approach to both stairs and lift.
  box(2.9,3.19,-5.45,5.12,.13,10.28,cream,'forecourt-roof').castShadow=true;
  for(const z of [-10.5,-6.52,-1.32]) {
    box(2.99,3.01,z,5.43,.19,.14,white);
    bar([5.4,0,z],[5.4,3.18,z],.095,white);
    bar([5.39,2.46,z],[4.64,3.08,z],.047,white);
    box(2,2.86,z,1.59,.092,.165,lamp);
  }
  for(const x of [.49,1.1,1.71,2.32,2.93,3.54,4.15,4.76,5.37])
    box(x,3.114,-5.45,.054,.048,10.28,stone);

  // Lower C flight. Ten visible granite nosings with supports at the
  // first, fourth, seventh and top steps in the April 2025 photograph.
  const foot=-10.8, landing=-13.8, mid=1.55, head=-25.6;
  const count=10, tread=.30, rise=mid/count;
  for(let i=0;i<count;i++) {
    const y=rise*(i+1), z=foot-(i+.5)*tread;
    slab(0,z,4.25,tread,y,stone,'c-granite','steps',y);
    box(0,y+.002,z+.117,4.22,.008,.05,dark,'c-nosing');
  }
  guide(0,0,foot+.55,4.24,.6);
  box(0,.009,foot+.12,4.25,.018,.16,dark);
  for(let i=-22;i<=22;i++) box(i*.093,.02,foot+.12,.018,.006,.16,steel);
  for(const x of [-2.25,2.25]) {
    slope(x,.26,foot,landing,1.08,mid+1.08,2.8,blue,'parapet');
    slope(x,.28,foot,landing,1.11,mid+1.11,.04,steel);
    box(x,.53,foot,.26,1.06,.14,blue);
    box(x,1.3,landing-1,.27,2.60,2.04,blue);
  }
  for(const x of [-2,0,2]) {
    bar([x,.96,foot-.15],[x,mid+.81,landing+.15],.024);
    bar([x,mid+.81,landing+.15],[x,mid+.81,landing-.24],.024);
    bar([x,mid+.81,landing-.24],[x,mid+.58,landing-.24],.024);
    for(const i of [0,3,6,9]) {
      const z=foot-(i+.5)*tread, y=rise*(i+1);
      bar([x,y+.807,z],x ? [x*1.067,y+.73,z] : [x,y,z],.023);
    }
  }
  sign(signs.loWu,0,2.51,foot+.09,3.2,.58,0,'lo-wu');
  sign(signs.C,2.26,1.86,foot+.12,.39,.39,0,'c');
  slab(0,-14.8,4.34,2,mid,stone,'escalator-landing','path',mid);
  for(const x of [-1.92,-1.08,-.24]) {
    bar([x,mid,-15.45],[x,mid+.87,-15.45],.052,yellow);
    bar([x,mid+.72,-15.45],[x,mid+.765,-15.45],.054,black);
  }
  for(const x of [-1.06,1.06]) {
    const n=25, run=landing-2-head;
    for(let i=0;i<n;i++) {
      const y=mid+(i+1)*(upper-mid)/n, z=landing-2-(i+.5)*run/n;
      slab(x,z,1.93,run/n,y,dark,'escalator','steps',.285);
      box(x,y+.003,z+run/n/2-.024,1.88,.008,.035,yellow);
    }
  }
  for(const x of [-2.09,0,2.09]) {
    slope(x,.15,-15.8,head,mid+.91,upper+.91,.92,mats.escalatorGlass,'balustrade');
    slope(x,.17,-15.8,head,mid+.085,upper+.085,.16,steel);
    slope(x,.12,-15.8,head,mid+.965,upper+.965,.10,black);
    for(const [z,y] of [[-15.8,mid],[head,upper]]) {
      box(x,y+.47,z,.16,.94,.44,steel);
      box(x,y+.96,z,.13,.088,.53,black);
    }
  }
  for(const x of [-2.31,2.31]) {
    slope(x,.24,-15.8,head,mid+1.54,upper+1.54,3,blue,'c-wall');
    slope(x,.10,-15.8,head,mid+3.09,upper+3.09,1.56,glass);
    for(let i=0;i<7;i++) {
      const z=-15.8+(head+15.8)*i/6, y=mid+(upper-mid)*i/6;
      box(x,y+2.12,z,.12,2.25,.11,white);
    }
  }
  slope(0,5.1,-15.8,head,mid+3.12,upper+3.12,.18,white,'escalator-roof').castShadow=true;
  for(const x of [-1.2,1.2]) slope(x,.10,-15.8,head,mid+2.9,upper+2.9,.07,lamp);
  // Tall glazed headroom over the landing beyond the low front header.
  for(const z of [-10.96,-13.3,-15.72]) {
    box(0,4.60,z,5.12,.18,.15,white);
    for(const x of [-2.46,2.46]) box(x,2.3,z,.12,4.6,.14,white);
  }
  box(0,4.77,-13.2,5.2,.19,5.29,white,'stair-roof');
  box(0,3.93,-10.74,4.99,1.38,.09,glass);
  for(const x of [-1.41,1.41]) bar([x,2.79,foot],[x,4.6,foot],.022);
  slab(4.5,-7.8,2.6,6,0,stone);
  // Short ramp and lift doors to the right of the granite flight.
  slope(3.88,2.96,foot,-15.8,0,.31,.13,stone,'lift-ramp','path');
  for(let i=0;i<=4;i++) bar([4.88,i*.077,foot-1.25*i],[4.88,.92+i*.077,foot-1.25*i],.024);
  bar([4.88,.92,foot],[4.88,1.23,-15.8],.026);
  box(4,upper/2+1.6,-17.17,3.12,upper+3.2,2.9,blue,'c-lift');
  for(const dir of [-1,1]) {
    const bottom=dir>0?.31:upper;
    const z=dir>0?-15.70:-18.65;
    box(4,bottom+1.1,z,1.76,2.2,.10,dark);
    for(const x of [3.6,4.4]) box(x,bottom+1.05,z+dir*.065,.78,2.1,.06,steel);
    box(4,bottom+2.31,z,.5,.18,.13,yellow);
  }
  box(4,3.17,-13.25,2.94,.17,5.23,white,'ramp-cover');

  // The same lift opens toward the ramp below and toward the glazed
  // walkway above. Store positions now, before static mesh consolidation.
  function liftLevel(name,z,h,direction) {
    const [e,s]=[A[0]+4*Math.cos(yaw)+z*Math.sin(yaw),A[1]-4*Math.sin(yaw)+z*Math.cos(yaw)];
    const height=grade/scale+h;
    const de=direction*Math.sin(yaw), ds=direction*Math.cos(yaw);
    // The exit point below is partway down the ramp, not on its sill.
    const walkOut=1.74;
    const floor=direction>0 ? grade/scale+h*(z+walkOut-foot)/(-15.8-foot) : height;
    return {name, e, s, h:height, arrival:{e:e+de*walkOut,s:s+ds*walkOut,h:floor,de,ds}};
  }
  const lobby=liftLevel('Station Piazza',-15.7,.31,1);
  const platform=liftLevel('Platform 1',-18.65,upper,-1);
  lobby.targets=[platform];
  platform.targets=[lobby];
  access.userData.liftAt=(e,s,h) => {
    for(const stop of [lobby,platform]) {
      if(Math.abs(h-stop.h)<.3 && Math.hypot(e-stop.e,s-stop.s)<1.45) return stop;
    }
  };

  // The upper hall and the link above the lift. Keep a full-height
  // opening on both sides of the row of passenger gates.
  slab(11.965,-32.45,25.03,13.7,upper,cream,'c-concourse','path',upper);
  box(11,upper+3.38,-32.45,27.5,.21,14.2,white,'hall-roof').castShadow=true;
  box(10.94,upper+1.64,-39.22,27.04,3.28,.15,glass);
  box(16.1,upper+1.64,-25.65,17,3.28,.16,glass);
  for(const z of [-25.65,-39.22]) for(let x=z<-30?-2:8;x<24.22;x+=1.75)
    box(x,upper+1.65,z,.095,3.30,.22,mats.tealFrame);
  for(const z of [-31.75,-38.78]) {
    const size=z<-34 ? 1.6 : 8.35;
    box(-2.55,upper+1.66,z,.15,3.32,size,glass);
  }
  box(-2.55,upper+1.65,-26.58,.15,3.3,2.1,glass);
  for(let x=-2.4;x<24;x+=.42) box(x,upper+3.19,-32.45,.16,.18,13.57,timber,'baffle');
  for(let x=.3;x<24;x+=3.78) for(const z of [-29.2,-33.1,-37.4])
    box(x,upper+3.07,z,.23,.07,1.92,lamp);
  for (const z of [-36.6,-30.2]) box(5,upper+.012,z,13.23,.022,.22,timber);
  gates(10.5,upper,-33.42,6);
  for(const z of [-38.29,-27.95]) box(10.5,upper+1.56,z,1.6,3.12,z<-36?1.85:4.5,cream);
  for(const x of [4,5.15]) {
    box(x,upper+1,-38.63,1.1,2,.93,wall,'ticket-machine');
    box(x,upper+1.32,-38.14,.71,.59,.07,dark);
    box(x,upper+1.33,-38.10,.60,.46,.04,mats.tealFrame);
    box(x,upper+.73,-38.04,.73,.14,.18,steel);
    box(x,upper+1.84,-38.15,1.02,.08,.06,yellow);
  }
  for(const i of [0,1,2]) {
    const z=-31-2.9*i;
    box(19,upper+1.58,z,.29,3.16,.29,white);
  }
  for (const z of [-39.5,-25.4]) box(11,upper+3.53,z,27.5,.28,.13,steel);
  for (let x=-2.5;x<24.75;x+=2.4) box(x,upper+3.49,-32.45,.072,.064,14.2,steel);
  // Bridge the last few centimetres to the curved edge of the platform.
  slab(24.6,-32.45,1.55,13.7,upper,cream,'c-sill','bridge');
  slab(5.13,-21.86,5.3,7.5,upper,cream,'lift-bridge','bridge');
  box(5.13,upper+3.23,-21.83,5.43,.2,7.71,white);
  for(const x of [2.55,7.69]) {
    box(x,upper+1.53,-21.87,.13,3.1,7.55,glass);
    for(let i=0;i<6;i++) box(x,upper+1.54,-18.4-i*1.43,.18,3.1,.08,mats.tealFrame);
  }
  // Covered return from the folded canopy. OSM 1379119744 turns east on
  // 545777841. The continuation north (545777843) is access=no.
  const addReturn = (x,z,angle,run,width,y0,y1,n) => {
    const start=group.children.length, pitch=run/n;
    for(let i=0;i<n;i++) {
      const y=y0+(y1-y0)*(i+1)/n;
      slab(0,-(i+.5)*pitch,width,pitch,y,stone,'return-step','steps',.25);
      box(0,y+.003,-i*pitch-.028,width,.01,.038,white);
    }
    slope(0,width,-.03,-run,y0-.18,y1-.18,.32,stone);
    slope(0,width+.42,0,-run,y0+3.09,y1+3.09,.13,white,'return-canopy');
    for(const side of [-1,1]) {
      const u=side*(width/2-.08);
      for(const h of [.18,.52,.97]) bar([u,y0+h,0],[u,y1+h,-run],.026);
      for(let i=0;i<=n;i+=2) {
        const y=y0+(y1-y0)*i/n;
        bar([u,y,-i*pitch],[u,y+(i%6===0?3.05:.97),-i*pitch],i%6===0?.063:.025);
      }
    }
    const frame = new THREE.Group();
    frame.add(...group.children.slice(start));
    frame.position.set(x,0,z);
    frame.rotation.y=angle;
    group.add(frame);
  };
  // Spread the adjusted platform rise over both flights equally per step.
  const turn=upper*26/(26+12);
  addReturn(-9.07,-23.54,-Math.atan2(4.02,13.72),13.19,2.23,0,turn,26);
  slab(-5.26,-37.13,2.69,2.49,turn,stone,'return-turn','path',turn);
  box(-5.26,turn+3.11,-37.13,2.86,.17,2.65,white);
  box(-5.26,turn+.59,-38.35,2.69,1.18,.11,blue);
  box(-6.52,turn+.59,-37.17,.15,1.18,2.36,blue);
  addReturn(-3.94,-37,-Math.PI/2,3.36,2,turn,upper,12);
  // Recess the hall edge along the last flight instead of burying it.
  slab(-1.58,-30.79,2.05,10.38,upper,cream,'west-landing','path',upper);
  slab(-1.58,-38.65,2.05,1.30,upper,cream,'west-landing','path',upper);
  for(const z of [-36,-38]) box(-1.53,upper+1.40,z,2.01,2.8,.12,glass);
  // Brick planter and sign to the left of the lower flight.
  box(-4.12,.26,-12.12,3.16,.52,2.51,brick,'planter');
  box(-4.12,.53,-12.12,3.25,.105,2.58,stone);
  for(let i=0;i<17;i++) {
    const leaf=part(new THREE.IcosahedronGeometry(1,0),i%3?green:mint,'shrubs');
    leaf.position.set(-5.3+(i%6)*.47,.73+(i%4)*.04,-11.35-Math.floor(i/6)*.63);
    leaf.scale.set(.43,.39,.5);
  }
  for(const x of [-5.15,-3.15]) bar([x,.55,-11.01],[x,1.93,-11.01],.044);
  sign(signs.name,-4.15,1.78,-10.94,2.76,.49,0,'garden');
  // Tree crowns over the west and north edges of the upper hall. Trunks
  // stay off the covered stairs, the return landing and the lift bridge.
  for(const [x,z,r,y] of [[-4,-16.8,2.67,6],[-4.72,-23.7,3.6,9],[-4,-30,4.1,10.9],
    [-5.15,-41.6,4.3,11.5],[1.2,-42.7,4.12,10.2],[8,-43.9,4.88,11.8],
    [11.6,-18,3.98,8.33],[13.72,-9,3.12,7.05],[16.2,-21.23,3.59,9.12]]) {
    bar([x,-1,z],[x,y,z],.19,timber);
    for(let j=0;j<5;j++) {
      const leaf=part(new THREE.IcosahedronGeometry(1,1),j===4 ? mint : green,'crown');
      const a=j*2.36;
      leaf.position.set(x+r*.48*Math.cos(a),y+j*.28,z+r*.48*Math.sin(a));
      leaf.scale.set(.71*r,.56*r,.68*r);
      leaf.castShadow=true;
    }
  }
  // Passage to Exit B. Turn from the separate A portal onto the survey axis.
  slab(bend/2,aisle,bend,2.92,.02,cream,'west-aisle');
  for(const z of [aisle-1.47,aisle+1.47]) {
    box(bend/2,1.42,z,bend,2.84,.12,cream,'aisle-wall');
    box(bend/2,.13,z+Math.sign(aisle-z)*.087,bend,.21,.06,dark);
    for(let i=0;i<4;i++) box(1.22+i*2.15,1.51,z+Math.sign(aisle-z)*.077,1.63,1.1,.056,wall);
  }
  for(const z of [aisle-.88,aisle+.88]) box(bend/2,2.74,z,bend,.08,.104,lamp);
  // The shared passage builder cuts the Exit B model on this axis and
  // supplies its floor, walls, lights, headroom and Ground view bounds.
  const firstTrim=group.children.length;
  for(const side of [-1,1]) {
    // The last three metres open onto the side ramp on the north and
    // the double rail fixed to the bakery return on the south.
    const x0=.4,x1=length-2.92,z=side*1.29;
    bar([x0,.91,z],[x1,.91,z],.024);
    for(const x of [x0,x1]) bar([x,.91,z],[x,.91,side*1.5],.024);
    const n=Math.ceil((x1-x0)/1.5);
    for(let j=1;j<n;j++) {
      const x=x0+j*(x1-x0)/n;
      bar([x,.91,z],[x,.86,side*1.5],.023);
    }
  }
  // Incoming passengers at B already have the Platform 1 sign on
  // the lintel. Face the inside board towards people leaving for B.
  for(const x of [1,length-3.6]) {
    const y=x===1 ? 2.48 : 2.64;
    sign(signs.interchange,x-.1,y,0,2.58,.48,west,'to-b');
    if(x===1) sign(signs.campus,x+.11,y,0,2.58,.48,-west,'to-a');
    const base=y+.24;
    box(x,(3.09+base)/2,0,.15,3.09-base,3,dark);
  }
  const passage=new THREE.Group();
  passage.add(...group.children.slice(firstTrim));
  passage.rotation.y=angle-yaw;
  passage.position.set(bend,0,aisle);
  group.add(passage);
}
