/** Shared CUHK footprint, roof and terrain geometry in survey east/south metres. */
import harbourData from '../data/cuhk-harbour-exteriors.json' with { type: 'json' };

export const SCALE = 0.55;
export const ANCHOR_EAST = 636;
export const ANCHOR_SOUTH = 2529;
export const CYT_SCENE_Z = 50;

export function surveyToScene(east, south) {
  return [
    (east - ANCHOR_EAST) * SCALE,
    CYT_SCENE_Z + (south - ANCHOR_SOUTH) * SCALE,
  ];
}

export function sceneToSurvey(x, z) {
  return [
    ANCHOR_EAST + x / SCALE,
    ANCHOR_SOUTH + (z - CYT_SCENE_Z) / SCALE,
  ];
}

// The roof, the OSM replacement and the road mask share one survey.
// Keep the two Kuo Mou blocks separate even though OSM 339 spans both.
export function harbourSite(id, surveyId, buildingIds, core) {
  const site = harbourData.buildings.find((b) => b.id === 'cuhk-' + surveyId);
  if (!site) throw new Error('Missing campus survey: ' + surveyId);
  return { ...site, id, buildingIds, core };
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function addMesh(parent, mesh, cast = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// Landmark builders repeat dimensions across storeys. Share immutable
// boxes within a build, then let batching retire the temporary geometries.
const boxes = new Map();
export function boxGeometry(THREE, w, h, d) {
  const key = w + '/' + h + '/' + d;
  let geometry = boxes.get(key);
  if (!geometry) {
    if (!boxes.size) queueMicrotask(() => boxes.clear());
    geometry = new THREE.BoxGeometry(w, h, d);
    boxes.set(key, geometry);
  }
  return geometry;
}

export function box(THREE, parent, w, h, d, material, x, y, z, cast = true) {
  const mesh = new THREE.Mesh(boxGeometry(THREE, w, h, d), material);
  mesh.position.set(x, y, z);
  return addMesh(parent, mesh, cast);
}

function surveyRingCentroid(ring) {
  let east = 0;
  let south = 0;
  for (const [e, s] of ring) {
    east += e;
    south += s;
  }
  return [east / ring.length, south / ring.length];
}

export function surveyRingGround(getGroundY, ring, step = Infinity) {
  const [ce, cs] = surveyRingCentroid(ring);
  const samples = ring.concat([[ce, cs]]);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 1; j < n; j++) {
      samples.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]);
    }
  }
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [east, south] of samples) {
    const [x, z] = surveyToScene(east, south);
    const y = getGroundY(x, z);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return {
    east: ce,
    south: cs,
    minY: Number.isFinite(minY) ? minY : 0,
    maxY: Number.isFinite(maxY) ? maxY : 0,
  };
}

function localRingFromSurvey(ring, east, south) {
  const [cx, cz] = surveyToScene(east, south);
  return ring.map(([e, s]) => {
    const [x, z] = surveyToScene(e, s);
    return [x - cx, z - cz];
  });
}

export function shapeFromLocalXZ(THREE, ring) {
  const shape = new THREE.Shape();
  ring.forEach((p, i) => {
    if (i === 0) shape.moveTo(p[0], -p[1]);
    else shape.lineTo(p[0], -p[1]);
  });
  shape.closePath();
  return shape;
}

export function extrudeLocalRing(THREE, local, height, material, cast = true, courts = []) {
  const shape = shapeFromLocalXZ(THREE, local);
  for (const court of courts) shape.holes.push(shapeFromLocalXZ(THREE, court));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.04, height),
    bevelEnabled: false,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  return mesh;
}

export function seatSurveyMass(THREE, getGroundY, ring, step, terraceY = -Infinity) {
  const ground = surveyRingGround(getGroundY, ring, step);
  // Wings sharing a raised court must clear both the hillside and the
  // paving. Keep the measured low point for the foundation depth.
  ground.maxY = Math.max(ground.maxY, terraceY);
  const group = new THREE.Group();
  const [x, z] = surveyToScene(ground.east, ground.south);
  group.position.set(x, ground.maxY, z);
  group.userData.ground = ground;
  group.userData.local = localRingFromSurvey(ring, ground.east, ground.south);
  group.userData.ring = ring;
  return group;
}

export function addSurveySkirt(THREE, group, mats, local, ground, scale = 1.025) {
  const drop = Math.max(0.85, ground.maxY - ground.minY + 0.7);
  const skirtLocal = local.map(([x, z]) => [x * scale, z * scale]);
  const skirt = extrudeLocalRing(THREE, skirtLocal, drop, mats.stoneDark, true);
  skirt.position.y = -drop;
  group.add(skirt);
  const cap = extrudeLocalRing(THREE, skirtLocal, 0.16, mats.stone, false);
  cap.position.y = -0.02;
  group.add(cap);
}

