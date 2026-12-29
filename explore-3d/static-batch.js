/**
 * Wave 12 Pass 3: cross-root static geometry batching for Three.js r170.
 *
 * No external utilities or imports. Source geometries and materials are never
 * modified in place, so shared resources and animated subtrees survive.
 *
 * Compatible untextured opaque and transparent materials can share a white
 * vertex-colored batch material. Diffuse colors are baked in linear RGB.
 * Surface and opacity quantization affect family keys only.
 */

const UV_MAPS = [
  'map', 'alphaMap', 'roughnessMap', 'metalnessMap',
  'normalMap', 'bumpMap', 'emissiveMap', 'aoMap',
];

// These require additional vertex attributes or texture-coordinate handling.
// Leave such materials untouched rather than silently dropping their inputs.
const EXTRA_UV_MAPS = [
  'lightMap', 'displacementMap', 'specularMap', 'specularColorMap',
  'specularIntensityMap', 'clearcoatMap', 'clearcoatNormalMap',
  'clearcoatRoughnessMap', 'iridescenceMap', 'iridescenceThicknessMap',
  'sheenColorMap', 'sheenRoughnessMap', 'transmissionMap', 'thicknessMap',
  'anisotropyMap',
];

function round4(value) {
  return value == null ? null : Math.round(value * 10000) / 10000;
}

function quantizeSurface(value, step) {
  if (value == null) return null;
  if (!Number.isFinite(step) || step <= 0) return value;
  // Integer bucket indices avoid floating-point noise in serialized keys.
  // The step is constant throughout a single batching invocation.
  return Math.round(value / step);
}

function colorKey(color) {
  // Retain linear components: different linear colors can quantize to the
  // same eight-bit display-space hex value.
  return color == null ? null : [color.getHex(), color.r, color.g, color.b];
}

function vectorKey(vector) {
  return vector == null ? null : [vector.x, vector.y];
}

function textureKey(texture) {
  if (!texture) return null;
  return [
    texture.uuid,
    texture.colorSpace,
    texture.channel,
    vectorKey(texture.repeat),
    vectorKey(texture.offset),
    vectorKey(texture.center),
    texture.rotation,
    texture.wrapS,
    texture.wrapT,
    texture.mapping,
    texture.flipY,
    texture.matrixAutoUpdate,
    texture.matrixAutoUpdate === false ? texture.matrix?.elements : null,
  ];
}

function canBakeVertexColors(mat, needsUv) {
  // Environment maps and other non-UV textures also exclude a material
  // from color baking. EXTRA_UV_MAPS are rejected by supportsMaterial.
  if (needsUv || mat.envMap || mat.gradientMap || mat.matcap) return false;
  if (mat.alphaTest > 0) return false;
  if (!mat.transparent && !(mat.opacity === undefined || mat.opacity >= 0.999)) {
    return false;
  }
  if (mat.emissive && mat.emissiveIntensity !== 0 &&
      (mat.emissive.r !== 0 || mat.emissive.g !== 0 || mat.emissive.b !== 0)) {
    return false;
  }
  return !!mat.color && (
    mat.type === 'MeshStandardMaterial' ||
    mat.type === 'MeshLambertMaterial' ||
    mat.type === 'MeshBasicMaterial'
  );
}

