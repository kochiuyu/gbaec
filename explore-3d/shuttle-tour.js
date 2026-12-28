import { attribute, local, option, t, write } from './language.js';
import { createJourneyPlayer } from './journey-player.js';
import { journeyMap } from './shuttle-journey.js';
import { setupTripDialog } from './shuttle-trip.js';
import { createRouteOverview } from './shuttle-overview.js';

// The vehicle owns the clock. The camera, pins and controls all read its
// ordered visits so repeated stops and opposite directions stay distinct.
export function createShuttleTour(data, layer, camera, controls, focus, ground, enable) {
  const get = (name) => document.getElementById('shuttle-' + name);
  const panel = get('panel'), pins = get('pins'), service = get('service');
  const list = get('stops'), details = panel.querySelector('details');
  const follow = get('follow'), play = get('play'), progress = get('progress');
  const overview = createRouteOverview(pins, panel, camera, focus);
  const stops = new Map(data.stops.map((s) => [s.id, s]));
  const groups = new Map();
  const target = camera.position.clone(), delta = target.clone(), screen = target.clone();
  const journeyPanel = document.getElementById('journey');
  const journeyPlay = document.getElementById('journey-play');
  const journeyPlan = document.getElementById('journey-plan');
  let journey = null, player = null, fitting = false;
  let following = false;
  let visits = [], markers = [];
  let lastState = '';

  for (const route of data.routes) {
    if (route.type !== 'shuttle') continue;
    if (!groups.has(route.group)) {
      const group = document.createElement('optgroup');
      attribute(group, 'label', route.group);
      groups.set(route.group, group);
      service.append(group);
    }
    groups.get(route.group).append(option(() => route.shortName + ' · ' + t(route.name), route.id));
  }

  function detach() {
    if (overview.active) overview.close();
    if (journey && !fitting) {
      player.dispose();
      player = null;
      journey = null;
      journeyPanel.hidden = true;
      if (layer.activeBus) layer.activeBus.holder.visible = true;
      pins.replaceChildren(...markers.map(m => m.button));
      lastState = '';
    }
    if (!following) return;
    following = false;
    controls.enablePan = true;
    follow.setAttribute('aria-pressed', 'false');
    write(follow, 'Follow bus');
  }

  function locate(track) {
    const bus = layer.activeBus;
    if (!bus.mesh.visible) layer.seekStop(0, false);
    details.open = false;
    panel.scrollTop = 0;
    const label = () => service.selectedOptions[0].textContent;
    // Keep the bay visible between the hillside blocks at Residences 10 and 11.
    const { x, y, z } = bus.curve.getPointAt(bus.progress, target);
    focus({ pos: [x, y + 38, z + 4.7], look: [x, y, z], fov: 48 }, () => label() + ' · ' + t('Simulated shuttle'));
    if (track) {
      following = true;
      controls.enablePan = false;
      follow.setAttribute('aria-pressed', 'true');
      write(follow, 'Unfollow');
    }
    update();
    projectPins();
  }

  function visit(index) {
    layer.seekStop(index);
    locate(true);
  }

  function startTour() {
    layer.seekStop(0, false);
    locate(true);
  }

  function buildPins(curve) {
    // Several services return to the very same platform. A shared pin
    // cycles through the calls there, including the final stop of a loop.
    markers = [];
    for (const [index, { point }] of curve.visits.entries()) {
      const shared = markers.find((m) => m.point.distanceTo(point) < 0.5);
      if (shared) {
        shared.indices.push(index);
        continue;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'shuttle-pin';
      const indices = [index];
      button.addEventListener('click', () => {
        const next = layer.activeBus.nextStop;
        visit(indices.find((i) => i >= next) ?? indices[0]);
      });
      markers.push({ button, point, indices });
    }
    pins.replaceChildren(...markers.map(({ button, indices }) => {
      write(button, indices.map((i) => i + 1).join('/'));
      const hint = () => indices.map(i => (i+1) + ' · ' + t(visits[i].name)).join(' / ');
      attribute(button, 'title', hint);
      attribute(button, 'aria-label', hint);
      return button;
    }));
  }

  function projectPins() {
    if (pins.hidden) return;
    if (player?.tracking) return player.project();
    if (overview.active) return overview.move(layer.activeBus);
    // The pin layer and the WebGL canvas share the stage's CSS bounds.
    // Projection includes the current tilt, orbit and each stop's deck height.
    const w = pins.clientWidth, h = pins.clientHeight;
    for (const { button, point } of markers) {
      screen.copy(point).project(camera);
      button.hidden = Math.abs(screen.x) > 1 || Math.abs(screen.y) > 1 || Math.abs(screen.z) > 1;
      if (button.hidden) continue;
      const x = (1 + screen.x) * w / 2, y = (1 - screen.y) * h / 2;
      button.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%, -100%)';
    }
  }

  function choose(leg = null) {
    get('leg').hidden = !leg;
    const route = data.routes.find((r) => r.id === service.value);
    layer.selectShuttle(route.id);
    visits = route.stops.map((id) => stops.get(id));
    lastState = '';
    details.open = false;
    const paid = route.group === 'Paid Shuttle Light Bus';
    const access = paid ? 'Visitors welcome · Paid shuttle · Approximate stops' : 'CUHK students and staff only';
    write(get('access'), () => [access, route.note, visits.some((s) => s.works) && 'Temporary stops during works']
      .filter(Boolean).map(t).join(' · '));
    write(get('summary'), () => local('All ' + visits.length + ' stops & timetable', '全部 ' + visits.length + ' 個車站及時間表'));
    list.replaceChildren(...visits.map((stop, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      write(button, stop.name);
      button.addEventListener('click', () => visit(index));
      item.append(button);
      if (stop.works) {
        const notice = document.createElement('a');
        notice.href = data.notices[stop.works];
        notice.target = '_blank';
        notice.rel = 'noopener';
        write(notice, 'Temporary stop ↗');
        item.append(' · ', notice);
      }
      return item;
    }));
    get('source').href = route.official;
    panel.style.setProperty('--route-color', route.color);
    buildPins(layer.services.get(route.id).curve);
    if (leg) {
      layer.seekStop(leg.from);
      const end = markers.find(marker => marker.indices.includes(leg.to));
      end.button.classList.add('is-destination');
      const destination = visits[leg.to].name;
      write(get('leg'), () => local('Board at stop ' + (leg.from + 1) + ' → Exit at ' + (leg.to + 1),
        '第 ' + (leg.from + 1) + ' 站上車 → 第 ' + (leg.to + 1) + ' 站下車') + ' · ' + t(destination));
    }
    pins.style.setProperty('--route-color', route.color);
    showRoute();
  }

  function showRoute() {
    if (panel.hidden || !layer.activeBus) return;
    detach();
    details.open = false;
    panel.scrollTop = 0;
    update();
    overview.show(layer.activeBus.curve, markers, () => service.selectedOptions[0].textContent + ' · ' + t('Full route'));
    projectPins();
  }

  function toggleJourney(restart = false) {
    fitting = true;
    try {
      player.toggle(restart, focus);
    } finally {
      fitting = false;
    }
    panel.scrollTop = 0;
  }

  function fitJourney() {
    if (player.tracking) {
      player.leave();
      pins.replaceChildren(...journey.markers.map(m => m.button));
    }
    // Focusing the campus resets ordinary tours via jumpTo → detach.
    fitting = true;
    try {
      overview.show(journey, journey.markers, 'Entire journey');
    } finally {
      fitting = false;
    }
  }

  function showJourney(trip, name, reopen, start) {
    detach();
    details.open = false;
    journey = journeyMap(trip, name, layer, data, document.getElementById('journey-steps'), ground);
    player = createJourneyPlayer(trip, journey, name, layer, pins, camera, controls);
    layer.activeBus.holder.visible = false;
    pins.replaceChildren(...journey.markers.map(m => m.button));
    journeyPanel.hidden = false;
    panel.scrollTop = 0;
    journeyPlan.onclick = () => {
      player.pause();
      reopen();
    };
    if (start) toggleJourney();
    else fitJourney();
    journeyPlay.focus({ preventScroll: true });
  }
  journeyPlay.addEventListener('click', () => toggleJourney());
  document.getElementById('journey-restart').addEventListener('click', () => toggleJourney(true));
  document.getElementById('journey-speed').addEventListener('change', () => player.setSpeed());
  document.getElementById('journey-fit').addEventListener('click', fitJourney);
  document.getElementById('journey-close').addEventListener('click', () => {
    showRoute();
    service.focus({ preventScroll: true });
  });

  function update(dt = 0) {
    if (player) return player.update(dt);
    const bus = layer.activeBus;
    if (!bus) return;
    const { curve, nextStop, paused } = bus;
    if (following) {
      // Move the entire orbit by the distance travelled on the road.
      // No chords across hairpins and no camera reset after a pinch or drag.
      curve.getPointAt(bus.progress, target);
      camera.position.add(delta.subVectors(target, controls.target));
      controls.target.copy(target);
      camera.updateMatrixWorld();
    }
    const current = nextStop - 1;
    const atStop = bus.progress === curve.visits[current].progress;
    const finished = nextStop === visits.length;
    const key = [current, atStop, paused, bus.singleTrip].join('/');
    // Avoid sending per-frame mutations to the live stop announcement.
    const value = Math.round(bus.progress * 1000) / 1000;
    if (progress.value !== value) progress.value = value;
    if (key === lastState) return;
    lastState = key;
    write(get('count'), () => local((atStop ? 'Stop ' : 'From stop ') + nextStop + ' of ' + visits.length,
      (atStop ? '停靠 ' : '駛離 ') + nextStop + ' / ' + visits.length));
    write(get('left'), () => finished ? t('Terminus') : local((visits.length-nextStop) + ' remaining', '餘下 ' + (visits.length-nextStop) + ' 站'));
    write(get('current'), visits[current].name);
    const nextName = visits[nextStop]?.name;
    write(get('next-name'), () => finished
      ? t(bus.singleTrip ? 'Tour complete' : 'Next departure shortly')
      : local('Next · ', '下一站 · ') + t(nextName));
    get('prev').disabled = current === 0 && atStop;
    get('next').disabled = finished;
    write(play, finished ? 'Replay' : paused ? 'Resume' : 'Pause');
    for (const [i, item] of Array.from(list.children).entries()) {
      if (i === current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    }
    for (const { button, indices } of markers) {
      button.classList.toggle('is-current', indices.includes(current));
    }
  }

  get('prev').addEventListener('click', () => {
    const { curve, nextStop, progress } = layer.activeBus;
    const current = nextStop - 1;
    visit(progress === curve.visits[current].progress ? current - 1 : current);
  });
  get('next').addEventListener('click', () => visit(layer.activeBus.nextStop));
  get('overview').addEventListener('click', showRoute);
  controls.addEventListener('start', () => {
    if (!journey && overview.active) overview.close();
  });
  const resize = new ResizeObserver(() => {
    if (overview.active && !details.open) journey ? fitJourney() : showRoute();
  });
  resize.observe(pins);
  resize.observe(panel);
  resize.observe(document.querySelector('.explore-hud'));
  get('find').addEventListener('click', () => locate(following));
  follow.addEventListener('click', () => {
    if (following) detach();
    else {
      const bus = layer.activeBus;
      if (bus.progress === 1) return startTour();
      layer.setPlayback(bus.paused);
      locate(true);
    }
  });
  play.addEventListener('click', () => {
    const bus = layer.activeBus;
    if (bus.progress === 1) return startTour();
    layer.setPlayback(!bus.paused);
    update();
  });
  get('tour').addEventListener('click', startTour);
  get('speed').addEventListener('change', (event) => layer.setSpeed(Number(event.target.value)));
  const openBuildings = setupTripDialog(data, layer.services, enable, (leg) => {
    detach();
    service.value = leg.route.id;
    choose(leg);
  }, showJourney);
  service.addEventListener('change', () => choose());
  choose();

  function setVisible(visible) {
    if (visible === !panel.hidden) return;
    panel.hidden = pins.hidden = !visible;
    if (!visible) {
      detach();
      get('leg').hidden = true;
      pins.querySelector('.is-destination')?.classList.remove('is-destination');
    } else {
      lastState = '';
      details.open = false;
      update();
      projectPins();
    }
  }

  return {
    setVisible, update, projectPins, detach, showRoute, openBuildings,
    get following() { return following || !!player?.tracking; },
    get playingJourney() { return !!player?.tracking; },
    get overview() { return overview.active; },
  };
}
