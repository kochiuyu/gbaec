import * as THREE from 'three';

// Distance along the station → CYT walking line, then offset towards the
// carriageway. The pavement narrows beside the swept path of double-deckers
// and flares out at the two refuges. Values are local walkthrough units.
const kerb = [
  [0,1.5],[2,2.06],[5,2.44],[8,2.48],[12,1.83],[16,1.56],[19,1.44],
  [22,.98],[24,.70],[26,.56],[29,.56],[32,.72],[35,.80],[38,.71],
  [40,.70],[42,1.02],[44,1.49],[46,2.02],[50,2.48],[55,2.72],[60,2.70],
];
function edge(s) {
  for (let i=1; i<kerb.length; i++) {
    const [b,y]=kerb[i];
    if (s>b) continue;
    const [a,x]=kerb[i-1];
    return x+(y-x)*(s-a)/(b-a);
  }
  return kerb.at(-1)[1];
}

export function buildStationWalk(group, length, sample, {mat,box,rodBetween,glassMat,makeNoiseCanvas,pavingSlabTex}) {
  const deck=.17, end=47.8, centre=-.99;
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  // Share the camera path, easing the lateral normals at the polyline joins.
  function frame(s) {
    const a=sample(s-.36), b=sample(s+.36), {x,z}=sample(s);
    const yaw=Math.atan2(b.x-a.x,b.z-a.z);
    return {yaw, at:(u,y)=>V(x+u*Math.cos(yaw),y,z-u*Math.sin(yaw))};
  }
  function onPath(s,u=0) {
    const {yaw,at}=frame(s), bay=new THREE.Group();
    bay.position.copy(at(u,0));
    bay.rotation.y=yaw;
    group.add(bay);
    return bay;
  }
  // UVs are in local metres to keep slab and flute widths constant through bends.
  function ribbon(start,finish,left,right,y1,y2,material) {
    const pos=[], uv=[], ix=[], n=Math.ceil((finish-start)/.3);
    for(let i=0;i<=n;i++) {
      const s=start+(finish-start)*i/n, {at}=frame(s);
      const l=typeof left==='function'?left(s):left, r=typeof right==='function'?right(s):right;
      pos.push(...at(l,y1).toArray(),...at(r,y2).toArray());
      uv.push(l,s,r,s);
      const j=2*i;
      if(i<n) ix.push(j,j+2,j+1,j+1,j+2,j+3);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    const strip=new THREE.Mesh(geo,material);
    strip.receiveShadow=true;
    group.add(strip);
    return strip;
  }

  const paving=pavingSlabTex();
  paving.repeat.set(.35,.35);
  const walk=ribbon(0,length,-2.68,edge,deck,deck,mat(0xf6f4ef,{map:paving}));
  const coping=mat(0xd5d1c7,{side:THREE.DoubleSide});
  ribbon(0,length,s=>edge(s)-.12,edge,deck+.004,deck+.004,coping);
  ribbon(0,length,edge,edge,.085,deck,coping);
  // Clear boarding lane and zebra, then the yellow kerb restriction
  // and the thin white pavement edge around the outside of the bend.
  const yellow=mat(0xffc62f);
  for(const offset of [.095,.215]) {
    ribbon(29.8,43.4,s=>edge(s)+offset,s=>edge(s)+offset+.055,.177,.177,yellow);
  }
  ribbon(30.2,42,s=>edge(s)-.21,s=>edge(s)-.16,.18,.18,mat(0xfffdf2));
  const steel=mat(0xbcc8ce,{metalness:.46,roughness:.35});
  const charcoal=mat(0x424a4e);
  const silver=mat(0xe0e6e6,{metalness:.26,roughness:.41});
  for(const u of [-2.42,.27]) ribbon(0,end,u,u+.085,.175,.175,charcoal);

  function tactile(studs) {
    const tile=makeNoiseCanvas(64,64,ctx=>{
      ctx.fillStyle='#ae8953';
      ctx.fillRect(0,0,64,64);
      ctx.fillStyle='#f3cd76';
      ctx.fillRect(1,1,62,62);
      for(let i=8;i<64;i+=16) for(let j=8;j<64;j+=studs?16:64) {
        ctx.fillStyle='#bf8c42';
        ctx.fillRect(i-3,j-3,7,studs?7:54);
        ctx.fillStyle='#ffe2a0';
        ctx.fillRect(i-3,j-3,5,studs?5:52);
      }
    });
    tile.repeat.set(1/.31,1/.31);
    return mat(0xffffff,{map:tile});
  }
  const warning=tactile(true), direction=tactile(false);
  ribbon(0,48.7,-.52,-.21,.179,.179,direction);
  ribbon(48.7,49.01,-.52,-.21,.179,.179,warning);
  ribbon(2.75,16.14,-2.04,-1.73,.179,.179,direction);
  for (const s of [2.91,16.12]) ribbon(s-.16,s+.16,-2.4,-.52,.183,.183,warning);
  for(const s of [16.12,44.95]) {
    ribbon(s-.16,s+.16,-.52,t=>edge(t)-.075,.183,.183,warning);
    ribbon(s-1.18,s+1.18,t=>edge(t)-.46,t=>edge(t)-.075,.181,.181,warning);
  }
  const grate=mat(0xffffff,{map:makeNoiseCanvas(64,64,ctx=>{
    ctx.fillStyle='#6d7274';
    ctx.fillRect(0,0,64,64);
    ctx.fillStyle='#22292d';
    for(let x=4;x<60;x+=8) for(let y=4;y<60;y+=8) ctx.fillRect(x,y,6,6);
  })});
  for(const s of [7.6,8,14.38,14.77,19.7,20.09,31.3,31.69,41,41.39]) {
    onPath(s,edge(s)+.177).add(box(.336,.018,.36,grate,0,.168,0));
  }

  // The two fluted wings fall into a central gutter above a single row
  // of round columns. The higher solid colonnade begins at the far end.
  const flutes=makeNoiseCanvas(128,32,ctx=>{
    ctx.fillStyle='#d2e5d9';
    ctx.fillRect(0,0,128,32);
    for(let i=0;i<128;i+=8) {
      ctx.fillStyle='#8faea4';
      ctx.fillRect(i,0,2,32);
      ctx.fillStyle='#f4fff6';
      ctx.fillRect(i+2,0,1,32);
    }
  });
  flutes.repeat.x=1.7;
  const glass=glassMat({color:0xf4fff8,opacity:.91,roughness:.34,extra:{map:flutes}});
  const replacement=glass.clone();
  replacement.color.setHex(0x94b9b9);
  const lamp=mat(0xfffce8,{emissive:0xfff7df,emissiveIntensity:.66});
  ribbon(0,end,centre-.12,centre+.12,2.625,2.625,mat(0x47515a,{side:THREE.DoubleSide}));
  for(const sign of [-1,1]) {
    const lip=centre+sign*.12, outer=centre+sign*1.6;
    if(sign===1) ribbon(0,end,lip,outer,2.65,2.78,glass);
    else {
      const start=end*10/36, finish=end*11/36;
      ribbon(0,start,outer,lip,2.78,2.65,glass);
      ribbon(start,finish,outer,lip,2.78,2.65,replacement);
      ribbon(finish,end,outer,lip,2.78,2.65,glass);
    }
    for(const [x,y] of [[lip,2.65],[outer,2.78]]) {
      ribbon(0,end,x-.035,x+.035,y+.022,y+.022,steel);
      ribbon(0,end,x,x,y-.085,y+.022,mat(0xb8c4c7,{side:THREE.DoubleSide}));
    }
  }
  const shaft=new THREE.CylinderGeometry(.113,.132,2.36,16);
  const collar=new THREE.CylinderGeometry(.16,.16,.105,16);
  for(let i=0;i<=36;i++) {
    const bay=onPath(i*end/36,centre);
    for(const sign of [-1,1]) {
      const seam=box(1.52,.078,.055,silver,sign*.86,2.685,0);
      seam.rotation.z=sign*.088;
      bay.add(seam);
    }
    if(i%3!==1) continue;
    bay.add(box(.41,.048,.056,silver,0,2.711,0));
    const post=new THREE.Mesh(shaft,steel);
    post.position.y=deck+1.18;
    bay.add(post);
    for(const y of [deck+.053,2.415]) {
      const ring=new THREE.Mesh(collar,silver);
      ring.position.y=y;
      bay.add(ring);
    }
    bay.add(box(.39,.15,.21,steel,0,2.54,0));
    for(const sign of [-1,1]) {
      const rib=box(1.56,.118,.145,silver,sign*.82,2.594,0);
      rib.rotation.z=sign*.088;
      bay.add(rib);
      const brace=box(1.27,.084,.127,steel,sign*.638,2.51,0);
      brace.rotation.z=sign*.175;
      bay.add(brace);
      bay.add(box(.118,.042,.92,lamp,sign*.265,2.55,.63));
    }
  }

  // Keep both zebra approaches and the 87K boarding doors clear.
  for(const [start,finish,inset] of [[6.55,9.32,.42],[11.72,13.48,.085],[18.95,19.72,.09],[30.2,41.55,.109],[46.8,53.2,.12]]) {
    const n=Math.ceil((finish-start)/1.25);
    let last;
    for(let i=0;i<=n;i++) {
      const s=start+(finish-start)*i/n, u=edge(s)-inset;
      const p=y=>frame(s).at(u,y);
      group.add(rodBetween(p(deck),p(.895),.029,steel));
      if(last) for(const y of [.395,.64,.887]) group.add(rodBetween(last(y),p(y),.019,silver));
      last=p;
    }
  }
  const globe=new THREE.SphereGeometry(.145,14,10);
  const amber=mat(0xffc968,{emissive:0xffb656,emissiveIntensity:.34});
  for(const s of [13.82,18.56]) {
    const bay=onPath(s,edge(s)-.195);
    for(let j=0;j<5;j++) bay.add(rodBetween(V(0,deck+j*.305,0),V(0,deck+(j+1)*.305,0),.043,j%2?silver:charcoal));
    const bulb=new THREE.Mesh(globe,amber);
    bulb.position.y=1.81;
    bay.add(bulb);
  }
  const mail=onPath(12.62,edge(12.62)-.347);
  mail.add(box(.26,.26,.26,charcoal,0,.3,0));
  mail.add(box(.4,.74,.43,mat(0x108064),0,.775,0));
  mail.add(box(.24,.043,.02,charcoal,0,1.015,-.219));
  return walk;
}
