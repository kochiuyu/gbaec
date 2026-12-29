// Metres parallel and perpendicular to Sai Sha Road, with the origin at
// Ma On Shan Station. All rings pass through the same HK1980 transform.
const angle=-.301, c=Math.cos(angle), s=Math.sin(angle);
export const at=([u,v,h=0])=>[2792+c*u-s*v,1151+s*u+c*v,h];
export const local=([e,z])=>[c*(e-2792)+s*(z-1151),c*(z-1151)-s*(e-2792)];

const limestone=0xe6d9bd, ivory=0xf2eee0, bronze=0x826653, slate=0x40596a;
const planter=0x9f8063, leaves=0x557852, turf=0x759454;
const line=0xf8f5d9, coping=0xede5d2, deep=0x237d98, pool=0x43b5c8;

// Each terrace has its own datum. Short vertical returns keep pools,
// walks and raised planting connected to the podium in low views.
function terrace({deck,rectangle,oval,offset,trees},h) {
  const rect=(x,z,w,d,yaw=0)=>rectangle(x,z,w,d,yaw);
  const ellipse=(x,z,w,d,yaw=0,n=24)=>oval(x,z,w,d,yaw,n);
  function cap(r,y,tint,base=0,edge=tint) {
    const ring=r.map(at);
    if(y>base) deck.sides(ring,h+base,h+y,edge);
    deck.face(ring,h+y,tint);
  }
  const block=(x,z,w,d,top,tint,base=0,yaw=0,edge=tint)=>cap(rect(x,z,w,d,yaw),top,tint,base,edge);
  function band(r,w,y,tint,closed=false) {
    const p=closed?[r.at(-1),...r,r[0],r[1]]:r;
    const sides=[offset(p,-w/2),offset(p,w/2)];
    const [a,b]=sides.map(l=>(closed?l.slice(1,-1):l).map(at));
    for(let k=1;k<a.length;k++) deck.face([a[k-1],a[k],b[k],b[k-1]],h+y,tint);
  }
  const walk=(r,w=2.2)=>band(r,w,.17,limestone);
  const bed=(x,z,a,b,rotation=0)=>cap(ellipse(x,z,a,b,rotation,14),.76,turf,0,planter);
  function grove(centres) {
    for(const [x,z,r=2.2] of centres) {
      const [e,f]=at([x,z]);
      block(x,z,.29,.29,2.4,bronze);
      trees.push([e,f,h-4+1.35,r,Math.floor(x+z)%2?0x406947:0x628549]);
    }
  }
  function pavilion(x,z,w,d,a=0) {
    const p=(u,v,l=0)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a),l];
    for(const i of [-1,1]) for(const j of [-1,1]) {
      const [u,v]=p(i*(w/2-.6),j*(d/2-.6));
      block(u,v,.33,.33,3.1,ivory,0,a);
    }
    block(x,z,w,d,3.19,limestone,2.96,a,bronze);
    const ring=rect(x,z,w,d,a);
    for(let i=0;i<4;i++) deck.slope(at(ring[i]),at(ring[(i+1)%4]),at(p(0,0)),h+3.19,h+4.6,i%2?0xb5b6a6:0xd6cfb8);
  }
  // The water edge follows the visible lobes of the pool. A second
  // inset gives a band of shallow water without a transparent plane.
  function water(x,z,outline) {
    const rim=k=>outline.map(([u,v])=>[x+(u-x)*k,z+(v-z)*k]);
    cap(rim(1.14),.26,limestone,.07);
    cap(rim(1.055),.32,coping,.24);
    cap(rim(1),.346,0x80d4d3,.31);
    cap(rim(.937),.363,pool,.34);
    band(rim(.984),.105,.385,deep,true);
  }
  return {rect,ellipse,cap,block,band,bed,grove,pavilion,walk,water};
}

