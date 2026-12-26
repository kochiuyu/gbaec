import { walkingLinks } from './shuttle-walks.js';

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

export function operates(route, period) {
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
  return a.buses - b.buses || a.metres - b.metres || a.stops - b.stops;
}

export function rideEdges(data) {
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

  return rides;
}

export function createTripPlanner(data) {
  const rides = rideEdges(data);
  const walks = walkingLinks(data.stops);
  const cache = new Map();
  function keepBest(map, key, trip) {
    if (!map.has(key) || compare(trip, map.get(key)) < 0) map.set(key, trip);
  }

  // Search once per origin and service setting. A round permits one short
  // walk before boarding, never a chain of walks across campus. Keep the
  // arrivals separate so walking into a stop cannot suppress a bus arrival
  // that allows a further walk. Each subsequent round costs one boarding.
  function search(origin, day, visitors, walking) {
    const key = [origin, day, visitors, walking].join('/');
    if (cache.has(key)) return cache.get(key);
    const best = new Map(), direct = new Map();
    let arrivals = new Map([[origin, { legs: [], stops: 0, metres: 0, buses: 0 }]]);
    const seen = new Set();
    while (arrivals.size) {
      const ready = new Map(arrivals);
      for (const [id, trip] of arrivals) {
        seen.add(id);
        if (!walking) continue;
        for (const leg of walks.get(id) || []) {
          keepBest(ready, leg.to, { ...trip, legs: [...trip.legs, leg], metres: trip.metres + leg.metres });
        }
      }
      arrivals = new Map();
      for (const [id, trip] of ready) {
        keepBest(best, id, trip);
        for (const leg of rides.get(id) || []) {
          const { route, from, to } = leg;
          const end = route.stops[to];
          if (seen.has(end) || !operates(route, day) || (visitors && !isPaid(route))) continue;
          // The downhill minibus only runs early on non-holiday Mon–Sat.
          if (route.id === 'shuttle-down' && day !== 'holiday' && trip.buses) continue;
          const candidate = { ...trip, legs: [...trip.legs, leg],
            stops: trip.stops + to - from, buses: trip.buses + 1 };
          if (!trip.legs.length) {
            if (!direct.has(end)) direct.set(end, new Map());
            keepBest(direct.get(end), route.id, candidate);
          }
          keepBest(arrivals, end, candidate);
        }
      }
    }
    cache.set(key, { best, direct });
    return cache.get(key);
  }

  return (origin, destination, period = 'all', visitors = false, walking = true) => {
    if (!origin || !destination || origin === destination) return [];
    const trips = new Map();
    for (const day of period === 'all' ? Object.keys(periods) : [period]) {
      const { best, direct } = search(origin, day, visitors, false);
      const options = direct.has(destination) ? [...direct.get(destination).values()] : [best.get(destination)];
      // Preserve the bus-only alternative even if walking saves a transfer.
      if (walking) {
        const mixed = search(origin, day, visitors, true).best.get(destination);
        if (mixed?.metres) options.push(mixed);
      }
      for (const trip of options) {
        if (!trip) continue;
        const key = trip.legs.map(l => [l.route?.id || 'walk', l.from, l.to].join('/')).join('|');
        if (!trips.has(key)) trips.set(key, { ...trip, periods: [] });
        trips.get(key).periods.push(day);
      }
    }
    return [...trips.values()].sort(compare);
  };
}
