import graph from '../data/cuhk-walks.json' with { type: 'json' };
import { stonework } from './lake-bridges.js';
import { handrailTube } from './teaching-rail.js';
import { surveyToScene, SCALE } from './survey-building.js';
import { COURT_DATUM, HILL_FLIGHTS, laneLevel } from './teaching-site.js';

// Entries here replace generic path strips. The numbered flights on
// Chung Chi Road meet the signed doorways, above the open car parks.
export const teachingLinks = new Map([
  [696387734,HILL_FLIGHTS.reduce((sum,r)=>sum+r[2],0)],['place-47-bank',32],[1442185680,0],[1442185682,0],[1442185683,0],['place-47',0],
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
  // Miter the edges about the route vertices. All the coordinates here
  // are in survey metres, including the widths and the rises.
  function strip(line,width,tint=granite) {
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
      }
    }
  }
  // The lower flight starts at the brick square, well before the
  // network's intermediate node. Along the flight, positive offsets
  // point to Hui and negative offsets to the planted Wong Foo Yuan side.
  const half=1, grip=.91, width=.045, railOffset=half-.065;
  const tube=handrailTube(face,0xb4bcbf,width);
  const low=at(4564,24.22), high=at(4328,30.55);
  const length=dist(low,high), de=(high[0]-low[0])/length, ds=(high[1]-low[1])/length;
  const p=(d,t,y)=>pt(low[0]+de*d+ds*t,low[1]+ds*d-de*t,y);
  const plants=[];
  // From the street, the pink planter steps up on the right. The rail
  // follows its sloping coping. Low plants leave the landings visible.
  function planter(d,u,base,top) {
    const n=Math.ceil((u-d)/1.22);
    for(let i=0;i<n;i++) {
      const start=d+(u-d)*i/n, end=d+(u-d)*(i+1)/n;
      const h=base+(top-base)*(i+.65)/n+.42;
      const a=p(start,-1.05,h), b=p(end,-1.05,h), c=p(end,-2.03,h), f=p(start,-2.03,h);
      for(const [x,y] of [[a,b],[b,c],[c,f],[f,a]]) {
        face(null,0xc18a85,x,y,up(y,-1.4),up(x,-1.4));
        beam(x,y,.067,.067,0xd8b6a5);
      }
      face(null,0x605336,a,b,c,f);
      for (let j=0;j<3;j++) {
        const centre=p(start+(end-start)*(j+.5)/3,-1.56+.1*Math.sin(start+j),h+.15);
        plants.push([centre,.32+.07*Math.cos(end+j),[0x627f36,0x779647,0x436333][j]]);
      }
    }
  }
  function handrail(d,u,h,k,side) {
    const at=(f,y)=>p(d+(u-d)*f,side*railOffset,h+(k-h)*f+y);
    tube(at(0,grip),at(1,grip));
    const spans=Math.ceil((u-d)/1.42);
    for(let i=0;i<=spans;i++) {
      const pos=i/spans;
      if(side>0) {
        tube(at(pos,-.05),at(pos,grip));
      } else {
        const bracket=at(pos,grip-.07);
        tube(bracket,at(pos,grip));
        const anchor=p(d+(u-d)*pos,-1.035,h+(k-h)*pos+grip-.07);
        tube(bracket,anchor,.036);
        tube(anchor,up(anchor,-.36),.036);
      }
    }
  }
  strip([at(4562,23.82),at(4563,24),p(-.76,0,24.19),low],3.18,pink);
  for(let j=1;j<HILL_FLIGHTS.length;j++) {
    const [d,h]=HILL_FLIGHTS[j-1], [u,k,count]=HILL_FLIGHTS[j];
    const rise=count ? (k-h)/count : 0, run=(u-d)/(count||1);
    const last=u-(count ? run : 0);
    for(let i=0;i<(count||1);i++) {
      const x=d+i*run, y=h+i*rise;
      const a=p(x,-half,y+rise), b=p(x,half,y+rise);
      if(count) {
        face(null,0x717e76,up(a,-rise),up(b,-rise),b,a);
        beam(up(a,.005),up(b,.005),.041,.01,0xdedfd6);
      }
      face('steps',count?0xb5baad:pink,a,b,p(x+run,half,y+rise),p(x+run,-half,y+rise));
    }
    planter(d,u,h,k);
    for(const side of [-1,1]) {
      const a=p(d,side*half,h+rise), b=p(u,side*half,k);
      face(null,0x988877,a,b,up(b,-1.32),up(a,-1.32));
      beam(up(a,side<0?.12:-.14),up(b,side<0?.12:-.14),.135,side<0?.81:.43,
        side<0?0xcb938d:granite);
      handrail(d,last,h+rise,k,side);
      // Connect across the last going, including the next flight's
      // first rise. These pieces are trim, never walking surfaces.
      const tail=p(last,side*railOffset,k+grip);
      const next=HILL_FLIGHTS[j+1];
      if(count) tube(tail,p(u,side*railOffset,k+grip));
      if(next?.[2]) tube(tail,p(u,side*railOffset,k+grip+(next[1]-k)/next[2]));
    }
  }
  // Returned grip at the foot, with the free-standing upright on the
  // Hui side and the shorter return against the planted cheek opposite.
  for(const side of [-1,1]) {
    const y=24.22+(26.2-24.22)/13+grip;
    const t=side*railOffset;
    let a=p(0,t,y);
    for(let j=1;j<=6;j++) {
      const angle=j*Math.PI/6;
      const b=p(-.09*Math.sin(angle),t,y-.09+.09*Math.cos(angle));
      tube(a,b);a=b;
    }
    tube(a,p(.24,t,y-.18));
  }
  strip([high,at(4565,30.71),pt(310.6,2263.6,30.66)],2,pink);
  const shrubs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({flatShading:true}),plants.length);
  plants.forEach(([q,r,c],i)=>{
    const [x,z]=surveyToScene(...q);
    shrubs.setMatrixAt(i,new THREE.Matrix4().makeScale(r*SCALE,.78*r*SCALE,r*SCALE)
      .setPosition(x,(q[2]-12)*SCALE,z));
    shrubs.setColorAt(i,new THREE.Color(c));
  });
  shrubs.name='hui-hillside-planters';
  root.add(shrubs);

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
  // The bank steps start farther south, beyond the end of the wall.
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