// The two rectangles placed side by side at the west end measure about
// 6 by 13 m each. Model badminton markings there and tennis to the east.
// The long sides of both courts are perpendicular to the viaduct.
function courts({block,band},x,z,tennis) {
  const [length,width,singles,service,spacing,apron,depth,net]=tennis
    ? [23.77,10.97,8.23,6.4,16.25,34.4,35.4,1]
    : [13.4,6.1,5.18,1.98,10.6,21,18.7,1.55];
  block(x,z,apron,depth,.22,tennis?0xac6652:0x966358);
  const a=length/2,b=width/2;
  for(const u of [x-spacing/2,x+spacing/2]) {
    block(u,z,width+2.4,length+4,.26,0x367264,.21);
    block(u,z,width,length,.29,0x478c79,.245);
    for(const side of [-1,1]) {
      for(const w of [singles/2,b]) block(u+w*side,z,.095,length+.085,.32,line,.288);
      block(u,z+side*a,width+.07,.095,.32,line,.288);
      block(u,z+side*service,tennis?singles:width,.09,.32,line,.288);
      if (!tennis) {
        block(u,z+side*(a-.76),width,.08,.32,line,.288);
        block(u,z+side*(a+service)/2,.08,a-service,.32,line,.288);
      }
      block(u+(b+.47)*side,z,.12,.12,net+.42,slate,.22);
    }
    if(tennis) block(u,z,.1,2*service,.32,line,.288);
    block(u,z,width+.93,.07,net+.24,0x425753,.32);
    block(u,z,width+.93,.11,net+.3,line,net+.24);
  }
  const dx=apron/2-.08,dz=depth/2-.08;
  for(const side of [-1,1]) {
    for(const p of [[[x-dx,z+dz*side],[x+dx,z+dz*side]],[[x+dx*side,z-dz],[x+dx*side,z+dz]]]) {
      const count=tennis?8:5;
      for(let i=0;i<=count;i++) {
        const [u,v]=p[0].map((a,j)=>a+(p[1][j]-a)*i/count);
        block(u,v,.097,.097,3.45,0x476561,.22);
      }
      for(const y of [.68,1.5,2.3,3.42]) band(p,.091,y,0x3c6059);
    }
  }
}

function sunshine(site,h) {
  const t=terrace(site,h);
  const {block,ellipse,cap,bed,grove,pavilion,walk,water}=t;
  courts(t,-124.6,46.7,false);
  courts(t,115.3,59.5,true);
  block(-32,51,64,31,.11,0xbda583);
  water(-31,50,[[-54,49],[-52,45],[-49,43],[-44,44],[-38,42],[-35,40],[-23,40],
    [-19,42],[-15,42],[-11,45],[-9,50],[-11,54],[-17,56],[-24,56],[-29,59],
    [-37,58],[-42,55],[-49,55],[-53,53]]);
  water(4.5,50,[[1.8,45.8],[4.4,44.8],[7.1,46.2],[8,49.9],[6.77,53.6],
    [4.3,55.2],[1.9,54.4],[3.1,51.5],[3.1,48.7]]);
  for(const [x,z,a,b] of [[-75,62,9,3],[-152,83,5,4],[-66,68,5,3],[-12,88,5,2],
     [31,65,10,2],[49,81,6,3],[74,72,7,2.5],[94,56,2,5]]) bed(x,z,a,b);
  grove([[-151,82],[-142,67],[-116,75],[-96,67],[-85,64],[-72,63],[-61,75],
    [-54,44],[-55,51],[-54,56],[-7,58],[15,42],[48,80],[69,72],[73,73],
    [56,84],[94,57],[94,65],[115,83],[126,83],[-136,106]]);
  // Small shelters along the garden walk behind the atrium.
  for(let j=0;j<3;j++) {
    const x=-45+37*j;
    block(x,94,3.7,3.7,.26,0x9e7259);
    pavilion(x,94,3.6,3.6,.68);
  }
  walk([[-190,63],[-174,52],[-155,53],[-148,70],[-126,62],[-113,57],[-109,61],[-120,82],[-69,82],[-57,72],[-57,62],[-43,62]]);
  walk([[-3,53],[14,54],[24,48],[42,47],[43,61],[83,62],[96,78],[127,80]]);
  // Long glazed arcade, with an inset on its station-facing side.
  block(-7,77,81,16,2.54,slate,0,0,0x75868a);
  for(let i=-4;i<=4;i++) block(-7,77+i*1.91,81,.12,2.63,0x99b1ad,2.53);
  for(let i=-10;i<=10;i++) block(-7+i*4,77,.12,16,2.67,0xb7c4bb,2.53);
  walk([[-52,88],[-40,103],[-20,94],[-3,99],[15,91],[36,101],[40,86]],3.6);
  for(const [x,z,w,d,a] of [[-186,60,6,4,0],[-166,66,9,4,-.51],[-132,84,13,3,0],[-143,51,4,9,0],[-123,72,11,4,-.14],
    [-90,71,19,8,-.2],[-69,49,6,9,0],[-31,65,19,2,0],[26,43,11,5,0],
    [66,78,22,4,.12],[95,47,2.4,9,0],[5,105,23,3,0],[-20,89,15,2.3,0]]) bed(x,z,w,d,a);
  for(const [x,z] of [[-180,51],[53,67],[82,66],[-40,94],[21,96]]) {
    cap(ellipse(x,z,4.3,4.3),.31,0xcf9e79);
    cap(ellipse(x,z,3.5,3.5),.34,limestone);
    cap(ellipse(x,z,1.5,1.5),.75,leaves,0,planter);
  }
  pavilion(-157,47,7,7,.32);
  pavilion(24,57,7.2,6.2);
  grove([[-191,61],[-182,60],[-170,68],[-164,65],[-153,72],[-142,51],[-143,47],[-119,71],[-124,72],[-128,72],[-112,81],[-102,69],
    [-90,71,3.6],[-82,73],[-70,45],[-68,52],[-57,63],[-22,65],[13,59],[24,43],
    [36,45],[53,67],[82,66],[95,46],[60,78],[68,77],[76,78],[-44,106],[-6,93],[9,103],[30,104],
    ...Array.from({length:10},(_,i)=>[-54+i*5.7,36,1.6])]);
}

