import { createTrains } from './mtr-trains.js';
import { stops, forward, trackOffset } from './tuen-ma-line.js';
import { centre, doorAt, cars, carLength, carCentre, doorCount, nearestDoor, poleOffsets, hasOpenBay, pitch } from './station-walks.js';
import { t, write } from './language.js';

const last=stops.length-1;
const title=i=>t(['Tai Shui Hang Station','Heng On Station','Ma On Shan Station','Wu Kai Sha Station'][i]);
const clip=(n,a,b)=>Math.max(a,Math.min(n,b));

const halfLength=cars*carLength/2;
const aisle=.54, doorway=.55, strip=trackOffset-3.15;
const turn=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));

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
  return landing(r,r===stops[last]?1:-1,doorCount/2,true);
}

export function createRide(town,{state,camera,locate,stand,look,release}) {
  const trains=createTrains(town);
  const card=document.getElementById('mtr-card');
  const choices=card.querySelector('div');
  const progress=card.querySelector('progress');
  const counter=card.querySelector('small');
  let selected,walker,guide,screen;
  let carNumber=0;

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
    if (!screen && !walker) return;
    selected=screen=walker=guide=undefined;
    carNumber=0;
    counter.hidden=true;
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
      if (i!==selected.from || Math.abs(u-centre(r))>halfLength-.81 || v*selected.side*forward(r)<1.97) clear();
      else return;
    }
    function wait(dir) {
      // Skip the wait for the next service. Only the selected train is
      // held, so the opposite track remains live during boarding.
      selected=trains.find(train=>train.side===-dir);
      selected.dock(i,dir);
      const [along]=r.local(locate());
      const door=nearestDoor((along-centre(r))*forward(r));
      stand(landing(r,selected.side,door));
      panel('boarding',()=>title(i),'Walk through an open door',[
        ['board','Board train',()=>{
          const [along,across]=r.local(locate());
          const x=(along-centre(r))*forward(r);
          const gate=doorAt(nearestDoor(x));
          attach(x,trackOffset-across*selected.side*forward(r));
          guideThrough('entering',[[x,strip],[gate,strip],[gate,0]],()=>{
            faceAisle();
            depart();
          });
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

  // Passenger coordinates stay in survey metres. x increases towards
  // Wu Kai Sha. v increases towards the island, on either track.
  function attach(x,v) {
    walker={x,v,entering:true};
    follow();
  }
  function follow() {
    const {x,v,yaw}=walker;
    const angle=selected.passenger(x,-selected.side*v,camera.position);
    if (yaw!=null) state.yaw+=turn(angle-yaw);
    walker.yaw=angle;
    look();
    const number=1+Math.floor((x+halfLength)/carLength);
    if (number!==carNumber) {
      carNumber=number;
      counter.hidden=false;
      write(counter,()=>t('Carriage')+' '+number+' / '+cars);
    }
  }
  function faceAisle() {
    const dir=Math.abs(walker.x)>halfLength-4 ? -Math.sign(walker.x) : selected.dir;
    state.yaw=walker.yaw+dir*Math.PI/2;
    state.pitch=-.08;
    look();
  }
  function leave() {
    // Already over solid platform paving. Hand control back at this
    // exact position, including the walker's current viewing angle.
    follow();
    clear();
    platform();
  }

  // Detect a manual crossing before the static platform collision
  // boundary. A fully open, stationary car must be on this exact side.
  function tryDoor(dx,dz) {
    if (card.hidden) return false;
    const [e,s,h]=locate();
    for (const train of trains) {
      if (train.phase!=='stop' || (selected && selected!==train)) continue;
      const r=stops[train.from], sign=forward(r);
      if (Math.abs(r.platform-h)>.05) continue;
      const [u,v]=r.local([e+dx,s+dz]);
      const x=sign*(u-centre(r));
      const across=sign*train.side*v;
      // Do not capture someone walking parallel to the yellow line.
      if (across<=4.16 || across<=r.local([e,s])[1]*sign*train.side ||
          Math.abs(x-doorAt(nearestDoor(x)))>doorway) continue;
      selected=train;
      attach(x,trackOffset-across);
      panel('entering',()=>title(train.from),'Walk into the carriage',[]);
      return true;
    }
    return false;
  }
  // Allow space for shoulders beside the poles, seat ends and jambs.
  // Substeps keep diagonal movement from skipping a closed door.
  function byPole(x,v) {
    if (Math.abs(v)>.31) return false;
    const local=x-carCentre(Math.floor(x/carLength+cars/2));
    return poleOffsets.some(p=>Math.abs(p-local)<.32);
  }
  function fits(x,v) {
    if (Math.abs(x)>halfLength-.81) return false;
    if (Math.abs(v)<=aisle) return !byPole(x,v);
    // The side without the three-seat unit has a shorter waist rail.
    // Its physical side stays the same when the train reverses.
    const i=Math.floor(x/carLength+cars/2);
    if (hasOpenBay(i) && -selected.side*v>0 && Math.abs(v)<=.97 &&
        Math.abs(x-carCentre(i)+pitch/2)<.9) return true;
    const gap=Math.abs(x-doorAt(nearestDoor(x)));
    if (gap<.71 && Math.abs(v)<=1.15) return true;
    return gap<=doorway && v>0 && selected.phase==='stop';
  }
  function move(dx,dz) {
    if (guide) return;
    const {x,v,yaw}=walker;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const along=c*dx-s*dz, across=-selected.side*(s*dx+c*dz);
    // Ease into the nearer walking lane on lengthwise input. This
    // passes the split centre stanchions on either side and keeps a
    // straight line through every gangway. Side steps remain manual.
    const straight=Math.abs(across)<.28*Math.abs(along) && Math.abs(v)<=1.15;
    const lane=v<0 ? -.39 : .39;
    const b=straight ? v+clip(lane-v,-Math.abs(along)*.62,Math.abs(along)*.62) : v+across;
    if (fits(x,b)) walker.v=b;
    if (fits(x+along,walker.v)) walker.x=x+along;
    if (walker.v>2.39) return leave();
    if (walker.entering && walker.v<.92) depart();
    follow();
  }

  // Button assistance follows the same open path as manual boarding.
  // Align in the clear aisle or platform strip before crossing the gap.
  function guideThrough(stage,path,done) {
    guide={path,done};
    panel(stage,()=>title(selected.from),'Walking through the doors',[]);
  }
  function advanceGuide(dt) {
    const {path,done}=guide;
    let budget=dt*2.45;
    while (path.length) {
      const [x,v]=path[0];
      const dx=x-walker.x, dv=v-walker.v;
      const d=Math.hypot(dx,dv);
      if (d>.001) {
        const target=walker.yaw+Math.atan2(dx,-selected.side*dv);
        state.yaw+=turn(target-state.yaw)*Math.min(1,dt*8);
        state.pitch=-.11;
      }
      if (d>budget) {
        walker.x+=dx*budget/d;
        walker.v+=dv*budget/d;
        return;
      }
      walker.x=x; walker.v=v;
      budget-=d;
      path.shift();
    }
    guide=undefined;
    done();
  }

  function depart() {
    walker.entering=false;
    const next=selected.from+selected.dir;
    selected.depart();
    progress.value=0;
    panel('riding',()=>t('Next stop')+' · '+title(next),'Walk between carriages',[
      ['skip','Skip to next stop',()=>{selected.arrive();arrived();follow();}],
    ]);
  }
  function arrived() {
    const i=selected.from;
    release();
    const actions=[['exit','Get off',()=>{
      const {x,v}=walker;
      const gate=doorAt(nearestDoor(x));
      const lane=v<0 ? -.39 : .39;
      const path=v>1.15 ? [[x,strip]] : [[x,lane],[gate,lane],[gate,strip]];
      guideThrough('leaving',path,leave);
    }]];
    if (i!==0 && i!==last) actions.push(['continue',()=>t('Continue to')+' '+title(i+selected.dir),()=>{
      if (walker.v>.95) guideThrough('entering',[[walker.x,0]],depart);
      else depart();
    }]);
    panel('stopped',()=>title(i),'Walk out through an open door',actions);
  }
  function update(dt,live) {
    const walking=state.mode==='walk' && !state.flying && state.sceneKey==='route';
    if (!walking) clear();
    for (const train of trains) {
      if (train!==selected) {
        if (live) train.tick(dt);
      } else if (walker && train.phase==='run') {
        train.tick(dt);
        if (train.phase==='stop') arrived();
        else progress.value=train.fraction();
      }
    }
    if (guide) advanceGuide(dt);
    if (walker) follow();
    else if (walking) platform();
  }
  return {update,clear,move,tryDoor,get aboard(){return !!walker;},
    status:()=>({stage:card.dataset.stage,station:stops[selected?.from]?.id,
      carriage:carNumber,along:walker?.x,across:walker?.v,
      next:walker && selected.phase==='run'?stops[selected.from+selected.dir].id:null})};
}