// Survey coordinates already include the rotation of each wing. Fit the
// window panels in a local frame along each edge, with +Z facing outside.
export function buildHillsideHall(THREE, mats, getGroundY, site, wall, facade, terraceY) {
  const hall = seatSurveyMass(THREE, getGroundY, site.roofSurvey, 2, terraceY);
  hall.name = site.id;
  const { ground, local } = hall.userData;
  const h = site.h * SCALE;
  // A surveyed platform is independent of the highest point of the
  // surrounding slope. The skirt still needs to reach the low edge.
  if (Number.isFinite(site.baseM)) {
    hall.position.y = Math.max(terraceY ?? -Infinity, (site.baseM - 12) * SCALE);
  }
  // Buildings on columns can have a recessed ground floor.
  const footing = site.footingSurvey
    ? localRingFromSurvey(site.footingSurvey, ground.east, ground.south) : local;
  addSurveySkirt(THREE, hall, mats, footing, { ...ground, maxY: hall.position.y }, 1);
  // Leave the skirt cap intact as the level floor of an open court.
  const courts = (site.courts || []).map((ring) => localRingFromSurvey(ring, ground.east, ground.south));
  // A recessed upper storey may still have a full-width roof over it.
  // Keep the survey outline for both the coping and the roof projection.
  if (site.setback) {
    const { bottom, top, ring } = site.setback;
    const inset = localRingFromSurvey(ring, ground.east, ground.south);
    if (bottom > 0) hall.add(extrudeLocalRing(THREE, local, bottom, wall, true, courts));
    const storey = extrudeLocalRing(THREE, inset, top-bottom, wall, true, courts);
    storey.position.y = bottom;
    hall.add(storey);
    const crown = extrudeLocalRing(THREE, local, h-.16-top, wall, true, courts);
    crown.position.y = top;
    hall.add(crown);
  } else {
    hall.add(extrudeLocalRing(THREE, local, h - 0.16, wall, true, courts));
  }
  const roof = extrudeLocalRing(THREE, local, 0.16, mats.roof, true, courts);
  roof.name = site.id + '-roof';
  roof.position.y = h - 0.16;
  hall.add(roof);

  addFaces(local, false);
  for (const court of courts) addFaces(court, true);
  return hall;

  function addFaces(ring, inner) {
    const winding = (inner ? -1 : 1) * Math.sign(ring.reduce((sum, [x, z], i) => {
      const [u, v] = ring[(i + 1) % ring.length];
      return sum + x * v - z * u;
    }, 0));
    ring.forEach(([x, z], i) => {
      const [u, v] = ring[(i + 1) % ring.length];
      const span = Math.hypot(u - x, v - z);
      if (span < 1.2) return;
      if (!inner && site.corners && site.corners[(i + 1) % ring.length] !== (site.corners[i] + 1) % site.perimeter) return;
      const face = new THREE.Group();
      face.position.set((x + u) / 2, 0, (z + v) / 2);
      face.rotation.y = Math.atan2(winding * (v - z), winding * (x - u));
      hall.add(face);
      box(THREE, face, span, 0.22, 0.14, mats.coping, 0, h + 0.1, -0.07, false);
      // Break up exposed foundations on the downhill side.
      const base = getGroundY(hall.position.x + face.position.x, hall.position.z + face.position.z);
      for (let y = -1.6; footing === local && y > base - hall.position.y; y -= 1.6) {
        box(THREE, face, span, 0.1, 0.14, mats.stone, 0, y, 0.05, false);
      }
      if (span >= 2.2) facade(face, span, h, inner ? -1 : i);
    });
  }
}

// Offset roof details into a specific wing, clear of courtyard cutouts.
export function roofFrame(THREE, hall, site, east, south, edge) {
  const [x, z] = surveyToScene(east, south);
  const a = site.roofSurvey[edge];
  const b = site.roofSurvey[(edge + 1) % site.roofSurvey.length];
  const frame = new THREE.Group();
  frame.position.set(x - hall.position.x, site.h * SCALE, z - hall.position.z);
  frame.rotation.y = Math.atan2(a[1] - b[1], b[0] - a[0]);
  hall.add(frame);
  return frame;
}

// Split a contiguous survey only at existing corners. Internal seams are
// party walls, not extra facades. Each wing follows its own hillside grade.
export function surveyWing(site, name, h, corners) {
  return {
    id: site.id + '/' + name, h,
    roofSurvey: corners.map((i) => site.roofSurvey[i]),
    corners, perimeter: site.roofSurvey.length,
  };
}

// Write a rotated box directly into its final material buffer. Preserve
// the float32 rounding of BoxGeometry, rotateY and translate in that order.
export function writeFacadeBox(template, box, vertices, normals, indices, base, start) {
  const { position, normal } = template.attributes;
  const [width, height, depth, yaw, x, y, z] = box;
  const f = Math.fround;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let j = 0; j < position.count; j++) {
    const dx = f(position.getX(j) * width), dz = f(position.getZ(j) * depth);
    const offset = (base + j) * 3;
    vertices[offset] = x + f(c * dx + s * dz);
    vertices[offset + 1] = y + f(position.getY(j) * height);
    vertices[offset + 2] = z + f(c * dz - s * dx);
    normals[offset] = c * normal.getX(j) + s * normal.getZ(j);
    normals[offset + 1] = normal.getY(j);
    normals[offset + 2] = c * normal.getZ(j) - s * normal.getX(j);
  }
  for (let j = 0; j < template.index.count; j++) indices[start + j] = base + template.index.getX(j);
}
