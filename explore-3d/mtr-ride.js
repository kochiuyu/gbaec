import * as THREE from 'three';
import { createTrains } from './mtr-trains.js';
import { stops, forward } from './tuen-ma-line.js';
import { centre, doorAt, cars, pitch } from './station-walks.js';
import { t, write } from './language.js';

const last=stops.length-1;
const title=i=>t(['Tai Shui Hang Station','Heng On Station','Ma On Shan Station','Wu Kai Sha Station'][i]);
const clip=(n,a,b)=>Math.max(a,Math.min(n,b));

// Place a walker beside a real doorway on the chosen side of the island.
function landing(r,side,door,faceLift=false) {
  const sign=side*forward(r);
  const [e,s]=r.at(centre(r)+forward(r)*doorAt(door),sign*3.15);
  if (faceLift) {
    // Look along the clear strip on this side toward the lift entrance.
    const dir=centre(r)+forward(r)*doorAt(door)<r.length-3 ? 1 : -1;
    return {e,s,h:r.platform,de:dir*Math.cos(r.yaw),ds:dir*Math.sin(r.yaw),pitch:-.08};
  }
  return {e,s,h:r.platform,de:-sign*Math.sin(r.yaw),ds:sign*Math.cos(r.yaw),pitch:-.1};
}
export function platformStart(r) {
  return landing(r,r===stops[last]?1:-1,2*cars,true);
}

export function createRide(town,{state,camera,locate,stand,look,release}) {
  const trains=createTrains(town);
  const card=document.getElementById('mtr-card');
  const choices=card.querySelector('div');
  const progress=card.querySelector('progress');
  let selected,aboard=false,door,heading,screen;
  const location=new THREE.Vector3();

  function panel(key,headingText,hint,actions) {
    if (screen===key) return;
    screen=key;
    card.hidden=false;
    card.dataset.stage=key.split('-')[0];
    write(card.querySelector('strong'),headingText);
    write(card.querySelector('span'),hint);
    progress.hidden=key!=='riding';
    choices.replaceChildren();
    for (const [name,label,action] of actions) {
      const button=document.createElement('button');
      button.type='button';
      button.dataset.action=name;
      write(button,label);
      button.onclick=()=>{
        if (!button.isConnected || state.mode!=='walk') return;
        release();
        action();
      };
      choices.append(button);
    }
  }
  function clear() {
    if (!screen) return;
    selected=screen=undefined;
    aboard=false;
    card.hidden=true;
    delete card.dataset.stage;
    choices.replaceChildren();
  }
  function platform() {
    const [x,z,h]=locate();
    const i=stops.findIndex(r=>{
      if (Math.abs(h-r.platform)>.15) return false;
      const [u,v]=r.local([x,z]);
      return u>=r.start && u<=r.end && Math.abs(v)<4.5
        && (Math.abs(u-r.length)>1.25 || Math.abs(v)>1.1);
    });
    if (i<0) return clear();
    const r=stops[i], [u,v]=r.local([x,z]);
    if (selected) {
      if (i!==selected.from || Math.abs(u-centre(r)-forward(r)*doorAt(door))>1.5
          || v*selected.side*forward(r)<1.9) clear();
      else return;
    }
    function wait(dir) {
      // Skip the wait for the next service. Only the selected train is
      // held, so the opposite track remains live during boarding.
      selected=trains.find(train=>train.side===-dir);
      selected.dock(i,dir);
      const [along]=r.local(locate());
      door=clip(Math.floor((along-centre(r))*forward(r)/pitch)+2*cars,0,4*cars-1);
      stand(landing(r,selected.side,door));
      panel('boarding',()=>title(i),()=>t('Next stop')+' · '+title(i+dir),[
        ['board','Board train',()=>{
          aboard=true;
          heading=undefined;
          depart();
          follow();
        }],
        ['cancel','Cancel',()=>{clear();platform();}],
      ]);
    }
    const actions=[];
    for (const dir of [1,-1]) {
      if (i+dir<0 || i+dir>last) continue;
      actions.push([dir===1?'east':'west',()=>t('Towards')+' '+title(dir===1?last:0),()=>wait(dir)]);
    }
    panel('platform-'+i,()=>title(i),'Choose a train · Skip the wait',actions);
  }

  function depart() {
    const next=selected.from+selected.dir;
    selected.depart();
    progress.value=0;
    panel('riding',()=>t('Next stop')+' · '+title(next),'Drag to look around',[
      ['skip','Skip to next stop',()=>{selected.arrive();arrived();follow();}],
    ]);
  }
  function arrived() {
    const i=selected.from;
    release();
    const actions=[['exit','Get off',()=>{
      const pose=landing(stops[i],selected.side,door,true);
      clear();
      stand(pose);
      platform();
    }]];
    if (i!==0 && i!==last) actions.push(['continue',()=>t('Continue to')+' '+title(i+selected.dir),depart]);
    panel('stopped',()=>title(i),actions.length===1?'End of this ride':'Doors open',actions);
  }
  function follow() {
    const car=selected.carAt(door);
    // Stand just inside the doorway. Keep the view relative to the car
    // through bends while preserving independent touch and mouse look.
    location.set((door%4-1.5)*pitch,1.62,selected.side*.56);
    car.localToWorld(location);
    camera.position.copy(location);
    const yaw=car.rotation.y;
    if (heading==null) {
      state.yaw=yaw+(selected.side<0?0:Math.PI)-selected.side*selected.dir*.29;
      state.pitch=-.09;
    } else state.yaw+=yaw-heading;
    heading=yaw;
    look();
  }
  function update(dt,live) {
    const walking=state.mode==='walk' && !state.flying && state.sceneKey==='route';
    if (!walking) clear();
    for (const train of trains) {
      if (train!==selected) {
        if (live) train.tick(dt);
      } else if (aboard && train.phase==='run') {
        train.tick(dt);
        if (train.phase==='stop') arrived();
        else progress.value=train.fraction();
      }
    }
    if (aboard) follow();
    else if (walking) platform();
  }
  return {update,clear,get aboard(){return aboard;},
    status:()=>({stage:card.dataset.stage,station:stops[selected?.from]?.id,
      next:aboard && selected.phase==='run'?stops[selected.from+selected.dir].id:null})};
}
