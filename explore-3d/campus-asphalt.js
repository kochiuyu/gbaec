// One road finish for the campus, the station ranks and the hotel drive.
// Generate the texture once and share it between the road ribbons and
// broad slabs at junctions and turning heads.
let surface, slab;
export function campusAsphalt(THREE) {
  if (surface) return surface;
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 5219;
  for (let i=0; i<pixels.length; i+=4) {
    seed = (seed * 16807) % 2147483647;
    const grain = seed % 9 - 4;
    pixels[i] = 47 + grain;
    pixels[i+1] = 51 + grain;
    pixels[i+2] = 56 + grain;
    pixels[i+3] = 255;
  }
  const map = new THREE.DataTexture(pixels,size,size);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 8;
  map.needsUpdate = true;
  surface = new THREE.MeshStandardMaterial({
    map, roughness: .88, metalness: .02,
    emissive: 0x1c2024, emissiveIntensity: .06,
    side: THREE.DoubleSide, polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  surface.name = 'campus-asphalt';
  return surface;
}

export function paveSlab(THREE, geometry) {
  const position = geometry.getAttribute('position');
  const uv = new THREE.BufferAttribute(new Float32Array(position.count * 2),2);
  for (let i=0; i<position.count; i++) {
    uv.setXY(i,position.getX(i)/4,position.getZ(i)/4);
  }
  geometry.setAttribute('uv',uv);
  // Large, shallow slabs carry paint only centimetres above the deck.
  // A road ribbon's depth bias would hide those lines in oblique views.
  if (!slab) {
    slab = campusAsphalt(THREE).clone();
    slab.polygonOffset = false;
  }
  return slab;
}
