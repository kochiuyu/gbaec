// Run with node tools/verify_shuttle_planner.mjs (Node 22+).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { walkingLinks } from '../shuttle-walks.js';
import { createTripPlanner, periods } from '../shuttle-planner.js';

const data = JSON.parse(readFileSync(new URL('../data/cuhk-routes.json', import.meta.url)));
const stops = data.stops.filter(s => s.kind === 'shuttle').map(s => s.id);
const routes = data.routes.filter(r => r.type === 'shuttle');
const find = createTripPlanner(data);
const plan = (a, b, day, visitors) => find(a, b, day, visitors, false);
const services = {
  teaching: '1 2 2h 2s 3 4 5 6a 6b 7 8 up down',
  saturday: '1 2 2h 2s 3 4 5 6a 7 8 up down',
  break: '1 2 2h 2s 3 4 8b up down',
  night: 'n n-via up',
  holiday: 'h h-via up down',
};
assert.deepEqual(Object.keys(periods), Object.keys(services));
assert.equal(stops.length, 49);
assert.equal(routes.length, 18);

const walks = walkingLinks(data.stops);
assert.equal([...walks.values()].flat().length, 74);
for (const [from, edges] of walks) {
  for (const { to, metres, via } of edges) {
    assert.ok(stops.includes(to) && metres >= 10 && metres <= 120 && from !== to);
    assert.ok(via.flat().every(Number.isFinite));
    const reverse = walks.get(to).find(e => e.to === from);
    assert.equal(reverse.metres, metres);
    assert.deepEqual(reverse.via, via.slice().reverse());
  }
}

// Independent all-pairs reference. An arrival on foot enters a separate
// vertex where another walk is forbidden. Encode the three tie breakers
// in one cost, with room for every visit in a simple path.
const boarding = 1e9, metre = 10000;
const costOf = t => t.buses * boarding + t.metres * metre + t.stops;
function distances(available, morningOnly, walking = false) {
  const n = stops.length, size = walking ? 2 * n : n;
  const d = Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) => i === j ? 0 : Infinity));
  if (walking) {
    for (const [from, edges] of walks) {
      for (const { to, metres } of edges) d[stops.indexOf(from)][n + stops.indexOf(to)] = metres * metre;
    }
  }
  const early = [];
  for (const route of available) {
    const ids = route.stops.map(id => stops.indexOf(id));
    ids.forEach((a, i) => ids.forEach((b, j) => {
      if (j <= i) return;
      const cost = boarding + j - i;
      if (morningOnly && route.id === 'shuttle-down') early.push({ a, b, cost });
      else {
        d[a][b] = Math.min(d[a][b], cost);
        if (walking) d[a + n][b] = d[a][b];
      }
    }));
  }
  for (let k = 0; k < size; k++) {
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
    }
  }
  const result = stops.map((_, i) => stops.map((_, j) =>
    walking ? Math.min(d[i][j], d[i][j + n]) : d[i][j]));
  const copy = result.map(row => row.slice());
  for (const { a, b, cost } of early) {
    const starts = walking ? walks.get(stops[a]) || [] : [];
    result[b].forEach((rest, j) => {
      copy[a][j] = Math.min(copy[a][j], cost + rest);
      for (const { to, metres } of starts) {
        const i = stops.indexOf(to);
        copy[i][j] = Math.min(copy[i][j], metres * metre + cost + rest);
      }
    });
  }
  return copy;
}

for (const visitors of [false, true]) {
  const mixedBest = stops.map(() => stops.map(() => Infinity));
  const best = stops.map(() => stops.map(() => Infinity));
  for (const [period, ids] of Object.entries(services)) {
    const available = routes.filter(r => ids.split(' ').includes(r.id.slice(8)) &&
      (!visitors || ['shuttle-up', 'shuttle-down'].includes(r.id)));
    const d = distances(available, period !== 'holiday');
    const mixed = distances(available, period !== 'holiday', true);
    let linked = 0;
    let direct = 0, transfer = 0, none = 0;
    for (const [i, from] of stops.entries()) {
      for (const [j, to] of stops.entries()) {
        const trips = plan(from, to, period, visitors);
        best[i][j] = Math.min(best[i][j], d[i][j]);
        if (i === j) {
          assert.deepEqual(trips, []);
          continue;
        }
        const options = find(from, to, period, visitors);
        mixedBest[i][j] = Math.min(mixedBest[i][j], mixed[i][j]);
        assert.equal(options.length ? costOf(options[0]) : Infinity, mixed[i][j], from + ' → ' + to);
        assert.deepEqual(options.filter(t => !t.metres), trips);
        if (mixed[i][j] < Infinity && d[i][j] === Infinity) linked++;
        for (const t of options) {
          let at = from, walked = false, metres = 0, buses = 0, count = 0;
          for (const l of t.legs) {
            if (!l.route) {
              assert.ok(!walked && walks.get(at).some(w => w.to === l.to && w.metres === l.metres));
              assert.equal(l.from, at);
              at = l.to;
              metres += l.metres;
              walked = true;
            } else {
              assert.ok(available.includes(l.route) && l.to > l.from);
              assert.ok(!buses || period === 'holiday' || l.route.id !== 'shuttle-down');
              assert.equal(l.route.stops[l.from], at);
              at = l.route.stops[l.to];
              count += l.to - l.from;
              buses++;
              walked = false;
            }
          }
          assert.deepEqual([at, metres, buses, count], [to, t.metres, t.buses, t.stops]);
        }
        if (!trips.length) {
          assert.equal(d[i][j], Infinity, from + ' → ' + to);
          none++;
          continue;
        }
        const first = trips[0];
        assert.equal(first.legs.length * boarding + first.stops, d[i][j], from + ' → ' + to);
        if (first.legs.length === 1) {
          const expected = available.filter(r => r.stops.includes(from) &&
            r.stops.lastIndexOf(to) > r.stops.indexOf(from));
          assert.deepEqual(new Set(trips.map(t => t.legs[0].route)), new Set(expected));
          direct++;
        } else transfer++;
        for (const trip of trips) {
          let at = from, count = 0;
          for (const [k, leg] of trip.legs.entries()) {
            assert.ok(available.includes(leg.route));
            assert.ok(!k || period === 'holiday' || leg.route.id !== 'shuttle-down');
            assert.equal(leg.route.stops[leg.from], at);
            assert.ok(leg.to > leg.from);
            count += leg.to - leg.from;
            at = leg.route.stops[leg.to];
          }
          assert.equal(at, to);
          assert.equal(count, trip.stops);
        }
      }
    }
    console.log(visitors ? 'Paid only' : 'All services', period, { direct, transfer, none, linked });
  }
  for (const [i, from] of stops.entries()) {
    for (const [j, to] of stops.entries()) {
      if (i === j) continue;
      const options = find(from, to, 'all', visitors);
      assert.equal(options.length ? costOf(options[0]) : Infinity, mixedBest[i][j]);
      const trips = plan(from, to, 'all', visitors);
      const first = trips[0];
      assert.equal(first ? first.legs.length * boarding + first.stops : Infinity, best[i][j]);
      for (const trip of options) {
        for (const day of trip.periods) {
          assert.ok(find(from, to, day, visitors).some(t => t.legs.length === trip.legs.length &&
            t.legs.every((leg, k) => leg.route === trip.legs[k].route &&
              leg.from === trip.legs[k].from && leg.to === trip.legs[k].to)));
        }
      }
    }
  }
}
console.log('PASS', stops.length * (stops.length - 1), 'ordered stop pairs per service period, access and walking setting');
