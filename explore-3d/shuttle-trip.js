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
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function link(text, href) {
  const a = node('a', text + ' ↗');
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
  return days.map(day => periods[day]).join(' / ');
}

export function setupTripDialog(data, showLeg, showJourney) {
  const get = key => document.getElementById('trip-' + key);
  const dialog = get('dialog'), from = get('from'), to = get('to');
  const period = get('period'), visitor = get('visitor'), walking = get('walk');
  const results = get('results'), status = get('status');
  const plan = createTripPlanner(data);
  const routes = new Map(data.routes.filter(r => r.type === 'shuttle').map(r => [r.id, r]));
  const stops = new Map(data.stops.filter(s => s.kind === 'shuttle').map(s => [s.id, s]));
  const paidOnly = stop => stop.routes.every(id => isPaid(routes.get(id)));
  function name(id) {
    const stop = stops.get(id);
    const qualifier = qualifiers[id] || (paidOnly(stop) ? 'paid' : '');
    return stop.name + (qualifier ? ' · ' + qualifier : '');
  }

  const ids = [...stops.keys()].sort((a, b) => name(a).localeCompare(name(b)));
  for (const select of [from, to]) {
    select.add(new Option('Choose a stop', ''));
    for (const id of ids) select.add(new Option(name(id), id));
  }
  for (const [key, label] of Object.entries(periods)) period.add(new Option(label, key));

  function walk(leg) {
    const li = node('li', '', 'trip-on-foot');
    li.append(node('strong', 'Walk about ' + leg.metres + ' m'),
      node('p', name(leg.from) + ' → ' + name(leg.to)));
    for (const id of [leg.from, leg.to]) {
      const works = stops.get(id).works;
      if (works) li.append(link('Temporary stop', data.notices[works]));
    }
    return li;
  }

  function ride(leg, last) {
    const { route, from: start, to: end } = leg;
    const li = node('li');
    const paid = isPaid(route);
    li.style.setProperty('--bus-color', route.color);
    li.append(node('strong', (paid ? 'Paid ' : 'Bus ') + route.shortName + ' · ' + route.name));
    const notes = [route.note, route.id === 'shuttle-6b' && 'Mon–Fri only',
      route.id === 'shuttle-down' && 'Early mornings only on non-holiday Mon–Sat',
      paid && 'Approximate stops'].filter(Boolean);
    if (notes.length) li.append(node('div', notes.join(' · '), 'trip-note'));
    for (const index of [start, end]) {
      const id = route.stops[index];
      const action = index === start ? 'Board' : last ? 'Get off' : 'Change';
      const step = node('p', action + ' at stop ' + (index + 1) + ' · ' + name(id));
      const works = stops.get(id).works;
      if (works) step.append(' ', link('Temporary stop', data.notices[works]));
      li.append(step);
    }
    const view = node('button', 'View route');
    view.type = 'button';
    view.addEventListener('click', () => {
      dialog.close();
      showLeg(leg);
    });
    li.append(view, link('Timetable', route.official));
    return li;
  }

  function render() {
    results.replaceChildren();
    if (!from.value || !to.value) {
      status.textContent = 'Choose two stops to see bus routes.';
      return;
    }
    if (from.value === to.value) {
      status.textContent = 'You’re already at this stop. No bus needed.';
      return;
    }
    const trips = plan(from.value, to.value, period.value, visitor.checked, walking.checked);
    if (!trips.length) {
      status.textContent = 'No connection found for these stops and services.';
      const canBoard = ids => ids.some(id => routes.get(id).stops.slice(0, -1).includes(from.value));
      const canExit = ids => ids.some(id => routes.get(id).stops.slice(1).includes(to.value));
      let hint = visitor.checked ? 'Choose stops served by the paid minibuses.' :
        walking.checked ? 'Check direction and service availability.' : 'Try including short walks between stops.';
      if (!walking.checked && !canBoard(stops.get(from.value).routes)) hint = name(from.value) + ' is a final stop only.';
      if (!walking.checked && !canExit(stops.get(to.value).routes)) hint = name(to.value) + ' is a departure stop only.';
      results.append(node('p', hint + (period.value === 'all' ? '' : ' Try all service periods.'), 'trip-note'));
      return;
    }
    status.textContent = trips.length === 1 ? '1 option' : trips.length + ' options';
    for (const [i, trip] of trips.entries()) {
      const card = node('details', '', 'trip-card');
      const summary = node('summary');
      const changes = trip.buses - 1;
      const type = changes > 0 ? changes + (changes === 1 ? ' transfer' : ' transfers')
        : trip.metres ? '' : 'Direct';
      const count = trip.stops && trip.stops + (trip.stops === 1 ? ' stop' : ' stops');
      const distance = trip.metres && '~' + trip.metres + ' m on foot';
      const labels = trip.legs.map(({ route }) => route ? (isPaid(route) ? 'Paid ' : '') + route.shortName : 'Walk');
      summary.append(node('strong', labels.join(' → ')),
        node('span', [type, count, distance].filter(Boolean).join(' · ')),
        node('small', trip.buses ? availability(trip.periods) : 'Walk only'));
      const view = node('button', 'Show entire journey', 'trip-show');
      const play = node('button', 'Play journey', 'trip-play');
      play.type = view.type = 'button';
      function open(start) {
        dialog.close();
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

  document.getElementById('shuttle-plan').addEventListener('click', () => dialog.showModal());
  get('close').addEventListener('click', () => dialog.close());
  get('swap').addEventListener('click', () => {
    [from.value, to.value] = [to.value, from.value];
    render();
  });
  for (const input of [from, to, visitor, period, walking]) input.addEventListener('change', render);
  render();
}
