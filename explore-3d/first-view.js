import * as THREE from 'three';
import { splitWideBatch } from './static-batch.js';

// A second scene on the same canvas and camera. Borrow the actual positions,
// indices and instance transforms, without exposing a half-built hierarchy to
// the renderer while the builders move meshes into their final batches.
export function firstView({ renderer, camera }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcce4ef);
  const sun = new THREE.DirectionalLight(0xfff3dc, 1.3);
  sun.position.set(4, 7, 2);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb6b8c4, 1.65), sun);
  const materials = new Map();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(18000, 18000),
    new THREE.MeshBasicMaterial({ color: 0x408fa9 }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -.55;
  scene.add(sea);
  const sphere = new THREE.Sphere();
  const instances = [];
  const paving = [];
  const retired = [];
  const colors = new Map([
    ['campus-roads', 0x303946], ['east-rail-ballast', 0x5c564c],
    ['east-rail-ballast-crown', 0x5c564c],
  ]);
  function clearPaving() {
    for (const mesh of paving) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    paving.length = 0;
  }
  const skip = new Set(['station-hillside-backdrop', 'cyt-walkthrough-interior',
    'tolo-harbour', 'tolo-shore', 'lake-shore', 'lake-ad-excellentiam']);
  function visit(obj, roads) {
    if (!obj.visible || skip.has(obj.name)) return;
    if (obj.isMesh && obj.material.color && !obj.material.isShaderMaterial) {
      const { material, geometry } = obj;
      const source = obj.isInstancedMesh ? obj : geometry;
      if (!source.boundingSphere) source.computeBoundingSphere();
      sphere.copy(source.boundingSphere).applyMatrix4(obj.matrixWorld);
      if (sphere.radius >= 1.2 && sphere.distanceToPoint(camera.position) < 1.8 * camera.position.y + 450) {
        let paint = materials.get(material);
        if (!paint) {
          // Keep tiled facades and avoid uploading dozens of close-up sign
          // and pavement textures or compiling the full set of PBR shaders.
          paint = new THREE.MeshLambertMaterial({
            color: colors.get(obj.name) ?? material.color,
            vertexColors: material.vertexColors, side: material.side,
            transparent: material.transparent, opacity: material.opacity, toneMapped: false,
            map: material.vertexColors ? material.map : null,
          });
          materials.set(material, paint);
        }
        const mesh = obj.isInstancedMesh ? new THREE.InstancedMesh(geometry, paint, obj.count)
          : new THREE.Mesh(geometry, paint);
        if (obj.isInstancedMesh) {
          mesh.instanceMatrix.copy(obj.instanceMatrix);
          mesh.instanceColor = obj.instanceColor?.clone() ?? null;
          mesh.boundingSphere = obj.boundingSphere.clone();
          instances.push(mesh);
        }
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(obj.matrixWorld);
        mesh.renderOrder = obj.renderOrder;
        if (roads && !obj.isInstancedMesh) {
          // Road surfaces span the campus even at station scale. Reuse the
          // final renderer's cell bounds and borrow the vertex attributes.
          for (const part of splitWideBatch(THREE, mesh, 150)) {
            scene.add(part);
            if (part !== mesh) retired.push(part.geometry);
          }
        } else scene.add(mesh);
      }
    }
    for (const child of obj.children) visit(child, roads);
  }
  function include(...roots) {
    for (const root of roots) {
      root.updateWorldMatrix(true, true);
      visit(root, root.name === 'cuhk-campus-roads');
    }
  }
  return {
    include,
    // MeshBuf.geometry copies the current prefix, so later road generation
    // cannot invalidate the positions or indices displayed during a gesture.
    station(buffers) {
      const palette = { granite:0xcccbc7, asphalt:0x303946,
        walk:0xd8dbdd, curb:0xcfc6b6, white:0xffffff, yellow:0xffd759 };
      for (const [key, color] of Object.entries(palette)) {
        if (!buffers[key].indices) continue;
        const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(buffers[key].geometry(), material);
        paving.push(mesh);
        scene.add(mesh);
      }
    },
    clearPaving,
    retire(geometry) { retired.push(geometry); },
    draw() { renderer.render(scene, camera); },
    dispose() {
      clearPaving();
      for (const geometry of retired) geometry.dispose();
      for (const mesh of instances) mesh.dispose();
      for (const material of materials.values()) material.dispose();
      sea.material.dispose();
      sea.geometry.dispose();
    },
  };
}
