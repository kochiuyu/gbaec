// Lands Department 7-NE-22A, B39370307400106013. Local u runs down
// the nave towards the lawn, v points towards the main (south) porch.
export const chapel = {
  east: 258.28, south: 2128.17, angle: 6.64 * Math.PI / 180,
  // The adjoining campus roads are higher than the survey. Translate
  // both floors by the same amount to preserve the two-storey drop.
  lower: 35.1, upper: 42.2,
};
const c = Math.cos(chapel.angle), s = Math.sin(chapel.angle);
export function chapelPoint(u,v) {
  return [chapel.east + u*c - v*s, chapel.south + u*s + v*c];
}

export function chapelBank(east,south,ground) {
  if (east<216 || east>305 || south<2097 || south>2160) return ground;
  const x=east-chapel.east, z=south-chapel.south;
  const u=x*c+z*s, v=z*c-x*s;
  // Keep the upper drive and the lower gallery level. The change of
  // grade sits below the open side stairs, clear of their footings.
  const mix = t => Math.min(1, Math.max(0,t));
  const edge = Math.min((u+42)/12,(43-u)/7,(v+26)/14,
    (32-v)/8,(south-2097)/14,(2160-south)/7);
  const lower = chapel.lower - .09;
  const upper = chapel.upper - .34;
  const lawn = lower - 1.35*mix((u-30.7)/2.75);
  const h = lawn + (upper-lawn)*mix((6-u)/8);
  // The south side lane descends beside the lower car park.
  const drive = upper - 7.55*mix((u+14)/32);
  const shoulder = mix((v-16.3)/3.2);
  const bank = h + shoulder*(drive-h);
  // Cut the lower turning aisle into the grass below the south drive.
  const court = mix((u-8.5)/2) * mix((v-14)/2) * mix((22.7-v)/1.7);
  const level = bank + court*(Math.min(bank,lower-.09)-bank);
  return ground + mix(edge)*(level-ground);
}
