import graph from '../data/cuhk-walks.json' with { type: 'json' };
import { stonework } from './lake-bridges.js';
import { COURT_DATUM, laneLevel } from './teaching-site.js';

// Entries here replace generic path strips. The numbered flights on
// Chung Chi Road meet the signed doorways, above the open car parks.
export const teachingLinks = new Map([
  [696387734,39],[1442185680,0],[1442185682,0],[1442185683,0],['place-47',0],
  ['place-48',0],['place-48-west',0],['place-49',27],['place-49-west',0],
  ['place-50-west',0],['place-51',28],['place-51-north',0],
]);

const at=(i,h)=>[...graph.nodes[i],h+COURT_DATUM];
const pt=(e,s,h)=>[e,s,h+COURT_DATUM];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const up=([x,s,h],d)=>[x,s,h+d];
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const granite=0xc2b9ae, pink=0xb68c78, steel=0x929999, cream=0xd7d3cb;

export function addTeachingWalk(THREE,root) {
  const {face,beam,post,finish}=stonework(THREE,root,'teaching-walk');
  function rail(a,b) {
    const n=Math.ceil(dist(a,b)/1.52);
    for(let i=0;i<=n;i++) post(mix(a,b,i/n),.059,1.02,steel);
    for(const h of [.48,1.02]) beam(up(a,h),up(b,h),.057,.055,steel);
  }
  // Miter the edges about the route vertices. All the coordinates here
  // are in survey metres, including the widths and the rises.
  function strip(line,width,tint=granite,guard=false) {
    const normal=(a,b)=>[(b[1]-a[1])/dist(a,b),(a[0]-b[0])/dist(a,b)];
    const sides=line.map((q,i)=>{
      const a=normal(line[i-1]||q,i===0?line[1]:q);
      const b=normal(i===line.length-1?line[i-1]:q,line[i+1]||q);
      const k=width/(2*(1+a[0]*b[0]+a[1]*b[1]));
      return [-k,k].map(d=>[q[0]+(a[0]+b[0])*d,q[1]+(a[1]+b[1])*d,q[2]]);
    });
    for(let i=1;i<sides.length;i++){
      const [l,r]=sides[i-1], [u,v]=sides[i];
      face('path',tint,l,r,v,u);
      const n=Math.ceil(dist(line[i-1],line[i])/1.25);
      for(let j=1;j<n;j++)
        beam(mix(l,u,j/n),mix(r,v,j/n),.016,.009,0x8f8881);
      for(const [a,b] of [[l,u],[r,v]]) {
        face(null,0xa39788,a,b,up(b,-.62),up(a,-.62));
        if(guard) rail(a,b);
      }
    }
  }
  function flight(a,b,count) {
    const w=1.39/dist(a,b);
    const end=(q,d)=>[q[0]+(b[1]-a[1])*d,q[1]+(a[0]-b[0])*d,q[2]];
    const rise=(b[2]-a[2])/count;
    for(let i=0;i<count;i++) {
      const p=mix(a,b,i/count),q=mix(a,b,(i+1)/count);
      const l=end(p,-w),r=end(p,w),u=up(l,rise),v=up(r,rise);
      face(null,0xa49587,l,r,v,u);
      face('steps',cream,u,v,end(q,w),end(q,-w));
      beam(up(u,.006),up(v,.006),.052,.012,0x8f8371);
    }
    for(const d of [-w,w]) {
      const p=up(end(a,d),rise), q=end(b,d);
      beam(up(p,-.18),up(q,-.18),.19,.58,granite);
      face(null,0x978575,p,q,up(q,-1.8),up(p,-1.8));
      rail(p,q);
    }
  }

  // LandsD 150007173 and 150007001, with the level break beside the
  // Wong Foo Yuan return and the upper landing on 150007080.
  const low=pt(332.9,2248.7,24.16),mid=at(4327,26.2),high=at(4328,30.55);
  strip([pt(342.7,2244.45,23.82),pt(338.85,2246.9,24),low],3.18);
  const start=mix(low,mid,.42);
  start[2]=low[2];
  strip([low,start],2.78,granite,true);
  flight(start,mid,12);
  const second=mix(mid,high,.28), rest=mix(mid,high,.6), last=mix(mid,high,.70);
  second[2]=mid[2];rest[2]=last[2]=28.46+COURT_DATUM;
  strip([mid,second],2.78,granite,true);
  flight(second,rest,14);
  strip([rest,last],2.78,granite,true);
  flight(last,high,13);
  strip([high,pt(311.9,2261,30.68),pt(310.6,2263.6,30.66)],2.78,pink);

  // Continuous downhill pavement past both courtyards and Chen Kou Bun.
  const pavement=[at(3810,24.04),at(3811,24.07),at(3812,24.12),at(3813,24.16),
    at(3814,24.35),at(3815,24.4),at(4041,24.4),at(3816,24.25),at(3817,24.04),at(3818,23.95)];
  strip([pt(292.86,2152.77,24.07),pt(293.48,2156.4,23.97),pavement[0]],2.32);
  strip(pavement,3.12);
  strip([up(at(3818,23.95),.01),pt(335.3,2228,23.89)],2.3);
  // The Chapel Road entrance runs into the parking level.
  strip([pt(277.19,2157.5,24.47),at(4262,25.3),pt(276.6,2161.35,25.3)],3.4,0xb0a69c);

  // Recessed lobby on Chung Chi Road. Keep the railing off the diagonal
  // approach and let the forecourt drain towards the foot of the stairs.
  const lip=pt(350.62,2268.5,26.21), corner=pt(352.56,2274,26.29);
  const glass=pt(344.8,2271.35,26.25), column=pt(349.07,2274.86,26.25);
  const north=pt(345.4,2268.23,26.25), outside=pt(348,2261.75,25.32);
  face('path',cream,glass,column,corner,lip);
  face('path',cream,glass,north,lip,lip);
  face('path',granite,north,lip,outside,pt(342.3,2262,25.33));
  strip([pt(340.7,2245.69,23.94),pt(344.4,2253.7,24.6),
    pt(347.35,2261.85,25.38),pt(349.48,2268.77,26.27)],2.48,granite);
  // Meet the curved kerb across the driveway without paving over
  // the double yellow edge lines at either end of the opening.
  const kerb=pt(352.9,2272.92,26.38), seam=mix(lip,corner,.8);
  face('path',granite,lip,pt(351.31,2268.54,25.96),kerb,seam);
  face('path',granite,seam,kerb,pt(353.09,2273.88,26.47),corner);
  // Low tiled parapet with a single tubular rail on the road side.
  const end=pt(353.34,2281.64,27.21);
  strip([pt(350.83,2274.04,26.25),pt(352.4,2278,26.83),end],2.7);
  for(const [a,b] of [[corner,pt(354.65,2281.3,27.18)],
    [pt(350.92,2268.55,26.18),pt(348.63,2261.45,25.25)]]) {
    beam(up(a,.18),up(b,.18),.18,.47,cream);
    beam(up(a,.92),up(b,.92),.105,.1,steel);
    for(const f of [.03,.34,.67,.97])post(up(mix(a,b,f),.39),.074,.54,steel);
  }

  // Red pavers and the retaining wall along the upper service lane.
  // There is no direct public flight up the wall to Li Wai Chun.
  const side=(a,b)=>{
    const e=284+.8660254*a+.5*b, s=2213.5-.5*a+.8660254*b;
    return pt(e,s,laneLevel(e,s)+.12);
  };
  const stations=[-46,-33,-23,-17,-8,3,14,25,36,47,51];
  strip(stations.map(b=>side(-8.77,b)),2.26,pink);
  strip(stations.slice(2).map(b=>side(-1.98,b)),2.41,pink);
  for(const [a,b] of [[-46,-24],[-9,49]]) {
    const u=side(-9.94,a),v=side(-9.94,b);
    face(null,0x968e82,up(u,-.25),up(v,-.25),up(v,3.03),up(u,3.03));
    face(null,0x586936,up(u,2.96),up(v,2.96),up(side(-14,b),3.34),up(side(-14,a),3.34));
    beam(up(u,3),up(v,3),.31,.15,0xb2a896);
    for(let i=a+1.3;i<b;i+=2.85){
      const p=mix(u,v,(i-a)/(b-a));
      post(p,.059,2.99,0x827d73);
    }
  }
  strip([pt(330.33,2282.65,29.87),at(4270,30)],2.12,pink);
  strip([pt(272.57,2208.07,31.87),at(4199,31.95)],1.87,pink);
  strip([pt(275.75,2207.0,31.9),at(4214,31.91)],2.05,granite);
  strip([pt(300.28,2248.66,31.07),at(4271,31.09)],2.45,pink);
  finish();
}