function bayshore(site,h) {
  const {cap,block,rect,ellipse,band,walk,water,bed,grove,pavilion}=terrace(site,h);
  // Curved glazing over the shopping arcade. The central ridge and
  // cross ribs continue down each of the two half-round bays.
  const x=-5,z=-51;
  cap(ellipse(x,z,23,12,0,48),2.21,0x456270,0,0x58757b);
  for(let i=-4;i<=4;i++) {
    const span=2*Math.sqrt(1-(i/5)**2);
    block(x+4.56*i,z,.22,11.8*span,2.32,ivory,2.19);
    block(x,z+2.38*i,22.8*span,.22,2.35,ivory,2.19);
  }
  for(const i of [-1,1]) block(x+i*11.55,z,.72,20.15,2.6,limestone,2.12);
  block(-5,-66,23.5,6.4,2.25,0x9a8a7c,0,0,ivory);
  band(ellipse(x,z,23.2,12.2,0,48),.46,2.28,ivory,true);
  // Freeform lagoon and separate small basins. The north edge of the
  // podium recedes in the middle. Keep the coping inside this arc.
  water(-5,-96,[[-18,-94],[-16,-97],[-11,-98],[-8,-101],[-4,-101],[0,-98],
    [2,-102],[6,-105],[11,-104],[14,-100],[13,-95],[10,-91],[9,-87],[6,-86],
    [2,-89],[-4,-91],[-10,-89],[-17,-90]]);
  for(const [a,b,w,d] of [[-28,-101,3.8,3.2],[-12,-106,4,2.4],[-29,-91,2.9,2.8]]) water(a,b,ellipse(a,b,w,d));
  // White open pergola over the curved edge above On Chun Street.
  const arc=Array.from({length:23},(_,i)=>[-32+i*2.38,-104.6-5*Math.sin(i*Math.PI/22)]);
  for(const edge of [-1.35,1.35]) {
    const beam=site.offset(arc,edge);
    band(beam,.32,3.42,ivory);
    for(let i=0;i<beam.length;i+=2) block(...beam[i],.21,.21,3.44,ivory);
    for(let i=1;i<beam.length;i++) site.deck.panel(at(beam[i-1]),at(beam[i]),h+3.12,h+3.42,ivory);
  }
  arc.forEach(([u,v],i)=>{
    const [a,b]=arc[Math.min(i+1,arc.length-1)], [l,r]=arc[Math.max(i-1,0)];
    block(u,v,.35,3.76,3.64,ivory,3.38,Math.atan2(b-r,a-l));
  });
  for (const [x,z,a,b] of [[-59,-112,18,2],[-67,-77,10,2.7],[53,-110,17,1.9],
    [-30,-84,4,3],[24,-76,7,2],[44,-80,10,2.5]]) bed(x,z,a,b);
  grove([[-72,-109],[-63,-111],[-52,-111],[-70,-78],[-64,-78],[-34,-86],
    [-33,-92],[-26,-84],[-12,-82,3.4],[4,-83,2.9],[41,-81],[46,-79],[48,-109],[55,-109],[62,-108]]);
  walk([[-103,-71],[-91,-50],[-36,-47],[-36,-69],[-14,-71],[21,-69],[24,-48],[84,-44],[95,-57]],3.1);
  walk([[-99,-40],[-86,-46],[-68,-44],[-36,-45],[-30,-57],[-27,-74],[-22,-89]]);
  walk([[24,-45],[26,-66],[30,-79],[28,-96],[21,-105],[14,-108]]);
  for(const [a,b,w,d] of [[-60,-104,14,10],[-58,-82,13,4],[-86,-41,9,4],
    [-44,-43,7,3],[-29,-64,3.5,7],[-19,-80,14,4],[2,-79,9,3],[56,-82,9,5],
    [40,-103,8,5],[88,-40,6,4],[32,-45,7,3]]) bed(a,b,w,d);
  for(const [a,b] of [[-87,-44],[81,-41],[-58,-99]]) {
    cap(ellipse(a,b,6.4,6.4),.38,limestone,.08);
    cap(ellipse(a,b,3.7,3.7),.57,planter,.35);
    cap(ellipse(a,b,2.98,2.98),.67,turf,.49);
  }
  pavilion(22,-85,9.5,9.5,.04);
  pavilion(37,-99,7,7,.68);
  pavilion(56,-102,9,7,-.11);
  for(const i of [-1,1]) {
    pavilion(-5+29*i,-68,5.8,5.8,.2*i);
    pavilion(-5+29*i,-44,6.9,6,.28*i);
  }
  // Terraces alongside the two covered approaches to the central span.
  for(const [a,b,w,d] of [[-62,-92,20,3],[-23,-75,27,2.7],[46,-87,15,2.1]]) {
    cap(rect(a,b,w,d),.92,leaves,0,planter);
  }
  grove([[-87,-44],[-99,-38,2.8],[-78,-39],[-55,-45],[-42,-44],[-63,-91],
    [-71,-100],[-46,-103,3.6],[-70,-84,2.9],[-40,-86],[-26,-78,3.2],[-17,-81],
    [-4,-78],[7,-81,2.7],[16,-75],[30,-86],[42,-91],[54,-82,2.9],[64,-91],[60,-103],
    [39,-46],[27,-57],[80,-40],[89,-38],[66,-41],[-39,-108],[45,-106]]);
}

