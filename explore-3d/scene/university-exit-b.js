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
  if (x < -27 || x > -12 || z < -24 || z > 1) return false;
  const u=outward(x,z), v=south(x,z);
  return u>=-9 && u<=edge && v>=-16 && v<=19;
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
    const pos=[],uv=[];
    for (const [a,b] of [[x,z],[x,v],[u,v],[u,z]]) {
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
    const x=i===0 ? -.86 : -.13-recess;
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
    if (i===0) {
      panel(-.78,.08,a,b,main,floor);
      // Return rail at the recessed northern window.
      for(const h of [.59,.91,1.18]) box(-.40,h,z,.046,.046,w-.42,steel);
      for(let j=0;j<=5;j++) box(-.40,.76,a+.21+(w-.42)*j/5,.05,.9,.05,steel);
    }
    for(const v of [a+.09,b-.09]) box(.01-recess,1.66,v,.32,3.33,.18,white);
    box(.035-recess/2,2.99,z,.31+recess,.33,w-.35,stone);
    box(.21,2.82,z,.15,.06,w-.36,lit);
    box(.11,3.51,z,.23,.75,w-.015,white);
    box(.19,3.90,z,.13,.06,w,steel);
    for(let j=0;j<3;j++) box(.09,4.03+j*.16,z,.027,.024,w,steel);
    for(let j=0;j<4;j++) box(.09,4.16,a+w*j/4,.034,.53,.034,steel);
  }
  // Flush tiled cheeks and a low white lintel. The directional panel
  // and handrails inside the aisle follow the same axis as the floor.
  for(const side of [-1,1]) {
    box(-.52,1.74,portal+side*1.68,1.34,3.32,.32,white);
    box(.155,1.74,portal+side*1.68,.025,3.32,.024,steel);
  }
  box(-.30,3.32,portal,1.08,1.18,3.66,white);
  box(.25,3.15,portal,.12,.58,2.58,slate);
  const panelSign=part(new THREE.PlaneGeometry(2.54,.41),
    new THREE.MeshBasicMaterial({map:passageSign()}),.314,3.15,portal);
  panelSign.rotation.y=Math.PI/2;
  box(.32,2.84,portal,.12,.042,2.61,steel);
  box(-.22,2.72,portal,.16,.035,1.32,lit);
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
  box(-7.77,5.01,5.64,11.06,2.20,25.42,slate);
  // Behind the glass the louvres continue over UNI 6, as far as
  // the tower. This narrow return stays inside the shop line.
  const wing=box(-2.16,eave(-2.16)-.094,26.04,4.72/Math.cos(roofSlope),.19,15.32,white);
  wing.rotation.z=roofSlope;
  box(-2.33,5.13,26.04,4.28,3.32,15.32,slate);
  box(-2.33,1.84,27.22,4.28,3.76,13.12,white);
  box(-.17,1.74,25.36,.12,2.84,9.26,glass);
  for(let i=0;i<=8;i++) box(-.08,1.74,20.74+i*1.15,.08,2.90,.08,steel);
  for(let i=0;i<12;i++) box(-.16,4.38+i*.155,26.04,.10,.06,15.32,steel);
  for (let i=0;i<10;i++) box(-2.20,4.45+i*.157,5.64,.10,.063,25.4,steel);
  for (const x of [-12,-9,-6,-3,-1]) box(x,eave(x)-.23,5.64,.13,.16,25.36,steel);

  // Three bays suspended over the gates and mural in the April 2025
  // photographs. No footings, opaque panels or ribs on the open apron.
  const back=-2.22, lip=2.85, first=-5.85, last=18.30;
  const pitch=Math.atan(.15), paneLength=(lip-back)/Math.cos(pitch);
  const awning=x=>4.28+.15*(x-back);
  const glazing=mat(0x99d4d2,{transparent:true,opacity:.34,depthWrite:false,roughness:.23});
  const pane=box((back+lip)/2,awning((back+lip)/2),(first+last)/2,paneLength,.035,last-first,glazing);
  pane.rotation.z=pitch;
  pane.name='exit-b-glass-awning';
  for (const x of [back,-.84,.51,1.86,lip])
    box(x,awning(x)-.06,(first+last)/2,.081,.10,last-first,steel);
  for(let i=0;i<=18;i++) {
    const z=first+i*(last-first)/18, truss=i%6===0;
    box((back+lip)/2,awning((back+lip)/2)-.13,z,paneLength,truss ? .20 : .064,truss ? .13 : .048,white)
      .rotation.z=pitch;
    if(!truss) continue;
    box(-1.04,eave(-1.04)-.35,z,2.65,.34,.16,steel).rotation.z=roofSlope;
    hall.add(rodBetween(V(.09,eave(.09)-.42,z),V(lip-.14,awning(lip)-.09,z),.042,steel));
    for(const x of [-.12,lip-.13]) box(x,awning(x)+.012,z,.19,.14,.16,slate);
    for (let j=0;j<6;j++) {
      const x=back+.38+j*.76;
      box(x,awning(x)-.138,z,.09,.09,.135,dark);
    }
  }
  box(-.42,1.97,19.67,.28,4.3,3.24,coping);
  box(-3.4,3.97,19,6.18,.72,2.83,white);
  for(let z=-7;z<11;z+=.3) box(-5.63,4.075,z,6.72,.11,.18,cedar);
  for(const z of [-4,-1,2,5,8,10.2]) {
    box(-5.66,4.01,z,5.6,.06,.22,lit);
    box(.32,4.21,z,.046,.68,.046,steel);
    part(new THREE.CylinderGeometry(.095,.095,.26,10),lit,.32,3.84,z);
  }
}
