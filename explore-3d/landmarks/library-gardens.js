import { SCALE, surveyToScene } from './survey-building.js';

// Plan from LandsD 7-NE-22A-1 and -2. The imagery resolves the alternating
// fret patterns and scrolls. Coping thickness and plant heights are estimates.
export function addLibraryGardens(THREE, group, barriers) {
  const vertices = [], colors = [];
  const tint = new THREE.Color();
  function face(color, ...corners) {
    tint.setHex(color);
    for (const [e, s, h] of corners) {
      const [x, z] = surveyToScene(e, s);
      vertices.push(x, (h - 12) * SCALE, z);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  function sides(lower, upper, color) {
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length;
      face(color, upper[i], upper[j], lower[j], upper[i], lower[j], lower[i]);
    }
  }
  function solid(outline, low, high, wall, top) {
    const loop = outline.map(([x, y]) => new THREE.Vector2(x, y));
    if (loop.at(-1).equals(loop[0])) loop.pop();
    if (THREE.ShapeUtils.isClockWise(loop)) loop.reverse();
    const upper = loop.map(({ x, y }) => [x, y, high]);
    sides(loop.map(({ x, y }) => [x, y, low]), upper, wall);
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(loop, []))
      face(top, upper[k], upper[j], upper[i]);
  }
  const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];

  // The upper garden has six pairs of clipped hedges. The spiral turns
  // alternate along the row, with a pale square inside each northern turn.
  const terrace = 99.94;
  function hedge(east, south, north, hand) {
    const height = north ? 8.26 : 7.35;
    const x = east - 2.15, y = south - height / 2;
    const rim = rect(x, y, x + 4.30, y + height);
    barriers.push(rim);
    solid(rim, terrace - .06, terrace + .24, 0x9e9789, 0xddd4c3);
    solid(rect(x + .12, y + .12, x + 4.18, y + height - .12),
      terrace + .24, terrace + .27, 0xa8a088, 0xbdb695);

    // Local coordinates on a four-by-eight metre key. Keep the two
    // channels connected to the soil instead of painting a pattern on top.
    const place = ([a, b]) => [east + hand * (a - 2), south + (b - 4) * (height - .3) / 8];
    const arm = north
      ? [[1.16, 3.91], [1.16, 1.16], [2.84, 1.16], [2.84, 1.81], [1.81, 1.81], [1.81, 3.26]]
      : [[1.16, 3.91], [1.16, 1.16], [2.84, 1.16], [2.84, 1.86], [1.86, 1.86], [1.86, 3.21], [3.32, 3.21], [3.32, 2.89], [2.23, 2.89], [2.23, 2.22]];
    const turn = [[4, 3.91], ...arm, [3.32, arm.at(-1)[1]], [3.32, .68], [.68, .68]];
    const key = [[0, 0], [4, 0], ...turn, ...turn.map(([a, b]) => [a, 8 - b]).reverse(), [4, 8], [0, 8]];
    solid(key.map(place), terrace + .27, terrace + .87, 0x426431, hand > 0 ? 0x729446 : 0x6b8e44);
    if (north) {
      for (const offset of [1.94, 4.87]) {
        solid(rect(1.96, offset, 3.15, offset + 1.19).map(place),
          terrace + .27, terrace + .34, 0x9d998d, 0xe6decc);
      }
    }
  }

  // Low potted shrubs on the south edge, just beyond the ends of the beds.
  function topiary(east) {
    const ring = (r, h) => Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return [east + Math.cos(a) * r, 1779.18 + Math.sin(a) * r, terrace + h];
    });
    const pot = ring(.34, .46), leaf = ring(.39, .73), crown = ring(.24, .96);
    sides(ring(.23, 0), pot, 0x846a52);
    sides(pot, leaf, 0x365c29);
    sides(leaf, crown, 0x52753b);
    for (let i = 0; i < 8; i++)
      face(0x708f42, crown[(i + 1) % 8], crown[i], [east, 1779.18, terrace + 1.04]);
    barriers.push(pot.map(([e, s]) => [e, s]));
  }
  [73.5, 79.65, 85.75, 95.35, 101.45, 107.55].forEach((e, i) => {
    const hand = i % 2 ? 1 : -1;
    hedge(e, 1761.62, true, hand);
    hedge(e, 1774.93, false, hand);
    topiary(e - 1.68);
    topiary(e + 1.68);
  });

  // The long lower island is separate from the parterres above the stair.
  const court = 97.50;
  const curb = rect(-2.7, 1766, 34.35, 1771.9);
  barriers.push(curb);
  solid(curb, court - .12, court + .54, 0x78574c, 0x906958);
  solid(rect(-2.11, 1766.56, 33.76, 1771.34), court + .54, court + .61, 0xb9aa8b, 0xe6dcc5);

  // Smooth ribbons of foliage traced in metres from the inset's NW corner.
  // Control points occur in pairs (quadratic control and endpoint).
  function scroll(top, h, a, b, ...points) {
    const shape = new THREE.Shape();
    shape.moveTo(a, b);
    for (let i = 0; i < points.length; i += 4)
      shape.quadraticCurveTo(...points.slice(i, i + 4));
    solid(shape.getPoints(5).map(p => [p.x - 2.04, p.y + 1766.62]),
      court + .61, court + h, 0x416632, top);
  }
  const sage = 0x80a559, box = 0x538044, lime = 0xb3bd49;
  scroll(sage, .95, 0, .05, 4, .56, 10.6, .05, 5, 1.73, 0, .97);
  scroll(box, 1.10, 0, 1.12, 4.6, 2, 11.82, .03, 9.25, 2.65, 3.04, 2.76, 1.27, 2.7, 0, 2.11);
  scroll(sage, .96, 0, 2.33, 2.15, 3.36, 6.13, 2.73, 6.76, 4.68, 0, 4.56);
  scroll(lime, .90, 6.6, 2.69, 10.1, 2.08, 12.31, .08, 12.77, .03, 13.38, .05, 11.67, 2.13, 6.61, 3.41);
  scroll(box, 1.16, 6.36, 3.79, 11.23, 2.49, 13.35, .69, 16.31, -1, 16.68, 2.25,
    16.78, 4.41, 15.49, 4.36, 14.05, 4.1, 14.64, 2.26, 15.46, 1.72, 15.14, 3.18,
    16.41, 3.47, 15.38, 1.59, 14.81, .76, 13.61, 1.74, 10.09, 4.61, 6.36, 4.55);
  scroll(sage, 1.02, 10, 4.55, 12.13, 3.55, 14.14, 1.7, 13.93, 3.8, 12.27, 4.55);
  scroll(lime, .93, 13.16, 4.55, 13.68, 4.13, 13.93, 3.11, 14.07, 4.08, 14.68, 4.55);
  scroll(lime, 1.01, 16.52, .08, 19.31, .3, 19.07, 4.55, 18.06, 4.65, 16.7, 4.55, 17.56, 2.1, 16.52, .08);
  scroll(sage, .99, 20.29, .11, 20.92, .08, 21.8, .1, 21.32, 2.11, 22.7, 3.1, 19.6, 3.25, 20.29, .11);
  scroll(lime, .92, 22.7, 4.55, 24.52, 3.55, 24.62, 2.44, 26.27, 4.1, 24.12, 4.55);
  scroll(sage, 1.03, 23.81, 1.21, 27.03, 1.47, 28.13, 4.55, 27.19, 4.61, 26.04, 4.55, 25.7, 1.93, 23.81, 1.21);
  scroll(box, 1.12, 22.95, 2.11, 21.68, -.08, 23.75, .06, 28.34, -.06, 31.16, 4.55,
    29.86, 4.58, 28.52, 4.55, 27.84, 1.97, 24.37, .85, 22.82, .29, 22.95, 2.11);
  scroll(sage, .96, 28.48, .65, 29.51, .07, 33.59, 4.56, 32.5, 4.67, 31.85, 4.55, 29.9, 2.47, 28.48, .65);
  scroll(box, 1.10, 29.64, .05, 34.89, .54, 35.57, 4.55, 34.94, 4.56, 34.15, 4.55, 32.53, 1.97, 29.64, .05);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94 }));
  mesh.name = 'library-gardens';
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
}
