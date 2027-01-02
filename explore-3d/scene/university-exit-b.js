import * as THREE from 'three';
import { passageSign } from '../landmarks/university-signs.js';
import { cutOpenings } from '../passage-openings.js';

// LandsD 150039765 junction, in metres along the outward axis of 150008809
// and south along the frontage. The original walkthrough uses scene units.
const x0 = -18.0772, z0 = -11.8463, c = .97133047, s = .23773331, scale = .55;
const outward = (x,z) => ((x-x0)*c + (z-z0)*s)/scale;
const south = (x,z) => ((z-z0)*c - (x-x0)*s)/scale;
const edge = 4.35;
// The lower path continues alongside the ramp before the steps turn.
// Keep the apron cut, walking panels and corner nosings on one datum.
const turnStart = 16.70, turnPitch = .35, turnEnd = turnStart + 4*turnPitch;
export function recessExitBPad(apron) {
  recessExitB(apron,0,[-4,3.5,-10.86,turnEnd]);
}
export const exitBEdge = z => x0 + (edge*scale - (z-z0)*s)/c;

export function onExitBFloor(x,z) {
  if (x < -27 || x > -11 || z < -35 || z > 1) return false;
  const u=outward(x,z), v=south(x,z);
  return (u>=-9 && u<=edge && v>=-16 && v<=19) ||
    (u>=-2.9 && u<=edge && v>=-40.7 && v<=-30.7);
}

// The old east-side railway apron and the station shell both cross the
// lower hall. Cut before building the walk index or static batches.
export function recessExitB(mesh,top,[lo,hi,a,b]=[-9.2,5.9,-16.8,19.35]) {
  const planes = [p=>outward(p[0],p[2])-lo, p=>hi-outward(p[0],p[2]),
    p=>south(p[0],p[2])-a, p=>b-south(p[0],p[2]), p=>top-p[1]];
  mesh.updateWorldMatrix(true,true);
  const bounds = new THREE.Box3(new THREE.Vector3(-27,-6,-24),new THREE.Vector3(-12,top,1));
  cutOpenings(THREE,mesh,[{bounds,planes}]);
}

// Basket-weave pavers and raised dots beside the photographed flights.
// Panel UVs are in metres. Keep the paving continuous across the split
// between the sloping shop walk and the lower concourse.
function pavingTexture(warning) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=warning ? '#d1ac56' : '#6d655e';
  ctx.fillRect(0,0,256,256);
  if (warning) {
    ctx.fillStyle='#efca62';
    ctx.fillRect(2,2,252,252);
    for(let i=16;i<256;i+=32) for(let j=16;j<256;j+=32) {
      for (const [offset,colour] of [[2,'#b28b42'],[0,'#ffe091']]) {
        ctx.fillStyle=colour;
        ctx.beginPath();
        ctx.arc(i+offset,j+offset,9,0,2*Math.PI);
        ctx.fill();
      }
    }
  } else {
    const shades=['#9e9489','#a69e93','#9b938d','#968c85'];
    for(let i=0;i<4;i++) for(let j=0;j<4;j++) for(let k=0;k<2;k++) {
      const horizontal=(i+j)%2===0;
      ctx.fillStyle=shades[(i*i+j+3*k)%4];
      ctx.fillRect(64*i+1+(horizontal?0:k*32),64*j+1+(horizontal?k*32:0),
        horizontal?62:30,horizontal?30:62);
    }
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.setScalar(1/(warning ? .3 : .8));
  texture.anisotropy=4;
  return texture;
}