function materialSignature(mat, needsUv, needsColor, bakeVertexColors,
    roughnessStep, metalnessStep) {
  // Deliberately exclude material UUID, name and builder metadata. Separate
  // material instances with equivalent rendering state share one family.
  //
  // Baked families carry their diffuse color in the output vertex buffer.
  // The original vertexColors flag must not split these families: both
  // uncolored and vertex-colored sources produce the same output format.
  // Transparent and opaque materials remain distinct, as do incompatible
  // depth, side, blending, shadow and other rendering states.
  return JSON.stringify([
    mat.type,
    bakeVertexColors,
    bakeVertexColors ? null : colorKey(mat.color),
    colorKey(mat.emissive),
    round4(mat.emissiveIntensity),
    bakeVertexColors
      ? quantizeSurface(mat.roughness, roughnessStep)
      : round4(mat.roughness),
    bakeVertexColors
      ? quantizeSurface(mat.metalness, metalnessStep)
      : round4(mat.metalness),
    bakeVertexColors && mat.transparent === true
      ? quantizeSurface(mat.opacity, 0.05)
      : round4(mat.opacity),
    mat.transparent,
    round4(mat.alphaTest),
    mat.depthWrite,
    mat.depthTest,
    mat.depthFunc,
    mat.colorWrite,
    mat.side,
    mat.shadowSide,
    mat.flatShading,
    bakeVertexColors ? true : mat.vertexColors,
    mat.fog,
    mat.toneMapped,
    mat.polygonOffset,
    mat.polygonOffsetFactor,
    mat.polygonOffsetUnits,
    mat.blending,
    mat.blendSrc,
    mat.blendDst,
    mat.blendEquation,
    mat.blendSrcAlpha,
    mat.blendDstAlpha,
    mat.blendEquationAlpha,
    colorKey(mat.blendColor),
    mat.blendAlpha,
    mat.premultipliedAlpha,
    mat.alphaHash,
    mat.alphaToCoverage,
    mat.dithering,
    mat.forceSinglePass,
    mat.wireframe,
    mat.wireframeLinewidth,
    mat.wireframeLinecap,
    mat.wireframeLinejoin,
    mat.shininess,
    colorKey(mat.specular),
    mat.clearcoat,
    mat.clearcoatRoughness,
    mat.ior,
    mat.transmission,
    mat.thickness,
    mat.attenuationDistance,
    colorKey(mat.attenuationColor),
    mat.specularIntensity,
    colorKey(mat.specularColor),
    mat.sheen,
    colorKey(mat.sheenColor),
    mat.sheenRoughness,
    mat.iridescence,
    mat.iridescenceIOR,
    mat.iridescenceThicknessRange,
    mat.anisotropy,
    mat.anisotropyRotation,
    mat.dispersion,
    mat.reflectivity,
    mat.refractionRatio,
    mat.combine,
    mat.envMapIntensity,
    mat.envMapRotation?.toArray() ?? null,
    mat.normalMapType,
    vectorKey(mat.normalScale),
    mat.bumpScale,
    mat.aoMapIntensity,
    mat.stencilWrite,
    mat.stencilWriteMask,
    mat.stencilFunc,
    mat.stencilRef,
    mat.stencilFuncMask,
    mat.stencilFail,
    mat.stencilZFail,
    mat.stencilZPass,
    mat.clipIntersection,
    mat.clipShadows,
    mat.precision,
    mat.defines ?? null,
    needsUv,
    needsColor,
    ...UV_MAPS.map((key) => textureKey(mat[key])),
    textureKey(mat.envMap),
    textureKey(mat.gradientMap),
    textureKey(mat.matcap),
  ]);
}

function supportsMaterial(THREE, mat) {
  if (!mat || Array.isArray(mat)) return false;
  if (mat.isShaderMaterial || mat.isRawShaderMaterial) return false;
  if (mat.visible === false || mat.clippingPlanes?.length) return false;
  if (EXTRA_UV_MAPS.some((key) => !!mat[key])) return false;

  // UV channels other than zero cannot be represented by the batch's uv.
  if (UV_MAPS.some((key) => mat[key] && (mat[key].channel ?? 0) !== 0)) {
    return false;
  }

  // Custom shader hooks can depend on per-object state or extra attributes.
  const proto = THREE.Material.prototype;
  if (mat.onBeforeCompile !== proto.onBeforeCompile) return false;
  if (mat.customProgramCacheKey !== proto.customProgramCacheKey) return false;
  if (mat.onBeforeRender !== proto.onBeforeRender) return false;
  return true;
}

