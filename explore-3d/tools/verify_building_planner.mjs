// Run with node tools/verify_building_planner.mjs (Node 22+).
import assert from 'node:assert/strict';
import { buildingPhoto, entranceNote } from '../building-entrances.js';
import catalog from '../data/cuhk-buildings.json' with { type: 'json' };
import data from '../data/cuhk-routes.json' with { type: 'json' };
import graph from '../data/cuhk-walks.json' with { type: 'json' };
import { createBuildingPlanner, placeId } from '../building-planner.js';
import { isPaid, operates, periods } from '../shuttle-planner.js';

const ids = catalog.places.map(placeId).sort();
const plan = createBuildingPlanner(data);
const location = id => graph.nodes[graph.access[id]];
const segments = new Set();
for (const [a, b] of graph.edges) {
  segments.add(graph.nodes[a] + '/' + graph.nodes[b]);
  segments.add(graph.nodes[b] + '/' + graph.nodes[a]);
}
assert.equal(new Set(ids).size, 178);
// Prevent a network rebake from snapping a reviewed entrance back to
// the street closest to the centre of the roof.
for (const [id, expected] of Object.entries({
  13: [211, 1689.55], 40: [334, 1889.8], 44: [399.9, 2318.4], 52: [238.5, 2134],
  77: [514.1, 2441], 82: [349, 1547.55], 83: [381, 1504.8], 84: [400.5, 1522],
  98: [46.9, 1373], 135: [638.2, 2501.9], 136: [700.7, 2576.8],
  139: [-74.7, 1749.5], 141: [194, 1753.5], 145: [466.8, 2026.3],
  153: [650.8, 2108.1], 154: [730.1, 2071.2], 177: [690.1, 2447.2],
})) {
  const key = 'place-' + id;
  assert.deepEqual(location(key), expected, key);
  assert(!entranceNote(key).includes('Approximate'), key);
}
assert.equal(ids.filter(buildingPhoto).length, 143);
assert.equal(entranceNote('bus-rail'), null);
assert.match(entranceNote('place-100'), /Approximate/);
for (const stop of data.stops.filter(s => s.kind === 'shuttle')) {
  const [x, z] = location(stop.id);
  assert(Math.hypot(x - stop.survey[0], z - stop.survey[1]) < 6, stop.id);
}
let pairs = 0, rides = 0, changes = 0, shared = 0;
const reverse = new Map();
for (const a of ids) {
  assert.deepEqual(plan(a, a), []);
  for (const b of ids) {
    if (a === b) continue;
    const trips = plan(a, b);
    const direct = trips.filter(t => !t.buses);
    assert.equal(direct.length, 1);
    const distance = direct[0].metres;
    if (!distance) shared++;
    assert(Number.isFinite(distance));
    if (a < b) reverse.set(a + '/' + b, distance);
    else assert.equal(reverse.get(b + '/' + a), distance);
    for (const t of trips) {
      let current = a, metres = 0, buses = 0;
      if (t.buses) {
        assert(t.metres < distance && t.periods.length);
        rides++;
        if (t.buses > 1) changes++;
      }
      for (const leg of t.legs) {
        if (leg.route) {
          assert(leg.from < leg.to);
          assert.equal(leg.route.stops[leg.from], current);
          for (const day of t.periods) {
            assert(operates(leg.route, day));
            if (buses && day !== 'holiday') assert.notEqual(leg.route.id, 'shuttle-down');
          }
          current = leg.route.stops[leg.to];
          buses++;
        } else {
          assert.equal(leg.from, current);
          metres += leg.metres;
          current = leg.to;
          if (!leg.points) continue; // Existing stop-to-stop transfer corridor.
          assert.equal(leg.points[0], location(leg.from));
          assert.equal(leg.points.at(-1), location(leg.to));
          for (let i = 1; i < leg.points.length; i++) {
            const x = leg.points[i - 1], y = leg.points[i];
            assert(x === y || segments.has(x + '/' + y));
          }
        }
      }
      assert.equal(current, b);
      assert.equal(metres, t.metres);
      assert.equal(buses, t.buses);
    }
    pairs++;
  }
}
assert(changes > 0);
for (const period of Object.keys(periods)) {
  for (const visitors of [true, false]) {
    for (const b of ids) {
      const trips = plan('place-135', b, period, visitors, false);
      for (const t of trips) {
        for (const l of t.legs) {
          if (!l.route) assert(l.points);
          else assert(operates(l.route, period) && (!visitors || isPaid(l.route)));
        }
      }
    }
  }
}
console.log('PASS', pairs, 'ordered pairs,', shared, 'shared approaches,', rides,
  'bus options including', changes, 'with transfers, all service and visitor filters');
