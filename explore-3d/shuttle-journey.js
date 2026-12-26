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
    if (leg.points) {
      // Building walks follow the terrain. Keep exact boarding points at
      // the joins so the camera never jumps between the street and the bus.
      const path = leg.points.map(([e, s]) => {
        const x = (e - anchor[0]) * scale + cytScene[0];
        const z = (s - anchor[1]) * scale + cytScene[1];
        return points.values().next().value.clone().set(x, Math.max(0, ground(x, z)) + 0.4, z);
      });
      if (a) path[0] = a;
      if (b) path[path.length - 1] = b;
      return path;
    }
    const path = [a, ...leg.via.map(([e, s]) => a.clone().set(
      (e - anchor[0]) * scale + cytScene[0], a.y, (s - anchor[1]) * scale + cytScene[1])), b];
    // Approximate the grade between surveyed bays along the walking corridor.
    const lengths = [0];
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1], q = path[i];
      lengths.push(lengths[i - 1] + Math.hypot(q.x - p.x, q.z - p.z));
    }
    for (let i = 1; i < path.length - 1; i++) {
      path[i].y = a.y + (b.y - a.y) * lengths[i] / lengths.at(-1);
    }
    return path;
  }

  const markers = [], traces = [];
  steps.replaceChildren();
  function mark(id, point, trace) {
    const item = document.createElement('li');
    item.tabIndex = -1;
    const number = String(markers.length + 1);
    const badge = document.createElement('b');
    badge.textContent = number;
    item.append(badge, name(id));
    if (trace) {
      const caption = document.createElement('small');
      caption.style.color = trace.color;
      if (trace.walk) caption.style.borderLeftStyle = 'dashed';
      caption.textContent = trace.label;
      item.append(caption);
    }
    steps.append(item);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'shuttle-pin' + (trace ? '' : ' is-destination');
    button.textContent = number;
    button.title = number + ' · ' + name(id);
    button.setAttribute('aria-label', button.title);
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
        label: bus + route.shortName + ' · Stop ' + (from + 1) + ' → ' + (to + 1) };
    } else {
      trace = { points: walk(leg), color: '#006b60', walk: true, label: leg.metres ? 'Walk about ' + leg.metres + ' m' : 'Shared approach' };
    }
    mark(route ? route.stops[from] : from, trace.points[0], trace);
    traces.push(trace);
    end = route ? route.stops[to] : to;
  }
  mark(end, traces.at(-1).points.at(-1));
  return { points: traces.flatMap(t => t.points), traces, markers };
}
