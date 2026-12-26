import network from './data/cuhk-walks.json' with { type: 'json' };
import { isPaid, operates, periods, rideEdges } from './shuttle-planner.js';
import { walkingLinks } from './shuttle-walks.js';

export const placeId = place => 'place-' + (place.id ?? place.name);

// A roof label is not a pedestrian entrance. Each building and stop has a
// separate access point on the connected pedestrian network, in survey metres.
const { nodes, access, names } = network;
const edges = nodes.map(() => []);
for (const [a, b, label] of network.edges) {
  const metres = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);
  edges[a].push({ to: b, metres, label });
  edges[b].push({ to: a, metres, label });
}

// Queue-based shortest paths. One tree serves the direct walk and all
// possible platforms, in either direction. Cache only recently used trees.
const trees = new Map();
function paths(id) {
  if (trees.has(id)) return trees.get(id);
  const root = access[id];
  const distance = new Float64Array(nodes.length).fill(Infinity);
  const previous = new Int32Array(nodes.length).fill(-1);
  const labels = new Uint16Array(nodes.length);
  const pending = new Uint8Array(nodes.length);
  distance[root] = 0;
  const queue = [root];
  for (let i = 0; i < queue.length; i++) {
    const v = queue[i];
    pending[v] = 0;
    for (const { to, metres, label } of edges[v]) {
      const d = distance[v] + metres;
      if (d >= distance[to]) continue;
      distance[to] = d;
      previous[to] = v;
      labels[to] = label;
      if (!pending[to]) queue.push(to);
      pending[to] = 1;
    }
  }
  const tree = { distance, previous, labels };
  if (trees.size >= 10) trees.delete(trees.keys().next().value);
  trees.set(id, tree);
  return tree;
}

function walk(from, to, reverse = false) {
  const { previous, distance, labels } = paths(reverse ? to : from);
  const start = access[reverse ? from : to];
  const points = [], roads = [];
  for (let v = start; v !== -1; v = previous[v]) {
    points.push(nodes[v]);
    const road = names[labels[v]];
    if (road && roads.at(-1) !== road) roads.push(road);
  }
  if (!reverse) {
    points.reverse();
    roads.reverse();
  }
  if (points.length === 1) points.push(points[0]);
  return { from, to, metres: Math.round(distance[start]), points, roads };
}

// Generalized travel cost in walking metres. Riding costs 1/4 as much per
// metre, with allowances for calls and boarding (including transfers).
// No live departures are available. Also keep a low-walking alternative.
function score(t) {
  return t.metres + t.ridden / 4 + t.stops * 30 + t.buses * 220;
}
function compare(a, b) {
  return score(a) - score(b) || a.buses - b.buses || a.metres - b.metres;
}
function lessWalking(a, b) {
  // Slightly favour extra walking over a long detour to save a few metres.
  const cost = t => t.metres + t.buses * 80 + t.stops * 6 + t.ridden / 25;
  return cost(a) - cost(b) || compare(a, b);
}

export function createBuildingPlanner(data, services) {
  const rides = rideEdges(data);
  const links = walkingLinks(data.stops);
  const stops = data.stops.filter(s => s.kind === 'shuttle').map(s => s.id);
  for (const legs of rides.values()) {
    for (const leg of legs) {
      const { route, from, to } = leg;
      const curve = services?.get(route.id).curve;
      leg.metres = curve
        ? (curve.visits[to].progress - curve.visits[from].progress) * curve.length / data.frame.scale
        : route.distanceM * (to - from) / (route.stops.length - 1);
    }
  }

  function search(origin, day, visitors, transfers, order) {
    const best = new Map();
    // Start at every potential boarding point. A more distant direct bus can
    // beat a transfer at the nearest stop. Only expand improved arrivals.
    const distance = paths(origin).distance;
    let ready = new Map(stops.map(id => [id, {
      first: id, metres: Math.round(distance[access[id]]), ridden: 0, buses: 0, stops: 0, legs: [],
    }]));
    while (ready.size) {
      const next = new Map();
      for (const [id, trip] of ready) {
        for (const leg of rides.get(id)) {
          const { route, from, to } = leg;
          if (!operates(route, day) || (visitors && !isPaid(route))) continue;
          if (route.id === 'shuttle-down' && day !== 'holiday' && trip.buses) continue;
          // Never leave a service to board it again farther along the same loop.
          if (trip.legs.some(l => l.route === route)) continue;
          const end = route.stops[to];
          if (end === trip.first) continue;
          const candidate = { ...trip, stops: trip.stops + to - from, buses: trip.buses + 1,
            ridden: trip.ridden + leg.metres, legs: [...trip.legs, leg] };
          if (best.has(end) && order(best.get(end), candidate) <= 0) continue;
          best.set(end, candidate);
          next.set(end, candidate);
        }
      }
      ready = new Map(next);
      if (transfers) {
        for (const [id, trip] of next) {
          for (const leg of links.get(id) || []) {
            const candidate = { ...trip, metres: trip.metres + leg.metres, legs: [...trip.legs, leg] };
            if (!ready.has(leg.to) || order(candidate, ready.get(leg.to)) < 0) ready.set(leg.to, candidate);
          }
        }
      }
    }
    return best;
  }

  let lastKey, arrivals;
  return (origin, destination, period = 'all', visitors = false, transfers = true) => {
    if (origin === destination || !origin.startsWith('place-') || !destination.startsWith('place-') ||
        access[origin] == null || access[destination] == null) return [];
    const direct = walk(origin, destination);
    const foot = { legs: [direct], metres: direct.metres, ridden: 0, stops: 0, buses: 0, periods: [] };
    if (!direct.metres) return [foot];
    const key = [origin, period, visitors, transfers].join('/');
    if (key !== lastKey) {
      const days = period === 'all' ? Object.keys(periods) : [period];
      arrivals = days.flatMap(day => [compare, lessWalking].map(order =>
        ({ day, best: search(origin, day, visitors, transfers, order) })));
      lastKey = key;
    }
    const distance = paths(destination).distance;
    let preferred, shortest;
    for (const { best } of arrivals) {
      for (const [end, trip] of best) {
        const metres = trip.metres + Math.round(distance[access[end]]);
        // Do not suggest riding a loop or walking farther just to take a bus.
        if (metres >= direct.metres) continue;
        const option = { ...trip, end, metres };
        if (!preferred || compare(option, preferred) < 0) preferred = option;
        if (!shortest || lessWalking(option, shortest) < 0) shortest = option;
      }
    }
    const results = [foot];
    for (const t of [preferred, shortest]) {
      if (!t || (results.length > 1 && t.metres + 40 > preferred.metres)) continue;
      const days = Object.keys(periods).filter(day => (period === 'all' || period === day) &&
        t.legs.every((leg, i) => !leg.route || (operates(leg.route, day) &&
          !(i && leg.route.id === 'shuttle-down' && day !== 'holiday'))));
      results.push({ ...t, periods: days, legs: [
        walk(origin, t.first), ...t.legs, walk(t.end, destination, true),
      ] });
    }
    return results.sort(compare);
  };
}
