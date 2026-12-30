import network from './data/cuhk-walks.json' with { type: 'json' };

// Extra streets can be explored in Ground view without changing the
// campus directions graph or its entrance and transfer node identities.
function* pathEdges(streets) {
  for (const [i,j] of network.edges) yield [network.nodes[i], network.nodes[j]];
  for (const line of streets) {
    for (let j=1; j<line.length; j++) yield [line[j-1], line[j]];
  }
}

// A map click must land on a pedestrian connection. Project its actual
// deck into the canvas, so tall hills, bridges and the header inset count.
// Retain the original graph nodes for the bridge/underpass height lookup.
export function pickPath(THREE, camera, canvas, pointer, toScene, height, blocked, streets = []) {
  camera.updateMatrixWorld();
  const rect = canvas.getBoundingClientRect();
  const px = pointer.clientX - rect.left, py = pointer.clientY - rect.top;
  const projection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const point = new THREE.Vector3();
  let best = 32, start;
  const project = (x,y,z) => {
    point.set(x,y,z).applyMatrix4(projection);
    return [(1 + point.x) * rect.width / 2, (1 - point.y) * rect.height / 2, point.z];
  };
  for (const [a,b] of pathEdges(streets)) {
    const [x,z] = toScene(...a), [u,v] = toScene(...b);
    const length = Math.hypot(x-u,z-v);
    if (length < .01) continue;
    const ha = height(x,z,a,b), hb = height(u,v,a,b);
    const p = project(x,ha,z), q = project(u,hb,v);
    if (p[2] < -1 || p[2] > 1 || q[2] < -1 || q[2] > 1) continue;
    const dx = q[0]-p[0], dy = q[1]-p[1];
    let t = ((px-p[0])*dx + (py-p[1])*dy) / (dx*dx + dy*dy || 1);
    t = Math.max(0, Math.min(1,t));
    if (Math.hypot(px-p[0]-t*dx,py-p[1]-t*dy) > best + 5) continue;
    // Perspective-correct interpolation along long, sloping sections.
    const w = projection.elements;
    const wa = x*w[3]+ha*w[7]+z*w[11]+w[15];
    const wb = u*w[3]+hb*w[7]+v*w[11]+w[15];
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
export function nearestPath(x, z, toScene, groundPose, streets = []) {
  let best = Infinity, start;
  for (const [a,b] of pathEdges(streets)) {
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
