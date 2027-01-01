// Pond Crescent and the hillside between Ying Lin Tang and Yasumoto.
// Survey east / south, metres above Principal Datum. The narrow hostel
// drive branches near Ming Hua, well uphill of the bend on the lower road.
import heights from '../data/ying-lin-ground.json' with {type:'json'};
import {triangleHeight} from '../receiving-hill.js?terrace=1';

export const hostelDrive=[
  [613,2002.6,16.44],[619.6,2002.7,16.54],[623,2005.8,16.72],[625.1,2012,16.77],
  [626.2,2013.8,17.04],[627.1,2020.1,17.92],[623.7,2029.3,19.46],
  [616.65,2042,22.13],[614.26,2048.6,23.3],[612.48,2056.2,24.57],[612.5,2059.4,24.92],
  [612.7,2061.8,25.25],[614.1,2064.2,25.35],[616.2,2065.2,25.43],
  [619.2,2065.3,25.52],[623,2064.6,25.5],[627.5,2064.4,25.51],
];
// 150006777 and 150007530. The pedestrian Z at the crossing on the
// retaining wall is too high for the road. Follow the lidar there.
export const lowerBend=[
  [614.8,2022.8,15.57],[609.9,2029.3,14.77],[603.8,2041,14.2],
  [598.5,2052.4,13.55],[594.4,2062.9,13.05],[592.8,2069.8,12.77],
  [592.5,2073.9,12.6],[593.9,2076.7,12.44],[596.7,2079.9,12.28],
  [600,2082.12,12.06],[605.1,2083.54,11.7],[609.4,2084.75,11.55],
  [614,2087.6,11.42],[620,2091.8,11.05],[623.8,2095.8,10.76],
  [625.3,2099.1,10.56],[626.1,2102.5,10.48],[627.6,2108.6,10.38],
];
export const crescent=[
  [545,2072.2,9.89],[566,2075.3,10],[578.9,2079.3,10.12],
  [587.7,2082.9,10.2],[596.4,2087,10.26],[604.7,2091.6,10.34],
  [612.7,2096.8,10.37],[620.4,2102.5,10.41],[627.6,2108.6,10.38],
  [634.6,2115.2,10.36],[641,2122.3,10.34],[647.6,2129.1,10.35],
  [656.2,2137.9,10.52],
];

