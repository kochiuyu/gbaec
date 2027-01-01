import {handrailTube} from './teaching-rail.js';
import {roadSection, crescent, lowerBend, hostelDrive} from './ying-site.js';

const mix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t);
const up=([e,s,h],y)=>[e,s,h+y];
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const limestone=0xc9c6c0, brick=0xad7360, steel=0x999fa0, white=0xe0dfd5, block=0x888783;

export function addYingCourt({face,beam,post},ground) {
  const tube=handrailTube(face,steel);
  const pale=handrailTube(face,white);
  function fence(a,b,levels=[.5,1.02]) {
    for(const h of levels) pale(up(a,h),up(b,h),.05);
    const n=Math.ceil(length(a,b)/2.35);
    for(let i=0;i<=n;i++){
      const p=mix(a,b,i/n);
      pale(up(p,-.05),up(p,levels.at(-1)),.055);
    }
  }
  function course(a,b,tint,depth=.35) {
    const foot=([e,s,h])=>[e,s,Math.min(h-depth,ground(e,s)-.18)];
    face(null,tint,a,b,foot(b),foot(a));
  }
  // West hostel entrance. Leave a paved turning head by the awnings.
  // Low tubular fences return round two edges of the planted terrace.
  const p=(x,z,y=25.56)=>[644.52+.98007*x-.19867*z,2066.25+.19867*x+.98007*z,y];
  function deck(a,b,c,d,colour) {
    face('path',colour,a,b,c,d);
    course(b,c,block);course(c,d,block);
  }
  deck([616.85,2064.36,25.51],[627.6,2063.7,25.52],[629,2067.8,25.48],[616.85,2067.38,25.48],0xab8971);
  deck(p(-27,1.18),p(1.86,1.18),p(1.86,4.08,25.47),p(-26,4.08,25.47),0xb2947c);
  deck(p(-6.2,4.08,25.47),p(1.86,4.08,25.47),p(1.86,8.46,25.42),p(-6.2,8.46,25.42),0xb7987e);
  for(let i=-25;i<=1;i+=2)beam(p(i,1.25,25.565),p(i,4.05,25.48),.026,.009,block);
  for(const [x,u] of [[-24,-7],[-5.9,-3.6]]) fence(p(x,4.03,25.48),p(u,4.03,25.48));
  deck([627.6,2064.36,25.52],p(-15,2),p(-15,5),[620,2068,25.49],0xab8971);
  const landing=[640.2,2074,25.43];
  fence([636.5,2072.4,25.48],[638.55,2072.79,25.48]);
  beam(up(landing,-.24),[644.93,2075,25.17],.31,.43,limestone);

  // The hostels and the lower return are separated by a wooded bank.
  for (let i=5;i<13;i++) {
    const [a,b]=hostelDrive.slice(i,i+2);
    const x=(b[1]-a[1])*2.12/length(a,b),s=(a[0]-b[0])*2.12/length(a,b);
    const side=([u,v,h])=>[u-x,v-s,h+.04];
    course(side(a),side(b),0x938676);
    fence(side(a),side(b));
  }

  // Brick ramp, two short flights and the raised island. The roadway
  // on the uphill side runs above Pond Crescent until the merge.
  const ramp=[
    [[589.6,2080.6,10.37],[589.9,2079.44,10.37]],
    [[596.58,2084.46,10.68],[597.24,2083.3,10.68]],
    [[604.67,2087.42,11.03],[605.35,2086.36,11.03]],
  ];
  for(let i=1;i<ramp.length;i++) {
    const [a,b]=ramp[i-1],[c,d]=ramp[i];
    face('path',brick,a,b,d,c);
    for(const [l,r] of [[a,c],[b,d]]) {
      course(l,r,0xa7a09a);
      beam(up(l,.08),up(r,.08),.12,.18,limestone);
      fence(l,r);
    }
  }
  // Accessible junction at the intermediate landing.
  face('path',brick,[604.67,2087.42,11.03],[605.35,2086.36,11.03],
    [606.12,2086.86,11.03],[605.42,2087.91,11.03]);
  face('path',brick,[603.55,2088.93,10.46],[605.08,2089.96,10.46],
    [605.57,2089.34,10.47],[604.03,2088.3,10.47]);
  const island=[[591.05,2078.9,11.95],[595.58,2081.83,11.92],[599.57,2083.93,11.92],
    [605.58,2085.56,11.66],[611.2,2088.3,11.47],[615.8,2090.68,11.25],
    [619.76,2093.81,11.01],[622,2096.75,10.79],[623.85,2101.06,10.54]];
  for(let i=1;i<island.length;i++){
    const a=island[i-1],b=island[i];
    const foot=q=>[q[0],q[1],roadSection(...q.slice(0,2),crescent)[1]+.05];
    const u=foot(a),v=foot(b);
    if(i!==4){
      face(null,block,a,b,v,u);
      for(let j=0;j<5;j++) {
        const y=.06+.235*j;
        if(Math.min(a[2]-u[2],b[2]-v[2])>y)
          beam(up(u,y),up(v,y),.055,.027,0x6f6e69);
      }
      beam(a,b,.2,.15,limestone);
      if(i<=3) fence(a,b);
    }
  }
  // Rock and soil inside the wall, set below its cap. Leave the
  // through pavement open along the south edge of the planted strip.
  const garden=[[607,2087.16,10.55],[611.2,2088.34,10.54],[615.8,2090.72,10.55],
    [619.76,2093.85,10.56],[622,2096.75,10.57]];
  for(let j=1;j<garden.length;j++){
    const a=garden[j-1],b=garden[j],out=([x,z,h])=>[x-1,z+1.47,h+.025];
    face(null,0x63743a,a,b,out(b),out(a));
    beam(out(a),out(b),.14,.11,limestone);
  }
  const islandEdge=[[605.18,2089.98,10.47],[612.7,2094.3,10.51],[619.1,2098.94,10.54],
    [623.05,2101.96,10.55],[623.61,2101.96,10.55],[623.85,2101.06,10.54]];
  const rim=[...island.slice(4),...islandEdge.slice(0,-1).reverse()];
  const centre=[615,2093.2,10.53];
  for(let i=0;i<rim.length;i++) {
    const a=rim[i],b=rim[(i+1)%rim.length];
    const flat=([e,s])=>[e,s,roadSection(e,s,crescent)[1]+.13];
    face('path',brick,centre,flat(a),flat(b),centre);
    course(flat(a),flat(b),limestone);
    if(i>=4)beam(flat(a),flat(b),.17,.17,limestone);
  }
  // Yellow diagonal markings outside the planted island.
  const stripe=(k,t)=>{
    const [x,s]=mix([605,2091.8],[620.4,2102.5],k);
    const e=x+.58*t,z=s-.82*t;
    return [e,z,roadSection(e,z,crescent)[1]+.035];
  };
  for(const t of [1.04,2.83]) beam(stripe(.12,t),stripe(.98,t),.12,.014,0xd8b344);
  for(let j=0;j<9;j++) beam(stripe(.12+j*.1,1.04),stripe(.18+j*.1,2.83),.115,.014,0xd8b344);
  // Flush dropped kerbs across the lower bend. Overlap the ends
  // of the pavement strips where they stop at the carriageway.
  face('path',0xb4afa5,[628.04,2104.61,10.43],[628.91,2103.71,10.43],
    [632.68,2107.26,10.48],[631.8,2108.15,10.48]);
  const giveWay=(e,s)=>[e,s,roadSection(e,s,lowerBend)[1]+.037];
  const tip=giveWay(626.1,2102.9);
  for(const a of [[624.43,2100.48],[626.42,2099.93]]) beam(giveWay(...a),tip,.1,.014,white);
  beam(giveWay(624.43,2100.48),giveWay(626.42,2099.93),.1,.014,white);
  // Three pale rails along the lakeside drop to Philosophy Path.
  const edge=crescent.slice(2,10).map(([e,s,h],i)=>{
    const [x,z]=crescent[i+1],[u,v]=crescent[i+3],d=Math.hypot(u-x,v-z);
    return [e-(v-z)*5.22/d,s+(u-x)*5.22/d,h+.15];
  });
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i];fence(a,b,[.32,.66,1.04]);
    course(a,b,0x9b9690);
  }

  // Level forecourt along the YIA entrance. The 10.40 m pavement
  // reaches both the lower sliding doors and the foot of the stair.
  const pad=(e,s,y=10.4)=>[e,s,y];
  const rimYia=[[633.9,2109.4],[642.77,2106.23],[657,2105.1],[672.4,2102.35],
    [675.9,2129.5],[664.6,2135.25],[655.79,2131.88],[638.9,2114.38]];
  for(let i=0;i<rimYia.length;i++){
    const a=pad(...rimYia[i]),b=pad(...rimYia[(i+1)%rimYia.length]),o=pad(654,2115);
    face('path',0xbbb9b7,a,b,o,a);
    course(a,b,0x9e9995);
  }
  for(let j=0;j<7;j++){
    const a=pad(645+j*1.99,2110.5-j*.57,10.41);
    beam(a,pad(a[0]+.02,2117+j*1.98,10.41),.048,.008,0x938f89);
  }
  // Three groups of treads between the escalator and auditorium.
  // LandsD links 150008127 and 150008098 have separate bottom points.
  const at=(t,w,h)=>[662.6+7.3*t+.7166*w,2112.7-7.5*t+.6975*w,h];
  // Drainage grating across the foot. Vertical joints divide the
  // granite treads into individual slabs.
  beam(at(-.023,-5.6,10.41),at(-.023,2.69,10.41),.26,.018,0x555e5d);
  for(let k=0;k<90;k++){
    const w=-5.58+k*.092;
    beam(at(-.034,w,10.423),at(-.012,w,10.423),.046,.014,steel);
  }
  const left=t=>-5.56+3.72*t;
  const right=2.64;
  const stages=[[0,.276],[.361,.637],[.723,1]];
  for(let i=0;i<3;i++) {
    const [start,end]=stages[i],h=10.4+i*1.64;
    if(i) {
      const a=stages[i-1][1];
      face('path',limestone,at(a,left(a),h),at(a,right,h),at(start,right,h),at(start,left(start),h));
    }
    for(let j=0;j<10;j++){
      const t=start+(end-start)*j/10,u=t+(end-start)/10,y=h+.164*(j+1);
      const a=at(t,left(t),y),b=at(t,right,y),c=at(u,right,y),d=at(u,left(u),y);
      face('steps',limestone,a,b,c,d);
      face(null,block,up(a,-.164),up(b,-.164),b,a);
      beam(up(a,.004),up(b,.004),.04,.008,block);
      for(let w=-5;w<right;w+=1.12) if(w>left(u)+.03)
        beam(at(t,w,y+.005),at(u,w,y+.005),.02,.011,block);
      course(b,c,limestone);course(d,a,limestone);
    }
    for (const w of [t=>left(t)+.16,t=>left(t)*.52,()=>.98,()=>right-.1]) {
      const a=at(start,w(start),h+.164), b=at(end,w(end),h+1.64);
      tube(up(a,.93),up(b,.93));
      for(const f of [0,.45,.94]) {
        const p=mix(a,b,f);tube(up(p,-.14),up(p,.93),.042);
      }
    }
  }
  // The high glass-sided link and its round pier are visible from
  // the forecourt between the two wings.
  const linkA=[664.75,2096,22.26],linkB=[676.3,2104.8,22.26];
  beam(linkA,linkB,3.94,.56,0x535d60);
  for(const sign of [-1,1]) {
    const side=([e,s,h])=>[e-1.15*sign,s+1.52*sign,h+.84];
    const a=side(linkA),b=side(linkB);
    beam(a,b,.1,1.16,0x9caeb0);
    beam(up(a,.6),up(b,.6),.12,.08,steel);
    for(let i=1;i<12;i++) post(up(mix(a,b,i/12),-.56),.13,1.12,steel);
  }
  tube([673.79,2100.19,10],[673.79,2100.19,22],1.26);
  const top=15.32;
  const crest=[at(1,left(1),top),at(1,right,top),pad(673.6,2101.16,top),pad(672.23,2099.17,top),pad(667.5,2100.8,top)];
  for(let i=0;i<crest.length;i++){
    const a=crest[i],b=crest[(i+1)%crest.length],c=pad(670.45,2101.51,top);
    face('path',limestone,a,b,c,c);
    if(i)course(a,b,block);
  }
  // Brush steel sides and dark moving belt profiles beside the public
  // stairs. Discrete treads also allow the player to climb manually.
  const escalator=(t,w,h)=>[657.2+10.8*t+.5098*w,2108-6.4*t+.8603*w,h];
  for(let i=0;i<30;i++){
    const y=10.4+(i+1)*.164;
    const a=escalator(i/30,-.82,y),b=escalator(i/30,.82,y);
    face('steps',0x626c70,a,b,escalator((i+1)/30,.82,y),escalator((i+1)/30,-.82,y));
    face(null,block,up(a,-.164),up(b,-.164),b,a);
    beam(a,b,.045,.009,0xd8bb63);
  }
  for(const side of [-.82,.82]) {
    const a=escalator(0,side,10.4),b=escalator(1,side,top);
    beam(up(a,.53),up(b,.53),.125,1.16,0x839c9e);
    beam(up(a,1.12),up(b,1.12),.18,.1,0x272e31);
  }
  face('path',limestone,escalator(1,-.82,top),escalator(1,.82,top),pad(670.2,2100.8,top),pad(668.3,2099.03,top));
}
