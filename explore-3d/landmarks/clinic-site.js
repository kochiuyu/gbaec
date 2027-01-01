// University Health Centre, 7-NE-22A, survey 139392. Local u runs
// east along the front wall, v south across the depth of the building.
export const clinic = { east:551, south:1754, angle:.19, floor:80.98 };
const c = Math.cos(clinic.angle), s = Math.sin(clinic.angle);

// The roundabout in the map sits ~8 m above the real entrance court.
// Keep the survey's relative levels and meet the existing road deck.
export function clinicBank(east,south,ground) {
  if (east<=541 || east>=628 || south<=1727 || south>=1781) return ground;
  const x=east-clinic.east, z=south-clinic.south;
  const u=x*c-z*s, v=x*s+z*c;
  const clamp = t => Math.min(1, Math.max(0,t));
  const weight = clamp(Math.min((east-541)/8,(628-east)/13,
    (south-1727)/8,(1781-south)/11,(v+17)/9,(32-v)/9));
  // The rear service strip is lower at the west end. Clinic Road
  // climbs away from the roundabout above the hedge on that side.
  const rear = 2.95 * clamp((34-u)/11) * clamp((v-3)/11);
  const shoulder = clamp((38-u)/36) * clamp((-v-2)/5);
  return ground + weight*(clinic.floor-.21-rear+4.1*shoulder-ground);
}
