// HK Lands Department Whole_HK_DTM_5m.asc in HK1980. Samples nearest
// the 10 m control points, west to east from 190 m, south from 1500 m.
// Cap vegetation spikes at the 155 m instrument platform. The surrounding
// verges are feathered into the campus survey, including Sweetheart Path.
const heights = [
  [147,130,129,130,132,145,149,147,149],
  [148,140,137,141,146,149,155,155,155],
  [145,148,147,148,150,154,155,155,155],
  [140,151,151,152,155,155,155,155,150],
  [143,153,155,155,155,155,155,154,149],
  [145,153,155,155,155,155,155,152,150],
  [144,153,155,155,155,155,153,149,143],
  [142,148,154,155,155,149,144,141,146],
  [140,145,145,143,141,140,140,144,136],
];

const clamp = t => Math.max(0, Math.min(1, t));

function target(e, s) {
  const u = 8 * clamp((e - 190) / 80), v = 8 * clamp((s - 1500) / 80);
  const i = Math.min(7, Math.floor(u)), j = Math.min(7, Math.floor(v));
  const row = r => heights[r][i] * (1 - u + i) + heights[r][i+1] * (u - i);
  return row(j) * (1 - v + j) + row(j+1) * (v - j);
}

// Use the same diagonal as the terrain indices on both grids.
export function triangleHeight(u, v, cols, rows, y) {
  const i = Math.min(cols - 2, Math.floor(u));
  const j = Math.min(rows - 2, Math.floor(v));
  const a = j * cols + i, x = u - i, z = v - j;
  return x + z <= 1
    ? y(a) * (1 - x - z) + y(a + 1) * x + y(a + cols) * z
    : y(a + cols + 1) * (x + z - 1) + y(a + 1) * (1 - z) + y(a + cols) * (1 - x);
}

// Refine only six by six original mesh cells. Reuse the old triangle
// heights along the boundary so the junction with the 20 m grid is exact.
export function receivingHill(base, scale, datum) {
  return terrainPatch(170, 1480, 120, 120, 5, (e, s) => {
    const y = base(e, s);
    const w = clamp(Math.min((e-185)/32, (285-e)/25, (s-1495)/45, (1595-s)/25));
    // Preserve the existing road datum. The west verge is about 137 m
    // in the coarse grid and 140 m in the finer terrain product.
    const level = (target(e,s) - 3 - datum) * scale;
    return y + Math.max(0, level-y) * w*w*(3-2*w);
  });
}

// Align bounds to the parent cells and sample their triangles at the
// perimeter. The renderer and the ground camera use the same diagonals.
export function terrainPatch(west, north, width, depth, step, level) {
  const cols = width / step + 1, rows = depth / step + 1;
  const grid = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      grid[j * cols + i] = level(west + i * step, north + j * step);
    }
  }
  const read = k => grid[k];
  function height(e, s) {
    if (e < west || e > west + width || s < north || s > north + depth) return undefined;
    return triangleHeight((e - west) / step, (s - north) / step, cols, rows, read);
  }
  function add(positions, colors, indices, project, green) {
    const first = positions.length / 3;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const [x, z] = project(west + i * step, north + j * step);
        const k = j * cols + i;
        positions.push(x, grid[k], z);
        colors.push(green.r, green.g, green.b);
        if (i === cols - 1 || j === rows - 1) continue;
        const a = first + k;
        indices.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
      }
    }
  }
  return { height, add };
}
