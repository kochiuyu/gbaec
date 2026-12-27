// Run with node tools/verify_building_planner.mjs (Node 22+).
import assert from 'node:assert/strict';
import { entranceChoices, tactileGuide, buildingPhoto, entranceGuide, entranceNote } from '../building-entrances.js';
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
  1: [76, 1839.25], 3: [90.7, 1785.4], 4: [50.9, 1779.85],
  19: [460, 1835.2], 20: [584.9, 1899.6], 31: [645.5, 1857.1],
  70: [695.4, 1965.65], 80: [503.1, 1855.75], 129: [1018.5, 1846.7],
  156: [588.4, 1794.4],
  12: [211, 1704.8], 14: [272, 1687.65], 15: [324.7, 1774.6], 16: [433.4, 1780],
  34: [291.3, 1881.2], 39: [469.5, 1687.375], 48: [332.62, 2281.27], 49: [302.48, 2247.3],
  55: [365.55, 2211.67], 85: [485.6, 1609.5], 89: [630, 1514.9], 104: [-290.2, 1443.1],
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
// Both the stadium and annex stop on the field side of the wall.
assert.deepEqual(location('place-133'), [819.4, 1817]);
assert(location('place-Sir Philip Haddon-Cave Sports Field')[0] < 821);
assert.equal(ids.filter(entranceGuide).length, 73);
const defaultKey = id => entranceChoices(id).find(c => !c.manual).key;
assert.equal(ids.filter(id => !entranceNote(id, defaultKey(id)).includes('Approximate')).length, 82);
assert.equal(entranceGuide('bus-rail'), null);
assert.match(entranceNote('place-134'), /grounds/);
assert.match(entranceNote('place-89'), /4.F main/);
assert.match(entranceNote('place-165'), /Approximate.*East Block/);
assert.match(entranceNote('place-50'), /Approximate.*Wong Foo Yuan/);
for (const key of ids.filter(entranceGuide)) {
  const source = entranceGuide(key);
  assert.match(source.url, /^https:\/\/wacc\.osa\.cuhk\.edu\.hk\/accessibility-accessible-entrance-(central|lower|upper)\/$/);
  assert(entranceNote(key).includes(String(source.year)));
}
assert.equal(ids.filter(buildingPhoto).length, 143);
assert.equal(entranceNote('bus-rail'), null);
assert.match(entranceNote('place-100'), /High block/);
for (const stop of data.stops.filter(s => s.kind === 'shuttle')) {
  const [x, z] = location(stop.id);
  assert(Math.hypot(x - stop.survey[0], z - stop.survey[1]) < 6, stop.id);
}
assert.match(tactileGuide('place-89').text, /G\/F rear/);
assert.equal(ids.filter(id => entranceChoices(id).length > 1).length, 33);
assert.deepEqual(plan('place-12', 'place-55', 'all', false, true, 'place-95-east'), []);
const walkOnly = trips => trips.find(t => !t.buses);
assert.deepEqual(location('place-3-south'), [76.5, 1798.7]);
for (const [a, b, shared] of [[165, 167, '167'], [169, 170, 'lee-lobby'], [171, 5, '5']]) {
  const trip = walkOnly(plan('place-' + a, 'place-' + b));
  assert.equal(trip.metres, 0);
  assert.equal(trip.legs[0].fromAccess, 'place-' + shared);
  assert.equal(trip.legs[0].toAccess, 'place-' + shared);
}
for (const id of ids) {
  const doors = entranceChoices(id);
  if (doors.length < 2) continue;
  const auto = walkOnly(plan(id, 'place-135'));
  const distances = [];
  for (const door of doors) {
    const point = location(door.key);
    assert(point && door.label && entranceNote(id, door.key));
    const outward = plan(id, 'place-135', 'all', false, true, door.key);
    const inward = plan('place-135', id, 'all', false, true, '', door.key);
    assert.equal(walkOnly(outward).metres, walkOnly(inward).metres);
    for (const t of outward) assert.equal(t.legs[0].points[0], point);
    for (const t of inward) assert.equal(t.legs.at(-1).points.at(-1), point);
    if (!door.manual) distances.push(walkOnly(outward).metres);
  }
  assert.equal(auto.metres, Math.min(...distances));
}
assert.equal(walkOnly(plan('place-12', 'place-13')).legs[0].fromAccess, 'place-12');
assert.equal(walkOnly(plan('place-12', 'place-55')).legs[0].fromAccess, 'place-12-mall');
assert.equal(walkOnly(plan('place-34', 'place-40')).legs[0].fromAccess, 'place-34-east');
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
          assert(entranceChoices(leg.from).some(c => c.key === leg.fromAccess && !c.manual));
          assert(entranceChoices(leg.to).some(c => c.key === leg.toAccess && !c.manual));
          assert.equal(leg.points[0], location(leg.fromAccess));
          assert.equal(leg.points.at(-1), location(leg.toAccess));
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