function supportsMesh(THREE, mesh) {
  if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh ||
      mesh.isBatchedMesh || mesh.isSprite || mesh.isLine || mesh.isPoints) {
    return false;
  }

  // Render callbacks may drive scene state even on tiny invisible-looking
  // meshes, notably the CYT aerial visibility gate. Never retire such a mesh.
  if (mesh.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) {
    return false;
  }

  const geo = mesh.geometry;
  if (!geo || !geo.attributes || !geo.attributes.position) return false;
  if (geo.attributes.position.count === 0) return false;
  if (geo.morphAttributes && Object.keys(geo.morphAttributes).length > 0) {
    return false;
  }
  if (!mesh.material || Array.isArray(mesh.material)) return false;
  if (mesh.material.isShaderMaterial || mesh.material.isRawShaderMaterial) {
    return false;
  }

  // Preserve explicit tangent-space shading, custom depth passes and hooks.
  if (geo.attributes.tangent && mesh.material.normalMap) return false;
  if (mesh.customDepthMaterial || mesh.customDistanceMaterial) return false;
  if (mesh.onAfterRender !== THREE.Mesh.prototype.onAfterRender ||
      mesh.onBeforeShadow !== THREE.Mesh.prototype.onBeforeShadow ||
      mesh.onAfterShadow !== THREE.Mesh.prototype.onAfterShadow) {
    return false;
  }

  // A three-component batch color cannot preserve vertex alpha when the
  // source actually uses alpha for blending, testing, hashing or coverage.
  if (mesh.material.vertexColors && geo.attributes.color?.itemSize === 4 &&
      (mesh.material.transparent || mesh.material.alphaTest > 0 ||
       mesh.material.alphaHash || mesh.material.alphaToCoverage)) {
    return false;
  }
  return true;
}

function triangleRange(geo) {
  const limit = geo.index ? geo.index.count : geo.attributes.position.count;
  const range = geo.drawRange;
  const rawStart = Math.floor(range?.start ?? 0);
  const rawCount = range?.count ?? Infinity;
  const start = Math.min(limit, Math.max(0, rawStart));
  const end = rawCount === Infinity
    ? limit
    : Math.min(limit, rawStart + Math.max(0, Math.floor(rawCount)));
  const count = Math.max(0, end - start);
  return { start, count: count - count % 3 };
}

function getNormals(THREE, geo) {
  if (geo.attributes.normal) return geo.attributes.normal;

  // Borrow only the read-only position and index attributes. Computing the
  // missing normals must not change a source geometry shared by other meshes.
  const temp = new THREE.BufferGeometry();
  temp.setAttribute('position', geo.attributes.position);
  if (geo.index) temp.setIndex(geo.index);
  temp.computeVertexNormals();
  return temp.attributes.normal;
}

// Group whole opaque objects so the camera can cull distant neighbourhoods.
// Positions may already be in world coordinates, even with identity matrices.
function spatialBatches(THREE, bucket, size) {
  if (!size || bucket.indexCount < 30000 || bucket.entries[0].mesh.material.transparent) return [bucket];
  const cells = new Map();
  const p = new THREE.Vector3();
  for (const entry of bucket.entries) {
    const { geometry, matrixWorld } = entry.mesh;
    const position = geometry.attributes.position;
    p.fromBufferAttribute(position, geometry.index ? geometry.index.getX(entry.start) : entry.start)
      .applyMatrix4(matrixWorld);
    const key = Math.floor(p.x / size) + ',' + Math.floor(p.z / size);
    let cell = cells.get(key);
    if (!cell) {
      cell = { ...bucket, entries: [], vertexCount: 0, indexCount: 0 };
      cells.set(key, cell);
    }
    cell.entries.push(entry);
    cell.vertexCount += position.count;
    cell.indexCount += entry.count;
  }
  return cells.values();
}

