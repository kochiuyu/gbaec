// Ma On Shan Park, west of the station. Paving and walk boundaries use
// the same OSM path network, including the small loops within the maze.
import garden from './data/ma-on-shan-park.json' with {type:'json'};

const clay=0xb87b60, cream=0xece6d8, granite=0xb5aea5, green=0x497135;
const iron=0x364a4b, sky=0x428cbb, blue=0x205c93, gold=0xdbae3d, red=0xc83e43;
export const parkPaths=Object.values(garden.paths);
export const mazePaths=Object.values(garden.maze);
export const gardenSteps=garden.stairs;
const center=[2751.6,874.1];

export function gardenClear(e,s,nearLine) {
  if(e<2612 || e>2890 || s<770 || s>1010) return true;
  if(parkPaths.some(r=>nearLine(e,s,r,6.25))) return false;
  for(const [x,z,r] of [[2699,851,13],[2689,895,10],[2682,937,10],
    [2696,923,9],[2827,856,14],[2661,874,9],[2645,841,12],[2763,1000,15]]) {
    if(Math.hypot(x-e,z-s)<r) return false;
  }
  return true;
}

function kit({deck,rectangle,oval}) {
  function slab(r,low,high,color,cap=color) {
    deck.sides(r,low,high,color);
    deck.face(r,high,cap);
  }
  const box=(x,z,w,d,y,h,c,a=0)=>slab(rectangle(x,z,w,d,a),y,y+h,c);
  const post=(x,z,r,y,h,c,n=8)=>slab(oval(x,z,r,r,0,n),y,y+h,c);
  function peak(r,p,y,h,c) {
    r.forEach((a,i)=>deck.slope(a,r[(i+1)%r.length],p,y,y+h,c));
  }
  function bench(x,z,yaw) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    box(x,z,2.24,.57,4.8,.13,0x956444,yaw);
    box(x-.25*s,z+.25*c,2.24,.11,4.92,.43,0x936042,yaw);
    for(const d of [-.83,.83]) box(x+d*c,z+d*s,.14,.5,4.26,.54,iron,yaw);
  }
  return {deck,rectangle,oval,slab,box,post,peak,bench};
}

function maze({deck,post,oval,peak},ribbon,walks) {
  // Cream planter walls follow the negative space between paths.
  for(const [data,low,high,wall,cap] of [
    [garden.base,4.31,4.92,cream,granite],
    [garden.walls,4.915,5.92,cream,cream],
    [garden.plant,5.91,6.13,0x436333,green],
  ]) {
    for(const [outer,holes] of data) {
      deck.face(outer,high,cap,holes);
      for(const ring of [outer,...holes]) deck.sides(ring,low,high,wall);
    }
  }
  for(const line of mazePaths) ribbon(null,line,-.7,.7,.92,granite,true);
  // Smooth the foot level over each set of three risers, but retain
  // separate treads, nosings and sides in the visible mesh.
  for(const [i,[[x,z],[u,v]]] of gardenSteps.entries()) {
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    const pt=(t,d,h)=>[x+dx*t-d*dz/len,z+dz*t+d*dx/len,h];
    walks.push([pt(0,-.75,4.44),pt(0,.75,4.44),pt(1,.75,4.92),pt(1,-.75,4.92)]);
    const corners=(a,b,ha,hb)=>[pt(a,-1,ha),pt(a,1,ha),pt(b,1,hb),pt(b,-1,hb)];
    deck.face(corners(0,.22,0,0),4.45,clay);
    if(i===3) {
      deck.face(corners(.22,1,4.45,4.925),0,granite);
    } else {
      for(let k=0;k<3;k++) {
        const h=4.6+.16*k,a=.22+.26*k,r=corners(a,a+.26,0,0);
        deck.face(r,h,granite);
        deck.sides(r,4.33,h,cream);
        deck.face(corners(a,a+.045,0,0),h+.01,cream);
      }
    }
    for(const dir of [-1,1]) deck.panel(pt(0,dir,4.44),pt(1,dir,4.92),0,.25,cream);
  }
  // Circular feature at the heart of the maze.
  post(...center,1.16,5.9,.3,cream,24);
  post(...center,.99,6.2,.03,0x4b9aa4,24);
  post(...center,.35,6.2,.28,ivoryStone);
  // Topiary at the aisle ends, set back from the walking line.
  for(const [outer] of garden.plant) {
    if(outer.length<13) continue;
    const p=outer[0];
    if(Math.hypot(p[0]-center[0],p[1]-center[1])<3) continue;
    const base=oval(...p,.29,.29,0,7);
    deck.sides(base,6.09,6.84,green);
    peak(base,p,6.84,.88,green);
  }
}