export function buildExitB(route,station,service,{mat,rodBetween,stationNameBand,exitBPanel,pavingSlabTex}) {
  recessExitB(station,2.35);
  const hall = new THREE.Group();
  hall.name='university-exit-b';
  hall.position.set(x0,-.015,z0); // 5.30 mPD
  hall.rotation.y=-Math.atan2(s,c);
  hall.scale.setScalar(scale);
  route.add(hall);
  hall.updateMatrix();
  // The photographed service tower follows the southern shop (UNI 6).
  // Its model uses scene units. Put its front corner at the roof return
  // instead of cutting off its lower floor above the ramp.
  service.scale.setScalar(1/scale);
  service.position.set(-.25-1.75/scale,0,33.7+.35/scale);
  hall.add(service);
  const deck=route.userData.exitB=[];
  const tile=pavingSlabTex();
  tile.repeat.set(.22,.22);
  const floor=mat(0xe1ddd3,{map:tile}), stone=mat(0xb0a899);
  const brick=mat(0xffffff,{map:pavingTexture(false)}), warning=mat(0xffffff,{map:pavingTexture(true)});
  const white=mat(0xece9e1), slate=mat(0x394550), dark=mat(0x26333c), coping=mat(0x91b6c9);
  const glass=mat(0x597881,{metalness:.25,roughness:.29}), steel=mat(0xafbac0,{metalness:.45,roughness:.32});
  const yellow=mat(0xe3bc51), graphite=mat(0x535b5c), cedar=mat(0x805442);
  const lit=mat(0xfffbe7,{emissive:0xfff7db,emissiveIntensity:.82});
  const green=mat(0x74da87,{emissive:0x1ce05a,emissiveIntensity:.6}), red=mat(0xe04249);
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  function part(geo,m,x=0,y=0,z=0) {
    const o=new THREE.Mesh(geo,m);
    o.position.set(x,y,z);
    o.receiveShadow=true;
    hall.add(o);
    return o;
  }
  const cube=new THREE.BoxGeometry();
  function box(x,y,z,w,h,d,m) {
    const o=part(cube,m,x,y,z);
    o.scale.set(w,h,d);
    return o;
  }
  // Index exactly the same top faces as are rendered, including the
  // sloping faces at the two surveyed floor transitions.
  function panel(x,u,z,v,h,m,walk=true) {
    return paving([[x,z],[x,v],[u,v],[u,z]],h,m,walk);
  }
  function paving(corners,h,m,walk=true) {
    const pos=[],uv=[];
    for (const [a,b] of corners) {
      pos.push(a,typeof h==='function'?h(a,b):h,b);
      uv.push(a,b);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex([0,1,2,0,2,3]);
    g.computeVertexNormals();
    if (walk) deck.push(g.clone().applyMatrix4(hall.matrix));
    return part(g,m);
  }
  // Low round tubes have no full-height vertical edge for createWalkWalls.
  // Index the entire grip between its returns, not just the support posts.
  const barriers=[];
  function guard(x,z,u,v) {
    const pad=.21;
    barriers.push([Math.min(x,u)-pad,Math.max(x,u)+pad,Math.min(z,v)-pad,Math.max(z,v)+pad]);
  }
  route.userData.blocksExitBRail=(x,z,feet)=>{
    if (feet > (7-12)*scale || !onExitBFloor(x,z)) return false;
    const u=outward(x,z), v=south(x,z);
    return barriers.some(([a,b,c,d])=>a<u && u<b && c<v && v<d);
  };
  // Round the bends on the photographed stainless returns. Dimensions
  // are fitted to post proportions, see data/university-station.md.
  const gripRadius=.024, gripHeight=.85;
  function grip(points,name,radius=gripRadius) {
    const path=new THREE.CurvePath();
    let prev=V(...points[0]);
    for (let i=1;i<points.length-1;i++) {
      const p=V(...points[i]);
      const toward=q=>p.clone().lerp(q,Math.min(.48,.055/p.distanceTo(q)));
      const a=toward(V(...points[i-1])), b=toward(V(...points[i+1]));
      path.add(new THREE.LineCurve3(prev,a));
      path.add(new THREE.QuadraticBezierCurve3(a,p,b));
      prev=b;
    }
    path.add(new THREE.LineCurve3(prev,V(...points.at(-1))));
    const tube=new THREE.TubeGeometry(path,Math.ceil(path.getLength()/.035),radius,8,false);
    part(tube,steel).name=name;
  }
  const footplate=new THREE.CylinderGeometry(.069,.069,.015,12);
  function post(x,z,y,h) {
    hall.add(rodBetween(V(x,y,z),V(x,h,z),gripRadius,steel));
    part(footplate,steel,x,y+.009,z).name='exit-b-rail-base';
    for (const dx of [-.044,.044]) box(x+dx,y+.02,z,.016,.013,.016,slate);
  }
  function stairRail(z,first,last,bottom,top,n) {
    const short=n===2, south=n===4;
    // The nearer southern rail in the 2025 inside photo has a shorter
    // hooked return than the main entrance rail. Resolve the pitch from
    // its two mounting points, with the bend just past the last nosing.
    const lower=first+(south ? .085 : .10);
    const upper=last+(short ? .08 : south ? .265 : .275);
    const bend=last+(south ? .05 : 0);
    const a=first-(short ? .13 : .17), b=upper+(short ? .28 : south ? .30 : .285);
    // Follow the line through the nosings. The low post sits on the
    // first tread and the high post sits on the upper landing.
    const h=top+gripHeight;
    const pitch=(top-bottom)*(n-1)/n/(bend-(south ? lower : first));
    const y=h-pitch*(bend-a);
    const hook=short ? .09 : south ? .15 : .14, drop=south ? .20 : .24;
    grip([[a+hook,y-drop,z],[a,y-drop,z],[a,y,z],[bend,h,z],
      [b,h,z],[b,h-drop,z],[b-hook,h-drop,z]],'exit-b-stair-grip');
    post(lower,z,bottom+(top-bottom)/n,h-pitch*(bend-lower));
    post(upper,z,top,h);
    guard(a,z,b,z);
  }
  // Local zero is 5.30 mPD on link 150039758. Its diagonal continuation
  // gives 34 cm, but the exposed CEDD strips across the stair faces give
  // 50 and 55 cm. Keep the gate and shop levels and grade the approaches.
  const low=-.18, gate=.20, main=.32, high=.37, apron=.34;
  const sill=x=>low+(gate-low)*(-x/4);
  const blend=z=>Math.max(0,(-5.7-z)/5.16);
  const shop=z=>z< -10.86 ? gate+.055*Math.max(0,-14.64-z) : low+(gate-low)*blend(z);
  const kerb=z=>z< -10.86 ? .05+(-10.86-z)*.052/3.78
    : low+(.05-low)*blend(z);
  const north=(x,z)=>shop(z)+(kerb(z)-shop(z))*Math.min(1,Math.max(0,(x-.62)/.99));
  panel(-9.3,-4,-9.25,11.25,gate,floor);
  // Start at the southern edge of opening 2. The booth continues
  // alongside the level landing beyond the slope.
  const rampSide=1.42, foot=10.60, head=17.04, length=head-foot;
  const boothStart=11.24, boothEnd=18.08;
  panel(-4,0,0,foot,sill,floor);
  panel(0,2.25,0,foot,low,brick);
  panel(-4,-.26,foot,boothStart,sill,floor);
  const shopRows=[-16.8,-14.64,-10.86,-9.25,-9.1,-5.7,0];
  const cross=[0,.62,1.2,1.61,2];
  for(let i=1;i<shopRows.length;i++) {
    const z=shopRows[i-1], v=shopRows[i];
    if (z>=-9.25) panel(-4,0,z,v,(x,b)=>shop(b)+(gate-shop(b))*(-x/4),floor);
    else panel(-.3,0,z,v,(_,b)=>shop(b),floor);
    for(let j=1;j<cross.length;j++) panel(cross[j-1],cross[j],z,v,north,brick);
    if(z>=-9.1) panel(2,2.25,z,v,north,brick);
  }
  // A double guard turns across the end of two steps by the shops.
  // Leave a clear upper transfer past both landings.
  panel(2,edge,-16.8,-14.64,main,stone);
  panel(2.70,edge,-14.64,-9.1,main,stone);
  panel(2.25,edge,-9.1,-5.7,main,stone);
  const mid=(_,z)=>(main+kerb(z))/2;
  for(const [x,level] of [[2,mid],[2.35,()=>main]]) {
    for (const [z,v] of [[-14.64,-10.86],[-10.86,-9.1]]) {
      const y=level(0,z), h=level(0,v);
      box(x+.175,(h+y)/4-.025,(z+v)/2,.35,(h+y)/2+.05,v-z,stone)
        .rotation.x=-Math.atan2(h-y,v-z);
      panel(x,x+.35,z,v,(_,s)=>level(0,s)+.002,stone);
      panel(x,x+.035,z,v,(_,s)=>level(0,s)+.006,yellow,false);
    }
  }
  stairRail(-12.65,2,2.35,kerb(-12.65),main,2);
  box(2.05,.2,-15.72,.10,.24,2.16,stone);
  for (const [x,z] of [[2.05,-16.73],[2.05,-15.69],[2.05,-14.69],[2.67,-14.69]])
    post(x,z,main,main+gripHeight);
  const shopRail=main+gripHeight;
  grip([[2.05,shopRail,-16.73],[2.05,shopRail,-14.69],[2.67,shopRail,-14.69],
    [2.67,.79,-14.69],[2.05,.79,-14.69],[2.05,.79,-16.73]],'exit-b-shop-guard');
  guard(2.05,-16.73,2.05,-14.69);
  guard(2.05,-14.69,2.67,-14.69);
  panel(2.80,2.98,-16.78,-9.1,main+.004,graphite,false);
  for(let z=-16.73;z< -9.1;z+=.11) box(2.89,main+.008,z,.18,.007,.018,steel);
  // Tie each upper landing to the existing apron at 5.64 mPD.
  const outer=(x,z)=> {
    const landing=main+(high-main)*Math.max(0,Math.min(1,(z-3.8)/3.2));
    return landing+(apron-landing)*Math.max(0,Math.min(1,(x-3.5)/(edge-3.5)));
  };
  for (const [z,v] of [[-5.7,3.8],[3.8,7],[7,19.35]]) {
    panel(3.5,edge,z,v,outer,stone);
    panel(3.98,4.17,z,v,(x,t)=>outer(x,t)+.004,graphite,false);
  }
  for(let z=-5.6;z<19.35;z+=.135)
    box(4.075,outer(4.075,z)+.009,z,.18,.009,.021,steel);
  panel(-.26,5.88,19.35,21.5,apron,stone);

  // The 2025 mural and grip lines give about 8.5% over the inclined run.
  // Move the turn beyond the rail returns. The stair's short return
  // beside the ramp has its own upper landing.
  const ramp=(_,z)=>low+(high-low)*(z-foot)/length;

  panel(rampSide,2.25,foot,turnStart,low,brick);
  panel(rampSide,3.5,turnEnd,19.35,high,stone);
  panel(-.26,rampSide,head,19.35,high,stone);
  panel(-.26,rampSide,foot,head,ramp,stone);
  // Close the exposed side along both the slope and its level landing
  // until the last returning tread meets it. This face is below the feet.
  const cheek=new THREE.BufferGeometry();
  cheek.setAttribute('position',new THREE.Float32BufferAttribute([
    rampSide,low-.04,foot, rampSide,low,foot,
    rampSide,high,head, rampSide,low-.04,head,
    rampSide,high,turnEnd, rampSide,low-.04,turnEnd,
  ],3));
  cheek.setIndex([0,1,2,0,2,3,3,2,4,3,4,5]);
  cheek.computeVertexNormals();
  part(cheek,stone,0,0,0);
  for (let z=foot+.05;z<head-.12;z+=.15)
    panel(-.16,rampSide-.10,z,z+.024,(x,b)=>ramp(x,b)+.005,graphite,false);
  for (const side of [-1,1]) {
    const x=side<0 ? -.21 : rampSide-.05;
    const pitch=Math.atan2(high-low,length);
    box(x,(low+high)/2+.049,(foot+head)/2,.10,.10,Math.hypot(length,high-low),graphite)
      .rotation.x=-pitch;
    const h=gripHeight, k=.57, offset=x-.01*side, support=offset+.05*side;
    for(let i=0;i<=7;i++) {
      const z=foot+length*i/7, y=ramp(x,z);
      box(support,y+.44,z,.038,.70,.064,steel);
      box(support,y+.105,z,.06,.014,.09,steel);
      for(const height of [h,k]) {
        box((support+offset)/2,y+height-.06,z,.068,.018,.02,steel);
        box(offset,y+height-.03,z,.018,.06,.018,steel);
      }
    }
    // The rail loops turn back parallel to the slope on short level ends.
    grip([[offset,low+k,foot],[offset,low+k,foot-.28],[offset,low+h,foot-.28],
      [offset,low+h,foot],[offset,high+h,head],[offset,high+h,head+.28],
      [offset,high+k,head+.28],[offset,high+k,head],[offset,low+k,foot]],
      'exit-b-ramp-grip',.020);
    guard(offset,foot-.28,offset,head+.28);
  }
  panel(-.24,rampSide,foot-.20,foot,low+.004,graphite,false);
  for(let x=-.21;x<rampSide;x+=.058) box(x,low+.008,foot-.1,.018,.006,.18,steel);
  // The photographed flights face east. The last bank turns the corner
  // beside the striped ramp. The network provides endpoints, not risers.
  function stairs(z,v,n,top,turn=false) {
    const run=turn ? .315 : .35;
    const support=low-.06;
    for(let i=0;i<n;i++) {
      const x=2.25+i*run, y=low+(top-low)*(i+1)/n;
      const next=i===n-1 ? 3.5 : x+run;
      const end=turn ? v+i*turnPitch : v;
      box((x+next)/2,(y+support)/2,(z+end)/2,next-x,y-support,end-z,stone);
      panel(x,next,z,end,y+.002,stone);
      box(x+.022,y+.008,(z+end)/2,.038,.008,end-z,yellow);
      for (const dx of [.061,.093]) box(x+dx,y+.007,(z+end)/2,.017,.005,end-z,slate);
      if(turn) {
        const w=next-rampSide;
        box(rampSide+w/2,(y+support)/2,end+turnPitch/2,w,y-support,turnPitch,stone);
        panel(rampSide,next,end,end+turnPitch,y+.002,stone);
        box(rampSide+w/2,y+.008,end+.02,w,.008,.038,yellow);
        for (const dz of [.061,.093]) box(rampSide+w/2,y+.007,end+dz,w,.005,.017,slate);
      }
    }
    const positions=turn ? [9.55,13.10,16.05] : [1.75];
    for (const s of positions) stairRail(s,2.25,2.25+(n-1)*run,low,top,n);
  }
  stairs(-5.7,3.8,3,main);
  stairs(7,turnStart,4,high,true);
  const plants=[0x4b753d,0x6a913d,0x395e35].map(k=>mat(k));
  const leaves=new THREE.IcosahedronGeometry(.34,1);
  for (const [a,b] of [[-9.1,-5.7],[3.8,7]]) {
    box(2.84,.37,(a+b)/2,1.18,1.26,b-a,coping);
    box(2.84,1,(a+b)/2,1.22,.06,b-a+.03,coping);
    for(let i=0;i<11;i++) {
      part(leaves,plants[i%3],2.83+.17*Math.cos(3*i),1.24+.05*Math.sin(i),a+.23+i*(b-a-.46)/10).scale.y=1.28;
    }
  }
  // Two rows of tactile tiles and guidance lines following the sill.
  panel(1,1.6,-5.7,foot-.70,low+.006,warning,false);
  for(const z of [0,6.22]) {
    panel(-5.06,-4,z,z+.24,gate+.006,graphite,false);
    panel(-4,0,z,z+.24,x=>sill(x)+.006,graphite,false);
    panel(0,1,z,z+.24,low+.006,graphite,false);
  }

  // LandsD indoor map. Opening 2 spans 16.24 m. The entry, two exit
  // banks and wide lane are centred on openings 36 and 69–71.
  box(-9.14,2,4.45,.22,4.3,27.7,slate);
  box(-5.07,2,-9.21,8.4,4.35,.2,white);
  box(-7.57,2,11.2,3.2,4.35,.18,white);
  box(-2.18,2,-5.8,.48,4.3,.4,white);
  box(-.84,2,11.25,.82,4.3,.3,white);
  for(let i=0;i<7;i++) {
    box(-8.997,1.75,-7.33+2.61*i,.08,2.22,2.41,i%3===1?coping:glass);
    box(-8.935,2.69,-7.33+2.61*i,.08,.14,2.41,lit);
  }
  box(-5.06,2.14,-6.5,.18,3.96,5.15,glass);
  box(-5.06,2.14,8.92,.18,3.96,4.02,glass);
  const readers=[-3.95,-3.08,-2.21,-1.38,-.43,.55,1.61,2.7,3.79,4.9,5.57,6.91];
  for(const z of readers) {
    const entry=z>=-1.38 && z<=.55 || z===5.57;
    box(-5.05,gate+.52,z,1.53,1.04,.24,steel);
    box(-5.05,gate+1.05,z,1.56,.07,.26,dark);
    box(-4.39,gate+1.1,z,.18,.035,.17,yellow);
    box(-4.269,gate+.82,z,.05,.18,.18,dark);
    box(-4.235,gate+.82,z,.024,.061,.09,entry?green:red);
  }
  box(-5.05,3.2,1.44,.18,.34,11.1,dark);
  for(const z of [-2.6,.12,3.3,6.22]) {
    box(-4.94,3.2,z,.06,.13,.25,z< -1 || z>2&&z<5?red:green);
    box(-5.05,3.73,z,.05,.76,.05,steel);
  }
  // The customer service booth sits beside the southern ramp.
  box(-3.22,1.98,14.66,5.81,4.40,6.84,white);
  box(-3.52,1.81,11.16,4.76,1.63,.13,glass);
  for (const x of [-5.45,-4.51,-2.84,-1.93]) box(x,1.81,11.08,.035,1.61,.04,steel);
  box(-3.52,2.77,11.15,4.84,.32,.14,yellow);
  box(-3.52,1.04,11.07,4.84,.13,.41,steel);
  box(-3.52,.63,11.1,4.84,.32,.21,lit);
  // Eight glazed bays beside the ramp in the April 2025 exterior.
  const bay=(boothEnd-boothStart)/8;
  box(-.305,1.39,(boothStart+boothEnd)/2,.079,3.19,boothEnd-boothStart,slate);
  for(let i=0;i<8;i++) {
    for(let j=0;j<3;j++)
      box(-.262,.34+j*1.06,boothStart+(i+.5)*bay,.015,1.04,bay-.018,i===0 ? glass : coping);
  }
  const sign=exitBPanel();
  sign.rotation.y=Math.PI;
  sign.position.set(-.89,1.97,11.04);
  hall.add(sign);
  // LandsD corridor 49 emerges between UNI 4 and UNI 5 (opening 7).
  // Keep the turning space level with the underpass, then grade the
  // apron to meet the two shop steps. The floor joins the cut at u=.17.
  const portal=-32.61;
  panel(.08,edge,-42.8,-16.8,main,floor);
  // The southbound transfer crosses u=4.35 before the street-side
  // pavement starts. Carry the level walk past that join, then taper
  // onto the base apron instead of leaving a 32 cm drop beside UNI 1.
  panel(edge,5.25,-42.8,-4.35,main,floor);
  panel(5.25,8.55,-42.8,-5.2,u=>main-(main-.02)*(u-5.25)/3.30,floor);
  panel(2.80,2.98,-42.8,-16.8,main+.004,graphite,false);
  // The flat roof continues over the public passage, under the east
  // platform. A small recess in the shop line is all that is visible.
  box(-11,3.56,-24.95,22.4,.18,35.7,white).name='exit-b-shop-roof';
  box(-11,1.60,-42.72,22.4,3.84,.16,stone);
  box(-12.30,1.60,-7.18,20.0,3.84,.16,stone);
  box(-2.93,1.61,-8.19,5.55,3.78,2.14,white);
  box(-2.18,1.96,-6.48,.30,4.41,1.38,white);
  box(-2.93,3.88,-8.10,5.54,.47,2.00,white);
  for (let i=0;i<12;i++) box(-.12,.69+i*.128,-8.11,.07,.05,1.74,steel);
  // Glazed, individually framed units. The north one is set further
  // back behind the short return of the passage.
  const bays=[[-42.64,-34.35],[-30.77,-26.07],[-26.07,-21.59],
    [-21.59,-17.03],[-17.03,-12.36],[-12.36,-9.23]];
  for(const [i,[a,b]] of bays.entries()) {
    // UNI 1 and 9 meet the narrow sloping walk. Recess both the
    // piers and glazing to keep the descent beside the handrail clear.
    const w=b-a, z=(a+b)/2, recess=a>=-17.03 ? .34 : 0;
    const x=i===0 ? -2.82 : i===1 ? .09 : -.13-recess;
    box(x-2.58,1.62,z,5.03,3.78,w,stone);
    box(x,1.56,z,.135,2.7,w-.18,dark);
    const count=Math.round(w/1.2);
    for(let j=0;j<count;j++) {
      const v=a+.12+(w-.24)*(j+.5)/count;
      box(x+.07,1.51,v,.024,2.30,(w-.24)/count-.04,glass);
      box(x+.07,2.75,v,.024,.14,(w-.24)/count-.04,slate);
    }
    box(x+.096,2.37,z,.04,.065,w-.19,steel);
    box(x+.096,.42,z,.04,.16,w-.19,slate);
    if (i>0) for(const v of [a+.09,b-.09]) box(.01-recess,1.66,v,.32,3.33,.18,white);
    box(.035-recess/2,2.99,z,.31+recess,.33,w-.35,stone);
    box(.21,2.82,z,.15,.06,w-.36,lit);
    box(.11,3.51,z,.23,.75,w-.015,white);
    box(.19,3.90,z,.13,.06,w,steel);
    for(let j=0;j<3;j++) box(.09,4.03+j*.16,z,.027,.024,w,steel);
    for(let j=0;j<4;j++) box(.09,4.16,a+w*j/4,.034,.53,.034,steel);
  }
  // Opening 49 turns north inside opening 7. The wall beyond the turn
  // belongs to UNI 5. Place the window at the back of the ramp, with a
  // level landing at its far end (Indoor Map units 50 and 51).
  const rampStart=-34.353, rampEnd=rampStart-4.434, landingEnd=rampEnd-1.894;
  const rise=.37; // April 2025 kerb and three rails. IMDF records a single storey level.
  const rampY=(_,v)=>main+rise*Math.min(1,Math.max(0,(rampStart-v)/(rampStart-rampEnd)));
  // Meet the skewed north edge of the 3 m wide 3361–3362 passage.
  // A rectangular patch here overlapped its grey floor at the turn.
  const aisleEdge=x=>-34.1055-.05233*(x-.092);
  paving([[-2.74,rampStart],[-2.74,aisleEdge(-2.74)],[.08,aisleEdge(.08)],[.08,rampStart]],main,floor);
  // The cross joints are visible on the incline. Give the ramp its
  // own warm paving and stop the joints before the level turning area.
  const rampTile=mat(0xafa297);
  panel(-2.74,.08,rampEnd,rampStart,rampY,rampTile).name='exit-b-restaurant-ramp';
  panel(-2.74,.08,landingEnd,rampEnd,main+rise,rampTile);
  for(let i=0;i<10;i++) {
    const v=rampStart-1.21-i*.28;
    panel(-2.64,-.16,v-.006,v+.006,(x,z)=>rampY(x,z)+.003,graphite,false)
      .name='exit-b-ramp-joint';
  }
  box(-1.28,1.61,-41.66,2.9,3.78,1.98,white);
  box(-1.72,1.82,landingEnd,1.74,2.28,.12,glass);
  box(-1.72,1.82,landingEnd+.068,.045,2.28,.04,steel);
  // Both slabs have an exposed kerb along the street. Close the
  // triangular face below the ramp so the ground cannot show through.
  const run=rampStart-rampEnd;
  const grade=Math.atan(rise/run);
  box(.018,main+rise/2-.205,(rampStart+rampEnd)/2,.124,.41,Math.hypot(run,rise),stone)
    .rotation.x=grade;
  box(.018,main+rise/2,(rampEnd+landingEnd)/2,.124,rise,rampEnd-landingEnd,stone);
  // The dark upstand continues under the front posts and levels off
  // with the landing. Its street face is just inside the tiled jamb.
  box(-.016,main+rise/2+.042,(rampStart+rampEnd)/2,.29,.115,Math.hypot(run,rise),graphite)
    .rotation.x=grade;
  box(-.016,main+rise+.042,(rampEnd+landingEnd)/2,.29,.115,rampEnd-landingEnd,graphite);
  // The front rail has three horizontal tubes. Only the outermost
  // posts stand on the upstand. The freestanding inner grip returns
  // downward just past the slope, leaving a turn across the landing.
  const frontRail=0, rearRail=-1.56;
  for (const h of [.28,.49,.71]) {
    grip([[frontRail,rampY(frontRail,-35)+h,-35],[frontRail,main+rise+h,rampEnd],
      [frontRail,main+rise+h,landingEnd+.06]],'exit-b-restaurant-outer',.019);
  }
  for (const z of [-35.36,-36.94,-38.52,-40.22]) {
    const y=rampY(frontRail,z);
    post(frontRail,z,y+.10,y+.71);
  }
  guard(frontRail,-35,frontRail,landingEnd);
  const gripTop=main+rise+.73, tip=rampEnd-.23;
  grip([[rearRail,main+.73,-33.76],[rearRail,main+.73,rampStart],
    [rearRail,gripTop,rampEnd],[rearRail,gripTop,tip],[rearRail,gripTop-.20,tip]],
    'exit-b-restaurant-inner');
  for(const z of [-34.79,-36.74,rampEnd]) {
    const y=rampY(rearRail,z);
    post(rearRail,z,y,y+.73);
  }
  guard(rearRail,-33.76,rearRail,tip);
  // White tiled jambs, with a broad return to the right of the opening.
  // Keep the northern pier shallow so pedestrians can turn behind it.
  for(const [a,b] of [[-35.04,-34.13],[-31.09,-30.77]]) {
    const z=(a+b)/2;
    box(-.055,1.74,z,.45,3.32,b-a,white);
    // Five courses on the restaurant side. The last bakery course
    // meets the low lip beside the light channel.
    const restaurant=z<portal, pitch=restaurant ? .5 : .45;
    const count=restaurant ? 5 : 4;
    for(let j=1;j<=count;j++) box(.173,main+j*pitch,z,.012,.009,b-a,stone);
    if (restaurant) box(.174,main+1.25,z,.012,2.50,.012,stone);
  }
  // Vent and small wayfinding case on the restaurant pier.
  for(let i=0;i<10;i++) box(.19,2.64+i*.058,-34.24,.045,.033,.18,steel);
  box(.20,1.56,-34.62,.06,1.08,.57,steel);
  box(.234,1.52,-34.62,.012,.94,.51,white);
  box(.234,2.03,-34.62,.012,.12,.54,slate);
  for(let j=0;j<6;j++) box(.244,1.20+j*.116,-34.62,.011,.02,.39,steel);
  // Back-projecting the two feet of the inner pier places its front
  // about 1.73 m inside the opening. Keep the mapped turn to its right.
  const pier=mat(0x7a828b);
  box(-1.77,main+1.03,-33.59,.42,2.08,.42,pier).name='exit-b-inner-pier';
  box(-1.55,main+1.52,-33.59,.026,.17,.13,white);
  box(-1.532,main+1.52,-33.59,.014,.075,.085,slate);
  box(-1.46,1.59,-30.93,2.48,2.58,.32,white);
  box(-1.13,1.71,-31.105,1.78,1.24,.04,slate);
  box(-1.13,1.71,-31.13,1.70,1.16,.02,glass);
  // Tile the slight skew between the tunnel axis and the threshold.
  panel(.05,.27,-34.13,-31.09,main+.004,stone,false);
  panel(-1.55,-.25,-33.81,-33.21,main+.008,warning,false);
  // Flush access covers below the left return and opposite the pier.
  // Span the junction between the grey aisle and the apron.
  const cover=mat(0x84837e);
  for (const v of [-31.38,-31.59,-31.80,-32.01]) {
    panel(-.49,.47,v-.103,v+.103,main+.008,graphite,false);
    panel(-.47,.45,v-.092,v+.092,main+.011,cover,false);
    for(const u of [-.28,.26]) panel(u,u+.07,v-.012,v+.012,main+.014,dark,false);
  }
  panel(-.44,.02,-32.60,-32.21,main+.008,graphite,false);
  panel(-.42,0,-32.58,-32.23,main+.011,cover,false);
  for(const h of [.40,.86]) {
    grip([[-2.62,main+h,-31.03],[-2.62,main+h,-31.39],
      [.09,main+h,-31.39],[.09,main+h,-31.03]],'exit-b-portal-grip');
  }
  for(const x of [-2.50,-1.32,-.12]) post(x,-31.39,main,main+.86);
  guard(-2.62,-31.39,.09,-31.39);

  // Opening 7 scales the white lip to about 2.05 m. The light track
  // sits inside a recess, with a narrow box below it and a separate
  // dome on the right. See the April 2025 aisle photo and portal fit.
  const lintel=main+2.05, track=-32.42, mount=lintel+.09;
  box(-1.28,(mount+3.48)/2,portal,2.90,3.48-mount,3.48,white).name='exit-b-portal-soffit';
  for(const [a,b] of [[portal-1.74,track-.17],[track+.17,portal+1.74]]) {
    box(-1.28,lintel+.045,(a+b)/2,2.90,.09,b-a,white).name='exit-b-portal-soffit';
    box(-1.08,lintel-.015,(a+b)/2,.085,.031,b-a,slate);
  }
  // Close the slot at the front of the fascia. The white panels and
  // thin transverse joints continue up to either side of the channel.
  box(.148,lintel+.045,track,.044,.09,.34,white).name='exit-b-portal-soffit';
  for (const [v,end] of [[portal-1.74,track-.17],[track+.17,portal+1.74]]) {
    for (const u of [-.17,-.56,-1.52,-1.95,-2.38])
      box(u,lintel-.002,(v+end)/2,.012,.005,end-v,stone);
  }
  box(.11,3.68,portal,.23,.46,3.48,white);
  const signZ=-32.48;
  box(.20,main+2.50,signZ,.12,.45,2.16,slate);
  const panelSign=part(new THREE.PlaneGeometry(2.02,.31),
    new THREE.MeshBasicMaterial({map:passageSign()}),.264,main+2.46,signZ);
  panelSign.rotation.y=Math.PI/2;
  for (const h of [2.28,2.67]) box(.26,main+h,signZ,.12,h>2.5 ? .10 : .027,2.10,steel);
  for (const v of [signZ-1.04,signZ+1.04]) box(.26,main+2.50,v,.12,.45,.06,slate);
  box(-1.31,mount-.006,track,2.84,.014,.34,dark);
  for (const z of [track-.16,track+.16]) box(-1.30,lintel+.036,z,2.84,.096,.023,slate);
  // The box is silhouetted against the recessed lamps. Only the thin
  // face descends below the white ceiling. Keep the foreground clear.
  for (const [a,b] of [[-1.31,-1.01],[-2.44,-1.45]])
    box((a+b)/2,lintel+.055,-32.345,b-a,.05,.11,lit).name='exit-b-portal-light';
  box(-.91,lintel+.025,-32.44,.06,.13,.12,graphite).name='exit-b-portal-fitting';
  const collar=new THREE.CylinderGeometry(.105,.09,.034,20);
  part(collar,slate,-.80,lintel-.017,-32.98);
  const dome=new THREE.SphereGeometry(.076,20,8,0,2*Math.PI,Math.PI/2,Math.PI/2);
  const smoked=mat(0x1f2b33,{metalness:.34,roughness:.16});
  part(dome,smoked,-.80,lintel-.034,-32.98).name='exit-b-portal-dome';
  // Continue the shop soffit to the recessed glazing over the ramp.
  // The high transoms behind the ramp stay level above its rising kerb.
  box(-1.28,3.35,-38.51,2.90,.32,8.31,white);
  box(-2.66,.63,-37.49,.14,.66,6.27,slate);
  for(let j=0;j<5;j++) {
    const v=-36.05-j*.86;
    box(-1.28,3.18,v,.25,.025,.25,slate);
    box(-1.28,3.166,v,.18,.016,.18,lit);
  }
  for(let j=0;j<6;j++) {
    const v=-34.88-j*1.045;
    box(-2.70,2.86,v,.065,.60,1.045,white);
    box(-2.66,2.86,v,.035,.48,.93,glass);
    box(-2.65,2.56,v,.05,.055,1.045,steel);
    box(-2.65,1.74,v+.52,.05,1.64,.042,steel);
  }
  // Join the fascia and the security fence over the portal to the
  // neighbouring shop bays, leaving the pavement in front uncovered.
  box(.08,3.86,portal,.22,.10,3.65,white);
  for(let j=0;j<3;j++) box(.09,4.03+j*.16,portal,.027,.024,3.64,steel);
  for(const z of [-34.25,-32.52,-30.86]) box(.09,4.16,z,.034,.53,.034,steel);
  // The ramps and gate piers meet the low roof without a canopy
  // continuing north over the shops.
  box(-2.2,3.61,2.46,.2,1.08,16.25,white);
  const name=stationNameBand(9);
  name.rotation.y=Math.PI/2;
  name.position.set(-2.04,3.6,2.46);
  hall.add(name);
  // The soffit ends at the name band. The sloping roof above follows
  // the CEDD plane (12.58 + .088u mPD), with its lip at u=.2.
  box(-5.68,4.22,2.47,6.94,.2,16.30,white);
  box(-5.58,4.22,14.50,8.02,.2,7.76,white);
  const eave=x=>7.28+.088*x;
  const roofSlope=Math.atan(.088);
  const rear=-13.3, front=.2, midRoof=(front+rear)/2;
  const roof=box(midRoof,eave(midRoof)-.094,5.64,(front-rear)/Math.cos(roofSlope),.19,25.48,white);
  roof.rotation.z=roofSlope;
  roof.name='exit-b-metal-roof';
  box(.17,eave(front)-.15,5.64,.10,.31,25.5,steel);
  // Close the wedge under the pitched roof at each return. A level
  // box left a strip of daylight above the louvres from the forecourt.
  function backing(a,b,start,end,base) {
    const g=new THREE.BoxGeometry(b-a,1,end-start);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i)+(a+b)/2;
      p.setXYZ(i,x,p.getY(i)>0 ? eave(x)-.18 : base,p.getZ(i)+(start+end)/2);
    }
    g.computeVertexNormals();
    part(g,slate);
  }
  backing(rear,-2.24,-7.07,18.38,3.91);
  // Tree crowns visible behind the restaurant and the south roof.
  // The aerial and 7NE22C place the high returns on the two flanks,
  // leaving the roof directly above the walking passage clear.
  const canopy=new THREE.IcosahedronGeometry(1,1);
  for(const [x,z,r,top] of [[-16.9,10,4,19.1],[-17.7,17,4.4,20.3],
    [-17.2,24,4.2,18.7],[-6.2,-41.6,4.7,18.5],[-13.9,-41.7,4.5,17.6],
    [-19,-42.8,4.1,19.4]]) {
    const y=top-5.30-r*.70;
    // Root the north trees beyond the back of UNI 5.
    hall.add(rodBetween(V(x,-.35,z<0 ? -44 : z),V(x,y,z),.21,cedar));
    for(let j=0;j<6;j++) {
      const a=j*2.4, offset=j ? .50*r : 0;
      part(canopy,plants[j%3],x+offset*Math.cos(a),y-(j%3)*.54,z+offset*Math.sin(a))
        .scale.set(.69*r,.70*r,.72*r);
    }
  }
  // Behind the glass the louvres continue over UNI 6, as far as
  // the tower. This narrow return stays inside the shop line.
  const wing=box(-2.16,eave(-2.16)-.094,26.04,4.72/Math.cos(roofSlope),.19,15.32,white);
  wing.rotation.z=roofSlope;
  backing(-4.47,-.19,18.38,33.70,3.47);
  box(-2.33,1.84,27.22,4.28,3.76,13.12,white);
  box(-.17,1.74,25.36,.12,2.84,9.26,glass);
  for(let i=0;i<=8;i++) box(-.08,1.74,20.74+i*1.15,.08,2.90,.08,steel);
  for(let i=0;i<17;i++) box(-.16,4.38+i*.155,26.04,.10,.06,15.32,steel);
  for (let i=0;i<16;i++) box(-2.20,4.45+i*.157,5.64,.10,.063,25.4,steel);
  for (const x of [-12,-9,-6,-3,-1]) box(x,eave(x)-.23,5.64,.13,.16,25.36,steel);

  // Three suspended bays. The round leading tube and the lower tie pins
  // project beyond the pane edge. See tools/measure_exit_b_awning.py.
  // The LandsD mesh projects 2.60 m from the façade. The glass
  // corners stand above the tube and slightly beyond the end trusses.
  const back=-2.22, lip=2.60, beam=3.06, first=-6.05, last=20.20;
  const centre=(first+last)/2, extent=last-first+.66;
  const slope=.136, pitch=Math.atan(slope), paneLength=(lip-back)/Math.cos(pitch);
  const tubeY=sill(back)+5.14;
  const webY=x=>tubeY+slope*(x-beam);
  // Four end views and the front profile place the top of the rim
  // about .42 m above the tube. Keep its measured plan projection.
  const awning=x=>tubeY+.37+slope*(x-lip);
  const glazing=mat(0x99d4d2,{transparent:true,opacity:.34,depthWrite:false,roughness:.23});
  function pane(a,b,start,end) {
    const x=(a+b)/2;
    const panel=box(x,awning(x),(start+end)/2,(b-a)/Math.cos(pitch),.035,end-start,glazing);
    panel.rotation.z=pitch;
    panel.name='exit-b-glass-awning';
  }
  // Leave a short relief in the leading edge at the four inclined
  // rods. The photographs do not resolve the exact cut-out profile.
  const northEnd=centre-extent/2, southEnd=centre+extent/2;
  pane(back,lip-.12,northEnd,southEnd);
  const bayLength=(last-first)/3;
  for(let i=0;i<=4;i++) {
    const a=i===0 ? northEnd : first+(i-1)*bayLength+.06;
    const b=i===4 ? southEnd : first+i*bayLength-.06;
    pane(lip-.12,lip,a,b);
    box(lip,awning(lip)+.008,(a+b)/2,.034,.081,b-a,white).name='exit-b-glass-rim';
  }
  const tube=rodBetween(V(beam,tubeY,first-.09),V(beam,tubeY,last+.09),.076,steel);
  tube.name='exit-b-awning-tube';
  hall.add(tube);
  // Matched clip centres in the two opposing photos. The glass extends
  // past the outer purlin and stops well short of the round tube.
  const purlins=[-1.64,-.33,1.01,2.33];
  for (const x of purlins)
    box(x,awning(x)-.085,centre,.081,.15,extent,steel).name='exit-b-purlin';
  for (const z of [northEnd,southEnd])
    box((back+lip)/2,awning((back+lip)/2),z,paneLength,.077,.035,white).rotation.z=pitch;

  // Perforated steel webs and continuous lower flanges beneath the glass.
  const span=(beam-back)/Math.cos(pitch);
  const web=new THREE.Shape();
  web.moveTo(0,-.11);
  web.lineTo(span,-.11);
  web.lineTo(span,.11);
  web.lineTo(0,.11);
  web.closePath();
  for(let j=0;j<8;j++) {
    const hole=new THREE.Path();
    hole.absarc(.37+j*.65,0,.052,0,2*Math.PI,true);
    web.holes.push(hole);
  }
  const truss=new THREE.ExtrudeGeometry(web,{depth:.04,bevelEnabled:false,curveSegments:5});
  const pendant=new THREE.CylinderGeometry(.095,.095,.36,12);
  for(let i=0;i<=18;i++) {
    const z=first+i*(last-first)/18;
    for(const x of purlins)
      box(x,awning(x)-.025,z,.13,.045,i%2 ? .07 : .14,slate);
    if (i%2) {
      // Six lamps on the inner rail and three farther out at the south end.
      const x=i<12 ? purlins[1] : purlins[2];
      const bottom=sill(back)+(i<12 ? 4.46 : 4.59);
      const hanger=awning(x)-.14-(bottom+.35);
      box(x,bottom+.35+hanger/2,z,.046,hanger,.046,steel);
      part(pendant,lit,x,bottom+.18,z).name='exit-b-pendant';
    } else if (i>0 && i<18) {
      const end=i%6 ? lip : lip-.12;
      const x=(back+end)/2;
      box(x,awning(x),z,(end-back)/Math.cos(pitch),.038,.014,graphite).rotation.z=pitch;
    }
    if (i%6) continue;
    part(truss,white,back,webY(back),z-.02).rotation.z=pitch;
    const mid=(back+beam)/2;
    box(mid,webY(mid)-.11,z,span,.025,.13,white).rotation.z=pitch;
    box(mid,webY(mid)+.11,z,span,.025,.13,white).rotation.z=pitch;
    for (const x of purlins)
      box(x,webY(x)+.195,z,.14,.17,.12,steel);
    box(-1.04,eave(-1.04)-.35,z,2.65,.34,.16,steel).rotation.z=roofSlope;
    hall.add(rodBetween(V(.09,eave(.09)-.42,z),V(2.97,tubeY+.22,z),.042,steel));
    box(.09,eave(.09)-.32,z,.18,.50,.15,steel);
    box(2.97,tubeY+.12,z,.18,.29,.15,steel).name='exit-b-awning-clevis';
    hall.add(rodBetween(V(2.97,tubeY+.22,z-.11),V(2.97,tubeY+.22,z+.11),.047,slate));
    box(beam,tubeY,z,.17,.17,.16,white);
  }
  box(-.42,1.97,19.67,.28,4.3,3.24,coping);
  box(-3.4,3.97,19,6.18,.72,2.83,white);
  for(let z=-7;z<11;z+=.3) box(-5.63,4.075,z,6.72,.11,.18,cedar);
  for(const z of [-4,-1,2,5,8,10.2]) box(-5.66,4.01,z,5.6,.06,.22,lit);
}