// Plain float triples dominate the static meshes. Other attribute formats
// still need Three's accessors for decoding or stride handling.
function floatTriples(attr) {
  return !attr.isInterleavedBufferAttribute && !attr.normalized &&
    attr.itemSize === 3 && attr.array instanceof Float32Array ? attr.array : null;
}

function buildBatch(THREE, bucket, invTargetMatrix, name, repMat) {
  const {
    entries, vertexCount, indexCount, needsUv, needsColor, bakeVertexColors,
  } = bucket;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = needsUv ? new Float32Array(vertexCount * 2) : null;
  const colors = needsColor ? new Float32Array(vertexCount * 3) : null;
  const indices = new Uint32Array(indexCount);

  const relMatrix = new THREE.Matrix4();
  const normalMatrix = new THREE.Matrix3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  let baseVertex = 0;
  let indexOffset = 0;

  for (const { mesh, start, count } of entries) {
    const geo = mesh.geometry;
    const mat = mesh.material;
    const posAttr = geo.attributes.position;
    const normAttr = getNormals(THREE, geo);
    const uvAttr = geo.attributes.uv;
    // A geometry can contain colors even when its material ignores them.
    // Only use colors that the original Three.js shader would consume.
    const colorAttr = mat.vertexColors ? geo.attributes.color : null;
    const vertCount = posAttr.count;

    // THREE.Color components and vertex color attributes both use linear
    // RGB in r170. Do not convert through display-space hex or sRGB.
    // Non-baked vertex-color materials retain their uniform diffuse tint.
    const tintR = bakeVertexColors ? mat.color.r : 1;
    const tintG = bakeVertexColors ? mat.color.g : 1;
    const tintB = bakeVertexColors ? mat.color.b : 1;

    // All source roots share the target's coordinate system in the output.
    // This includes every intermediate parent transform, not just the local
    // transform of the source mesh or its immediate source root.
    relMatrix.multiplyMatrices(invTargetMatrix, mesh.matrixWorld);
    normalMatrix.getNormalMatrix(relMatrix);
    const xyz = floatTriples(posAttr);
    const directions = floatTriples(normAttr);
    const flipped = relMatrix.determinant() < 0;

    for (let i = 0; i < vertCount; i++) {
      const vertex = baseVertex + i;
      const p = vertex * 3;

      if (xyz) v.fromArray(xyz, i * 3);
      else v.fromBufferAttribute(posAttr, i);
      v.applyMatrix4(relMatrix);
      positions[p] = v.x;
      positions[p + 1] = v.y;
      positions[p + 2] = v.z;

      if (i < normAttr.count) {
        if (directions) n.fromArray(directions, i * 3);
        else n.fromBufferAttribute(normAttr, i);
        n.applyMatrix3(normalMatrix);
        const lengthSq = n.lengthSq();
        if (Number.isFinite(lengthSq) && lengthSq > 1e-24) {
          n.normalize();
        } else {
          n.set(0, 1, 0);
        }
      } else {
        n.set(0, 1, 0);
      }
      normals[p] = n.x;
      normals[p + 1] = n.y;
      normals[p + 2] = n.z;

      // Float32Array is initially zero, including missing UV coordinates.
      if (uvs && uvAttr && i < uvAttr.count) {
        const u = vertex * 2;
        uvs[u] = uvAttr.getX(i);
        uvs[u + 1] = uvAttr.getY(i);
      }

      if (colors) {
        if (colorAttr && i < colorAttr.count) {
          // BufferAttribute getters decode normalized integer attributes
          // and support interleaved attributes without manual stride math.
          colors[p] = tintR * colorAttr.getX(i);
          colors[p + 1] = tintG * colorAttr.getY(i);
          colors[p + 2] = tintB * colorAttr.getZ(i);
        } else {
          // Missing or disabled source vertex colors are multiplicative white.
          colors[p] = tintR;
          colors[p + 1] = tintG;
          colors[p + 2] = tintB;
        }
      }
    }

    // The inverse-transpose already transforms reflected normals correctly.
    // Only triangle winding needs reversing for negative determinants.
    const idx = geo.index;
    const end = start + count;
    const second = flipped ? 2 : 1;
    const third = flipped ? 1 : 2;
    if (idx) {
      for (let k = start; k + 2 < end; k += 3) {
        indices[indexOffset++] = baseVertex + idx.getX(k);
        indices[indexOffset++] = baseVertex + idx.getX(k + second);
        indices[indexOffset++] = baseVertex + idx.getX(k + third);
      }
    } else {
      for (let k = start; k + 2 < end; k += 3) {
        indices[indexOffset++] = baseVertex + k;
        indices[indexOffset++] = baseVertex + k + second;
        indices[indexOffset++] = baseVertex + k + third;
      }
    }
    baseVertex += vertCount;
  }

  const mergedGeo = new THREE.BufferGeometry();
  mergedGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) mergedGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  mergedGeo.setIndex(new THREE.BufferAttribute(indices, 1));
  // Compute both bounds from the rounded output buffer. Three's default
  // sphere calculation scans the entire buffer for a box a second time.
  const box = new THREE.Box3();
  for (let p = 0; p < positions.length; p += 3) {
    box.expandByPoint(v.fromArray(positions, p));
  }
  const sphere = new THREE.Sphere();
  box.getCenter(sphere.center);
  let radiusSq = 0;
  for (let p = 0; p < positions.length; p += 3) {
    radiusSq = Math.max(radiusSq, v.fromArray(positions, p).distanceToSquared(sphere.center));
  }
  sphere.radius = Math.sqrt(radiusSq);
  mergedGeo.boundingBox = box;
  mergedGeo.boundingSphere = sphere;

  const representative = entries[0].mesh;
  const mergedMesh = new THREE.Mesh(mergedGeo, repMat);
  mergedMesh.name = name;
  mergedMesh.castShadow = representative.castShadow;
  mergedMesh.receiveShadow = representative.receiveShadow;
  mergedMesh.renderOrder = representative.renderOrder;
  mergedMesh.layers.mask = representative.layers.mask;
  mergedMesh.frustumCulled = true;
  return mergedMesh;
}

