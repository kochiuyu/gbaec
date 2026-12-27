import { Vector3, Spherical, MathUtils } from 'three';

export function mapHint() {
  return matchMedia('(pointer: coarse)').matches
    ? 'Drag to pan · Pinch to zoom · Twist to rotate · Slide two fingers to tilt'
    : 'Drag to pan · Scroll to zoom · Right-drag to rotate and tilt';
}

// Use the canvas rectangle, including the header inset. Work on the horizontal
// plane through the current focus so a drag never pans straight into the sky.
export function bindMapControls({canvas, controls, enabled, begin, constrain, pick, adjust}) {
  const stage = canvas.closest('main');
  const camera = controls.object, target = controls.target;
  const points = new Map();
  const onMap = e => e.target === canvas || e.target.closest('.map-label');
  const clamp = MathUtils.clamp;
  let start, dragged, action, pair;
  const offset = () => new Spherical().setFromVector3(camera.position.clone().sub(target));

  function ground(x,y) {
    const box = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    const ray = new Vector3(2*(x-box.left)/box.width-1, 1-2*(y-box.top)/box.height, .5)
      .unproject(camera).sub(camera.position).normalize();
    if (ray.y > -.09) return null;
    return ray.multiplyScalar((target.y-camera.position.y)/ray.y).add(camera.position);
  }

  function translate(delta) {
    const previous = target.clone();
    target.add(delta);
    constrain();
    camera.position.add(target.clone().sub(previous));
    controls.update();
  }

  function pan(x,y,u,v) {
    const from = ground(x,y), to = ground(u,v);
    if (from && to) return translate(from.sub(to));
    // Above the horizon, use the scale and heading at the map centre.
    const scale = 2*controls.getDistance()*Math.tan(camera.fov*Math.PI/360)/canvas.clientHeight;
    translate(new Vector3(x-u,0,y-v).applyAxisAngle(camera.up,controls.getAzimuthalAngle()).multiplyScalar(scale));
  }

  function place(s, anchor, x, y) {
    s.radius = clamp(s.radius,controls.minDistance,controls.maxDistance);
    s.phi = clamp(s.phi,controls.minPolarAngle,controls.maxPolarAngle);
    camera.position.setFromSpherical(s).add(target);
    controls.update();
    const next = anchor && ground(x,y);
    if (next) translate(anchor.sub(next));
  }

  function zoom(x,y,scale) {
    const s = offset();
    s.radius *= scale;
    place(s,ground(x,y),x,y);
  }

  function fingers() {
    const [a,b] = points.values();
    const dx=b.x-a.x, dy=b.y-a.y;
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(dy,dx),distance:Math.max(8,Math.hypot(dx,dy))};
  }

  // Evaluate both fingers against one starting pose. Browsers report each
  // pointer separately, even when the two fingers are moving in parallel.
  function pinch() {
    const now = fingers();
    const dx=now.x-pair.x, dy=now.y-pair.y;
    const angle = now.angle-pair.angle;
    const twist = Math.atan2(Math.sin(angle), Math.cos(angle));
    if (!pair.mode) {
      const spread = Math.abs(now.distance-pair.distance);
      const arc = Math.abs(twist)*pair.distance;
      if (Math.max(Math.abs(dy),Math.abs(dx),spread,arc)<6) return;
      // The first pointer event can look like a large twist during a
      // fast parallel swipe. Only commit to a gesture after both moved.
      const bothMoved = [...points.values()].every((p,i) =>
        Math.hypot(p.x-pair.initial[i].x,p.y-pair.initial[i].y)>2);
      if (bothMoved) pair.mode = Math.abs(dy)>Math.max(Math.abs(dx),spread*.7,arc*.7) ? 'tilt' : 'zoom';
    }
    const s = pair.offset.clone();
    target.copy(pair.target);
    if (pair.mode==='tilt') {
      s.phi -= dy*3/canvas.clientHeight;
      place(s);
    } else {
      s.theta += twist;
      s.radius *= pair.distance/now.distance;
      place(s,pair.anchor?.clone(),now.x,now.y);
    }
  }

  // Suppress native scroll inertia on the 3D surface. Otherwise a fast
  // two-finger swipe can consume the next tap on a toolbar button.
  canvas.parentElement.addEventListener('touchmove', e => {
    if (e.cancelable) e.preventDefault();
  }, {passive:false});
  stage.addEventListener('pointerdown', e => {
    if (!enabled() || !onMap(e)) return;
    // Leave the stock orbit gestures to interior and bus follow cameras.
    e.stopPropagation();
    if (points.size>=2) return;
    if (!points.size) {
      canvas.parentElement.focus({preventScroll:true});
      start = {x:e.clientX,y:e.clientY};
      action = e.button===1 || e.button===2 || e.ctrlKey || e.shiftKey || e.metaKey ? 'rotate' : 'pan';
      dragged = false;
    }
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    e.target.setPointerCapture(e.pointerId);
    if (points.size===2) {
      dragged=true;
      begin();
      pair=fingers();
      pair.initial=[...points.values()].map(p=>({...p}));
      Object.assign(pair,{target:target.clone(),offset:offset(),anchor:ground(pair.x,pair.y)});
    }
  },true);
  stage.addEventListener('pointermove', e => {
    const p=points.get(e.pointerId);
    if (!p || !enabled()) return;
    const x=e.clientX,y=e.clientY;
    if (!dragged) {
      if (Math.hypot(x-start.x,y-start.y)<4) return;
      begin();
      dragged=true;
      canvas.classList.add('panning');
    }
    const dx=x-p.x,dy=y-p.y;
    p.x=x;
    p.y=y;
    if (points.size===2) pinch();
    else if (action==='pan') pan(x-dx,y-dy,x,y);
    else {
      const s=offset();
      s.theta-=dx*5/canvas.clientHeight;
      s.phi-=dy*3/canvas.clientHeight;
      place(s);
    }
  },true);
  function end(e) {
    if (!points.delete(e.pointerId)) return;
    if (!points.size) {
      canvas.classList.remove('panning');
      if (enabled() && !dragged && action==='pan' && e.type==='pointerup' && e.target===canvas) pick(e);
    }
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(event,end,true);
  stage.addEventListener('click',e=>{
    if (enabled() && dragged && e.detail && onMap(e)) e.stopPropagation();
  },true);
  stage.addEventListener('contextmenu',e=>{if (onMap(e)) e.preventDefault()});
  stage.addEventListener('wheel',e=>{
    if (!enabled() || !onMap(e)) return;
    e.preventDefault();
    e.stopPropagation();
    begin();
    const unit = e.deltaMode===1 ? 16 : e.deltaMode===2 ? canvas.clientHeight : 1;
    zoom(e.clientX,e.clientY,Math.exp(clamp(e.deltaY*unit*(e.ctrlKey ? .009 : .0018),-.65,.65)));
  },{capture:true,passive:false});
  stage.addEventListener('dblclick',e=>{
    if (enabled() && e.target===canvas && !dragged) {
      begin();
      zoom(e.clientX,e.clientY,e.shiftKey ? 2 : .5);
    }
  });
  return {
    clear() {
      points.clear();
      dragged=false;
      canvas.classList.remove('panning');
    },
    key(e) {
      if (!enabled()) return;
      const zoom = {Equal:'in',NumpadAdd:'in',Minus:'out',NumpadSubtract:'out'};
      if (zoom[e.code]) return adjust(zoom[e.code]);
      const delta = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.code];
      if (!delta) return;
      e.preventDefault();
      begin();
      const [dx,dy]=delta;
      if (e.shiftKey) {
        const s=offset();
        s.theta+=dx*.12;
        s.phi-=dy*.09;
        place(s);
      } else {
        const rect=canvas.getBoundingClientRect();
        const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
        pan(x,y,x-dx*42,y-dy*42);
      }
    },
  };
}
