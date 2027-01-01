import { stationDrop } from './station-datum.js';

// Most of the campus and the filmed tour share authored local coordinates.
// Place the outdoor district once, before wall extraction and batching.
// The railway is built directly in mPD and moving traffic samples its own road.
export function placeStationLayers(THREE, roots, vehicles) {
  const point = new THREE.Vector3(), up = new THREE.Vector3();
  const bounds = new THREE.Sphere(), linear = new THREE.Matrix3();

  function localUp(matrix) {
    return up.set(0,1,0).applyMatrix3(linear.setFromMatrix4(matrix).invert());
  }

  function place(mesh) {
    const geo = mesh.geometry, world = mesh.matrixWorld;
    if (mesh.isInstancedMesh) {
      const a = mesh.instanceMatrix.array;
      localUp(world);
      let changed = false;
      for (let k=12; k<mesh.count*16; k+=16) {
        point.fromArray(a,k).applyMatrix4(world);
        const drop = stationDrop(point.x,point.z);
        if (!drop) continue;
        a[k] -= up.x*drop;
        a[k+1] -= up.y*drop;
        a[k+2] -= up.z*drop;
        changed = true;
      }
      if (changed) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.boundingBox) mesh.computeBoundingBox();
        if (mesh.boundingSphere) mesh.computeBoundingSphere();
      }
      return;
    }
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    bounds.copy(geo.boundingSphere).applyMatrix4(world);
    const {center:{x,z}, radius:r} = bounds;
    if (x+r<=-147 || x-r>=146 || z+r<=-98 || z-r>=238) return;
    const d = stationDrop(x,z);
    // A small fitting or an entire level slab can move rigidly.
    if (!mesh.children.length && (r<.7 || (d && [-r,r].every(i=>
      [-r,r].every(j=>Math.abs(stationDrop(x+i,z+j)-d)<.001))))) {
      if (d) {
        mesh.position.addScaledVector(localUp(mesh.parent.matrixWorld),-d);
        mesh.updateMatrix();
      }
      return;
    }
    // Copy on first change. Never mutate shared prototypes, preview
    // geometries or the local-space buffers retained by the walk index.
    const src = geo.attributes.position;
    if (!src) return;
    localUp(world);
    let dest;
    for (let i=0; i<src.count; i++) {
      point.fromBufferAttribute(src,i).applyMatrix4(world);
      const drop = stationDrop(point.x,point.z);
      if (!drop) continue;
      dest ??= src.clone();
      dest.setXYZ(i,src.getX(i)-up.x*drop,src.getY(i)-up.y*drop,src.getZ(i)-up.z*drop);
    }
    if (dest) {
      const g = new THREE.BufferGeometry();
      g.setIndex(geo.index);
      for (const [key,a] of Object.entries(geo.attributes)) g.setAttribute(key,key==='position' ? dest : a);
      g.groups = geo.groups.slice();
      if (geo.boundingSphere) g.computeBoundingSphere();
      if (geo.boundingBox) g.computeBoundingBox();
      g.setDrawRange(geo.drawRange.start,geo.drawRange.count);
      mesh.geometry = g;
    }
  }

  function visit(obj) {
    if (obj.userData.surveyed || vehicles.has(obj) || obj.name.startsWith('tolo-traffic-')) return;
    if (obj.isMesh || obj.isLine || obj.isPoints) place(obj);
    for (const child of obj.children) visit(child);
  }
  for (const root of roots) {
    root.updateWorldMatrix(true,true);
    visit(root);
    root.updateWorldMatrix(false,true);
  }
}
