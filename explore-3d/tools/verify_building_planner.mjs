// Run with node tools/verify_building_planner.mjs (Node 22+).
import assert from 'node:assert/strict';
import { arrivalGuide, entranceChoices, tactileGuide, buildingPhoto, entranceGuide, entranceNote } from '../building-entrances.js';
import catalog from '../data/cuhk-buildings.json' with { type: 'json' };
import data from '../data/cuhk-routes.json' with { type: 'json' };
import graph from '../data/cuhk-walks.json' with { type: 'json' };
import { createBuildingPlanner, placeId, walkingStart, nearbyStops } from '../building-planner.js';
import { isPaid, operates, periods } from '../shuttle-planner.js';

const ids = catalog.places.map(placeId).sort();
const plan = createBuildingPlanner(data);
const walkOnly = trips => trips.find(t => !t.buses);
const location = id => graph.nodes[graph.access[id]];
const segments = new Set();
for (const [a, b] of graph.edges) {
  segments.add(graph.nodes[a] + '/' + graph.nodes[b]);
  segments.add(graph.nodes[b] + '/' + graph.nodes[a]);
}
assert.equal(new Set(ids).size, 179);
for (const id of ids) {
  const [start, next] = walkingStart(id);
  assert.equal(start, location(entranceChoices(id).find(c => !c.manual).key));
  assert(segments.has(start + '/' + next) && start !== next);
}
assert.equal(walkingStart('unknown'), null);
// Starting at either end of the covered hall should face out onto campus.
assert.equal(walkingStart('place-46')[1], graph.nodes[3058]);
assert.equal(walkingStart('place-46-north')[1], graph.nodes[3253]);
// The chapel's south porch opens towards the bend in Chapel Road.
assert.equal(walkingStart('place-52')[1], graph.nodes[1080]);
// Prevent a network rebake from snapping a reviewed entrance back to
// the street closest to the centre of the roof.
for (const [id, expected] of Object.entries({
  1: [76.04, 1838.95], 3: [90.7, 1785.4], 4: [50.9, 1779.25],
  19: [460, 1835.2], 20: [584.9, 1899.6], 31: [645.5, 1857.4],
  70: [695.22, 1966.48], 80: [503.13, 1856.05], 129: [1018.5, 1846.7],
  29: [588.38, 1651.1], 122: [281.9, 1232.04],
  107: [-1.98, 1319.4], 116: [-133.66, 1535.03], 126: [916.35, 1418.79],
  127: [931.88, 1365.9], 128: [1032.97, 1452.84], 147: [195.55, 2030.4],
  156: [588.4, 1794.4],
  6: [-9.05, 1740.4], 10: [194, 1753.5], 26: [514.81, 1712.01], 27: [537.77, 1699.98],
  42: [357.9, 1786.7], 47: [270.54, 2208.87], 61: [614.66, 2201.3], 160: [574.29, 1677.73],
  12: [211, 1704.8], 14: [251.2, 1687.55], 15: [324.7, 1774.6], 16: [433.4, 1780],
  34: [291.3, 1881.2], 39: [473.42, 1637.49], 48: [348.09, 2271.59], 49: [312.45, 2220.57],
  55: [365.55, 2211.67], 85: [493.45, 1563.39], 89: [630, 1514.9], 104: [-290.2, 1443.1],
  13: [211, 1689.55], 40: [334, 1889.8], 44: [400, 2313.5], 52: [245.68, 2137.98],
  77: [513.95, 2441.03], 82: [350.42, 1548.4], 83: [389.4, 1505.55], 84: [400.5, 1522],
  98: [47.1, 1373.6], 135: [639.36, 2523.95], 136: [701.4, 2576.7],
  139: [-74.7, 1749.5], 141: [194, 1753.5], 145: [466.8, 2026.3],
  153: [650.8, 2108.1], 154: [731.1, 2072.2], 177: [690, 2448],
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
assert.equal(ids.filter(id => !entranceNote(id, defaultKey(id)).includes('Approximate')).length, 164);
assert.match(entranceNote('place-Pavilion of Harmony'), /Xuesi Hall/);
assert.equal(entranceGuide('bus-rail'), null);
assert.match(entranceNote('place-134'), /grounds/);
assert.match(entranceNote('place-89'), /4.F main/);
assert.match(entranceNote('place-165'), /Approximate.*East Block/);
assert.match(entranceNote('place-50'), /Northeast.*Wong Foo Yuan/);
for (const key of ids.filter(entranceGuide)) {
  const source = entranceGuide(key);
  assert.match(source.url, /^https:\/\/wacc\.osa\.cuhk\.edu\.hk\/accessibility-accessible-entrance-(central|lower|upper)\/$/);
  assert(entranceNote(key).includes(String(source.year)));
}
assert.equal(ids.filter(buildingPhoto).length, 151);
assert.match(buildingPhoto('place-22'), /buildings\/22\.jpg$/);
assert.match(arrivalGuide('place-22'), /www\.umso\.cuhk\.edu\.hk/);
assert.deepEqual(location('place-22'), [594.2, 1744.6]);
assert.equal(walkingStart('place-22')[1], graph.nodes[3349]);
assert.match(buildingPhoto('place-10'), /DSC_1704/);
assert.match(entranceNote('place-10', defaultKey('place-10')), /Art Museum East Wing/);
assert.deepEqual(walkingStart('place-10'), walkingStart('place-141'));
assert.match(arrivalGuide(defaultKey('place-10')), /artmuseum\.cuhk\.edu\.hk\/en\/visit\/direction/);
assert.match(arrivalGuide(defaultKey('place-10'), 'zh-Hant'), /\/zh\/visit\/direction/);
assert.match(buildingPhoto('place-77'), /Reception-Innoport/);
for (const block of [26, 27]) assert.equal(buildingPhoto('place-' + block), null);
assert.equal(buildingPhoto('place-76'), null);  // Old photo predates the redevelopment.
assert.match(entranceNote('place-76'), /outside the works site/);
assert.equal(entranceNote('bus-rail'), null);
assert.match(entranceNote('place-100'), /High block/);
for (const stop of data.stops.filter(s => s.kind === 'shuttle')) {
  const [x, z] = location(stop.id);
  assert(Math.hypot(x - stop.survey[0], z - stop.survey[1]) < 6, stop.id);
}
assert.match(tactileGuide('place-89').text, /G\/F rear/);
assert.equal(ids.filter(id => entranceChoices(id).length > 1).length, 73);
assert.equal(defaultKey('place-47'), 'place-51');
assert(entranceChoices('place-47').some(c=>c.key==='place-47-bank' && c.manual));
assert.deepEqual(location('place-47-bank'), [298.8,2269.9]);
const bank = walkOnly(plan('place-48','place-47','all',false,true,'','place-47-bank')).legs[0];
assert.equal(bank.toAccess,'place-47-bank');
assert(bank.points.includes(graph.nodes[436]));
assert.deepEqual(location('place-48-west'), [324.8, 2268.06]);
assert.deepEqual(location('place-49-west'), [302.48, 2247.3]);
assert.deepEqual(location('place-51'), [291.92, 2185.02]);
assert.deepEqual(location('place-39-south'), [488.7, 1724.7]);
assert.deepEqual(location('place-39-north'), [479, 1629]);
assert.deepEqual(location('place-33'), [253.2, 1773.4]);
assert.deepEqual(location('place-33-roof'), [245.7, 1778.4]);
assert.deepEqual(location('place-33-exit-d'), [278.8, 1830.3]);
assert.deepEqual(location('place-86'), [565.35, 1555.28]);
assert.deepEqual(location('place-86-north'), [563.35, 1534.23]);
assert.deepEqual(location('place-89-west'), [613.4, 1526.9]);
assert.equal(defaultKey('place-155'), 'place-155');
assert.deepEqual(location('place-155'), [732.83, 2101.59]);
assert.deepEqual(location('place-155-uphill'), [737.26, 2088.99]);
assert(entranceChoices('place-155').some(c => c.key === 'place-155-uphill' && c.manual));
assert.deepEqual(plan('place-12', 'place-55', 'all', false, true, 'place-95-east'), []);
// The courtyard is two levels above the New Asia Circle entrances.
assert.deepEqual(location('place-83-west'), [344.82, 1495.35]);
assert.deepEqual(location('place-83-east'), [358.62, 1491.72]);
assert.equal(walkOnly(plan('place-84','place-83')).legs[0].toAccess,'place-83');
for (const side of ['west', 'east']) {
  const access = 'place-83-' + side;
  const leg = walkOnly(plan('place-84','place-83','all',false,true,'',access)).legs[0];
  assert.equal(leg.toAccess,access);
  assert(leg.points.includes(graph.nodes[4474]));
}
// The west entrance is below the walk to the north entrance.
assert.deepEqual(location('place-85-west'), [474.18, 1566.45]);
assert.deepEqual(location('place-85-south'), [476.71, 1609.55]);
const centre = walkOnly(plan('place-84','place-85')).legs[0];
assert.equal(centre.toAccess,'place-85');
assert(centre.points.includes(graph.nodes[1608]));
const lower = walkOnly(plan('place-88','place-85','all',false,true,'','place-85-west')).legs[0];
assert(lower.points.includes(graph.nodes[4454]) && !lower.points.includes(graph.nodes[1608]));
// Keep the upper entrance for general arrivals and the lower forecourt
// for the walk from Exit B. Explicit choices override both defaults.
const lobby = walkOnly(plan('place-135','place-136')).legs[0];
const covered = walkOnly(plan('place-135','place-136','all',false,true,'','place-136-station')).legs[0];
assert.equal(lobby.toAccess,'place-136');
assert(lobby.points.includes(graph.nodes[4344]) && !lobby.points.includes(graph.nodes[4357]));
assert.equal(covered.toAccess,'place-136-station');
assert(covered.points.includes(graph.nodes[4350]) && !covered.points.includes(graph.nodes[4340]));
assert.deepEqual(location('place-136-station'),[673.36,2561.87]);
const exit = 'place-station-b', hyatt = 'place-136';
const stationWalk = walkOnly(plan(exit,hyatt)).legs[0];
assert.equal(stationWalk.toAccess, 'place-136-station');
assert.equal(stationWalk.points[0], graph.nodes[2494]);
assert.equal(stationWalk.points.at(-1), location('place-136-station'));
assert(stationWalk.points.includes(graph.nodes[2436]) && stationWalk.points.includes(graph.nodes[4350]));
assert.deepEqual(walkOnly(plan(hyatt,exit)).legs[0].points, stationWalk.points.slice().reverse());
for (const trip of [plan(exit,hyatt,'all',false,true,'',hyatt),plan(hyatt,exit,'all',false,true,hyatt)]) {
  assert(walkOnly(trip).legs[0].points.includes(graph.nodes[4344]));
}
for (const place of ids) {
  assert.equal(walkOnly(plan(exit,place)).metres, walkOnly(plan(place,exit)).metres);
}
assert.equal(defaultKey('place-23'), 'place-23');
assert.match(arrivalGuide('place-25'), /Guest-house/);
assert.equal(walkOnly(plan('place-23', 'place-25', 'all', false, true, 'place-25')).metres, 0);
assert.equal(defaultKey('place-18'), 'place-17');
assert.deepEqual(location('place-99'), [39.4, 1465]);
assert.match(entranceNote('place-99'), /Approximate.*recess.*10.F/);
assert.equal(defaultKey('place-43'), 'place-43');
assert(entranceChoices('place-43').some(c => c.key === 'place-151' && c.manual));
assert.equal(walkOnly(plan('place-43', 'place-151', 'all', false, true, 'place-151')).metres, 0);
for (const [venue, host] of [[45, 44], ['Li Koon Chun Hall', 51], ['Si Yuan Amenities Centre', 93]]) {
  const id = 'place-' + venue, key = 'place-' + host;
  assert.equal(defaultKey(id), key);
  assert(entranceChoices(id).some(c => c.key === id && c.manual));
  assert.equal(walkOnly(plan(id, key)).metres, 0);
  assert.equal(walkOnly(plan(key, id)).metres, 0);
  assert(walkOnly(plan(id, key, 'all', false, true, id)).metres > 0);
}
const theatre = 'place-Science Centre Lecture Hall';
assert.equal(defaultKey(theatre), 'place-Charles Kuen Kao Building');
assert.equal(walkOnly(plan(theatre, defaultKey(theatre))).metres, 0);
assert.equal(entranceChoices(theatre).length, 3);
assert.deepEqual(location('place-99-south'), [34.4, 1475.7]);
for (const [choice, stop] of [['99-shuttle', 'chan'], ['99-minibus', 'paid-chan'],
  ['76-piazza', 'piazza'], ['142-east', 'east']]) {
  assert.equal(location('place-' + choice), location('bus-' + stop));
}
assert.equal(entranceChoices('place-99').length, 4);
assert.deepEqual(location('place-Mona Shaw Hall'), [-291, 1286.36]);
assert.deepEqual(location('place-mona-passage'), [-281.41, 1292.84]);
assert.match(buildingPhoto('place-Choi Kai Yau Residence'), /entrance-night/);
assert.deepEqual(location('place-149'), [1017.3, 1748.8]);
const fitness = 'place-University Fitness Room';
assert.equal(location(fitness), location('place-30'));
assert.equal(walkOnly(plan(fitness, 'place-30')).metres, 0);
assert.match(arrivalGuide(fitness), /fitness-room/);
assert(walkOnly(plan(fitness, 'place-30', 'all', false, true, 'place-huts-east')).metres > 0);
assert.equal(walkOnly(plan('place-124', 'place-125', 'all', false, true,
  'place-res-16-17', 'place-res-16-17')).metres, 0);
assert(walkOnly(plan('place-124', 'place-125')).metres > 0);
assert.match(entranceNote('place-99', 'place-99-south'), /Approximate/);
assert.match(entranceNote('place-106', 'place-105'), /footbridge/);
assert.match(buildingPhoto('place-105'), /student-hostel-1[.]jpg/);
assert.match(arrivalGuide('place-116'), /international-house/);
assert.equal(defaultKey('place-37'), 'place-37-east');
assert.deepEqual(location('place-37-east'), [-168, 1695.5]);
assert.deepEqual(location('place-37'), [-180.8, 1690.65]);
assert.deepEqual(location('place-32-east'), [-42.75, 1710.31]);
assert.deepEqual(location('place-32'), [-68.9, 1731.8]);
assert.deepEqual(location('place-17-north'), [442.58, 1729.41]);
assert.deepEqual(location('place-50-west'), [278.51, 2206.22]);
assert.match(buildingPhoto('place-lee-lobby'), /College-Main-Entrance/);
for (const [hall, host] of [[111, 110], [112, 110], [173, 174]]) {
  const id = 'place-' + hall, key = 'place-' + host;
  assert.equal(defaultKey(id), id);
  assert(entranceChoices(id).some(c => c.key === key && c.manual));
  assert.match(entranceNote(id, key), /G\/F counter/);
  assert.match(arrivalGuide(key), /www[.]pgh[.]cuhk[.]edu[.]hk/);
  assert.equal(walkOnly(plan(id, key, 'all', false, true, key)).metres, 0);
}
assert.deepEqual(location('place-3-south'), [76.52, 1799.0]);
for (const [a, b, shared] of [[10, 141, '141'], [18, 17, '17'], [165, 167, '167'], [169, 170, 'lee-lobby'], [171, 5, '5']]) {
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

// Card distances and the walk button must use the displayed entrance,
// including manual-only arrivals. Report distinct stop names.
for (const id of ids) {
  for (const { key } of entranceChoices(id)) {
    const start = walkingStart(id, key);
    assert(start && start[0] === location(key), key);
    const [first, second] = nearbyStops(id, key, data.stops);
    assert(first.stop.name !== second.stop.name);
    assert(first.metres >= 0 && first.metres <= second.metres);
  }
}
console.log('PASS selected doors and nearby bus stops for', ids.length, 'places');
