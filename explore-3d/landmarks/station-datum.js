// The original station/interchange model has its own origin. Place the
// 0.15 plaza floor at 5.60 mPD on the campus grid (0.55 units/m, Y0=12).
// Keep the underpass horizontal. The pavement climbs about a metre
// between the bus stands and the CYT doors. See data/university-station.md.
export const PLAZA_DROP = .15 + (12-5.60)*.55;
const clamp = t => Math.max(0,Math.min(1,t));
const smooth = t => t*t*(3-2*t);

export function stationDrop(x,z) {
  if (z<=-98 || z>=238 || x<=-147 || x>=146) return 0;
  const edge = smooth(clamp(Math.min((x+147)/68,(146-x)/64,(z+98)/43)));
  const south = clamp((z-2)/41);
  return edge*(PLAZA_DROP-.55*south)*clamp((238-z)/98);
}

export function stationPoint([x,y,z]) {
  return [x,y-stationDrop(x,z),z];
}
