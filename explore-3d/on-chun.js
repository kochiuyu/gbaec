/** On Chun Street, the loop around the two primary schools and the two approaches
 * to Sai Sha Road. Dimensions and elevations are in survey metres. */
import roads from './data/on-chun.json' with { type: 'json' };

const asphalt=0x464c52, granite=0xcac4b9, curb=0xe1dfd8;
const metal=0x4e595e, white=0xf3efe2, yellow=0xeabb49;
export const streetAxes=roads.streets;
export const parkSidewalks=roads.walks;

export function onChunStreet({deck,ribbon,along,rectangle,oval}) {
  const plate=(p,y,color)=>deck.face(p,y,color);
  function box(x,z,w,d,y,h,tint,angle=0) {
    const ring=rectangle(x,z,w,d,angle);
    deck.sides(ring,y,y+h,tint);
    plate(ring,y+h,tint);
  }
  // Render each junction once. The inner boundaries are the medians.
  for(const [rings,y,color] of [[roads.road,4.34,asphalt],[roads.pavement,4.38,granite],
                              [roads.curb,4.4,curb],[roads.beds,4.58,0x71935d]]) {
    for (const [outer,holes] of rings) {
      deck.face(outer,y,color,holes);
      if (rings===roads.beds) deck.sides(outer,4.38,y,0x557951);
    }
  }
  for(const line of roads.markings) {
    along(line,8,(x,z,yaw)=>plate(rectangle(x,z,3.1,.15,yaw),4.395,white));
  }
  // Hong Kong signalised crossings: yellow transverse bars, in two
  // independent sets where a pedestrian refuge interrupts the crossing.
  for(const line of roads.stripes) {
    along(line,.85,(x,z,yaw)=>plate(rectangle(x,z,.3,3.6,yaw),4.42,yellow));
  }
  for(const line of roads.crossings) {
    ribbon(null,line,-1.4,1.4,.4,granite,true);
  }
  for (const [x,z,angle] of roads.signals) {
    const pole=oval(x,z,.087,.087,0,8);
    deck.sides(pole,4.37,7.17,metal);
    box(x,z,.24,.38,6.42,.8,0x303739,angle);
    box(x+.13*Math.cos(angle),z+.13*Math.sin(angle),.04,.19,6.55,.2,0x449f84,angle);
  }
  for(const line of roads.walks) ribbon(deck,line,-1.14,1.14,.45,0xded6c8,true);

  // Ma On Shan Park, two adjacent stop points under the same canopy.
  // Set posts and seat backs behind the pedestrian corridor.
  const angle=-.279;
  const at=(u,v)=>[2771.6+u*Math.cos(angle)-v*Math.sin(angle),
                    1011.8+u*Math.sin(angle)+v*Math.cos(angle)];
  const bay=(u,v,w,d,y,h,tint)=>box(...at(u,v),w,d,y,h,tint,angle);
  bay(0,-.5,14.8,4.3,4.06,.365,granite);
  for(const u of [-5.4,-2.7,0,2.7,5.4]) {
    bay(u,-2.35,.16,.16,4.42,3.08,metal);
    bay(u,-.79,.18,3.48,7.34,.16,metal);
  }
  for (const u of [-3.96,0,3.96]) {
    bay(u,-2.11,2.6,.5,4.88,.11,0x897058);
    for (const d of [-1,1]) bay(u+d,-2.11,.13,.43,4.42,.46,metal);
  }
  for (let i=-2;i<=2;i++) bay(i*2.66,-.7,2.62,3.78,7.5,.13,0x73949b);
  for (const d of [-1,1]) bay(0,-.7+d*1.91,13.33,.13,7.42,.26,curb);
}
