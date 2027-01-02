import * as THREE from 'three';
import { cutOpenings } from '../passage-openings.js';

// LandsD 150039765 junction, in metres along the outward axis of 150008809
// and south along the frontage. The original walkthrough uses scene units.
const x0 = -18.0772, z0 = -11.8463, c = .97133047, s = .23773331, scale = .55;
const outward = (x,z) => ((x-x0)*c + (z-z0)*s)/scale;
const south = (x,z) => ((z-z0)*c - (x-x0)*s)/scale;
const edge = 4.35;
export const exitBEdge = z => x0 + (edge*scale - (z-z0)*s)/c;

export function onExitBFloor(x,z) {
  if (x < -27 || x > -12 || z < -24 || z > 1) return false;
  const u=outward(x,z), v=south(x,z);
  return u>=-9 && u<=edge && v>=-16 && v<=19;
}

// The old east-side railway apron and the station shell both cross the
// lower hall. Cut before building the walk index or static batches.
export function recessExitB(mesh,top) {
  const lo=-9.2, hi=5.9, a=-16.8, b=19.35;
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
  texture.repeat.setScalar(1/(warning ? .4 : .8));
  texture.anisotropy=4;
  return texture;
}

export function buildExitB(route,station,{mat,rodBetween,stationNameBand,exitBPanel,pavingSlabTex}) {
  recessExitB(station,2.35);
  // Recess the service return behind the ramp landing. The old blue
  // facade projected across the turn to the covered walk.
  const bounds=new THREE.Box3(new THREE.Vector3(-21,-1,-4),new THREE.Vector3(-14,2.36,2));
  cutOpenings(THREE,station,[{bounds,planes:[p=>p[0]+19.72,p=>-14-p[0],
    p=>p[2]+4,p=>2-p[2],p=>2.35-p[1]]}]);
  const hall = new THREE.Group();
  hall.name='university-exit-b';
  hall.position.set(x0,-.015,z0); // 5.30 mPD
  hall.rotation.y=-Math.atan2(s,c);
  hall.scale.setScalar(scale);
  route.add(hall);
  hall.updateMatrix();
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
  const gripRadius=.025, gripHeight=.90;
  function grip(points,name) {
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
    const tube=new THREE.TubeGeometry(path,Math.ceil(path.getLength()/.035),gripRadius,8,false);
    part(tube,steel).name=name;
  }
  const footplate=new THREE.CylinderGeometry(.069,.069,.015,12);
  function post(x,z,y,h) {
    hall.add(rodBetween(V(x,y,z),V(x,h,z),gripRadius,steel));
    part(footplate,steel,x,y+.009,z);
    for (const dx of [-.044,.044]) box(x+dx,y+.02,z,.016,.013,.016,slate);
  }
  function stairRail(z,first,last,bottom,top,n) {
    const short=n===2;
    const a=first-(short ? .13 : .17), b=last+(short ? .36 : .56);
    const y=bottom+gripHeight, h=top+gripHeight;
    const hook=short ? .09 : .14;
    grip([[a+hook,y-.25,z],[a,y-.25,z],[a,y,z],[last,h,z],
      [b,h,z],[b,h-.25,z],[b-hook,h-.25,z]],'exit-b-stair-grip');
    const lower=first+.10;
    post(lower,z,bottom+(top-bottom)/n,y+(h-y)*(lower-a)/(last-a));
    post(last+(short ? .08 : .275),z,top,h);
    guard(a,z,b,z);
  }
  // 150039758 runs at 5.30 mPD. The indoor network gives a nominal
  // 5.50 at the gates. Allow 5 mm above the original plaza foundation.
  const low=.005, gate=.20, high=.34;
  const sill=x=>low+(gate-low)*(-x/1.76);
  // The shop threshold is higher than the strip by the steps. Keep the
  // two independent controls at the door (150039999) and kerb (150008728).
  const shop=z=>z< -10.86 ? gate+.055*Math.max(0,-14.64-z) : low+(gate-low)*(-z/10.86);
  const kerb=z=>z< -10.86 ? .05+(-10.86-z)*.052/3.78 : low+(.05-low)*(-z/10.86);
  const north=(x,z)=>shop(z)+(kerb(z)-shop(z))*Math.min(1,Math.max(0,(x-.62)/.99));
  const upper=(_,z)=>.32+.02*(z+16.8)/11.1;
  panel(-9.3,-1.76,-9.25,18.2,gate,floor);
  panel(-1.76,0,0,10.78,sill,floor);
  panel(0,2.25,0,10.78,low,brick);
  panel(-1.76,0,-9.25,0,(x,z)=>Math.max(sill(x),north(x,z)),floor);
  const shopRows=[-16.8,-14.64,-10.86,-9.1,-5.7,0];
  const cross=[0,.62,1.2,1.61,2.0];
  for(let i=1;i<shopRows.length;i++) {
    const z=shopRows[i-1], v=shopRows[i];
    for(let j=1;j<cross.length;j++) panel(cross[j-1],cross[j],z,v,north,brick);
  }
  panel(2,2.25,-9.1,0,north,brick);
  // A double guard turns across the end of two steps by the shops.
  // Leave a clear upper transfer past both landings.
  panel(2,edge,-16.8,-14.64,upper,stone);
  panel(2.70,edge,-14.64,-9.1,upper,stone);
  panel(2.25,edge,-9.1,-5.7,upper,stone);
  const mid=(_,z)=>(upper(0,z)+kerb(z))/2;
  for(const [x,level] of [[2,mid],[2.35,upper]]) {
    for (const [z,v] of [[-14.64,-10.86],[-10.86,-9.1]]) {
      const y=level(0,z), h=level(0,v);
      box(x+.175,(h+y)/4-.025,(z+v)/2,.35,(h+y)/2+.05,v-z,stone)
        .rotation.x=-Math.atan2(h-y,v-z);
      panel(x,x+.35,z,v,(_,s)=>level(0,s)+.002,stone);
      panel(x,x+.035,z,v,(_,s)=>level(0,s)+.006,yellow,false);
    }
  }
  stairRail(-12.65,2,2.35,kerb(-12.65),upper(0,-12.65),2);
  box(2.05,.2,-15.72,.10,.29,2.16,stone);
  for (const [x,z] of [[2.05,-16.73],[2.05,-15.69],[2.05,-14.69],[2.67,-14.69]])
    post(x,z,.34,1.23);
  grip([[2.05,1.23,-16.73],[2.05,1.23,-14.69],[2.67,1.23,-14.69],
    [2.67,.79,-14.69],[2.05,.79,-14.69],[2.05,.79,-16.73]],'exit-b-shop-guard');
  guard(2.05,-16.73,2.05,-14.69);
  guard(2.05,-14.69,2.67,-14.69);
  panel(2.80,2.98,-16.78,-9.1,(x,z)=>upper(x,z)+.004,graphite,false);
  for(let z=-16.73;z< -9.1;z+=.11) box(2.89,upper(0,z)+.008,z,.18,.007,.018,steel);
  panel(3.5,edge,-5.7,16,high,stone);
  panel(-.26,edge,16,19.35,high,stone);
  panel(-.26,5.88,19.35,21.5,high,stone);
  panel(-.26,2.25,10.78,11.72,low,brick);
  const rampSide=1.42;
  panel(rampSide,2.25,11.72,14.6,low,brick);
  const ramp=(_,z)=>low+(high-low)*(z-11.72)/4.28;
  panel(-.26,rampSide,11.72,16,ramp,stone);
  for (let z=11.8;z<16;z+=.18)
    panel(-.18,rampSide-.08,z,z+.066,(x,b)=>ramp(x,b)+.005,white,false);
  for (const x of [-.21,rampSide-.05]) {
    const pitch=Math.atan2(high-low,4.28);
    box(x,(low+high)/2+.028,13.86,.10,.10,4.29,graphite).rotation.x=-pitch;
    for(let i=0;i<=6;i++) {
      const z=11.72+4.28*i/6;
      const y=ramp(x,z);
      box(x,y+.45,z,.048,.9,.048,steel);
    }
    const h=gripHeight, k=h-.29;
    grip([[x,low+k,11.72],[x,low+k,11.43],[x,low+h,11.43],[x,low+h,11.72],
      [x,high+h,16],[x,high+h,16.3],[x,high+k,16.3],[x,high+k,16],
      [x,low+k,11.72]],'exit-b-ramp-grip');
    guard(x,11.43,x,16.30);
  }
  panel(-.24,rampSide,11.52,11.72,low+.004,graphite,false);
  for(let x=-.21;x<rampSide;x+=.058) box(x,low+.008,11.62,.018,.006,.18,steel);
  // The photographed flights face east. The last bank turns the corner
  // beside the striped ramp. The network provides endpoints, not risers.
  function stairs(z,v,n,start,turn=false) {
    const run=(3.5-2.25)/n;
    for(let i=0;i<n;i++) {
      const x=2.25+i*run, y=start+(high-start)*(i+1)/n;
      const end=turn?v+i*.35:v;
      box(x+run/2,y/2-.05,(z+end)/2,run,y+.1,end-z,stone);
      panel(x,x+run,z,end,y+.002,stone);
      box(x+.022,y+.008,(z+end)/2,.038,.008,end-z,yellow);
      for (const dx of [.061,.093]) box(x+dx,y+.007,(z+end)/2,.017,.005,end-z,slate);
      if(turn) {
        const w=x+run-rampSide;
        box(rampSide+w/2,y/2-.05,end+.175,w,y+.1,.35,stone);
        panel(rampSide,x+run,end,end+.35,y+.002,stone);
        box(rampSide+w/2,y+.008,end+.02,w,.008,.038,yellow);
        for (const dz of [.061,.093]) box(rampSide+w/2,y+.007,end+dz,w,.005,.017,slate);
      }
    }
    const positions=turn ? [8.9,11.55,14.04] : [1.75];
    for (const s of positions) stairRail(s,2.25,3.5-run,start,high,n);
  }
  stairs(-5.7,3.8,3,low);
  stairs(7,14.6,4,low,true);
  const plants=[0x4b753d,0x6a913d,0x395e35].map(k=>mat(k));
  const leaves=new THREE.IcosahedronGeometry(.34,1);
  for (const [a,b] of [[-9.1,-5.7],[3.8,7]]) {
    box(2.84,.49,(a+b)/2,1.18,1.02,b-a,coping);
    box(2.84,1,(a+b)/2,1.22,.06,b-a+.03,coping);
    for(let i=0;i<11;i++) {
      part(leaves,plants[i%3],2.83+.17*Math.cos(3*i),1.24+.05*Math.sin(i),a+.23+i*(b-a-.46)/10).scale.y=1.28;
    }
  }
  // Yellow warning tiles, charcoal guidance bands and the upper drain.
  panel(1.2,1.6,0,10.52,low+.006,warning,false);
  panel(1.2,1.6,-5.7,0,(x,z)=>north(x,z)+.006,warning,false);
  for(const z of [0,6.22]) {
    panel(-5.06,-1.76,z,z+.24,gate+.006,graphite,false);
    panel(-1.76,0,z,z+.24,x=>sill(x)+.006,graphite,false);
    panel(0,1.2,z,z+.24,low+.006,graphite,false);
  }
  panel(3.98,4.17,-5.7,15.9,high+.004,graphite,false);
  for(let z=-5.6;z<15.9;z+=.135) box(4.075,high+.009,z,.18,.005,.021,steel);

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
  box(-3.22,2.15,14.66,5.81,4.06,6.84,white);
  box(-3.52,1.81,11.16,4.76,1.63,.13,glass);
  for (const x of [-5.45,-4.51,-2.84,-1.93]) box(x,1.81,11.08,.035,1.61,.04,steel);
  box(-3.52,2.77,11.15,4.84,.32,.14,yellow);
  box(-3.52,1.04,11.07,4.84,.13,.41,steel);
  box(-3.52,.63,11.1,4.84,.32,.21,lit);
  for (const z of [11.7,13.3,14.9,16.5])
    box(-.31,1.64,z,.1,2.62,1.56,coping);
  const sign=exitBPanel();
  sign.rotation.y=Math.PI;
  sign.position.set(-.89,1.97,11.04);
  hall.add(sign);
  // Recessed shops on the north approach.
  box(-4.62,2,-13.05,8.85,4.35,7.61,stone);
  for(const z of [-10.8,-14.6]) {
    box(-.16,1.73,z,.1,2.9,2.75,glass);
    box(-.11,3.36,z,.13,.35,2.84,slate);
    box(-.10,3.23,z,.13,.08,2.84,lit);
  }
  box(-2.2,3.61,2.46,.2,1.08,16.25,white);
  const name=stationNameBand(9);
  name.rotation.y=Math.PI/2;
  name.position.set(-2.04,3.6,2.46);
  hall.add(name);
  box(-3.5,4.22,1,11.3,.2,35.65,white);
  box(-.42,1.97,19.67,.28,4.3,3.24,coping);
  box(-3.4,3.97,19,6.18,.72,2.83,white);
  for(let z=-8.9;z<11;z+=.3) box(-5.63,4.075,z,6.72,.11,.18,cedar);
  for(const z of [-7,-4,-1,2,5,8,10.2]) {
    box(-5.66,4.01,z,5.6,.06,.22,lit);
    box(.32,4.02,z,.16,.18,.16,steel);
    part(new THREE.CylinderGeometry(.095,.095,.26,10),lit,.32,3.84,z);
  }
}
