import { stonework } from './lake-bridges.js';
import { LI_STAIR_LINE } from './li-stair-line.js';
import { COURT_DATUM } from './teaching-site.js';

const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const up=([e,s,h],y)=>[e,s,h+y];
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const normal=(a,b)=>[(b[1]-a[1])/distance(a,b),(a[0]-b[0])/distance(a,b)];
const concrete=0xb6aca0, steel=0xb7bdbb, granite=0xd2c8b6;

// Street View 7VDx9ZhFdUOmbU3Rq3HeRg shows concrete cheeks capped
// with a metal rail. Landings turn back on themselves at every flight.
// Only the street stair and bank vestibule are connected here.
export function addLiStairs(THREE,root) {
  const {face,beam,post,finish}=stonework(THREE,root,'li-bank');
  const points=LI_STAIR_LINE.map(p=>up(p,COURT_DATUM));
  const half=.74;
  const edges=points.map((p,i)=>{
    const a=i ? normal(points[i-1],p) : normal(p,points[1]);
    const b=i+1<points.length ? normal(p,points[i+1]) : a;
    const f=half/(1+a[0]*b[0]+a[1]*b[1]);
    return [-f,f].map(d=>[p[0]+(a[0]+b[0])*d,p[1]+(a[1]+b[1])*d,p[2]]);
  });
  // Clip the apron flush to the 1.91 m half-width of the service
  // lane. Keep the road surface visible right up to the kerb.
  edges[0]=edges[0].map((p,i)=>{
    const q=mix(p,edges[1][i],i ? .8 : .68);
    q[2]=points[1][2];
    return q;
  });
  function guard(a,b) {
    const n=Math.max(1,Math.ceil(distance(a,b)/1.4));
    beam(up(a,.39),up(b,.39),.14,.99,concrete);
    beam(up(a,1.03),up(b,1.03),.05,.05,steel);
    for(let i=0;i<n;i++) post(mix(a,b,(i+.2)/n),.045,1.03,steel);
  }
  function span(left,right,guarded,count=0) {
    const [a,b]=left,[c,d]=right;
    const rise=count ? (c[2]-a[2])/count : 0;
    if(count) {
      for(let i=0;i<count;i++){
        const l=mix(a,c,i/count),r=mix(b,d,i/count);
        const u=up(l,rise),v=up(r,rise);
        face(null,concrete,l,r,v,u);
        face('steps',granite,u,v,mix(b,d,(i+1)/count),mix(a,c,(i+1)/count));
        beam(up(u,.004),up(v,.004),.035,.008,0x807c72);
      }
    } else {
      face('steps',granite,a,b,d,c);
    }
    for(const [p,q] of [[a,c],[b,d]]) {
      face(null,concrete,up(p,rise),q,up(q,-2),up(p,-2));
      if(guarded) guard(p,q);
    }
  }
  // The four measured drops are close to one metre each. Six risers
  // per drop and the short return beyond the top landing are inferred.
  const runs=new Map([[3,6],[5,6],[7,6],[9,6],[13,8]]);
  for(let i=0;i+1<points.length;i++) {
    const count=runs.get(i);
    if(!count) {
      span(edges[i],edges[i+1],i>=2 && i<15);
      continue;
    }
    const a=points[i],b=points[i+1],len=distance(a,b),[u,v]=normal(a,b);
    const level=(x,h)=>[-half,half].map(d=>[a[0]-x*v+d*u,a[1]+x*u+d*v,h]);
    const foot=level(i===13?1.7:.8,a[2]);
    const head=level(i===13?4.18:len-(i===9?.04:.8),b[2]);
    span(edges[i],foot,true);
    span(foot,head,true,count);
    span(head,edges[i+1],true);
  }
  // Carry the little court to the recessed bank doors at the south end.
  const centre=[300,2267,36.63+COURT_DATUM];
  const apron=(x,y)=>[centre[0]+(-11*x+7*y)/Math.sqrt(170),
    centre[1]+(7*x+11*y)/Math.sqrt(170),centre[2]];
  face('steps',granite,apron(.35,0),apron(5.14,0),apron(5.14,2.54),apron(.35,2.54));
  guard(apron(5.14,0),apron(5.14,2.54));
  guard(apron(5.14,2.54),apron(2.76,2.54));
  finish();
}
