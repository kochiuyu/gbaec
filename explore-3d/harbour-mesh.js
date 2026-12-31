/** Shared surveyed mesh helpers used by campus hillsides and harbour towns.
 * Kept off the Ma On Shan town module so the campus can finish without
 * downloading distant district surveys.
 */
import * as THREE from 'three';

// One repeating bay per storey. Mipmaps blend the windows at campus
// distances without drawing thousands of individual balcony rails.
export function windows() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fcfaf5';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#728b9d';
  ctx.fillRect(7, 9, 50, 38);
  ctx.fillStyle = '#536879';
  ctx.fillRect(7, 9, 50, 6);
  ctx.fillStyle = '#d8e3e5';
  ctx.fillRect(30, 9, 4, 38);
  ctx.fillRect(7, 39, 50, 3);
  ctx.fillStyle = '#b9b8b0';
  ctx.fillRect(0, 57, 64, 5);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Batch by finish. Ring vertices stay in survey order so even the small
// re-entrant corners of the cruciform housing blocks have their own normals.
export function batch(parent, name, map = null) {
  const positions = [], colors = [], uv = [], indices = [];
  const color = new THREE.Color();
  let lastTint;
  // The optional third coordinate lifts a pitched ring's rim. Both
  // faces and the fascia use the same elevation at a shared corner.
  function vertex([x, z, rise = 0], y, tint, u = 0, v = 0) {
    positions.push(x, y + rise, z);
    // A panel's four corners share the same sRGB-to-linear conversion.
    if (lastTint !== tint) {
      color.setHex(tint);
      lastTint = tint;
    }
    colors.push(color.r, color.g, color.b);
    if (map) uv.push(u, v);
  }
  const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function face(ring, y, tint, holes = [], gridAngle) {
    const base = positions.length / 3;
    const outline = loop => loop.map(([x, z]) => new THREE.Vector2(x, z));
    const add = p => {
      if (gridAngle == null) return vertex(p, y, tint);
      const u=Math.cos(gridAngle)/.6, v=Math.sin(gridAngle)/.6;
      vertex(p,y,tint,p[0]*u+p[1]*v,p[1]*u-p[0]*v);
    };
    for (const p of ring) add(p);
    for (const hole of holes) for (const p of hole) add(p);
    // Roads, paths and rail spans are mostly convex quadrilaterals.
    // Emit the exact diagonal and winding of Three's triangulator for
    // both orientations, including tilted spans with different heights.
    if (ring.length===4 && !holes.length) {
      const [a,b,c,d]=ring;
      const p=turn(a,b,c), q=turn(b,c,d), r=turn(c,d,a), s=turn(d,a,b);
      if (p>0 && q>0 && r>0 && s>0) {
        indices.push(base+2,base,base+3,base,base+2,base+1);
        return;
      }
      if (p<0 && q<0 && r<0 && s<0) {
        indices.push(base+1,base+3,base,base+3,base+1,base+2);
        return;
      }
    }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline(ring), holes.map(outline))) {
      indices.push(base + a, base + c, base + b);
    }
  }
  function panel(a, b, low, high, finish, width = 0, floors = 0) {
    const j = positions.length / 3;
    vertex(a, low, finish);
    vertex(b, low, finish, width);
    vertex(b, high, finish, width, floors);
    vertex(a, high, finish, 0, floors);
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  function sides(ring, low, high, tint, palette) {
    const floors = Math.max(1, Math.round((high - low) / 3.1));
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const width = Math.max(1, Math.round(length / 3.7));
      const solid = palette && length < 2.6;
      const finish = !palette ? tint : solid ? palette[1] : length < 5 ? palette[2] : tint;
      panel(a, b, low, high, finish, solid ? 0 : width, floors);
    }
  }
  function finish(unlit = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    if (map) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const Material = unlit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    const mesh = new THREE.Mesh(g, new Material({ vertexColors: true, map, side: THREE.DoubleSide }));
    // Match the light campus facades even when the western faces are
    // backlit by the morning sun. Keep the normal daylight shading.
    mesh.material.toneMapped = false;
    if (!unlit) mesh.material.color.multiplyScalar(map ? 2.9 : 1.6);
    mesh.name = name;
    mesh.userData.noCast = true;
    parent.add(mesh);
  }
  function slope(a, b, peak, low, high, tint) {
    const j = positions.length / 3;
    vertex(a, low, tint);
    vertex(peak, high, tint);
    vertex(b, low, tint);
    indices.push(j, j+1, j+2);
  }
  // Arbitrary 3D sections, including vertical and folded surfaces
  // that cannot be triangulated as horizontal map footprints.
  function quad(a,b,c,d,tint) {
    const j=positions.length/3;
    for (const v of [a,b,c,d]) vertex([v.x,v.z],v.y,tint);
    indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  return { face, sides, slope, panel, quad, finish };
}

// Offset a polyline by its local normal. The seawall turns almost 90°
// at the pools, so a constant easting offset would fold the path over.
export function offset(line, metres) {
  return line.map(([e, s], i) => {
    const prev = line[Math.max(i - 1, 0)], next = line[Math.min(i + 1, line.length - 1)];
    const a = Math.atan2(s - prev[1], e - prev[0]);
    const b = Math.atan2(next[1] - s, next[0] - e);
    if (!i || i === line.length - 1) {
      const angle = i ? a : b;
      return [e + metres * Math.sin(angle), s - metres * Math.cos(angle)];
    }
    // Intersect the two offsets, even when the adjoining spans differ
    // greatly in length. Bound the miter at tight garden path turns.
    const k = metres / Math.max(.5, 1 + Math.cos(a - b));
    return [e + (Math.sin(a) + Math.sin(b))*k, s - (Math.cos(a) + Math.cos(b))*k];
  });
}

export function oval(x, z, rx, rz, yaw = 0, count = 40) {
  return Array.from({ length: count }, (_, i) => {
    const a = i * 2 * Math.PI / count;
    const u = Math.cos(a) * rx, v = Math.sin(a) * rz;
    return [x + u * Math.cos(yaw) - v * Math.sin(yaw), z + u * Math.sin(yaw) + v * Math.cos(yaw)];
  });
}

export function rectangle(x, z, length, width, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => [
    x + (u*length*c - v*width*s)/2, z + (v*width*c + u*length*s)/2,
  ]);
}