function centrePool(site,h) {
  const {ellipse,cap,block,water,bed,grove,walk}=terrace(site,h);
  cap(ellipse(208,-49,27,13),.19,limestone);
  water(212,-49,site.rectangle(212,-49,25,14,0));
  water(193,-47,ellipse(193,-47,4.1,4.7));
  for(const x of [198,226]) for(const z of [-47,-52]) block(x,z,1.1,1.1,.65,ivory);
  block(209,-33,44,5,1.4,0x597777,0,0,ivory);
  walk([[105,-59],[163,-59],[176,-69],[193,-66],[202,-61],[230,-61],[238,-55],[238,-36]]);
  for(const [x,z,w,d] of [[163,-60,9,2],[181,-76,7,5],[214,-75,13,4],[237,-66,4,8],[183,-45,2,7]]) bed(x,z,w,d);
  grove([[110,-61],[125,-60],[143,-59],[159,-61],[168,-70],[179,-74],[188,-75],
    [214,-73],[221,-71],[232,-74],[237,-60],[177,-38],[182,-48],[241,-44]]);
}

function toloPlace(site,h) {
  const {walk,bed,grove,cap,ellipse}=terrace(site,h);
  walk([[-196,-64],[-189,-69],[-167,-83],[-156,-82],[-148,-77]]);
  walk([[-164,-79],[-155,-62],[-157,-42],[-144,-39],[-128,-46],[-118,-49]],2.8);
  bed(-175,-61,8,4);
  bed(-164,-66,6,8,.6);
  bed(-141,-50,8,3);
  for (const [x,z] of [[-190,-69],[-157,-82],[-134,-49]]) {
    cap(ellipse(x,z,3.2,3.2),.22,0xb78c71);
    cap(ellipse(x,z,1.5,1.5),.32,ivory);
  }
  grove([[-193,-85],[-185,-75],[-178,-61],[-168,-63],[-161,-69],[-153,-55],
    [-146,-50],[-130,-35],[-118,-39],[-115,-57],[-191,-58],[-159,-76]]);
}

export function addCentreGardens(site,blocks) {
  for (const [id,draw] of [[22,sunshine],[194,bayshore],[215,centrePool],[220,toloPlace]]) {
    draw(site,4+blocks[id][0]);
  }
}