// 150006877. Short level sections at the breaks in the 0.5 m profile.
// Fourth ordinate is the inferred number of rises from the last point.
const straight=(e,h,n=0)=>[e,2079.2+(e-604.2)/44,h,n];
const bend=(e,h,n=0)=>[e,2079.7-(e-626.2)*.9/7.3,h,n];
export const yingStair={id:1426728933,width:1.86,line:[
  [600,2082.12,12.06],[602.7,2080.2,12.36],[602.7,2079.15,12.4],
  straight(604.2,12.4),straight(606.6,13.62,8),straight(607.65,13.62),
  straight(610.22,14.91,8),straight(611.5,14.91),
  straight(614.12,16.23,8),straight(615.25,16.23),
  straight(618.07,17.77,9),straight(619.23,17.77),
  straight(622.04,19.32,9),straight(623.15,19.32),
  straight(625.82,20.69,8),straight(626.2,20.69),bend(626.89,20.69),
  bend(629.62,22.2,9),bend(630.86,22.2),bend(633.5,23.48,8),
  [634.7,2078.4,23.54],[635.69,2077.49,23.54],[638.4,2075,25.31,11],
  [640.2,2074,25.43],[640,2070.6,25.47],
]};
export const rampSteps={id:'ying-crossing',width:1.86,line:[
  [604.8,2088.82,10.47],[605.42,2087.91,11.03,4],
  [606.12,2086.86,11.03],[606.77,2085.9,11.64,4],[607.28,2085.05,11.64],
]};
const clamp=x=>Math.min(1,Math.max(0,x));
const blend=(a,b,t)=>a+(b-a)*clamp(t);
export function roadSection(e,s,line) {
  let d=Infinity,h;
  for (let j=1;j<line.length;j++) {
    const [x,z,y]=line[j-1],[u,v,k]=line[j],dx=u-x,dz=v-z;
    const t=clamp(((e-x)*dx+(s-z)*dz)/(dx*dx+dz*dz));
    const r=(x+t*dx-e)**2+(z+t*dz-s)**2;
    if(r<d) {d=r;h=blend(y,k,t);}
  }
  return [Math.sqrt(d),h];
}
const cols=heights[0].length;
const sample=i=>heights[Math.floor(i/cols)][i%cols]/10;
function sampled(e,s,base) {
  const court=Math.min((e-560)/15,(680-e)/16,(s-2000)/12,(2130-s)/10);
  // Use the same ground mesh on both sides of Station Road, across
  // the parking apron and through the two entries from the street.
  const station=Math.min((e-613)/15,(718-e)/16,(e+s-2784)/24,(2240-s)/24,
    (2862-e-s)/11,(s-2085)/20);
  const weight=Math.max(court,station);
  if(weight<=0)return base;
  let h=triangleHeight((e-560)/2.5,(s-2000)/2.5,cols,heights.length,sample);
  // The entrance courts occupy opposite ends of the same 15 m bank.
  if(e>617 && e<656 && s>2056 && s<2079) {
    const q=s-2065-(e-634)*.2;
    h=blend(h,25.44,Math.min((e-617)/4,(656-e)/5,(q+5)/3,(10-q)/3));
  }
  // Keep the level lawn and granite edge of the lake intact.
  if (s>2092 && e<617) h=blend(h,base,Math.min((617-e)/10,(s-2092)/Math.max(3,7+.68*(e-578))));
  if(e>627 && s>2094) {
    const apron=s-2107+(e-651)*.35;
    h=blend(h,10.28,Math.min((apron+6)/4,(e-627)/8,(s-2094)/6));
  }
  if(e>649 && s<2098) {
    // Keep the underside of the elevated covered walk open.
    const bank=25.22-Math.max(0,s-2070)*.75;
    h=Math.min(h,Math.max(14.8,bank)+Math.max(0,Math.abs(e-653-(s-2070)*.64)-4)*1.45);
  }
  return blend(base,h,weight);
}
export function yingGround(e,s,base) {
  let h=sampled(e,s,base);
  if(e<537 || e>=730 || s<1990 || s>2240)return h;
  // The pavement outside the lower doors extends beyond the DTM tile.
  // Continue the cut under the plaza and both arms of Station Road.
  if (e>612 && s>2080) {
    const apron=s-2107+(e-651)*.35;
    const d=Math.max(0,-apron-2,(e-678)*.87,(s-2153)*.65,629-e);
    h=blend(h,Math.min(h,10.22+d*.52),Math.min((e-612)/12,(s-2080)/12,(730-e)/14));
  }
  // Parking aisles lie on one shallow grade. Remove isolated high
  // samples on the median and the edges of the stalls.
  if(e>622 && s>2120) {
    const u=(e-659.7-s+2177.5)*Math.SQRT1_2;
    const v=(e-659.7+s-2177.5)*Math.SQRT1_2;
    const curb=Math.max(0,-26-u,u-52,-6-v,v-17.5);
    h=blend(h,Math.min(h,10.27+u*.004+v*.013+curb*.16),(6-curb)/6);
  }
  // Keep the service entrance and the east stair clear of the slope.
  if(e>=630 && e<=697 && s>2090 && s<2220) {
    const v=s-2096.6-(e-676)*17/17.4;
    if(e>=673 && Math.abs(v)<6) {
      const bed=15.35-(e-676)*.153;
      h=blend(h,Math.min(h,bed),Math.min((e-673)/3,(697-e)/3,(6-Math.abs(v))/3));
    }
    if(s>2174 && e<663) {
      const d=Math.abs(e-659.7+(s-2177.5)*.727);
      h=blend(h,Math.min(h,9.66),Math.min((s-2174)/10,(2220-s)/12,(7-d)/3));
    }
  }
  for (const [line,r] of [[crescent,4.7],[lowerBend,3.05],[hostelDrive,2.5]]) {
    const [d,y]=roadSection(e,s,line);
    if(d<r+4) h=blend(h,Math.min(h,y-.23+Math.max(0,d-r)*1.6),(r+4-d)/3);
  }
  return h;
}
