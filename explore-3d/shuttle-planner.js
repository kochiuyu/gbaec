// CUHK Transport Office service groups (see each route's official link).
// Keep teaching, non-teaching, night and holiday patterns separate even
// when searching across all periods. This is a stop-order planner, not a
// departure-time prediction.
export const periods = {
  teaching: 'Teaching day · Mon–Fri',
  saturday: 'Teaching Saturday',
  break: 'Non-teaching day · Mon–Sat',
  night: 'Night · Mon–Sat',
  holiday: 'Sunday or public holiday',
};

export function isPaid(route) {
  return route.group === 'Paid Shuttle Light Bus';
}

function operates(route, period) {
  if (isPaid(route)) return route.id !== 'shuttle-down' || period !== 'night';
  if (period === 'night') return route.shortName === 'N';
  if (period === 'holiday') return route.shortName === 'H';
  const teaching = period === 'teaching' || period === 'saturday';
  if (route.id === 'shuttle-6b') return period === 'teaching';
  if (route.group === 'Meet-class bus') return teaching;
  if (route.shortName === '8') return route.id === (teaching ? 'shuttle-8' : 'shuttle-8b');
  return route.group === 'Campus shuttle';
}

function compare(a, b) {
  return a.legs.length - b.legs.length || a.stops - b.stops;
}

export function createTripPlanner(data) {
  // One edge is a single ride. Preserve both visit indices so a loop never
  // skips the terminus or sends the passenger backwards along the route.
  const rides = new Map();
  for (const route of data.routes) {
    if (route.type !== 'shuttle') continue;
    route.stops.forEach((id, from) => {
      if (!rides.has(id)) rides.set(id, []);
      for (let to = from + 1; to < route.stops.length; to++) {
        if (route.stops[to] !== id) rides.get(id).push({ route, from, to });
      }
    });
  }

  function search(origin, destination, period, visitors) {
    const seen = new Set();
    let frontier = new Map([[origin, { legs: [], stops: 0 }]]);
    // Each round adds one boarding. Finish the whole round to keep the
    // shortest ride per stop and every distinct direct service.
    while (frontier.size) {
      const next = new Map(), direct = new Map();
      for (const id of frontier.keys()) seen.add(id);
      for (const [id, trip] of frontier) {
        for (const leg of rides.get(id) || []) {
          const { route, from, to } = leg;
          const end = route.stops[to];
          if (seen.has(end) || !operates(route, period) || (visitors && !isPaid(route))) continue;
          // The posted downhill service runs early on ordinary weekdays
          // and Saturdays. Don't offer it as a later daytime connection.
          if (route.id === 'shuttle-down' && period !== 'holiday' && trip.legs.length) continue;
          const candidate = { legs: [...trip.legs, leg], stops: trip.stops + to - from };
          const choices = !trip.legs.length && end === destination ? direct : next;
          const key = choices === direct ? route.id : end;
          if (!choices.has(key) || candidate.stops < choices.get(key).stops) choices.set(key, candidate);
        }
      }
      if (direct.size) return [...direct.values()];
      if (next.has(destination)) return [next.get(destination)];
      frontier = next;
    }
    return [];
  }

  return (origin, destination, period = 'all', visitors = false) => {
    if (!origin || !destination || origin === destination) return [];
    const trips = new Map();
    for (const day of period === 'all' ? Object.keys(periods) : [period]) {
      for (const trip of search(origin, destination, day, visitors)) {
        const key = trip.legs.map(l => [l.route.id, l.from, l.to].join('/')).join('|');
        if (!trips.has(key)) trips.set(key, { ...trip, periods: [] });
        trips.get(key).periods.push(day);
      }
    }
    return [...trips.values()].sort(compare);
  };
}
