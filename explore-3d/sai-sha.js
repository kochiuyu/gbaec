// Sai Sha Road at Ma On Shan Station. Local metres parallel to the
// station roof. The carriageways share one surface with the bus bays,
// drive beneath the tracks and covered terminus under MOSTown.
import roads from './data/sai-sha.json' with {type:'json'};
import {at,local} from './ma-on-shan-centre.js';

const asphalt=0x494f55,paint=0xf4f1dd,cream=0xede9df,metal=0x475057;
const paving=0xbfa997,grey=0xa9aaa7,blue=0x647b8a,brick=0xa86146;
const mint=0xa6c2b0,gold=0xf4c05e,olive=0x557f5c;

export const terminalWalks=[
  [[-87.8,30.9],[-76.4,30.9],[-56,30.9],[-47.4,30.9],[-39.9,30.9],
   [1.5,30.8],[45.6,30.8],[57.5,30.7]],
  [[-95,-27.52],[-59,-27.81],[-49,-26.8],[-37,-26.87],[-34,-29.55],[-22.6,-30.1],
   [-4,-30.1],[-1.5,-30.1],[18.8,-30.4],[38,-28.25],[55.2,-27.7],[64.2,-27.5],[75.8,-27.3]],
  [[-39.9,30.9],[-55,30.9],[-55,79.8],[-39,79.8],[39,79.8],[52,79.8],[52,30.8],[45.6,30.8]],
  [[-55,52],[-34,52],[33,52],[52,52]],
  [[-55,67],[-34,67],[33,67],[52,67]],
].map(line=>line.map(p=>at(p).slice(0,2)));

// On Luk and On Chiu meet the existing roads at their last common
// vertex with the baked arms. The two longitudinal roads continue in
// separate ways 356 and 357 east of the junction.
export function streetEnds(index,line) {
  if(index===340) return [line.slice(0,9)];
  if(index===343) return [line.slice(6)];
  if([298,349,357].includes(index)) return [line.slice(0,-1)];
  if([299,351,356].includes(index)) return [line.slice(1)];
  if([61,64,205,206,207,208,304,305,352,353,354,355].includes(index)) return [];
  return [line];
}

const joins=roads.junctions;
export const junctionWalks=[...joins.crossings,...joins.links]
  .map(line=>line.map(p=>at(p).slice(0,2)));

function junctions({deck,face,line,rectangle,post,box},ribbon) {
  for(const [list,y,c] of [[joins.asphalt,4.34,asphalt],[joins.pavement,4.385,paving],
                          [joins.kerb,4.405,cream]]) {
    for(const [r,holes] of list) deck.face(r.map(at),y,c,holes.map(h=>h.map(at)));
  }
  for (const [p,q] of joins.markings) line(p,q,.14,4.371,paint);
  for (const [u,v,angle] of joins.stripes) face(rectangle(u,v,.32,3.87,angle),4.43,gold);
  for (const [i,path] of junctionWalks.entries()) {
    // Only paint the stripes over the road. The walk surface across
    // each carriageway and refuge stays continuous at shoe height.
    ribbon(i<joins.crossings.length?null:deck,path,-1.11,1.11,.42,paving,true);
  }
  const signal=(u,v,a)=>{
    post(u,v,.085,4.34,2.95,metal);
    box(u,v,.27,.44,6.36,.86,metal,a);
    for(const [c,y] of [[0x508967,6.47],[0xbb725d,6.9]]) {
      box(u+.14*Math.cos(a),v+.14*Math.sin(a),.03,.22,y,.21,c,a);
    }
  };
  for(const [u,v] of [[-227,-32.14],[-217,-32.5],[-206,-32.76],[-225.21,31.94],
                       [-214.37,32.08],[-203.79,32.44],[257.51,-20.96],[267.19,-20.29],[276.83,-19.7]]) {
    signal(u,v,u===-206 || u===-203.79 || u===276.83 ? Math.PI : 0);
  }
}