const ivoryStone=0xd4d4c8;
function gateAndLawn({deck,box,slab,oval,post,bench}) {
  const a=-.287;
  const at=(u,v)=>[2762.9+u*Math.cos(a)-v*Math.sin(a),995.2+u*Math.sin(a)+v*Math.cos(a)];
  for(const side of [-1,1]) {
    const u=side*2.5;
    post(...at(u,0),.155,4.3,4.08,iron);
    const beds=side<0 ? [[2759,1001.5],[2757.4,1004.61]] : [[2769.78,998.65],[2771.1,1002.1]];
    for(const p of beds) {
      post(...p,1.57,4.24,.49,0xd49380,20);
      post(...p,1.48,4.72,.2,0xb9534e,20);
      post(...p,1.13,4.9,2.87,green,14);
    }
  }
  for(const h of [7.6,8.28]) box(...at(0,0),5.7,.16,h,.14,iron,a);
  for(let i=-9;i<=9;i++) box(...at(i*.285,0),.057,.12,7.71,.62,iron,a);
  // Public lighting at the inside of the Central Lawn path.
  const loop=garden.paths[554484441];
  for(let i=0;i<loop.length-2;i+=3) {
    const [e,s]=loop[i],x=e+(2746-e)*.074,z=s+(942-s)*.074;
    post(x,z,.078,4.2,3.22,iron);
    post(x,z,.42,7.4,.1,cream);
    post(x,z,.51,7.5,.09,iron);
  }
  for(const [x,z,rx,rz] of [[2801,974,4.8,2],[2788,965,3.3,1.2],[2804,957,4,1.8],
                           [2807,948,3,1.1],[2793,942,2,1.1]]) {
    const r=oval(x,z,rx,rz,-.43,16);
    slab(r,4.06,4.78,green,0xbe5e4f);
    slab(oval(x,z,rx*.56,rz*.58,-.43,14),4.76,5.14,0x62813b);
  }
  for(const p of [[2780,977,-.4],[2774,910,.57],[2722,975,.57]]) bench(...p);
}

function recreation({deck,box,post,oval,peak,slab,bench}) {
  const area=garden.areas;
  for(const id of [554484444,554484445,554493931]) deck.face(area[id],4.36,0x7a5243);
  deck.face(area[554493923],4.37,granite);
  deck.face(area[554516317],4.21,0x95aa64);
  // White tensile fabric and alternating peaks over the tai chi area.
  const canopy=area[554493922];
  const rim=canopy.map(([x,z],i)=>[x,z,.46*Math.sin(i*6*Math.PI/canopy.length)]);
  peak(rim,[2689,895],8.52,.91,cream);
  for(let i=0;i<rim.length;i+=5) {
    const [x,z,h]=rim[i];
    post(x,z,.113,4.3,4.26+h,cream);
  }
  const shelter=area[150664683];
  for(const p of shelter) post(...p,.26,4.23,3.46,cream);
  slab(shelter,7.63,7.95,cream);
  peak(shelter,[2660.85,874.6],7.95,.87,0x966049);
  // Blue and yellow play equipment, with two small open slides.
  for(const [x,z] of [[2698,851],[2683,937]]) {
    for(const dir of [-1,1]) {
      const e=x+dir*2.4;
      for(const dx of [-1,1]) for(const dz of [-1,1]) post(e+dx,z+dz,.09,4.36,3.33,blue);
      box(e,z,2.19,2.2,5.72,.15,blue);
      for(const t of [-.6,-.3,0,.3,.6]) box(e+t,z-1,.092,.12,5.87,1,gold);
      const end=z+4.1;
      deck.face([[e-.68,z+1,1.47],[e+.68,z+1,1.47],[e+.68,end],[e-.68,end]],4.39,sky);
      for(const d of [-.68,.68]) deck.panel([e+d,z+1,1.47],[e+d,end],4.39,4.63,blue);
    }
    box(x,z,2.8,1.23,5.72,.15,blue);
    for(const side of [-.6,.6]) box(x,z+side,2.8,.09,6.74,.08,gold);
  }
  for(const [x,z] of [[2696,923],[2701,848]]) {
    box(x,z,2.55,2.55,4.33,1.67,0xd9b475);
    box(x,z+1.29,1, .11,4.37,1.36,glass);
    peak(oval(x,z,1.99,1.99,.39,8),[x,z],6,.99,sky);
  }
  for(const [x,z] of [[2640,832],[2648,840],[2650,852],[2681,874]]) {
    for(const d of [-1,0,1]) post(x+d,z,.08,4.23,2.2,0x256659);
    box(x,z,2.14,.16,6.38,.16,0x256659);
  }
  // Granite blocks and ochre mining frame in the history display.
  deck.face(area[554507601],4.35,0xd7d0ba);
  for(const [x,z] of [[2823,850],[2826,851],[2830,860],[2823,855],[2823,858.5],[2827.5,862]]) {
    box(x,z,2.46,2.46,4.33,1.16,granite,.5);
    peak(oval(x,z,.73,.64,.23,6),[x+.21,z+.15],5.49,.76,0x7d7a70);
  }
  for(const d of [-1,1]) {
    const x=2825;
    for(const z of [860.42,861.58]) deck.panel([x+d*1.8,z],[x+d*.85,z,2.4],4.33,4.89,gold);
    box(x,861+d*.58,3,.25,6.73,.4,gold);
  }
  for(const p of [[2809,916,.52],[2794,902,.5],[2814,896,.5]]) bench(...p);
}
const glass=0x40545a;

export function maOnShanPark(api) {
  const {deck,ribbon,walks,oval}=api, pieces=kit(api);
  deck.face(oval(2746,942,37.8,36.6,0,54),4.43,0x94b960);
  for(const [outer,holes] of garden.paving) deck.face(outer,4.44,clay,holes);
  for(const r of parkPaths) ribbon(null,r,-1.15,1.15,.44,clay,true);
  gateAndLawn(pieces);
  maze(pieces,ribbon,walks);
  recreation(pieces);
}