// Separate apartment and shopping façades. Keep the existing cuts at
// concourse level. Only the wall above each podium uses the tower grid.
const finishes={
  'Bayshore Towers':    [194,0xeff5f5,0x668895,0x244757,0xb9d2d7],
  'Sunshine City':      [22,0xe5b087,0xa36852,0x382e32,0xdba578],
  'Ma On Shan Centre':  [215,0xdfd3be,0x817766,0x4f4c48,0xd7d1c3],
  'The Tolo Place':     [220,0xc59687,0x714a44,0x473d41,0xb0847b],
};

// One repeated tile contains twelve flats. Bands at the sides mark
// returns and service recesses. Very short wall returns stay solid.
export function apartmentMap(makeMap,[,wall,pier,glass,trim]) {
  const map=makeMap(), canvas=map.image;
  canvas.width=384;
  canvas.height=448;
  const ctx=canvas.getContext('2d');
  function fill(x,y,w,h,tint) {
    ctx.fillStyle='#'+tint.toString(16).padStart(6,'0');
    ctx.fillRect(x,y,w,h);
  }
  fill(0,0,384,448,wall);
  for(let i=0;i<12;i++) {
    ctx.save();
    ctx.translate((i%3)*128,Math.floor(i/3)*112);
    fill(0,0,9,112,pier);
    fill(10,0,3,112,trim);
    fill(14,9,110,69,pier);
    fill(17,12,104,62,0xe7e6dc);
    fill(20,15,98,56,glass);
    for(let j=0;j<3;j++) {
      const k=(i*7+j*5)%9, x=20+j*34;
      if(k<3) fill(x,19,30,51,[0x496371,0x596b76,0x727e80][k]);
      if(k===5 || k===6) fill(x,18,k===5?14:25,50,k===5?0xb2a899:0x99a69e);
      fill(x,16,30,8,0x202c35);
      if(j>0)fill(x-4,15,4,56,0xd0d0c5);
    }
    fill(20,33,98,3,0xbec2bf);
    fill(14,78,110,5,trim);
    fill(14,83,110,4,pier);
    if(i%4!==3) {
      const u=i%3===1?86:22;
      fill(u,87,31,21,pier);
      fill(u+1,84,28,20,0xd9d9d2);
      for(let j=0;j<4;j++) fill(u+5,87+j*4,20,2,0x667078);
    }
    ctx.restore();
  }
  map.needsUpdate=true;
  return map;
}

// The lift houses have a broad rectangular base, a raised central
// enclosure and low screened returns. Local offsets keep the outer
// coping inside the narrow re-entrant wings of the survey rings.
const returns={
  11:[0,-1,8,11],12:[.5,.5,6,8],24:[-.5,-.5,8,6],
  36:[-.5,-1,9,11],32:[0,-.5,9,11],39:[0,1,8,11],
  7:[-.5,1.5,6,10],'town-272':[0,1.5,6,11],
};
export function towerRoof(deck,rectangle,id,name,e,z,y,ring) {
  const [,wall,pier,,trim]=finishes[name];
  const [u,v,w,d]=returns[id]??[0,0,9,11];
  const yaw=angle+([11,23].includes(id)?Math.PI/2:0);
  const co=Math.cos(yaw),si=Math.sin(yaw);
  const slab=(x,s,a,b,lo,h,tint,cap=tint)=>{
    const r=rectangle(e+(u+x)*co-(v+s)*si,z+(u+x)*si+(v+s)*co,a,b,yaw);
    if(h>lo) deck.sides(r,y+lo,y+h,tint);
    deck.face(r,y+h,cap);
  };
  // Follow each short edge as well as the long arms of the floor plate.
  deck.sides(ring,y,y+.48,trim);
  deck.sides(ring,y+.48,y+.76,wall);
  slab(0,0,w,d,0,.32,pier);
  slab(0,0,w-.36,d-.36,.32,2.4,wall);
  slab(0,0,w,d,2.4,2.69,trim,0x96958d);
  slab(0,0,w*.58,d*.73,2.69,3.71,pier);
  slab(0,0,w*.62,d*.77,3.71,4,wall,0xd6d3c9);
  for(const side of [-1,1]) {
    // Louvered side screens and ventilation grilles on the flanking ledges.
    slab(side*(w/2-.13),0,.12,d*.65,.69,2.17,slate);
    for(const offset of [-1,0,1]) {
      slab(side*(w/2-.085),0,.16,d*.66,1.4+offset*.39,1.5+offset*.39,trim);
    }
    slab(side*w*.41,0,w*.12,d*.57,2.69,2.93,ivory,slate);
    for(const offset of [-1,0,1]) {
      slab(side*w*.41,offset*d*.163,w*.12,.13,2.95,2.95,ivory);
    }
    slab(0,side*d*.46,w*.76,.17,2.69,3.13,wall);
  }
}