// A single road or pavement mesh can still span the entire map. Subdivide
// only the index buffer. Vertices, smooth normals and seams stay identical.
// Use all three corners for bounds, including long triangles across cells.
export function splitWideBatch(THREE, mesh, size) {
  const geo = mesh.geometry;
  if (!size || mesh.material.transparent || !geo.index || geo.index.count < 54000) return [mesh];
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  if (geo.boundingSphere.radius < size * 1.25) return [mesh];
  if (!geo.boundingBox) geo.computeBoundingBox();

  const cells = new Map();
  const p = geo.attributes.position.array, index = geo.index.array;
  // Count once, then scatter into exact-sized buffers. A large batch
  // can contain hundreds of thousands of indices even in a single cell.
  const stride = 2 + Math.ceil((geo.boundingBox.max.x - geo.boundingBox.min.x) / size);
  const keyAt = i => {
    const v = index[i] * 3;
    return Math.floor(p[v] / size) + stride * Math.floor(p[v + 2] / size);
  };
  for (let i = 0; i < index.length; i += 3) {
    const key = keyAt(i);
    let cell = cells.get(key);
    if (!cell) {
      cell = { count: 0, offset: 0, bounds: new THREE.Box3() };
      cells.set(key, cell);
    }
    cell.count += 3;
  }
  if (cells.size < 2) return [mesh];
  for (const cell of cells.values()) cell.indices = new Uint32Array(cell.count);
  const vertex = new THREE.Vector3();
  for (let i = 0; i < index.length; i += 3) {
    const cell = cells.get(keyAt(i));
    for (let j = i; j < i + 3; j++) {
      cell.indices[cell.offset++] = index[j];
      cell.bounds.expandByPoint(vertex.fromArray(p, index[j] * 3));
    }
  }
  return Array.from(cells.values(), ({ indices, bounds }, i) => {
    const part = mesh.clone();
    part.name += '-section-' + i;
    const geometry = part.geometry = new THREE.BufferGeometry();
    for (const [key, attribute] of Object.entries(geo.attributes)) geometry.setAttribute(key, attribute);
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.boundingBox = bounds;
    geometry.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
    return part;
  });
}