function fixtures({deck,rectangle,oval}) {
  const face=(r,y,tint)=>deck.face(r.map(at),y,tint);
  const panel=(p,q,lo,hi,c)=>deck.panel(at(p),at(q),lo,hi,c);
  const slab=(r,y,h,c,top=c)=>{
    deck.sides(r.map(at),y,y+h,c);
    face(r,y+h,top);
  };
  const box=(x,z,l,w,y,h,c,a=0)=>slab(rectangle(x,z,l,w,a),y,h,c);
  const post=(x,z,r,y,h,c)=>slab(oval(x,z,r,r,0,10),y,h,c);
  const line=([x,z],[e,s],w,y,c)=>face(rectangle((x+e)/2,(z+s)/2,
    Math.hypot(e-x,s-z),w,Math.atan2(s-z,e-x)),y,c);
  return {deck,face,panel,rectangle,oval,slab,box,post,line};
}

function lanes({deck,face,line,rectangle}) {
  for(const [list,y,c] of [[roads.asphalt,4.34,asphalt],[roads.pavement,4.385,paving],
                          [roads.kerb,4.405,cream]]) {
    for(const [r,holes] of list) deck.face(r.map(at),y,c,holes.map(h=>h.map(at)));
  }
  for (const [p,q] of roads.markings) line(p,q,.14,4.371,paint);
  for(const [dir,start,end,z] of [[-1,-29,32,-27.2],[1,-34,32,27.72]]) {
    line([start,z-dir*.15],[end,z-dir*.15],.14,4.38,gold);
    for(let i=start;i<end-1.6;i+=3.25) {
      line([i,z-dir*2.87],[i+1.6,z-dir*2.87],.15,4.38,paint);
    }
    // Twin tapered merge arrows on each bay. Both sides follow
    // Hong Kong left-hand traffic.
    for(let i=start+13;i<end-6;i+=25) {
      const p=(u,v)=>[i-u*dir,z-dir*(1.52+v)];
      face([p(-1.85,-.11),p(.37,-.11),p(.37,-.48),p(1.65,0),p(.37,.48),
        p(.37,.11),p(-1.85,.11)],4.38,paint);
    }
  }
  for(const z of [40.98,47.5,57.05,63.6,71.55,78.36]) {
    for(let x=-36;x<37;x+=3) face(rectangle(x,z,1.53,.13,0),4.39,paint);
  }
  // Retain a clear pedestrian strip across each throat.
  for(const x of [-47.62,45.6]) for(let i=-3;i<=3;i++) {
    face(rectangle(x+i*.83,30.83,.28,2.62,0),4.41,gold);
  }
}

function stop({deck,slab,box,post,oval,rectangle},x,z,dir,width) {
  // Slim green barrel roof on a pair of cantilevered columns, with
  // translucent oval lights and a separate bench clear of the aisle.
  const roof=4.38+3.01;
  const p=(u,v)=>[x+u,z+dir*v,-.19*v*v];
  for(let i=0;i<6;i++) {
    const a=i*.34-1.02,b=a+.34;
    const r=[p(-width/2,a),p(width/2,a),p(width/2,b),p(-width/2,b)];
    slab(r,roof-.12,.12,metal,0x54857f);
  }
  for(const d of [-1,1]) {
    const u=x+d*width*.32;
    post(u,z+dir*.57,.101,4.36,2.9,metal);
    box(u,z,.13,1.68,roof-.32,.105,metal);
    slab(oval(x+d*width*.25,z,.88,.43,0,16),roof,.025,metal,0x7fa69c);
    box(u,z+dir*.34,.1,.44,4.35,.5,metal);
  }
  box(x,z+dir*.34,width*.73,.39,4.85,.115,0x8a6956);
}

// Form an undercroft within the existing podium. The apertures are
// cut only from the street level. The pedestrian gallery stays in place.
export function cityOpening(a,b) {
  const [x,z]=local(a),[u,v]=local(b);
  if(Math.max(z,v)>33.6 || Math.min(x,u)>-61 || Math.max(x,u)<58) return;
  return [-61,58].map(e=>at([e,z+(e-x)*(v-z)/(u-x)])).sort((p,q)=>
    Math.hypot(p[0]-a[0],p[1]-a[1])-Math.hypot(q[0]-a[0],q[1]-a[1]));
}

