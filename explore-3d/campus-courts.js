/** Open courts near Haddon-Cave and on the hillside below the residences.
 * Layouts share the terrain masks so the same terrace is used at eye level. */
import * as THREE from 'three';
import { COURT_BANKS, surveyToScene } from './campus.js';
import { campusRecreation } from './campus-recreation.js?fields=3';

const red=0xb75745, green=0x519072, white=0xf7f5e9, dark=0x375f51, net=0x355457;
export function campusCourts(campus,lower) {
  const root=new THREE.Group(), materials=new Map();
  root.name='campus-playing-terraces';
  function material(color) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshLambertMaterial({color}));
    return materials.get(color);
  }
  function box(group,x,y,z,w,h,d,color) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  function tennis(group,x,z,surface=green) {
    // Doubles court, 10.97 by 23.77 metres.
    box(group,x,.012,z,11,.024,23.8,surface);
    for (const side of [-1,1]) {
      for(const line of [4.115,5.485]) box(group,x+side*line,.034,z,.102,.018,23.86,white);
      box(group,x,.036,z+side*11.885,11.04,.02,.12,white);
      box(group,x,.036,z+side*6.4,8.23,.02,.1,white);
      box(group,x+side*6.38,.56,z,.11,1.12,.11,dark);
    }
    box(group,x,.034,z,.1,.018,12.8,white);
    for(let j=0;j<5;j++) box(group,x,.23+j*.17,z,12.76,.045,.04,net);
    box(group,x,1,z,12.76,.09,.07,white);
  }
  function basketball(group,village=false) {
    box(group,0,.012,0,28,.024,15,village ? 0x80956b : 0x537e77);
    if (village) {
      const disk=new THREE.Mesh(new THREE.CircleGeometry(1.8,32),material(0xb85847));
      disk.rotation.x=-Math.PI/2;
      disk.position.y=.029;
      group.add(disk);
    }
    for(const sign of [-1,1]) {
      box(group,0,.035,sign*7.5,28,.02,.11,white);
      box(group,sign*14,.035,0,.11,.02,15,white);
      box(group,sign*11.1,.036,0,5.72,.02,4.9,village ? 0xbe965e : 0x92504a);
      for(const side of [-1,1]) box(group,sign*11.1,.055,side*2.45,5.84,.02,.11,white);
      box(group,sign*8.2,.055,0,.11,.02,4.95,white);
      box(group,sign*15,1.75,0,.18,3.5,.18,dark);
      box(group,sign*14,3.48,0,2.25,.15,.15,dark);
      box(group,sign*12.8,3.47,0,.1,1.08,1.8,white);
      const hoop=new THREE.Mesh(new THREE.TorusGeometry(.23,.035,5,16),material(0xe36030));
      hoop.rotation.x=Math.PI/2;
      hoop.position.set(sign*12.49,3.05,0);
      group.add(hoop);
    }
    box(group,0,.036,0,.11,.02,15,white);
    for(const x of [-8.2,0,8.2]) {
      const mark=new THREE.Mesh(new THREE.RingGeometry(1.74,1.85,36),material(white));
      mark.rotation.x=-Math.PI/2;
      mark.position.set(x,.061,0);
      group.add(mark);
    }
  }
  // A fine, alpha-tested screen reads as wire mesh at eye level. Keep
  // gates clear for walkers, including the stair at the north end.
  const fabric=document.createElement('canvas');
  fabric.width=fabric.height=64;
  const ctx=fabric.getContext('2d');
  ctx.strokeStyle='#ffffff'; ctx.lineWidth=4;
  ctx.moveTo(0,32); ctx.lineTo(32,0); ctx.lineTo(64,32); ctx.lineTo(32,64); ctx.closePath(); ctx.stroke();
  const tile=new THREE.CanvasTexture(fabric);
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  const screen=new THREE.MeshLambertMaterial({map:tile,alphaTest:.48,color:0x50715d,side:THREE.DoubleSide});
  function fence(g,x,z,length,along,gate=false) {
    const count=Math.ceil(length/3.4);
    for (let i=0;i<=count;i++) {
      const at=length*(i/count-.5);
      if (gate && Math.abs(at)<1.2) continue;
      box(g,x+(along?0:at),1.43,z+(along?at:0),.095,2.86,.095,dark);
    }
    const width=gate ? length/2-1.4 : length;
    for (const offset of gate ? [-1.4-width/2,1.4+width/2] : [0]) {
      const grid=new THREE.PlaneGeometry(width,2.6);
      const uv=grid.getAttribute('uv');
      for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*width*5,uv.getY(i)*13);
      const wire=new THREE.Mesh(grid,screen);
      wire.position.set(x+(along ? 0 : offset),1.43,z+(along ? offset : 0));
      wire.rotation.y=along ? Math.PI/2 : 0;
      wire.userData.noCast=true;
      g.add(wire);
      for (const h of [.32,1.55,2.77]) {
        box(g,x+(along?0:offset),h,z+(along?offset:0),along ? .06 : width,.07,along ? width : .06,dark);
      }
    }
  }
  // Court 7 is one level above the office (OSM 198965339, 772869174).
  // Keep its approach open at street level. The north stair rises from
  // the path near the field to the upper gate, clear of the driveway.
  function raisedCourt(g,w,d,ground) {
    const office=lower.getObjectByName('estates-office');
    const roof=office.position.y+3.7*.55+.22;
    const floor=roof+.19;
    g.position.y=floor;
    const deck=box(g,0,-.17,0,w,.34,d,0xe9e4d8);
    deck.userData.walkDeck='passage';
    box(g,0,-.037,0,w,.074,d,red);
    const depth=(floor-ground)/.55;
    for(const u of [-1,1]) {
      for(const v of [-1,1]) box(g,u*(w/2-.48),-depth/2,v*(d/2-.5),.4,depth,.4,0xdad7c9);
    }
    // Short paving return at the glass doors facing Campus Circuit East.
    box(g,6.95,-depth-.02,11.35,2.85,.11,4.8,0xcfc7b7).userData.walkDeck='terrace';
    for (const v of [-11.4,-5.8,-.2,5.4]) {
      box(g,7.14,-depth+.18,v,1.1,.46,5.25,0xaba496);
      box(g,7.14,-depth+.47,v,1.03,.46,5.1,0x5c8747);
    }
    const across=6.5,run=6.4,steps=21;
    const foot=g.localToWorld(new THREE.Vector3(-across,-depth,-d/2-1.1));
    const bottom=(campus.userData.getTerrainY(foot.x,foot.z)-floor)/.55;
    for(let i=0;i<steps;i++) {
      const y=bottom*(1-(i+1)/steps);
      const stair=box(g,-across+(i+.5)*run/steps,(y+bottom-.8)/2,-d/2-1.1,
        run/steps,y-bottom+.8,2.2,i%2 ? 0xc8c5b8 : 0xdfdcd1);
      stair.userData.walkDeck='steps';
    }
    box(g,.66,(bottom-.8)/2,-d/2-1.1,1.52,.8-bottom,2.2,0xd6d4cd).userData.walkDeck='steps';
    tennis(g,0,0);
    for(const k of [-1,1]) {
      fence(g,0,k*(d/2-.1),w-.2,false,k<0);
      fence(g,k*(w/2-.1),0,d-.2,true);
    }
  }

  // Residence 10 and 14 play areas (783554780/81). The trees obscure
  // most of the equipment in the aerial. Show a small play deck in the
  // open part of each polygon, with a bench on the high edge. Sample
  // the uphill corners so the downhill side can retain the slope.
  for (const [id,e,s,angle,w,d] of [
    [10,355,1115,-.35,10.3,5.4],
    [14,259.5,1217.7,-.62,8.3,5.4],
  ]) {
    const g=new THREE.Group(), [x,z]=surveyToScene(e,s);
    g.name='residence-play-area-'+id;
    g.position.set(x,0,z);
    g.rotation.y=-angle;
    g.scale.setScalar(.55);
    let low=Infinity, high=-Infinity;
    for(const u of [-w/2,w/2]) for(const v of [-d/2,d/2]) {
      const p=g.localToWorld(new THREE.Vector3(u,0,v));
      const y=campus.userData.getTerrainY(p.x,p.z);
      low=Math.min(y,low);
      high=Math.max(y,high);
    }
    g.position.y=high+.03;
    const base=(g.position.y-low)/.55+.23;
    box(g,0,-base/2,0,w,base,d,0xbbaf9c).userData.walkDeck='terrace';
    box(g,0,.022,0,w-.24,.044,d-.24,id===10 ? 0xaa694f : 0x53877d);
    for (const side of [-1,1]) {
      box(g,side*.78,.25,2.09,.14,.46,.41,dark);
      for (const end of [-1,1])
        box(g,-.99+end*.58,1.09,side*.58,.1,2.12,.1,0x397086);
      box(g,-1,1.82,.58*side,1.28,.46,.11,0x558777);
    }
    box(g,0,.54,2.09,2.04,.12,.46,0x9d774f);
    box(g,0,.82,2.31,2.04,.44,.09,0xb08b60);
    box(g,-1,1.33,0,1.32,.13,1.33,0xe3b664);
    box(g,-1,2.28,0,1.67,.17,1.62,0x44778d);
    for(let i=1;i<=5;i++) box(g,-1.59,i*.232,0,.18,.075,1,0xd7cebb);
    box(g,.91,.72,0,2.91,.12,1.06,0xe3ad54).rotation.z=-.461;
    root.add(g);
  }

  for(const bank of COURT_BANKS) {
    const {name,e,s,w,d,angle}=bank;
    const g=new THREE.Group(), [x,z]=surveyToScene(e,s);
    g.name=name;
    g.scale.setScalar(.55);
    g.position.set(x,campus.userData.getTerrainY(x,z)+.065,z);
    g.rotation.y=-angle;
    root.add(g);
    if (name==='cheung-shue-tan-basketball') {
      // The 12 x 24 m painted court has a wider blue surround. Scale the
      // linework horizontally, leaving the height of the baskets intact.
      box(g,0,-.15,0,w,.30,d,0x436c87).userData.walkDeck='terrace';
      const lines=new THREE.Group();
      lines.scale.set(24/28,1,12/15);
      basketball(lines,true);
      g.add(lines);
      for (const k of [-1,1]) {
        fence(g,0,k*(d/2-.1),w-.2,false,true);
        fence(g,k*(w/2-.1),0,d-.2,true);
      }
      continue;
    }
    if (name==='lodge-tennis' || name==='hyatt-tennis') {
      const lodge=name==='lodge-tennis';
      box(g,0,-.15,0,w,.30,d,lodge ? 0xb47359 : 0x417364).userData.walkDeck='terrace';
      tennis(g,0,0,lodge ? 0x778b61 : 0x608978);
      // Leave one opening towards the residence or hotel garden.
      for (const k of [-1,1]) {
        fence(g,0,k*(d/2-.1),w-.2,false,!lodge && k<0);
        fence(g,k*(w/2-.1),0,d-.2,true,lodge && k>0);
      }
      continue;
    }
    const east=name==='haddon-tennis', basket=name==='hill-basketball';
    // The other two eastern courts share a fenced playing surface below.
    const length=east ? 2*d/3 : d;
    const start=east ? d/6 : 0;
    if(east) {
      const high=new THREE.Group();
      high.name='university-tennis-court-7';
      high.position.set(x+Math.sin(angle)*d/3*.55,0,z-Math.cos(angle)*d/3*.55);
      high.rotation.y=-angle;
      high.scale.setScalar(.55);
      root.add(high);
      raisedCourt(high,w,d/3,g.position.y);
    }
    box(g,0,-.15,start,w,.30,length,basket ? 0x41716f : red).userData.walkDeck='terrace';
    if (bank.name==='hill-tennis') {
      // The narrow shared strip joins both fence openings to the
      // Residence Lane 3 turning head, behind its last asphalt edge.
      function access(u,v,width,depth) {
        box(g,u,-.12,v,width,.23,depth,0xd4cbbd).userData.walkDeck='terrace';
      }
      access(13,18.4,28,.98);
      access(24.22,9.17,2.02,17.51);
      access(24.22,-.44,2.02,1.77);
      access(27.63,16.9,4.8,1.95);
    }
    if (basket) basketball(g);
    else if(east) {
      tennis(g,0,0);
      tennis(g,0,d/3);
    } else for (const i of [-1,0,1]) tennis(g,i*14.4,0);
    for (const k of [-1,1]) {
      fence(g,0,start+k*(length/2-.1),w-.2,false,true);
      fence(g,k*(w/2-.1),start,length-.2,true,true);
    }
  }
  root.add(campusRecreation(campus));
  return root;
}