function detachSource(THREE, mesh) {
  const parent = mesh.parent;
  if (!parent) return;

  // A Mesh can itself parent hidden, animated or otherwise unmerged objects.
  // Keep its exact local matrix as a non-rendering transform anchor instead
  // of dropping descendants or decomposing a potentially sheared matrix.
  if (mesh.children.length > 0) {
    const anchor = new THREE.Object3D();
    anchor.name = mesh.name;
    anchor.userData = mesh.userData;
    anchor.position.copy(mesh.position);
    anchor.quaternion.copy(mesh.quaternion);
    anchor.scale.copy(mesh.scale);
    anchor.matrix.copy(mesh.matrix);
    anchor.matrixAutoUpdate = mesh.matrixAutoUpdate;
    anchor.layers.mask = mesh.layers.mask;
    anchor.renderOrder = mesh.renderOrder;
    parent.add(anchor);
    for (const child of mesh.children.slice()) anchor.add(child);
  }
  parent.remove(mesh);
}

/**
 * Consolidate compatible static meshes across sourceRoots beneath targetRoot.
 *
 * All source roots must share the target's visibility lifecycle and remain
 * stationary relative to it after batching. The source roots themselves are
 * retained, including their singleton meshes and protected descendants.
 *
 * options.skipObjects: Set of Object3Ds whose entire subtrees must survive.
 * options.cellSize: optional world-space grid size for large opaque batches.
 * options.shouldSkip: additional subtree exclusion predicate.
 * options.bakeVertexColors: default true; false restores non-baked keys.
 * options.roughnessStep: baked material roughness bucket width (default 0.15).
 * options.metalnessStep: baked material metalness bucket width (default 0.15).
 *   A nonpositive step disables quantization for the corresponding property.
 * options.includeHiddenRoot: allow an explicitly selected hidden root to be
 *   batched without changing its visibility. Hidden descendants still survive.
 *
 * Transparent baked materials use an opacity bucket width of 0.05. Materials
 * with incompatible depth, blending, side or other render states stay apart.
 * Transparent meshes requiring independent camera-dependent sorting should
 * be protected with noBatch, skipObjects or shouldSkip.
 *
 * noBatch and animated mark boundaries below an explicitly selected root.
 * A selected root is itself retained, allowing its static contents to be
 * consolidated independently without losing its visibility or animation.
 *
 * skippedMeshes includes protected subtrees, unsupported meshes, empty draw
 * ranges and singleton buckets. mergedMeshes counts removed source meshes.
 */
export function batchStaticRoots(...args) {
  const steps = batchStaticRootsSteps(...args);
  let result;
  do result = steps.next(); while (!result.done);
  return result.value;
}