export function centreTowers(town,deck,blocks,batch,makeMap) {
  const facades=new Map();
  function tower(name,ring,top,floors) {
    const finish=finishes[name];
    if(!finish)return;
    const [block,wall,pier,,trim]=finish;
    const base=4+blocks[block][0];
    if (!facades.has(name)) facades.set(name,batch(town,'apartments-'+block,apartmentMap(makeMap,finish)));
    const windows=facades.get(name);
    for(let i=0;i<ring.length;i++) {
      const a=ring[i], b=ring[(i+1)%ring.length], len=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if (len<2.65) {
        deck.panel(a,b,base,top,len<1.3?pier:wall);
        continue;
      }
      const point=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      const pad=Math.min(.15,.4/len);
      const u=point(pad),v=point(1-pad);
      deck.panel(a,u,base,top,wall);
      deck.panel(v,b,base,top,pier);
      const n=Math.max(1,Math.round((len-.8)/3.15));
      const skirt=name==='Bayshore Towers'?1.3:.6;
      const start=base+skirt;
      deck.panel(u,v,base,start,pier);
      windows.panel(u,v,start,top,0xffffff,n/3,floors/4);
    }
    // The small stepped edge courses follow the surveyed roof returns.
    deck.sides(ring,top,top+.29,trim);
    deck.sides(ring,top+.29,top+1.98,wall);
    deck.sides(ring,top+1.98,top+2.28,pier);
    deck.sides(ring,top+2.28,top+2.6,wall);
    return base;
  }
  return {tower,finish(){for (const m of facades.values()) m.finish();}};
}

// Floor ribbons follow the actual podium perimeter, including the
// rounded west end at MOSTown. Split the glass at structural piers.
// The route builder supplies the clipped gallery walls independently.
export function centreShopfront(deck,id,ring,top,low,high,cityOpening) {
  const plaza=id===194, city=id===22;
  const frame=plaza ? 0xf5f6f2 : city ? 0xcebdab : 0xd4c2af;
  const dark=plaza ? 0x283c4a : city ? 0x2c3337 : 0x55565b;
  function glazing(a,b,start,end,level) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(length<2) return deck.panel(a,b,start,end,frame);
    const n=Math.ceil(length/(plaza ? 4.4 : 3.25));
    const at=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];
    for (let j=0;j<n;j++) {
      const pillar=j%5===0 ? .19 : .037;
      const edge=at(j+pillar), far=at(j+1);
      const tint=(j+level)%4===1 ? 0x3e5660 : dark;
      deck.panel(at(j),edge,start,end,pillar>.1 ? frame : 0x81949d);
      deck.panel(edge,far,start,end-.42,tint);
      deck.panel(edge,far,end-.42,end,0x23303b);
    }
  }
  for(let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    const opening=city && cityOpening(a,b);
    for(const [p,q] of opening ? [[a,opening[0]],[opening[1],b]] : [[a,b]]) {
      deck.panel(p,q,4,4.8,0x817e75);
      glazing(p,q,4.8,low-.86,0);
      deck.panel(p,q,low-.86,low,frame);
    }
    if(opening) deck.panel(...opening,9.93,low,frame);
    deck.panel(a,b,high,high+1.4,frame);
    if(plaza) {
      deck.panel(a,b,high+1.4,high+3.05,0xcfd2cf);
      deck.panel(a,b,high+3.05,high+3.7,0x746573);
      glazing(a,b,high+3.7,top-2.5,1);
      deck.panel(a,b,top-2.5,top,ivory);
    } else {
      glazing(a,b,high+1.4,top-1.1,2);
      deck.panel(a,b,top-1.1,top-.39,frame);
      deck.panel(a,b,top-.39,top,city ? 0xba803c : 0x8b8379);
    }
  }
  // Light parapet with a dark reveal. It sits above the gallery cuts.
  const roof=top+1.2;
  deck.sides(ring,roof,roof+.48,frame);
  deck.sides(ring,roof+.48,roof+.92,slate);
  deck.sides(ring,roof+.92,roof+1.01,ivory);
}
