import { write } from './language.js';
// The stick and the look surface capture different pointer IDs. Either
// thumb can change direction or lift off while the other keeps moving.
export function bindGroundControls({canvas, pad, state, look, takeControl}) {
  const stick=document.getElementById('move-stick');
  const thumb=stick.querySelector('i');
  const keys=[...stick.querySelectorAll('[data-walk]')];
  const lockButton=document.getElementById('mouse-look');
  const help=document.getElementById('walk-help');
  const view=canvas.parentElement;
  const stage=canvas.closest('main');
  let moveId, drag;
  const walking=()=>state.mode==='walk';
  const locked=()=>document.pointerLockElement===canvas;

  function stopStick() {
    moveId=null;
    state.stick.x=state.stick.z=0;
    state.stick.run=false;
    thumb.style.transform='';
    for (const key of keys) key.classList.remove('held');
  }
  function move(e) {
    if (e.pointerId!==moveId) return;
    if (!thumb.offsetWidth) {
      const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-walk]');
      for (const key of keys) key.classList.toggle('held',key===over);
      const dir=over?.dataset.walk;
      state.stick.x=Number(dir==='right')-Number(dir==='left');
      state.stick.z=Number(dir==='forward')-Number(dir==='back');
      return;
    }
    const rect=stick.getBoundingClientRect(), radius=rect.width*.30;
    let x=e.clientX-rect.left-rect.width/2, y=e.clientY-rect.top-rect.height/2;
    // Stay on-axis on narrow decks. Touch coordinates and CSS box centres
    // can differ by a fraction of a pixel even at the centre of an arrow.
    if (Math.abs(x)<Math.abs(y)*.12) x=0;
    if (Math.abs(y)<Math.abs(x)*.12) y=0;
    const distance=Math.hypot(x,y);
    const speed=Math.min(1,Math.max(0,(distance/radius-.12)/.88));
    state.stick.x=x/Math.max(1,distance)*speed;
    state.stick.z=-y/Math.max(1,distance)*speed;
    state.stick.run=distance>radius*1.85;
    thumb.style.transform='translate('+state.stick.x*radius+'px,'+(-state.stick.z*radius)+'px)';
  }
  stick.addEventListener('pointerdown',e=>{
    if (moveId!=null || e.button!==0) return;
    e.preventDefault();
    view.focus({preventScroll:true});
    moveId=e.pointerId;
    stick.setPointerCapture(moveId);
    move(e);
  });
  stick.addEventListener('pointermove',move);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    stick.addEventListener(type,e=>{if(e.pointerId===moveId) stopStick()});
  }

  function release() {
    state.keys.clear();
    drag=null;
    stopStick();
    if (locked()) document.exitPointerLock();
  }
  function unavailable() {
    write(help, 'Mouse lock unavailable · Drag to look');
    view.focus({preventScroll:true});
  }
  lockButton.hidden=!canvas.requestPointerLock;
  lockButton.addEventListener('click',()=>{
    view.focus({preventScroll:true});
    try { canvas.requestPointerLock()?.catch(unavailable); }
    catch { unavailable(); }
  });
  document.addEventListener('pointerlockerror',unavailable);
  document.addEventListener('pointerlockchange',()=>{
    if (locked() && !walking()) return release();
    pad.classList.toggle('is-locked',locked());
    write(help, locked() ? 'Esc to release · Shift to run' : 'Drag to look · Shift to run');
    if (!locked()) release();
  });
  document.addEventListener('mousemove',e=>{
    if (locked() && walking()) look(e.movementX,e.movementY,.0026);
  });
  // Dragging remains available on touchscreens and without Pointer Lock.
  stage.addEventListener('pointerdown',e=>{
    if (e.target!==canvas && !e.target.closest('.map-label')) return;
    if (locked() || drag || state.mode==='orbit' || e.button!==0) return;
    view.focus({preventScroll:true});
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,guide:state.mode==='guide'};
    e.target.setPointerCapture(e.pointerId);
    if (drag.guide && state.playing) document.getElementById('guide-play').click();
  });
  stage.addEventListener('pointermove',e=>{
    if (e.pointerId!==drag?.id) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy)<3) return;
    if (drag.guide && !drag.moved) takeControl('walk');
    // Transfer label drags to the canvas. A tap still opens the label.
    if (!drag.moved && e.target!==canvas) canvas.setPointerCapture(e.pointerId);
    drag.moved=true;
    drag.x=e.clientX;
    drag.y=e.clientY;
    if (!walking()) return;
    pad.classList.add('looked');
    const sensitivity=e.pointerType==='touch' ? Math.min(.009,3/canvas.clientWidth) : .005;
    look(dx,dy,sensitivity);
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    stage.addEventListener(type,e=>{
      if (e.pointerId!==drag?.id) return;
      if (type==='lostpointercapture' && canvas.hasPointerCapture(e.pointerId)) return;
      if (drag.guide && !drag.moved && type==='pointerup') takeControl();
      drag=null;
    });
  }
  return {release, locked, stopStick};
}
