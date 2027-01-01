// Keep the same vertical translation as Chapel Road and the pond.
// Survey levels below are in mPD, before the shared translation.
export const COURT_DATUM = 10.25;
const clamp = t => Math.min(1,Math.max(0,t));
const fade = (a,b,t) => a + (b-a)*clamp(t);

function profile(d,points) {
  for(let i=1;i<points.length;i++) {
    const [u,p]=points[i-1], [v,q]=points[i];
    if(d<=v) return fade(p,q,(d-u)/(v-u));
  }
  return points.at(-1)[1];
}
// The service lane passes under Li Koon Chun Hall. Do not propagate the
// higher gallery floor across the road or down the stair to Chung Chi Road.
const lane = [[2169,33.2],[2199.4,31.94],[2216,31.69],[2249.5,30.95],
  [2264.8,30.59],[2274.8,30.22],[2283.7,29.78],[2297.5,28.77]];
const road = [[2149.3,22.92],[2168,23.87],[2193.7,24.29],[2215,24.02],
  [2228,23.72],[2243.1,23.65],[2252,24.16],[2274,26.47],[2298.1,28.02]];
const turn = [[337,28.77],[342,28.56],[349,28.28],[357.8,28.02]];
export const laneLevel = (e,s) => s>=2297 && e>337 ? profile(e,turn) : profile(s,lane);
export const roadLevel = s => profile(s,road);
const roadEast = [[2149,304.6],[2167.7,309.2],[2182.1,314.7],[2243.1,345.8],
  [2260,352],[2274,356.5],[2286,357.7],[2298,357.8],[2307,360],[2320,367]];

// CEDD sections across the slope. In this local frame the long sides
// of all three teaching buildings run parallel to b.
export function teachingBank(e,s,base) {
  const a=.8660254*(e-284)-.5*(s-2213.5);
  const b=.5*(e-284)+.8660254*(s-2213.5);
  const edge=e-profile(s,roadEast);
  // Let the road embankment fall back to the original hillside before
  // the west end of the Chung Chi Administration passage.
  const t=clamp(Math.min((s-2157)/9,(2320-s)/15,(a+38)/13,(edge-14)/-9,
    (b+81)/16,(e-220)/10,(368-e)/6));
  if(!t) return base;
  const high=laneLevel(e,s), low=roadLevel(s);
  // Upper gallery, bank, covered service road and the two lower
  // forecourts. Keep the soil below the projecting entrance slabs.
  let h=fade(high,39.4,(-a-10.25)/6.75);
  h=fade(h,24.12,(a-1)/13);
  h=fade(h,low,(a-35)/4);
  // Photo 47 shows the bank stepping down with Li Wai Chun's covered
  // stair. Follow the gable from (279,2231) to (273,2234), leaving
  // the service lane and the high gallery on their separate grades.
  if(e>268 && e<283 && s>2225 && s<2239) {
    const x=(2*(279-e)+s-2231)/Math.sqrt(5);
    const z=(279-e+2*(2231-s))/Math.sqrt(5);
    const bank=36.95+.54*Math.max(0,x-2.07);
    h=fade(h,Math.min(h,bank),Math.min(x+2,9-x,z+2,4-z)/2);
  }
  // North return of Sino down to Chapel Road.
  h=fade(h,24.8-.103*(e-277),Math.min((2169-s)/6,(e-252)/10));
  // The step landing turns through a narrow slot between two facades.
  if(b>39) {
    const stairs=profile(a,[[0,30.6],[3.32,30.48],[7.26,28.34],[8.62,28.34],[12.76,26.12],
      [16.52,26.12],[21.18,24.08],[25,24.02],[31,23.94],[38,23.65]]);
    h=fade(h,stairs,Math.min((b-39)/8,(63-b)/5,(a+4)/5));
  }
  if(b>58) {
    const apron=fade(high,low,(a-11)/12);
    let level=apron;
    level=fade(level,26.16,Math.min((e-339)/6,(354-e)/3,(s-2261)/6,(2280-s)/5));
    h=fade(h,level,Math.min((b-58)/5,(a+7)/7));
  }
  h=fade(h,low,(edge+6)/1.5);
  if(s>2290) h=fade(h,profile(e,turn),Math.min((s-2290)/7,(e-324)/12));
  return fade(base,h+COURT_DATUM-.24,t);
}
