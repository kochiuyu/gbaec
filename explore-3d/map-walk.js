import network from './data/cuhk-walks.json' with { type: 'json' };

// A map click must land on a pedestrian connection. Project its actual
// deck into the canvas, so tall hills, bridges and the header inset count.
// Retain the original graph nodes for the bridge/underpass height lookup.
export function pickPath(THREE, camera, canvas, pointer, toScene, height, blocked) {
  camera.updateMatrixWorld();
  const rect = canvas.getBoundingClientRect();
  const px = pointer.clientX - rect.left, py = pointer.clientY - rect.top;
  const projection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const point = new THREE.Vector3();
  let best = 32, start;
  const positions = network.nodes.map(node => toScene(...node));
  const project = (x,y,z) => {
    point.set(x,y,z).applyMatrix4(projection);
    return [(1 + point.x) * rect.width / 2, (1 - point.y) * rect.height / 2, point.z];
  };
  for (const [i,j] of network.edges) {
    const a = network.nodes[i], b = network.nodes[j];
    const [x,z] = positions[i], [u,v] = positions[j];
    const length = Math.hypot(x-u,z-v);
    if (length < .01) continue;
    const p = project(x,height(x,z,a,b),z), q = project(u,height(u,v,a,b),v);
    if (p[2] < -1 || p[2] > 1 || q[2] < -1 || q[2] > 1) continue;
    const dx = q[0]-p[0], dy = q[1]-p[1];
    let t = ((px-p[0])*dx + (py-p[1])*dy) / (dx*dx + dy*dy || 1);
    t = Math.max(0, Math.min(1,t));
    if (Math.hypot(px-p[0]-t*dx,py-p[1]-t*dy) > best + 5) continue;
    // Perspective-correct interpolation along long, sloping sections.
    const w = projection.elements;
    const wa = x*w[3]+height(x,z,a,b)*w[7]+z*w[11]+w[15];
    const wb = u*w[3]+height(u,v,a,b)*w[7]+v*w[11]+w[15];
    t = t*wa/((1-t)*wb + t*wa);
    const sx = x+t*(u-x), sz = z+t*(v-z);
    const [cx,cy] = project(sx,height(sx,sz,a,b),sz);
    const gap = Math.hypot(cx-px,cy-py);
    if (gap >= best || blocked(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),.22)) continue;
    best = gap;
    start = t < .5 ? [a,b,t] : [b,a,1-t];
  }
  return start;
}

// Scenic viewpoints and door pins can fall inside the building when lowered
// to eye level. Search along nearby graph edges, including their interiors.
export function nearestPath(x, z, toScene, groundPose) {
  let best = Infinity, start;
  for (const [i, j] of network.edges) {
    const a = network.nodes[i], b = network.nodes[j];
    const [u,v] = toScene(...a), [r,s] = toScene(...b);
    const dx = r-u, dz = s-v, length = Math.hypot(dx,dz);
    if (length < .01) continue;
    const mid = Math.max(0, Math.min(1, ((x-u)*dx + (z-v)*dz)/(length*length)));
    const gap = Math.hypot(x-u-mid*dx, z-v-mid*dz);
    if (gap >= best) continue;
    for (let d = 0; d <= length && Math.hypot(gap,d) < best; d += .25) {
      for (const t of d ? [mid-d/length, mid+d/length] : [mid]) {
        if (t < 0 || t > 1) continue;
        const px = u + dx*t, pz = v + dz*t;
        const distance = Math.hypot(x-px, z-pz);
        if (distance >= best) continue;
        const pose = t < .5 ? groundPose(px, pz, a, b) : groundPose(px, pz, b, a);
        if (pose) {
          best = distance;
          start = pose;
        }
      }
    }
  }
  return start;
}
