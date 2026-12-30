import { language, local, onLanguageChange, option, t } from './language.js';
import { guideForArrival, tactileGuide, entranceChoices, entranceNote, entranceGuide, buildingPhoto } from './building-entrances.js';
import { buildings, buildingName } from './building-directory.js';
import { createBuildingPlanner, placeId } from './building-planner.js';
import { createTripPlanner, isPaid, periods } from './shuttle-planner.js';

// Similar names do not necessarily mean the same boarding point.
const qualifiers = {
  'bus-piazza': 'Routes 2 and 2S',
  'bus-piazza-end': 'from campus',
  'bus-pgh1': 'outbound',
  'bus-pgh1-back': 'station-bound',
  'bus-admin': 'towards S.H. Ho',
  'bus-admin-east': 'Route 8',
  'bus-yiap': 'departures',
  'bus-shaw-up': 'regular',
  'bus-shaw-down': 'regular',
  'bus-shaw-west': 'temporary',
  'bus-shaw-east': 'temporary',
};

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = t(text);
  if (className) el.className = className;
  return el;
}

function link(text, href) {
  const a = node('a', t(text) + ' ↗');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

function availability(days) {
  if (days.length === Object.keys(periods).length) return 'Daily';
  if (days.includes('teaching') && days.includes('saturday') && days.includes('break')) {
    return days.includes('holiday') ? 'Daytime · daily' : 'Daytime · Mon–Sat';
  }
  if (days.length === 2 && days.includes('saturday') && days.includes('teaching')) return 'Teaching day · Mon–Sat';
  return days.map(day => t(periods[day])).join(' / ');
}

export function setupTripDialog(data, services, enable, showLeg, showJourney) {
  const get = key => document.getElementById('trip-' + key);
  const dialog = get('dialog');
  const stopPair = [get('from'), get('to')];
  const buildingPair = [get('building-from'), get('building-to')];
  const doors = [get('entrance-from'), get('entrance-to')];
  let [from, to] = stopPair;
  let buildingMode = false;
  // Exit B is a pedestrian destination, separate from the shuttle stop
  // and from the directory of CUHK buildings.
  const places = new Map(buildings.map(p => [placeId(p), p]));
  places.set('place-station-b', { routeKey: 'station-b', name: 'University Station · Exit B', zh: '大學站 B 出口' });
  const planBuildings = createBuildingPlanner(data, services);
  const period = get('period'), visitor = get('visitor'), walking = get('walk');
  const results = get('results'), status = get('status');
  const plan = createTripPlanner(data);
  const routes = new Map(data.routes.filter(r => r.type === 'shuttle').map(r => [r.id, r]));
  const stops = new Map(data.stops.filter(s => s.kind === 'shuttle').map(s => [s.id, s]));
  const paidOnly = stop => stop.routes.every(id => isPaid(routes.get(id)));
  function name(id) {
    if (places.has(id)) return buildingName(places.get(id));
    const stop = stops.get(id);
    const qualifier = qualifiers[id] || (paidOnly(stop) ? 'paid' : '');
    return t(stop.name) + (qualifier ? ' · ' + t(qualifier) : '');
  }

  const ids = [...stops.keys()].sort((a, b) => name(a).localeCompare(name(b)));
  for (const select of [from, to]) {
    select.add(option('Choose a stop', ''));
    for (const id of ids) select.add(option(() => name(id), id));
  }
  const sorted = [...places.values()].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  for (const select of buildingPair) {
    select.add(option('Choose a building', ''));
    for (const place of sorted) {
      const label = () => buildingName(place);
      select.add(option(label, placeId(place)));
    }
  }
  for (const [key, label] of Object.entries(periods)) period.add(option(label, key));

  function walk(leg) {
    const li = node('li', '', 'trip-on-foot');
    li.append(node('strong', leg.metres ? local('Walk about ' + leg.metres + ' m', '步行約 ' + leg.metres + ' 米') : 'Shared approach'),
      node('p', name(leg.from) + ' → ' + name(leg.to)));
    if (leg.roads?.length) li.append(node('p', local('Via ', '途經') + leg.roads.map(t).join(' → '), 'trip-note'));
    for (const id of [leg.from, leg.to]) {
      if (places.has(id)) {
        const access = id === leg.from ? leg.fromAccess : leg.toAccess;
        const note = node('p', (id === leg.from ? local('Start · ','出發 · ') : local('Arrive · ','到達 · ')) + t(entranceNote(id, access)) + local('.', '。'), 'trip-note');
        const photo = buildingPhoto(access) || buildingPhoto(id);
        if (photo) note.append(' ', link('CUHK photo', photo));
        const guideUrl = guideForArrival(id, access, language);
        if (guideUrl) note.append(' ', link('CUHK facilities', guideUrl));
        const guide = entranceGuide(id);
        if (guide) note.append(' ', link('Entrance guide (PDF)', guide.url));
        const tactile = tactileGuide(id);
        if (tactile) note.append(' ', link('Tactile paths (PDF)', tactile.url));
        li.append(note);
      }
      if (places.get(id)?.approximate) li.append(node('p', name(id) + local(' location is approximate.', '的位置僅供參考。'), 'trip-note'));
      const works = stops.get(id)?.works;
      if (works) li.append(link('Temporary stop', data.notices[works]));
    }
    return li;
  }

  function ride(leg, last) {
    const { route, from: start, to: end } = leg;
    const li = node('li');
    const paid = isPaid(route);
    li.style.setProperty('--bus-color', route.color);
    li.append(node('strong', (paid ? local('Paid ','收費小巴 ') : local('Bus ','校巴 ')) + route.shortName + ' · ' + t(route.name)));
    const notes = [route.note, route.id === 'shuttle-6b' && 'Mon–Fri only',
      route.id === 'shuttle-down' && 'Early mornings only on non-holiday Mon–Sat',
      paid && 'Approximate stops'].filter(Boolean);
    if (notes.length) li.append(node('div', notes.map(t).join(' · '), 'trip-note'));
    for (const index of [start, end]) {
      const id = route.stops[index];
      const action = index === start ? 'Board' : last ? 'Get off' : 'Change';
      const step = node('p', local(action + ' at stop ' + (index + 1), '第 ' + (index + 1) + ' 站' + t(action)) + ' · ' + name(id));
      const works = stops.get(id).works;
      if (works) step.append(' ', link('Temporary stop', data.notices[works]));
      li.append(step);
    }
    const view = node('button', 'View route');
    view.type = 'button';
    view.addEventListener('click', () => {
      dialog.close();
      enable();
      showLeg(leg);
    });
    li.append(view, link('Timetable', route.official));
    return li;
  }

  function render() {
    results.replaceChildren();
    if (!from.value || !to.value) {
      status.textContent = t(buildingMode ? 'Choose two buildings to compare walking and bus routes.'
        : 'Choose two stops to see bus routes.');
      return;
    }
    if (from.value === to.value) {
      status.textContent = t(buildingMode ? 'Choose a different destination building.'
        : 'You’re already at this stop. No bus needed.');
      return;
    }
    const search = buildingMode ? planBuildings : plan;
    const trips = search(from.value, to.value, period.value, visitor.checked, walking.checked,
      ...(buildingMode ? doors.map(d => d.value) : []));
    if (!trips.length) {
      if (buildingMode) {
        status.textContent = t('No mapped connection found.');
        return;
      }
      status.textContent = t('No connection found for these stops and services.');
      const canBoard = ids => ids.some(id => routes.get(id).stops.slice(0, -1).includes(from.value));
      const canExit = ids => ids.some(id => routes.get(id).stops.slice(1).includes(to.value));
      let hint = visitor.checked ? 'Choose stops served by the paid minibuses.' :
        walking.checked ? 'Check direction and service availability.' : 'Try including short walks between stops.';
      if (!walking.checked && !canBoard(stops.get(from.value).routes)) hint = name(from.value) + local(' is a final stop only.', '只供下車。');
      if (!walking.checked && !canExit(stops.get(to.value).routes)) hint = name(to.value) + local(' is a departure stop only.', '只供上車。');
      results.append(node('p', t(hint) + (period.value === 'all' ? '' : local(' Try all service periods.', '請試試所有服務時段。')), 'trip-note'));
      return;
    }
    status.textContent = local(trips.length === 1 ? '1 option' : trips.length + ' options', trips.length + ' 個選擇');
    if (buildingMode) {
      status.textContent = t(trips.length > 1 ? 'Suggested routes · best match first'
        : trips[0].metres ? 'Walking route · no bus option reduces walking for these services.'
        : 'These locations share a mapped approach.');
    }
    for (const [i, trip] of trips.entries()) {
      const card = node('details', '', 'trip-card');
      const summary = node('summary');
      const changes = trip.buses - 1;
      const type = changes > 0 ? local(changes + (changes === 1 ? ' transfer' : ' transfers'), '轉車 ' + changes + ' 次')
        : buildingMode ? (trip.buses ? 'No transfer' : '') : trip.metres ? '' : 'Direct';
      const count = trip.stops && trip.stops + local(trip.stops === 1 ? ' stop' : ' stops', ' 站');
      const distance = trip.metres && local('~' + trip.metres + ' m on foot', '步行約 ' + trip.metres + ' 米');
      const labels = trip.legs.map(({ route }) => route ? (isPaid(route) ? local('Paid ', '收費 ') : '') + route.shortName : t('Walk'));
      const title = buildingMode && !trip.buses ? 'Walk only' : labels.join(' → ');
      summary.append(node('strong', title),
        node('span', [t(type), count, distance].filter(Boolean).join(' · ')),
        node('small', trip.buses ? availability(trip.periods) : buildingMode ? 'Mapped walking route' : 'Walk only'));
      const view = node('button', 'Show entire journey', 'trip-show');
      const play = node('button', 'Play journey', 'trip-play');
      play.type = view.type = 'button';
      function open(start) {
        dialog.close();
        enable();
        showJourney(trip, name, () => {
          dialog.showModal();
          (start ? play : view).focus();
        }, start);
      }
      view.addEventListener('click', () => open(false));
      play.addEventListener('click', () => open(true));
      const steps = node('ol');
      trip.legs.forEach((leg, j) => steps.append(leg.route ? ride(leg, !trip.legs[j + 1]?.route) : walk(leg)));
      const actions = node('div', '', 'trip-actions');
      actions.append(view, play);
      card.append(summary, actions, steps);
      card.open = i === 0;
      results.append(card);
    }
  }

  function refreshDoors(index, pinned = doors[index].value) {
    const select = doors[index];
    const id = buildingPair[index].value;
    const choices = id ? entranceChoices(id) : [];
    select.parentNode.hidden = !buildingMode || choices.length < 2;
    select.replaceChildren();
    if (choices.length < 2) return;
    if (id === 'place-136') select.add(option('Auto · recommended entrance', ''));
    else if (choices.filter(c => !c.manual).length > 1) select.add(option('Auto · shortest approach', ''));
    for (const { key, label } of choices) select.add(option(label, key));
    if (choices.some(c => c.key === pinned)) select.value = pinned;
  }

  function mode(building) {
    buildingMode = building;
    [from, to] = building ? buildingPair : stopPair;
    for (const input of stopPair) input.hidden = building;
    for (const input of buildingPair) input.hidden = !building;
    refreshDoors(0);
    refreshDoors(1);
    get('stops').setAttribute('aria-pressed', String(!building));
    get('buildings').setAttribute('aria-pressed', String(building));
    get('access').hidden = !building;
    render();
  }
  get('stops').addEventListener('click', () => mode(false));
  get('buildings').addEventListener('click', () => mode(true));
  document.getElementById('shuttle-plan').addEventListener('click', () => {
    mode(false);
    dialog.showModal();
  });
  get('close').addEventListener('click', () => dialog.close());
  get('swap').addEventListener('click', () => {
    [from.value, to.value] = [to.value, from.value];
    if (buildingMode) {
      const [a, b] = doors.map(d => d.value);
      refreshDoors(0, b);
      refreshDoors(1, a);
    }
    render();
  });
  buildingPair.forEach((input, i) => input.addEventListener('change', () => {
    refreshDoors(i, '');
    render();
  }));
  for (const input of [...stopPair, ...doors, visitor, period, walking]) input.addEventListener('change', render);
  onLanguageChange(render);
  render();
  return (place, side = 0, entrance) => {
    if (place) {
      const other = 1 - side;
      if (buildingPair[side].value !== place) doors[side].value = '';
      buildingPair[side].value = place;
      if (buildingPair[other].value === place) buildingPair[other].value = '';
      if (entrance) {
        buildingMode = true;
        refreshDoors(side, entrance);
      }
    }
    mode(true);
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}
