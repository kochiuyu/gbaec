// Run with node tools/verify_shuttle_planner.mjs (Node 22+).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTripPlanner, periods } from '../shuttle-planner.js';

const data = JSON.parse(readFileSync(new URL('../data/cuhk-routes.json', import.meta.url)));
const stops = data.stops.filter(s => s.kind === 'shuttle').map(s => s.id);
const routes = data.routes.filter(r => r.type === 'shuttle');
const plan = createTripPlanner(data);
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

// Independent all-pairs reference. One boarding costs more than any simple
// path's intermediate stops. Only use a morning-only ride as the first leg.
const boarding = 10000;
function distances(available, morningOnly) {
  const d = stops.map((_, i) => stops.map((_, j) => i === j ? 0 : Infinity));
  const early = [];
  for (const route of available) {
    const ids = route.stops.map(id => stops.indexOf(id));
    ids.forEach((a, i) => ids.forEach((b, j) => {
      if (j <= i) return;
      const cost = boarding + j - i;
      if (morningOnly && route.id === 'shuttle-down') early.push({ a, b, cost });
      else d[a][b] = Math.min(d[a][b], cost);
    }));
  }
  for (let k = 0; k < stops.length; k++) {
    for (let i = 0; i < stops.length; i++) {
      for (let j = 0; j < stops.length; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
    }
  }
  const result = d.map(row => row.slice());
  for (const { a, b, cost } of early) {
    d[b].forEach((rest, j) => { result[a][j] = Math.min(result[a][j], cost + rest); });
  }
  return result;
}

for (const visitors of [false, true]) {
  const best = stops.map(() => stops.map(() => Infinity));
  for (const [period, ids] of Object.entries(services)) {
    const available = routes.filter(r => ids.split(' ').includes(r.id.slice(8)) &&
      (!visitors || ['shuttle-up', 'shuttle-down'].includes(r.id)));
    const d = distances(available, period !== 'holiday');
    let direct = 0, transfer = 0, none = 0;
    for (const [i, from] of stops.entries()) {
      for (const [j, to] of stops.entries()) {
        const trips = plan(from, to, period, visitors);
        best[i][j] = Math.min(best[i][j], d[i][j]);
        if (i === j) {
          assert.deepEqual(trips, []);
          continue;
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
    console.log(visitors ? 'Paid only' : 'All services', period, { direct, transfer, none });
  }
  for (const [i, from] of stops.entries()) {
    for (const [j, to] of stops.entries()) {
      if (i === j) continue;
      const trips = plan(from, to, 'all', visitors);
      const first = trips[0];
      assert.equal(first ? first.legs.length * boarding + first.stops : Infinity, best[i][j]);
      for (const trip of trips) {
        for (const day of trip.periods) {
          assert.ok(plan(from, to, day, visitors).some(t => t.legs.length === trip.legs.length &&
            t.legs.every((leg, k) => leg.route === trip.legs[k].route &&
              leg.from === trip.legs[k].from && leg.to === trip.legs[k].to)));
        }
      }
    }
  }
}
console.log('PASS', stops.length * (stops.length - 1), 'ordered stop pairs per service period and access setting');
