import { batch } from '../harbour-mesh.js';

// Keep the chain link legible close up. At distance the mipmaps average
// the two diagonal wires, avoiding aliasing and individual wire geometry.
function wireMap(THREE) {
  const n = 32, pixels = new Uint8Array(n*n*4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.min(Math.abs(x-y), n-Math.abs(x-y), Math.abs((x+y)%n - n/2));
    pixels[4*(y*n+x)+3] = d === 0 ? 235 : d === 1 ? 148 : 0;
  }
  const texture = new THREE.DataTexture(pixels, n, n);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// The transparent infill is also the continuous barrier in Ground view.
export function wireMesh(THREE, group, name) {
  const wire = batch(group, name, wireMap(THREE));
  return {
    panel: wire.panel,
    finish() {
      wire.finish(true);
      const { material } = group.getObjectByName(name);
      material.transparent = true;
      material.depthWrite = false;
      material.forceSinglePass = true;
    },
  };
}