export function* batchStaticRootsSteps(THREE, targetRoot, sourceRoots, options = {}) {
  const roots = [...new Set(sourceRoots.filter(Boolean))];
  const rootSet = new Set(roots);
  const allRoots = new Set([targetRoot, ...roots]);
  const skipObjects = options.skipObjects;
  const shouldSkip = options.shouldSkip;
  const enableColorBaking = options.bakeVertexColors !== false;
  const includeHiddenRoot = options.includeHiddenRoot === true;
  const roughnessStep = options.roughnessStep ?? 0.15;
  const metalnessStep = options.metalnessStep ?? 0.15;

  // Refresh ancestors as well as descendants so detached roots and roots
  // under transformed parents use current world matrices. Deduplicate the
  // target when batchStaticGroup supplies it as the sole source root.
  for (const root of allRoots) root.updateWorldMatrix(true, true);
  const invTargetMatrix = targetRoot.matrixWorld.clone().invert();

  // One shared material cache and bucket collection across ALL source roots.
  // Cache by identity first, then canonical rendering state to deduplicate
  // separately constructed equivalent material instances across builders.
  const materialCache = new WeakMap();
  const families = new Map();
  const buckets = [];
  const candidates = [];
  const visited = new Set();

  function getFamily(mat) {
    if (!mat || typeof mat !== 'object') return null;
    if (materialCache.has(mat)) return materialCache.get(mat);
    if (!supportsMaterial(THREE, mat)) {
      materialCache.set(mat, null);
      return null;
    }

    const needsUv = UV_MAPS.some((key) => !!mat[key]);
    const bakeVertexColors = enableColorBaking && canBakeVertexColors(mat, needsUv);
    const needsColor = bakeVertexColors || mat.vertexColors === true;
    const signature = materialSignature(
      mat, needsUv, needsColor, bakeVertexColors, roughnessStep, metalnessStep,
    );
    let family = families.get(signature);
    if (!family) {
      family = { needsUv, needsColor, bakeVertexColors, states: new Map() };
      families.set(signature, family);
    }
    materialCache.set(mat, family);
    return family;
  }

  function collect(mesh) {
    if (!supportsMesh(THREE, mesh)) return;
    const family = getFamily(mesh.material);
    if (!family) return;
    const geo = mesh.geometry;
    const { start, count } = triangleRange(geo);
    if (count < 3) return;

    // Mesh-level render state is the second half of the canonical key.
    // UV and color presence on individual geometries intentionally do not
    // split a family: buildBatch supplies the required defaults instead.
    const stateKey = JSON.stringify([
      mesh.castShadow,
      mesh.receiveShadow,
      mesh.renderOrder,
      mesh.layers.mask,
    ]);
    let bucket = family.states.get(stateKey);
    if (!bucket) {
      bucket = {
        needsUv: family.needsUv,
        needsColor: family.needsColor,
        bakeVertexColors: family.bakeVertexColors,
        entries: [],
        vertexCount: 0,
        indexCount: 0,
      };
      family.states.set(stateKey, bucket);
      buckets.push(bucket);
    }
    bucket.entries.push({ mesh, start, count });
    bucket.vertexCount += geo.attributes.position.count;
    bucket.indexCount += count;
    candidates.push({ mesh, bucket });
  }

  function visit(obj) {
    // Avoid duplicate collection when source roots overlap. Never traverse
    // a separate output root encountered beneath an input root.
    if (visited.has(obj)) return;
    visited.add(obj);
    const isRoot = rootSet.has(obj);
    if (obj === targetRoot && !isRoot) return;

    // These exclusions must prune whole subtrees, not merely the object
    // carrying the flag. Selected roots retain their animation boundaries.
    if ((obj.visible === false && (!isRoot || !includeHiddenRoot)) ||
        (!isRoot && (obj.userData?.noBatch || obj.userData?.animated)) ||
        skipObjects?.has(obj) || (shouldSkip && shouldSkip(obj))) {
      return;
    }
    if (!isRoot && obj.isMesh) collect(obj);
    for (const child of obj.children) visit(child);
  }

  // A singular target has no valid world-to-target coordinate transform.
  if (targetRoot.matrixWorld.determinant() !== 0) {
    for (const root of roots) {
      visit(root);
      yield;
    }
  }
  visited.clear();

  // Build every output before mutating any source hierarchy. This preserves
  // world matrices for meshes nested underneath other candidate meshes.
  const merged = [];
  for (const bucket of buckets) {
    if (bucket.entries.length < 2) continue;
    // Every cell uses the same representative, including its exact roughness.
    let material = bucket.entries[0].mesh.material;
    if (bucket.bakeVertexColors) {
      material = material.clone();
      material.color.setRGB(1, 1, 1);
      material.vertexColors = true;
    }
    for (const cell of spatialBatches(THREE, bucket, options.cellSize)) {
      const name = (targetRoot.name || 'static') + '-batch-' + merged.length;
      const mesh = buildBatch(THREE, cell, invTargetMatrix, name, material);
      merged.push(...splitWideBatch(THREE, mesh, 1.5 * options.cellSize));
      yield;
    }
  }

  const retiredGeometries = new Set();
  let mergedMeshes = 0;
  // Reverse preorder removes children first, avoiding unnecessary anchors.
  for (let i = candidates.length - 1; i >= 0; i--) {
    const { mesh, bucket } = candidates[i];
    if (bucket.entries.length < 2) continue;
    retiredGeometries.add(mesh.geometry);
    detachSource(THREE, mesh);
    mergedMeshes++;
  }

  // Count surviving source meshes before attaching new batches. Include
  // hidden, skipped, unsupported and singleton meshes, without double-counting
  // overlapping source roots or pre-existing target-only content.
  const counted = new Set();
  let skippedMeshes = 0;
  for (const root of roots) {
    root.traverse((obj) => {
      if (counted.has(obj)) return;
      counted.add(obj);
      if (!rootSet.has(obj) && obj !== targetRoot && obj.isMesh) {
        skippedMeshes++;
      }
    });
  }
  counted.clear();

  for (const mesh of merged) targetRoot.add(mesh);
  if (merged.length > 0) targetRoot.updateWorldMatrix(true, true);

  // Protect geometries referenced anywhere in the surviving source and
  // target hierarchies, including hidden objects, animation subtrees, lines,
  // instanced meshes and sibling campus layers. Traverse each connected scene
  // tree once, even when all eight outdoor roots share the same scene.
  // Detached source/target trees are checked independently as well.
  const survivingGeometries = new Set();
  if (retiredGeometries.size > 0) {
    const sceneRoots = new Set();
    for (const root of allRoots) {
      let top = root;
      while (top.parent) top = top.parent;
      sceneRoots.add(top);
    }
    const protectSharedGeometry = (obj) => {
      if (obj.geometry && retiredGeometries.has(obj.geometry)) {
        survivingGeometries.add(obj.geometry);
      }
    };
    for (const sceneRoot of sceneRoots) {
      sceneRoot.traverse(protectSharedGeometry);
    }
  }

  let geometriesDisposed = 0;
  for (const geo of retiredGeometries) {
    if (!survivingGeometries.has(geo)) {
      if (options.retire) options.retire(geo);
      else geo.dispose();
      geometriesDisposed++;
    }
  }

  return {
    root: targetRoot.name,
    sourceMeshes: mergedMeshes + skippedMeshes,
    mergedMeshes,
    batchesCreated: merged.length,
    skippedMeshes,
    geometriesDisposed,
  };
}

/**
 * Root-local compatibility wrapper for independently animated or gated groups.
 */
export function batchStaticGroup(THREE, root, options = {}) {
  return batchStaticRoots(THREE, root, [root], options);
}

// Along the waterfront, neighbouring instances are emitted in coast order.
// Bound short runs separately so an inland view can skip offscreen sections.
export function instanceRuns(THREE, group, geometry, material, name, count, size, shadows) {
  const runs = [];
  for (let start = 0; start < count; start += size) {
    const mesh = new THREE.InstancedMesh(geometry, material, Math.min(size, count - start));
    mesh.name = start ? name + '-' + start : name;
    mesh.castShadow = shadows.castShadow;
    mesh.receiveShadow = shadows.receiveShadow;
    group.add(mesh);
    runs.push(mesh);
  }
  return (i, matrix) => runs[Math.floor(i / size)].setMatrixAt(i % size, matrix);
}