function interchange({deck,panel,box,post,face,rectangle}) {
  const edge=[[-61,33.23],[-61,84],[58,84],[58,33.02]];
  for(let i=1;i<edge.length;i++) {
    panel(edge[i-1],edge[i],4,9.96,0x808888);
    panel(edge[i-1],edge[i],5.17,5.56,0x394e5c);
  }
  face(edge,9.96,0x4a5255);
  // Round columns and ceiling beams between drive aisles.
  for(let u=-36;u<=36;u+=12) {
    for(const z of [36.5,49.85,65.13,81.64]) {
      post(u,z,.7,4.23,5.52,grey);
      post(u,z,.72,4.35,.97,blue);
    }
    box(u,58.6,.9,50.8,9.25,.72,0x777671);
    for(const z of [44,60,74]) box(u+2.3,z,.35,6,9.04,.2,paint);
  }
  for(const z of [38.8,55.86,70.32]) {
    box(0,z,84,.46,9.17,.62,0xc7ae75);
    for(let x=-34;x<=34;x+=4) {
      post(x,z,.06,4.35,1.12,metal);
      if(x<34 && Math.abs(x)%12!==2) box(x+2,z,4,.1,5.36,.1,metal);
    }
  }
  // Broad structural piers on the public frontage. Stop short of
  // the two vehicle portals.
  for(let x=-36;x<=36;x+=6) {
    post(x,33.9,.84,4.36,5.57,grey);
    post(x,33.9,.91,4.34,.64,blue);
  }
}

// Palm trunks, a pedestrian barrier and the rust-coloured service bays
// facing Sai Sha Road. Keep the spans at both unpaid crossings open.
function stationEdge({deck,box,post,panel,oval,face},side) {
  const atSide=(u,v)=>[u,side*v];
  for(let i=-9;i<=9;i++) {
    const x=i*10;
    if(Math.abs(x+69)<7 || Math.abs(x-64)<7 || Math.abs(x+5)<10) continue;
    box(...atSide(x,10.6),1.06,1.52,4.02,14.6,grey);
    box(...atSide(x,10.6),1.32,1.75,4.27,.79,0x888581);
    const clear=side===1 || Math.abs(x)<35;
    if(clear) {
      box(...atSide(x,10.24),9.85,.3,4.1,6.03,brick);
      box(...atSide(x,10.88),8.89,2.1,10,5.23,0x90503f);
      box(...atSide(x,11.96),8.85,.14,10.02,5,0xd9d8cc);
      box(...atSide(x,12.04),8.89,.05,12.41,.039,metal);
      for(const d of [-1,1]) box(...atSide(x+d*2.17,12.04),.044,.08,10.03,4.99,grey);
    } else {
      const e=x+2.5, z=side*(x>75?11.6:12.36);
      post(e,z,.19,4.22,4.68,0x826855);
      for(let k=0;k<9;k++) {
        const a=k*2.4,c=Math.cos(a),s=Math.sin(a);
        const leaf=(t,d,h)=>[e+t*c-d*s,z+t*s+d*c,h];
        const tint=k%2?olive:0x397549;
        face([leaf(0,0,8.82),leaf(1.22,-.28,9.5),leaf(1.22,.28,9.5)],0,tint);
        face([leaf(1.22,-.28,9.5),leaf(2.3,0,8.19),leaf(1.22,.28,9.5)],0,tint);
      }
    }
  }
  const rail=x=>atSide(x,side===1?13.3:Math.min(13.3,14.29-.034*(x-21.4)));
  for(let i=-97;i<94;i+=3) {
    const p=rail(i);
    post(...p,.063,4.24,1.3,metal);
    for(const h of [4.93,5.39]) panel(p,rail(i+3),h,h+.08,metal);
  }
  // Pale green fascia and the rolled edge of the station canopy.
  box(...atSide(0,11.07),215,.25,27.56,1.53,mint);
  box(...atSide(0,11.19),215,.18,29.09,.13,cream);
  for(let j=0;j<6;j++) {
    const edge=(x,t)=>at([x,side*(10.17+.94*Math.sin(t*Math.PI/12)),27.6-.94*Math.cos(t*Math.PI/12)]);
    deck.panel(edge(-107,j),edge(107,j),0,.09,metal);
    deck.face([edge(-107,j),edge(107,j),edge(107,j+1),edge(-107,j+1)],0,grey);
  }
}

export function stationStreet(api) {
  const parts=fixtures(api);
  lanes(parts);
  junctions(parts,api.ribbon);
  interchange(parts);
  for(const x of [-18.3,-1.7,18.5]) stop(parts,x,-28.31,-1,8.6);
  for(const x of [-30,-13,2,15,29.35]) stop(parts,x,28.91,1,7.34);
  for(const side of [-1,1]) stationEdge(parts,side);
  for(const r of terminalWalks) api.ribbon(null,r,-1,1,.42,paving,true);
}
