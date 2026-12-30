import { entranceChoices } from './building-entrances.js';
import network from './data/cuhk-walks.json' with { type: 'json' };
import { isPaid, operates, periods, rideEdges } from './shuttle-planner.js';
import { walkingLinks } from './shuttle-walks.js';

export const placeId = place => 'place-' + (place.id ?? place.routeKey ?? place.name);

// A roof label is not a pedestrian entrance. Each building and stop has a
// separate access point on the connected pedestrian network, in survey metres.
const { nodes, access, names } = network;
const edges = nodes.map(() => []);
for (const [a, b, label] of network.edges) {
  const metres = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);
  edges[a].push({ to: b, metres, label });
  edges[b].push({ to: a, metres, label });
}

// Face down a connected footpath from the default outdoor arrival. Keep
// the graph node references so the surface lookup can recognise bridges.
export function walkingStart(id, selected) {
  const entry = entranceChoices(id).find(choice => selected ? choice.key === selected : !choice.manual);
  const start = access[entry?.key];
  // The two Chung Chi Administration doors are adjacent in the graph.
  // Face the outdoor path when starting at either end of the covered hall.
  const otherDoor = start === access['place-46-north'] ? access['place-46']
    : start === access['place-46'] ? access['place-46-north'] : undefined;
  const path = edges[start]?.find(edge => edge.metres > 0 && edge.to !== otherDoor);
  return path ? [nodes[start], nodes[path.to]] : null;
}

// Queue-based shortest paths. One tree serves the direct walk and all
// possible platforms, in either direction. Cache only recently used trees.
const trees = new Map();
function paths(id, selected) {
  const choices = entranceChoices(id);
  const roots = choices.filter(c => selected ? c.key === selected : !c.manual).map(c => c.key);
  if (!roots.length) return null;
  const key = roots.join('/');
  if (trees.has(key)) return trees.get(key);
  const distance = new Float64Array(nodes.length).fill(Infinity);
  const previous = new Int32Array(nodes.length).fill(-1);
  const labels = new Uint16Array(nodes.length);
  const pending = new Uint8Array(nodes.length);
  // Each eligible doorway starts at zero. Never add edges between
  // entrances, which would let unrelated trips cut through a building.
  const queue = roots.map(key => access[key]);
  for (const root of queue) {
    distance[root] = 0;
    pending[root] = 1;
  }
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
  const tree = { distance, previous, labels, roots, key };
  if (trees.size >= 10) trees.delete(trees.keys().next().value);
  trees.set(key, tree);
  return tree;
}

// Show walking distance from the chosen door, not straight-line distance
// from the roof. Opposite boarding points can have the same public name.
export function nearbyStops(id, selected, stops) {
  const tree = paths(id, selected);
  if (!tree) return [];
  const nearest = new Map();
  for (const stop of stops) {
    if (stop.kind !== 'shuttle') continue;
    const metres = Math.round(tree.distance[access[stop.id]]);
    if (!Number.isFinite(metres) || metres >= (nearest.get(stop.name)?.metres ?? Infinity)) continue;
    nearest.set(stop.name, { stop, metres });
  }
  return [...nearest.values()].sort((a,b) => a.metres - b.metres).slice(0,2);
}

function walk(from, to, tree, targets, reverse = false) {
  const { previous, distance, labels, roots } = tree;
  const target = targets.reduce((a, b) => distance[access[a]] <= distance[access[b]] ? a : b);
  const start = access[target];
  const points = [], roads = [];
  for (let v = start; v !== -1; v = previous[v]) {
    points.push(nodes[v]);
    const road = names[labels[v]];
    if (road && roads.at(-1) !== road) roads.push(road);
  }
  const root = roots.find(key => nodes[access[key]] === points.at(-1));
  const [fromAccess, toAccess] = reverse ? [target, root] : [root, target];
  if (!reverse) {
    points.reverse();
    roads.reverse();
  }
  if (points.length === 1) points.push(points[0]);
  return { from, to, fromAccess, toAccess, metres: Math.round(distance[start]), points, roads };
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

  function search(distance, day, visitors, transfers, order) {
    const best = new Map();
    // Start at every potential boarding point. A more distant direct bus can
    // beat a transfer at the nearest stop. Only expand improved arrivals.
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
  return (origin, destination, period = 'all', visitors = false, transfers = true,
          fromDoor = '', toDoor = '') => {
    if (origin === destination || !origin.startsWith('place-') || !destination.startsWith('place-') ||
        access[origin] == null || access[destination] == null) return [];
    // Exit B approaches the lower forecourt on foot. Honour an explicit
    // upper drop-off selection in either direction.
    if (origin === 'place-station-b' && destination === 'place-136') toDoor ||= 'place-136-station';
    if (destination === 'place-station-b' && origin === 'place-136') fromDoor ||= 'place-136-station';
    const outward = paths(origin, fromDoor), inward = paths(destination, toDoor);
    if (!outward || !inward) return [];
    const direct = walk(origin, destination, outward, inward.roots);
    const foot = { legs: [direct], metres: direct.metres, ridden: 0, stops: 0, buses: 0, periods: [] };
    if (!direct.metres) return [foot];
    const key = [outward.key, period, visitors, transfers].join('/');
    if (key !== lastKey) {
      const days = period === 'all' ? Object.keys(periods) : [period];
      arrivals = days.flatMap(day => [compare, lessWalking].map(order =>
        ({ day, best: search(outward.distance, day, visitors, transfers, order) })));
      lastKey = key;
    }
    const distance = inward.distance;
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
        walk(origin, t.first, outward, [t.first]), ...t.legs, walk(t.end, destination, inward, [t.end], true),
      ] });
    }
    return results.sort(compare);
  };
}
