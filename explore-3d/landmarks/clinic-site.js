// Survey 139392, sheet 7-NE-22A. Local u runs east along the front
// wall, v south across the building. Heights in metres above HKPD.
export const clinic = { east:551, south:1754, angle:.19, floor:72.91 };
const c = Math.cos(clinic.angle), s = Math.sin(clinic.angle);
const clamp = t => Math.min(1, Math.max(0,t));

// Lands Department pedestrian links 150007151, 150007438,
// 150007590–592, 150007020, 150007640–643 and 150007052.
// Ground levels from CEDD 7-NE-22A.
// Align the lower walk with the recessed storey, clear of its corner.
export const CLINIC_PATH = [
  [545.1,1752.56,73.01],
  [548.91,1756.53,72.99],
  [549.96,1759.08,71.68],
  [550,1759.55,71.68],
  [549.82,1760.8,70.86],
  [549.72,1761.62,70.86],
  [550.65,1761.76,70.86],
  [552.4,1762.05,69.88],
  [553.4,1762.2,69.88],
  [555.07,1770.06,69.88],
  [577.7,1766.17,69.88],
  [582.73,1764.87,72.8],
  [584.33,1764.45,72.8],
  // The 2D line crosses the surveyed projecting south wing. Follow
  // its outside edge, then curve back onto the east service walk.
  [585.37,1770.15,72.76],
  [590.67,1769.13,72.72],
  [606.72,1766.04,72.51],
  [609.85,1762.77,72.49],
  [611.68,1761.06,72.42],
  [613.85,1757.29,72.65],
  [613.79,1740.15,72.97],
  [611.88,1729.85,72.9],
  [606.36,1723.78,73.02],
];

// Secondary entrance in LandsD facade B396953111201062A0, upper
// landing at the west end. Convert the local façade axes into survey metres.
export function sidePoint(u,v,h) {
  return [clinic.east+u*c+v*s,clinic.south-u*s+v*c,h];
}
export const CLINIC_SIDE = [
  [12.05,-4.85,72.93],[12.05,-3.25,72.96],[12.05,-2.35,73.44],
  [12.05,-1.45,73.44],[11.2,-1.45,73.44],[9.1,-1.45,74.56],
  [8.2,-1.45,74.56],[8.2,-.75,74.56],
].map(p=>sidePoint(...p));

// CEDD ground samples along the LandsD Clinic Road walks 150007165,
// 150007214 and 150007481. The west end blends into the existing higher
// Central Avenue junction before reaching the nearly level clinic bench.
const spine = [
  [459,1820,82.4],[470,1814,79.84],[483,1802,76.82],[496,1790,73.95],
  [501.5,1785.3,73.08],[514,1773,72.97],[523.6,1764.5,72.95],
  [542,1750,72.99],[551,1745,72.91],[557,1744.3,72.78],
  [566,1741.4,72.81],[580,1735.6,72.79],[591.9,1731,72.79],
  [601,1723.4,72.79],[610,1717.1,72.89],[621,1708.5,72.64],
  [624.5,1701.5,72.46],[627.6,1684.6,72.92],
];
const turn = [spine[4], [504.4,1811.6,73.65]];

// I-House stair and its return to Clinic Road. Ease the rock cut into
// the existing crest at Village Path above the new, lower road surface.
const slope = [
  [493.6,1786.7,74.4],[506.2,1772.6,74.1],[501.8,1766.9,77.6],
  [501.6,1760.8,80.6],[503.3,1755.7,82.6],[506.6,1752,83.1],
  [503.3,1746.7,86],[497.6,1748.7,87.9],[489.4,1742.2,91.1],
];

function nearest(line,east,south,best) {
  for (let i=1; i<line.length; i++) {
    const a=line[i-1], b=line[i];
    const dx=b[0]-a[0], dz=b[1]-a[1];
    const x=east-a[0], z=south-a[1];
    const t=clamp((x*dx+z*dz)/(dx*dx+dz*dz));
    const d2=(x-t*dx)**2+(z-t*dz)**2;
    if (d2 < best.d2) {
      best.d2=d2;
      best.height=a[2]+t*(b[2]-a[2]);
    }
  }
  return best;
}

function station(e,s) {
  const best=nearest(spine,e,s,{d2:Infinity});
  return e<520 && s>1785 ? nearest(turn,e,s,best) : best;
}

export function clinicGrade(e,s) {
  if (e<459) return undefined;
  return station(e,s).height;
}

export function clinicBank(east,south,ground) {
  const x=east-clinic.east, z=south-clinic.south;
  const u=x*c-z*s, v=x*s+z*c;
  const {d2,height}=station(east,south);
  const circle=Math.hypot(east-591.9,south-1731);
  // Include the full parking recess opposite the clinic and the outside
  // pavement at the circle. Ease the cut back into the wooded slope.
  const half=east>548 && east<584 ? 9.1 : 6.5;
  const d=Math.min(Math.sqrt(d2)-half,circle-10.5);
  const edge=Math.min((east-450)/12,(south-1660)/12,(650-east)/12,(1840-south)/12);
  const weight=clamp(Math.min(edge,1-d/14));
  let h=ground+weight*(height-.29-ground);
  // The exposed third floor at the west end backs onto the lower walk.
  // The east wing and rear return stay on the upper bench.
  const yard=clamp(Math.min((u+13)/10,(72-u)/10,(v+10)/7,(33-v)/11));
  const rear=2.9*clamp((27-u)/6)*clamp((v-1)/10);
  const bench=clinic.floor-.24-rear;
  h+=yard*((d<0 ? Math.min(bench,h) : bench)-h);
  // Cut below the west stair turns and the lower storey path.
  if (east>=541 && east<=620 && south>=1720 && south<=1777) {
    const walk=nearest(CLINIC_PATH,east,south,{d2:Infinity});
    const blend=clamp((4-Math.sqrt(walk.d2))/2);
    h+=blend*Math.min(0,walk.height-.48-h);
  }
  if (east>=481 && east<=515 && south>=1734 && south<=1795) {
    const stair=nearest(slope,east,south,{d2:Infinity});
    h+=clamp((7-Math.sqrt(stair.d2))/4)*Math.min(0,stair.height-.3-h);
  }
  return h;
}
