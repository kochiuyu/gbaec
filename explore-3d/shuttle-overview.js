// Fit the graded road in the unobstructed part of the map. The camera looks
// nearly straight down, with north up, within OrbitControls' polar limits.
function routePose(points, width, height, bounds) {
  const fov = 64;
  const focal = height / (2 * Math.tan(fov * Math.PI / 360));
  const sin = Math.sin(0.13), cos = Math.cos(0.13);
  const left = (bounds.left + 26 - width / 2) / focal;
  const right = (bounds.right - 26 - width / 2) / focal;
  const bottom = (height / 2 - bounds.bottom + 23) / focal;
  const top = (height / 2 - bounds.top - 23) / focal;
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  let near = -Infinity, far = Infinity;
  // At depth z the screen edges are slopes times (camera depth - z).
  // Intersect those constraints for every vertex, including intermediate bends.
  for (const { x, y, z } of points) {
    const up = y * sin - z * cos;
    const depth = y * cos + z * sin;
    xMin = Math.min(xMin, x + left * depth);
    xMax = Math.max(xMax, x + right * depth);
    yMin = Math.min(yMin, up + bottom * depth);
    yMax = Math.max(yMax, up + top * depth);
    near = Math.max(near, depth);
    far = Math.min(far, depth);
  }
  const d = Math.max(near + 40, (xMax - xMin) / (right - left), (yMax - yMin) / (top - bottom));
  const x = (xMax + xMin - (left + right) * d) / 2;
  const up = (yMax + yMin - (top + bottom) * d) / 2;
  const world = (depth) => [x, up * sin + depth * cos, depth * sin - up * cos];
  return { pos: world(d), look: world((near + far) / 2), fov, distance: d - far };
}

// Keep nearby stops individually selectable. Search outward from each anchor,
// drawing a leader back to the exact boarding point for displaced numbers.
function labelPosition(anchor, width, height, bounds, placed) {
  const { left, top, right, bottom } = bounds;
  const limit = Math.hypot(right - left, bottom - top);
  for (let r = 0; r <= limit; r += 4) {
    const count = Math.max(1, Math.ceil(2 * Math.PI * r / 4));
    for (let i = 0; i < count; i++) {
      const angle = i * 2 * Math.PI / count;
      const x = anchor.x + r * Math.sin(angle), y = anchor.y - r * Math.cos(angle);
      if (x < left + width / 2 || x > right - width / 2 ||
          y < top + height / 2 || y > bottom - height / 2) continue;
      if (!placed.some(p => Math.abs(x - p.x) < (width + p.width) / 2 + 4 &&
                            Math.abs(y - p.y) < (height + p.height) / 2 + 4)) {
        return { x, y, width, height };
      }
    }
  }
  return { ...anchor, width, height };
}

export function createRouteOverview(pins, panel, camera, focus) {
  const hud = document.querySelector('.explore-hud');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const screen = camera.position.clone();
  let width, height, vehicle, redraw;
  const lastView = camera.matrixWorld.clone();

  function project(point) {
    screen.copy(point).project(camera);
    return { x: (1 + screen.x) * width / 2, y: (1 - screen.y) * height / 2, z: screen.z };
  }

  function draw(tag, attrs) {
    const element = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    svg.append(element);
    return element;
  }

  function show(curve, markers, label) {
    const rect = pins.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    width = pins.clientWidth;
    height = pins.clientHeight;
    const side = box.right < rect.left + width / 2;
    const bounds = {
      left: side ? box.right - rect.left + 8 : 8,
      right: width - 8,
      top: hud.getBoundingClientRect().bottom - rect.top + 8,
      bottom: side ? height - 10 : box.top - rect.top - 8,
    };
    if (bounds.right - bounds.left < 60 || bounds.bottom - bounds.top < 60) return;
    focus(routePose(curve.points, width, height, bounds), label);
    camera.updateMatrixWorld();
    pins.classList.add('is-overview');
    pins.prepend(svg);
    redraw = curve.traces ? () => paint(curve, markers, bounds) : null;
    paint(curve, markers, bounds);
  }

  function paint(curve, markers, bounds) {
    lastView.copy(camera.matrixWorld);
    svg.replaceChildren();
    // Split at the camera plane when orbiting the map, so hidden bends
    // cannot turn into straight shortcuts between visible points.
    const placed = [];
    for (const trace of curve.traces || [{ points: curve.points, color: 'var(--route-color)' }]) {
      let run = [];
      function stroke() {
        if (run.length < 2) return;
        const points = run.join(' ');
        draw('polyline', { points, stroke: 'white', 'stroke-width': 7 });
        const line = draw('polyline', { points, stroke: trace.color, 'stroke-width': 4 });
        if (trace.walk) line.setAttribute('stroke-dasharray', '3 6');
      }
      for (const point of trace.points) {
        const p = project(point);
        if (Math.abs(p.z) > 1) {
          stroke();
          run = [];
          continue;
        }
        run.push(p.x.toFixed(1) + ',' + p.y.toFixed(1));
        // Reserve space for even a very short walk between adjacent bays.
        if (trace.walk) placed.push({ ...p, width: 9, height: 9 });
      }
      stroke();
    }
    for (const { button } of markers) button.hidden = false;
    for (const { button, point } of markers) {
      const anchor = project(point);
      button.hidden = Math.abs(anchor.z) > 1 || anchor.x < 0 || anchor.y < 0 ||
        anchor.x > width || anchor.y > height;
      if (button.hidden) continue;
      const pos = labelPosition(anchor, button.offsetWidth, button.offsetHeight, bounds, placed);
      placed.push(pos);
      button.style.transform = 'translate(' + pos.x + 'px,' + pos.y + 'px) translate(-50%, -50%)';
      if (pos.x === anchor.x && pos.y === anchor.y) continue;
      const line = { x1: anchor.x, y1: anchor.y, x2: pos.x, y2: pos.y };
      draw('line', { ...line, stroke: 'white', 'stroke-width': 4 });
      draw('line', { ...line, stroke: 'var(--plum)', 'stroke-width': 1.5 });
      draw('circle', { cx: anchor.x, cy: anchor.y, r: 3, fill: 'var(--plum)', stroke: 'white' });
    }
    if (curve.traces) return;
    vehicle = draw('circle', { r: 6, fill: '#ffcf62', stroke: 'var(--plum-deep)', 'stroke-width': 2 });
  }

  function move(bus) {
    if (redraw) {
      if (!lastView.equals(camera.matrixWorld)) redraw();
      return;
    }
    const { x, y } = project(bus.mesh.position);
    vehicle.setAttribute('cx', x);
    vehicle.setAttribute('cy', y);
    vehicle.style.display = bus.mesh.visible ? '' : 'none';
  }

  function close() {
    pins.classList.remove('is-overview');
    svg.remove();
    redraw = null;
  }

  return { show, move, close, get active() { return svg.isConnected; } };
}
