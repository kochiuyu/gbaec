import { local, t, write } from './language.js';
// A ride uses the normal shuttle clock, including its two-second stop holds.
// Walks use distance along the very same polyline as the journey overview.
export function createJourneyPlayer(trip, map, name, layer, pins, camera, controls) {
  const get = id => document.getElementById('journey-' + id);
  const play = get('play'), speed = get('speed'), progress = get('progress');
  const current = get('current'), next = get('next'), stage = get('stage');
  const position = camera.position.clone(), delta = position.clone();
  const paths = map.traces.map((trace, i) => {
    const leg = trip.legs[i];
    const distances = [0];
    if (leg.route) {
      const { curve } = layer.services.get(leg.route.id);
      const length = (curve.visits[leg.to].progress - curve.visits[leg.from].progress) * curve.length;
      return { ...trace, leg, length };
    }
    for (let j = 1; j < trace.points.length; j++) {
      distances.push(distances[j - 1] + trace.points[j].distanceTo(trace.points[j - 1]));
    }
    return { ...trace, leg, distances, length: distances.at(-1) };
  });
  const total = paths.reduce((sum, p) => sum + p.length, 0);
  let index = -1, path, bus, travelled = 0, distance = 0, hold = 0;
  let paused = true, finished = false, tracking = false, lastCall = '';

  // Keep the transfer visible above trees. No vehicle is drawn on a walk.
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<polyline stroke="white" stroke-width="8"/>' +
    '<polyline stroke="#006b60" stroke-width="5" stroke-dasharray="4 8"/>' +
    '<circle cx="50%" cy="50%" r="9" fill="#006b60" stroke="white" stroke-width="4"/>';
  function project() {
    if (!tracking || !path.walk) return;
    const w = pins.clientWidth, h = pins.clientHeight;
    const points = path.points.map(point => {
      const p = delta.copy(point).project(camera);
      return (1 + p.x) * w / 2 + ',' + (1 - p.y) * h / 2;
    }).join(' ');
    svg.children[0].setAttribute('points', points);
    svg.children[1].setAttribute('points', points);
  }

  function begin(i) {
    index = i;
    path = paths[i];
    const { leg } = path;
    distance = 0;
    hold = path.walk ? 1 : 0;
    position.copy(path.points[0]);
    bus = layer.journeyRide(leg);
    if (bus) bus.speed = Number(speed.value);
    if (path.walk) pins.append(svg);
    else svg.remove();
    lastCall = '';
    write(stage, () => local('Leg ' + (i+1) + ' of ' + paths.length, '第 ' + (i+1) + ' / ' + paths.length + ' 段') + ' · ' + paths[i].label());
    stage.style.color = path.color;
    progress.style.accentColor = path.color;
  }

  function announce() {
    const { leg } = path;
    const at = bus ? bus.nextStop - 1 : 0;
    const stopped = !bus || bus.curve.visits[at].progress === bus.progress;
    const arrived = bus ? at === leg.to : distance >= path.length && hold <= 0;
    const key = [at, stopped, arrived, finished].join('/');
    if (lastCall === key) return;
    lastCall = key;
    if (bus) {
      write(current, () => (stopped ? local('At ', '停靠 ') : local('From ', '由 ')) + name(leg.route.stops[at]));
      if (!arrived) write(next, () => local('Next · ', '下一站 · ') + name(leg.route.stops[at+1]));
    } else {
      write(current, () => (arrived ? '' : local('Walk to ', '步行前往')) + name(leg.to));
      write(next, () => local('From ', '由 ') + name(leg.from));
    }
    if (arrived) {
      const following = paths[index + 1];
      write(next, () => following ? local('Next · ', '下一段 · ') + following.label() : t(finished ? 'Journey complete' : 'Destination'));
    }
  }

  function update(dt) {
    if (!tracking) return;
    const step = Math.max(0, Math.min(dt, 0.05));
    const { leg, points, distances, length } = path;
    if (!paused) {
      if (bus) {
        const { curve, progress } = bus;
        curve.getPointAt(progress, position);
        distance = (progress - curve.visits[leg.from].progress) * curve.length;
        // The layer pauses at this leg's exit, even in the middle of a loop.
        if (bus.nextStop - 1 === leg.to) bus.hold -= step;
      } else if (hold > 0) {
        hold -= step;
      } else if (distance < length) {
        distance = Math.min(length, distance + step * Number(speed.value) * 0.8);
        let j = 1;
        while (distances[j] < distance) j++;
        const span = distances[j] - distances[j - 1];
        position.lerpVectors(points[j - 1], points[j], span ? (distance - distances[j - 1]) / span : 1);
      }
      const arrived = bus ? bus.nextStop - 1 === leg.to : distance === length;
      if (arrived && (bus ? bus.hold : hold) <= 0) {
        if (index + 1 < paths.length) {
          travelled += length;
          begin(index + 1);
        } else {
          paused = finished = true;
          write(play, 'Replay');
        }
      }
      progress.value = finished ? 1 : (travelled + distance) / (total || 1);
    }
    camera.position.add(delta.subVectors(position, controls.target));
    controls.target.copy(position);
    camera.updateMatrixWorld();
    announce();
  }

  function pause() {
    if (paused) return;
    paused = true;
    if (bus) bus.paused = true;
    write(play, 'Resume');
  }

  function track(restart, focus) {
    if (restart || finished || index < 0) {
      travelled = 0;
      finished = false;
      begin(0);
    }
    if (!tracking || restart) {
      pins.replaceChildren();
      if (path.walk) pins.append(svg);
      const { x, y, z } = position;
      focus({ pos: [x, y + 38, z + 4.7], look: [x, y, z], fov: 48 }, 'Journey playback');
    }
    tracking = true;
    pins.classList.add('is-playing');
    controls.enablePan = false;
    get('now').hidden = get('restart').hidden = false;
    get('steps').hidden = true;
    paused = false;
    if (bus) {
      bus.holder.visible = true;
      bus.paused = bus.nextStop - 1 === path.leg.to;
    }
    write(play, 'Pause');
    update(0);
    project();
  }

  function leave() {
    pause();
    if (bus) bus.holder.visible = false;
    tracking = false;
    pins.classList.remove('is-playing');
    controls.enablePan = true;
    svg.remove();
    get('now').hidden = get('restart').hidden = true;
    get('steps').hidden = false;
  }

  function dispose() {
    leave();
    layer.journeyRide(null);
    write(play, 'Play journey');
  }

  return {
    update, project, leave, dispose, pause,
    setSpeed() { if (bus) bus.speed = Number(speed.value); },
    toggle(restart, focus) {
      if (!restart && !paused) pause();
      else track(restart, focus);
    },
    get tracking() { return tracking; },
  };
}
