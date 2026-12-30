// The CUHK and Sha Tin meshes meet in the middle of this cutting. Grid
// samples include crowns and retaining walls, so fit the road, ballast and
// cycle track separately before filling the narrow banks between them.
// Units throughout are survey metres above the common station datum.
import { SOUTH_RAIL, CHANNEL as stream } from './southern-rail.js';
import { TAI_PO_SOUTH, LAI_PING_CENTRE, laiPingLandingY } from './campus-highways.js';
import { SOUTH_CYCLE } from './southern-cycle.js';

const clamp = x => Math.max(0,Math.min(1,x));
const blend = (a,b,t) => a + (b-a)*clamp(t);

function section(points,e,s) {
  let best = Infinity, h;
  for (let i=1; i<points.length; i++) {
    const a=points[i-1], b=points[i];
    const x=b[0]-a[0], z=b[1]-a[1], u=e-a[0], v=s-a[1];
    const t=clamp((u*x+v*z)/(x*x+z*z));
    const d=(u-x*t)**2+(v-z*t)**2;
    if (d<best) {
      best=d;
      h=blend(a[2],b[2],t);
    }
  }
  return {d:Math.sqrt(best),h};
}

export function stationBank(e,s,h) {
  const road=section(TAI_PO_SOUTH,e,s);
  const bay=(s>2715 && s<2786) || (s>2945 && s<3006) || (s>3163 && s<3191);
  if (road.d<31) {
    const edge=bay ? 16 : 13;
    const level=road.h-.47;
    h=blend(h,level,(31-road.d)/(31-edge));
  }
  // Raise the wooded shoulder beneath the split approach to Lai Ping
  // Road. Match the road sampler through the bends beyond the roundabout.
  const radius=Math.hypot(e-LAI_PING_CENTRE[0],s-LAI_PING_CENTRE[1]);
  if (radius<46) h=blend(h,laiPingLandingY(e,s)/.55-.65,(46-radius)/17);
  const rail=section(SOUTH_RAIL,e,s);
  const cycle=section(SOUTH_CYCLE,e,s);
  // South of the court, the wooded strip behind the stairs is much lower
  // than the district DEM. Leave a continuous low bench beside the track.
  if (s>2740 && s<3000 && e>665 && e<749) {
    const k=Math.min((s-2740)/40,(3000-s)/70,(e-665)/35,(749-e)/19);
    h=blend(h,Math.min(h,3.35),k);
  }
  h=blend(h,cycle.h-.32,Math.min((13-cycle.d)/6,(s-2684)/58,(3035-s)/22));
  h=blend(h,rail.h-.48,Math.min((20-rail.d)/9,(s-2682)/56));
  // Fall away under the switchback from Tai Po Road to the west pier.
  const landing=Math.min((s-2868)/9,(2906-s)/10,(e-655)/3,(683-e)/7);
  h=blend(h,Math.min(h,17.4-.47*(e-657)),landing);
  if (s<2725 && e<655) {
    const channel=section(stream,e,s);
    h=blend(h,Math.min(h,channel.h-.68),(10-channel.d)/4);
  }
  return h;
}

// Forest and shelter belts visible in the Lands Department aerials. Avoid
// the hotel podium, court, access road, car park and both stair landings.
export function stationWoods(e,s,r) {
  if (e<365 || s<2648 || s>3130 || e>746 || e>724-(s-2930)*.46 && s>2930) return false;
  if (s<2745 && e>651 && e<726 || e>625 && s<2681) return false;
  if (s>2874 && s<2900 && e>648 && e<730) return false;
  // Keep the verge outside the hotel slip and Tolo Highway merge.
  if (e>733-(s-2762)*.08 && s>2762 || e<532 && s<2750) return false;
  return section(TAI_PO_SOUTH,e,s).d > r+11 &&
    section(SOUTH_RAIL,e,s).d > r+7.6 &&
    section(SOUTH_CYCLE,e,s).d > r+3.2 && section(stream,e,s).d > r+2.6;
}
