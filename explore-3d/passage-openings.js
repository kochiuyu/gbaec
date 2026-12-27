// Cut only the selected doorway volumes into the authored facade, window
// panes and foundations, before static batching and wall indexing. Vertices
// stay in local coordinates so shared geometries are never edited in place.
export function cutOpenings(THREE, root, openings) {
  const point = new THREE.Vector3();
  const bounds = new THREE.Box3();

  function subtract(poly, planes, out) {
    const original = poly;
    const pieces = [];
    for (const distance of planes) {
      const inside = [], outside = [];
      let a = poly.at(-1), da = distance(a);
      for (const b of poly) {
        const db = distance(b);
        if ((da < 0) !== (db < 0)) {
          const t = da / (da - db);
          const cut = a.map((v, i) => v + (b[i] - v) * t);
          inside.push(cut);
          outside.push(cut);
        }
        (db < 0 ? outside : inside).push(b);
        a = b;
        da = db;
      }
      // An untouched face should retain its original triangulation.
      if (inside.length < 3) {
        out.push(original);
        return;
      }
      if (outside.length >= 3) pieces.push(outside);
      poly = inside;
    }
    out.push(...pieces);
  }

  root.traverseVisible(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh) return;
    const geometry = mesh.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    bounds.copy(geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
    const cuts = openings.filter(o => bounds.intersectsBox(o.bounds));
    if (!cuts.length) return;
    const { index, attributes } = geometry;
    const names = Object.keys(attributes);
    const read = i => {
      const j = index ? index.getX(i) : i;
      point.fromBufferAttribute(attributes.position, j).applyMatrix4(mesh.matrixWorld);
      const values = [point.x, point.y, point.z];
      for (const name of names) {
        const attr = attributes[name];
        for (let k = 0; k < attr.itemSize; ++k) values.push(attr.getComponent(j, k));
      }
      return values;
    };
    const arrays = names.map(() => []);
    const append = v => {
      let n = 3;
      for (let i = 0; i < names.length; i++) {
        const size = attributes[names[i]].itemSize;
        for (let k = 0; k < size; k++) arrays[i].push(v[n++]);
      }
    };
    let changed = false;
    const count = index?.count ?? attributes.position.count;
    for (let i = 0; i < count; i += 3) {
      const triangle = [read(i), read(i+1), read(i+2)];
      let faces = [triangle];
      for (const cut of cuts) {
        const next = [];
        for (const face of faces) subtract(face, cut.planes, next);
        faces = next;
      }
      if (faces.length !== 1 || faces[0] !== triangle) changed = true;
      for (const face of faces) {
        for (let k = 2; k < face.length; ++k) {
          append(face[0]);
          append(face[k-1]);
          append(face[k]);
        }
      }
    }
    if (!changed) return;
    if (!arrays[0].length) {
      mesh.visible = false;
      return;
    }
    const next = new THREE.BufferGeometry();
    names.forEach((name, i) => {
      next.setAttribute(name, new THREE.Float32BufferAttribute(arrays[i], attributes[name].itemSize));
    });
    mesh.geometry = next;
    mesh.userData.hasOpenings = true;
  });
}
