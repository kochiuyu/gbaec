// The renderer batches the station, CYT and college facades together with
// unrelated scenery. Keep their vertical edges in world space before batching.
// A plan outline alone would close open galleries and the CYT lobby.
const cell = n => Math.floor(n / 4);
const key = (x, z) => x * 65536 + z;
const radius = .14;

export function createWalkWalls(THREE, roots, skip, terrain) {
  const grid = new Map();
  const a = new THREE.Vector3(), b = a.clone(), c = a.clone();

  function add(p, q, r, indoor, cut) {
    // p and q form a vertical edge, r is at the other end of this panel.
    const dx = r.x - p.x, dz = r.z - p.z;
    const length2 = dx * dx + dz * dz;
    if (length2 < .0004) return;
    const bottom = Math.min(p.y, q.y), top = Math.max(p.y, q.y);
    if (top - bottom < .55) return;
    // Avoid retaining thousands of upper-storey windows and fins.
    if (!indoor && !cut && length2 < 36 && bottom > terrain(p.x, p.z) + 10) return;
    const wall = { x: p.x, z: p.z, dx, dz, length2, bottom, top, tip: cut ? r.y : null };
    for (let i = cell(Math.min(p.x, r.x) - radius); i <= cell(Math.max(p.x, r.x) + radius); i++) {
      for (let j = cell(Math.min(p.z, r.z) - radius); j <= cell(Math.max(p.z, r.z) + radius); j++) {
        const id = key(i, j);
        if (!grid.has(id)) grid.set(id, []);
        grid.get(id).push(wall);
      }
    }
  }

  const vertical = (p, q) => Math.abs(p.x - q.x) < .001 && Math.abs(p.z - q.z) < .001;
  function visit(obj) {
    if (skip.has(obj) || obj.name === 'station-hillside-backdrop' || obj.userData.walkDeck) return;
    if (!obj.visible && obj.name !== 'cyt-walkthrough-interior' && !roots.includes(obj)) return;
    if (obj.isMesh && !obj.isInstancedMesh) {
      const { index, attributes, parameters } = obj.geometry;
      const cut = obj.userData.hasOpenings;
      const indoor = obj.parent?.name === 'bridge-passages';
      const v = attributes.position;
      if (v && !(parameters?.height < .55 && obj.geometry.type === 'BoxGeometry')) {
        const read = (p, i) => p.fromBufferAttribute(v, index ? index.getX(i) : i).applyMatrix4(obj.matrixWorld);
        const count = index ? index.count : v.count;
        for (let i = 0; i < count; i += 3) {
          read(a, i);
          read(b, i+1);
          read(c, i+2);
          if (vertical(a, b)) add(a, b, c, indoor, cut);
          else if (vertical(b, c)) add(b, c, a, indoor, cut);
          else if (vertical(c, a)) add(c, a, b, indoor, cut);
        }
      }
    }
    for (const child of obj.children) visit(child);
  }
  for (const root of roots) visit(root);

  return (x, z, feet, eye) => {
    const bucket = grid.get(key(cell(x), cell(z)));
    if (!bucket) return false;
    for (const w of bucket) {
      if (w.top <= feet + .42 || w.bottom >= eye + .08) continue;
      const u = x - w.x, v = z - w.z;
      const t = Math.max(0, Math.min(1, (u*w.dx + v*w.dz) / w.length2));
      if ((u - t*w.dx)**2 + (v - t*w.dz)**2 >= radius**2) continue;
      // After cutting a doorway a triangle may still span the opening
      // horizontally. Only its actual vertical interval is solid here.
      if (w.tip !== null && (w.top + t*(w.tip - w.top) <= feet + .42
        || w.bottom + t*(w.tip - w.bottom) >= eye + .08)) continue;
      return true;
    }
    return false;
  };
}
