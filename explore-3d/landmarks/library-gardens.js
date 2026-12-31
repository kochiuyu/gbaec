import { MALL_LEVEL, COURT_LEVEL } from './library-grade.js';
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
  // Median crown heights in the LandsD mesh are 100.67–100.85 mPD.
  // Use the *local* difference to the paths (~0.4–0.6 m), as the mesh
  // also puts the paving above the CEDD terrace.
  const terrace = MALL_LEVEL;
  function hedge(east, south, north, hand) {
    const height = north ? 8.26 : 7.35;
    const x = east - 2.15, y = south - height / 2;
    const rim = rect(x, y, x + 4.30, y + height);
    barriers.push(rim);
    solid(rim, terrace - .06, terrace + .105, 0x9e9789, 0xddd4c3);
    solid(rect(x + .12, y + .12, x + 4.18, y + height - .12),
      terrace + .105, terrace + .12, 0xa8a088, 0xbdb695);

    // Local coordinates on a four-by-eight metre key. Keep the two
    // channels connected to the soil instead of painting a pattern on top.
    const place = ([a, b]) => [east + hand * (a - 2), south + (b - 4) * (height - .3) / 8];
    const arm = north
      ? [[1.16, 3.91], [1.16, 1.16], [2.84, 1.16], [2.84, 1.81], [1.81, 1.81], [1.81, 3.26]]
      : [[1.16, 3.91], [1.16, 1.16], [2.84, 1.16], [2.84, 1.86], [1.86, 1.86], [1.86, 3.21], [3.32, 3.21], [3.32, 2.89], [2.23, 2.89], [2.23, 2.22]];
    const turn = [[4, 3.91], ...arm, [3.32, arm.at(-1)[1]], [3.32, .68], [.68, .68]];
    const key = [[0, 0], [4, 0], ...turn, ...turn.map(([a, b]) => [a, 8 - b]).reverse(), [4, 8], [0, 8]];
    solid(key.map(place), terrace + .12, terrace + .55, 0x426431, hand > 0 ? 0x729446 : 0x6b8e44);
    if (north) {
      for (const offset of [1.94, 4.87]) {
        solid(rect(1.96, offset, 3.15, offset + 1.19).map(place),
          terrace + .12, terrace + .21, 0x9d998d, 0xe6decc);
      }
    }
  }

  // Two pots at the south end of each key. The street view from the
  // steps shows a band of rounded foliage above a short exposed stem.
  function topiary(east,south=1779.22,base=terrace) {
    const ring = (r, h) => Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4;
      return [east + Math.cos(a) * r, south + Math.sin(a) * r, base + h];
    });
    const pot = ring(.34, .42), rim = ring(.37, .50);
    sides(ring(.23, 0), pot, 0x947458);
    sides(pot, rim, 0xb08f71);
    sides(rim, ring(.05, .50), 0x665140);
    sides(ring(.05, .50), ring(.05, .87), 0x6b5740);
    const shade = ring(.39, .78), leaf = ring(.53, 1.04), crown = ring(.37, 1.38);
    sides(ring(.05, .74), shade, 0x244928);
    sides(shade, leaf, 0x365c29);
    sides(leaf, crown, 0x52753b);
    for (let i = 0; i < 8; i++)
      face(0x708f42, crown[(i + 1) % 8], crown[i], [east, south, base + 1.49]);
    barriers.push(rim.map(([e, s]) => [e, s]));
  }
  [73.5, 79.65, 85.75, 95.35, 101.45, 107.55].forEach((e, i) => {
    const hand = i % 2 ? 1 : -1;
    hedge(e, 1761.62, true, hand);
    hedge(e, 1774.93, false, hand);
    topiary(e - 1.68);
    topiary(e + 1.68);
  });

  // A low stone plinth and potted shrub sit between the south
  // cheek and the Administration Building at the upper landing.
  const plinth = rect(61.4,1777.19,63.28,1779.4);
  solid(plinth,terrace-.25,terrace+.35,0x9d968a,0xd6cbbc);
  barriers.push(plinth);
  topiary(62.17,1778.38,terrace+.35);

  // The long lower island is separate from the parterres above the stair.
  const court = COURT_LEVEL;
  const foot = rect(-3.36, 1765.28, 34.97, 1772.62);
  const cap = rect(-2.7, 1766, 34.35, 1771.9);
  const stone = court + .80;
  barriers.push(foot);
  // Bury the toe below the lowest corner of the sloping court apron.
  const base = foot.map(([e,s]) => [e, s, court + .065]);
  const lip = cap.map(([e,s]) => [e, s, stone]);
  sides(base, lip, 0x736f65);
  solid(cap, stone, stone + .02, 0xb3ab9c, 0xe6dcc5);

  // Photos looking west show six staggered courses on all four faces.
  // Inset the blocks slightly from each joint over a single mortar face.
  const granite = [0xb7b5aa, 0xc6c4bc, 0xbdbbb1, 0xb1b1a6, 0xc0bfb5];
  const lerp = (a,b,t) => a.map((x,i) => x + (b[i]-x)*t);
  for (let i = 0; i < 4; i++) {
    const j = (i+1) % 4;
    const n = Math.round(Math.hypot(foot[j][0]-foot[i][0], foot[j][1]-foot[i][1]) / .48);
    const panel = (u,v) => {
      const p = lerp(lerp(base[i],lip[i],v), lerp(base[j],lip[j],v), u/n);
      p[2] += .009;
      return p;
    };
    for (let row = 0; row < 6; row++) {
      const low = (row+.045)/6, high = (row+.955)/6;
      for (let col = 0; col < n + row%2; col++) {
        const a = Math.max(0, col - .5*(row%2)) + .014;
        const b = Math.min(n, col + 1 - .5*(row%2)) - .014;
        const tl = panel(a,high), tr = panel(b,high), bl = panel(a,low), br = panel(b,low);
        face(granite[(row*7 + col*col + row*col) % granite.length], tl,tr,br,tl,br,bl);
      }
    }
  }
  // The dark band in the overhead view is a burgundy hedge around the
  // gravel, visible over the sloping grey blocks at the eastern return.
  for (const border of [rect(-2.57,1766.1,34.22,1766.56), rect(-2.57,1771.34,34.22,1771.8),
    rect(-2.57,1766.56,-2.11,1771.34), rect(33.76,1766.56,34.22,1771.34)]) {
    solid(border, stone + .02, court + 1.09, 0x503933, 0x81504d);
  }

  // Smooth ribbons of foliage traced in metres from the inset's NW corner.
  // Control points occur in pairs (quadratic control and endpoint).
  function scroll(top, h, a, b, ...points) {
    const shape = new THREE.Shape();
    shape.moveTo(a, b);
    for (let i = 0; i < points.length; i += 4)
      shape.quadraticCurveTo(...points.slice(i, i + 4));
    solid(shape.getPoints(5).map(p => [p.x - 2.04, p.y + 1766.62]),
      stone + .02, court + h + .065, 0x416632, top);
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

  // The street photograph looking east along the Library service
  // frontage shows a pair of short fan palms at the flagstaff end.
  function fanPalm(s, height) {
    const e = -1.64, tip = court + height;
    const ring = (r, h) => Array.from({ length: 8 }, (_, i) =>
      [e + r*Math.cos(i*Math.PI/4), s + r*Math.sin(i*Math.PI/4), h]);
    const neck = ring(.16, tip - .58);
    sides(ring(.14, stone), neck, 0x78523a);
    sides(neck, ring(.23, tip), 0x614623);
    for (let n = 0; n < 18; n++) {
      const angle = n*2.4 + s, x = Math.cos(angle), z = Math.sin(angle);
      const t = n/17;
      const local = (d, w, h) => [e + d*x - w*z, s + d*z + w*x, tip + h];
      const root = local(.16, 0, -.36*t);
      const hub = local(.33 + .32*t, 0, .87 - .76*t);
      const hubSide = local(.33 + .32*t, .045, .87 - .76*t);
      face(0x849345, root, hubSide, hub, hub, hubSide, root);
      // Spread the pleats outward and let the older outer fans hang.
      const pleat = j => local(.62 + .76*t - .05*Math.abs(j), j*.112,
        1.49 - 2.61*t - .10*Math.abs(j) - .095*(j%2)**2);
      for (let j = -3; j < 3; j++) {
        const a = pleat(j), b = pleat(j+1);
        const green = (n+j)%2 ? 0x477037 : 0x66894b;
        face(green, hub, a, b, b, a, hub);
      }
    }
  }
  fanPalm(1766.97, 3.15);
  fanPalm(1770.88, 3.41);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94 }));
  mesh.name = 'library-gardens';
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
}
