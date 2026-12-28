import { attribute, local, t, translated, write } from './language.js';
import { entranceNote } from './building-entrances.js';
import { isPaid } from './shuttle-planner.js';

// Construct the overlay from the same graded road samples and visits used by
// the moving buses. Walking endpoints also use the rendered boarding points.
export function journeyMap(trip, name, layer, data, steps, ground) {
  const points = new Map();
  for (const { curve } of layer.services.values()) {
    for (const visit of curve.visits) points.set(visit.id, visit.point);
  }
  const { anchor, scale, cytScene } = data.frame;
  function walk(leg) {
    const a = points.get(leg.from), b = points.get(leg.to);
    const survey = leg.points || [leg.from, ...leg.via, leg.to];
    const template = points.values().next().value;
    function project(point) {
      if (typeof point === 'string') return points.get(point);
      const [e, s] = point;
      return template.clone().set((e - anchor[0]) * scale + cytScene[0], 0,
        (s - anchor[1]) * scale + cytScene[1]);
    }
    // Sample long OSM edges as well as corners. Otherwise interpolation
    // cuts through a crest and misses intermediate stairs and landings.
    const path = [];
    for (let i = 1; i < survey.length; i++) {
      const p = project(survey[i - 1]), q = project(survey[i]);
      const count = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / .35));
      for (let j = i === 1 ? 0 : 1; j <= count; j++) {
        const v = p.clone().lerp(q, j / count);
        v.y = ground(v.x, v.z, survey[i - 1], survey[i]) + .4;
        path.push(v);
      }
    }
    if (a) path[0] = a;
    if (b) path[path.length - 1] = b;
    return path;
  }

  const markers = [], traces = [];
  steps.replaceChildren();
  function mark(id, point, trace, access) {
    const item = document.createElement('li');
    item.tabIndex = -1;
    const number = String(markers.length + 1);
    const badge = document.createElement('b');
    badge.textContent = number;
    item.append(badge, translated(() => name(id)));
    const note = entranceNote(id, access);
    if (note) {
      const detail = document.createElement('span');
      detail.className = 'trip-note';
      write(detail, () => t(note) + local('.', '。'));
      item.append(detail);
    }
    if (trace) {
      const caption = document.createElement('small');
      caption.style.color = trace.color;
      if (trace.walk) caption.style.borderLeftStyle = 'dashed';
      write(caption, trace.label);
      item.append(caption);
    }
    steps.append(item);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'shuttle-pin' + (trace ? '' : ' is-destination');
    button.textContent = number;
    const hint = () => number + ' · ' + name(id);
    attribute(button, 'title', hint);
    attribute(button, 'aria-label', hint);
    button.addEventListener('click', () => item.focus());
    markers.push({ button, point });
  }

  const colors = ['#8b3e12', '#184ea1', '#832578', '#62451b'];
  let rides = 0, end;
  for (const leg of trip.legs) {
    const { route, from, to } = leg;
    let trace;
    if (route) {
      const { curve } = layer.services.get(route.id);
      const a = curve.points.indexOf(curve.visits[from].point);
      const b = curve.points.indexOf(curve.visits[to].point);
      const bus = isPaid(route) ? 'Paid ' : 'Bus ';
      trace = { points: curve.points.slice(a, b + 1), color: colors[rides++ % colors.length],
        label: () => local(bus, isPaid(route) ? '收費小巴 ' : '校巴 ') + route.shortName +
          local(' · Stop ', ' · 車站 ') + (from + 1) + ' → ' + (to + 1) };
    } else {
      trace = { points: walk(leg), color: '#006b60', walk: true, label: () => leg.metres ? local('Walk about ' + leg.metres + ' m', '步行約 ' + leg.metres + ' 米') : t('Shared approach') };
    }
    mark(route ? route.stops[from] : from, trace.points[0], trace, leg.fromAccess);
    traces.push(trace);
    end = route ? route.stops[to] : to;
  }
  mark(end, traces.at(-1).points.at(-1), null, trip.legs.at(-1).toAccess);
  return { points: traces.flatMap(t => t.points), traces, markers };
}
