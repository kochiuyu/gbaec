// Tolo Pond between East Rail and Tolo Highway. OSM 224754473 and
// 245447239, checked against Lands Department z19 imagery at
// 428450–456 / 228595–600. The water shares the district's local datum.
import { offset } from './ma-on-shan.js';

const water=4.24;
// The armour is confined to the highway side. Split it at the inlet,
// keeping the woodland edge opposite irregular and soft.
const armoured=[
  [[-1040,-407],[-1020,-400],[-960,-370],[-942,-364],[-881,-321],[-841,-288],[-819,-267]],
  [[-816,-263],[-800,-255],[-785,-237],[-781,-228],[-781,-220],[-790,-188]]
];

export function southPond(deck,{slab,beam},ring) {
  // Mute the deep centre. Both tints are coplanar and share the
  // entire edge, so they cannot flicker at long viewing distances.
  const centre=[[-1019,-385],[-1009,-372],[-999,-371],[-994,-366],[-987,-350],
    [-988,-342],[-962,-272],[-921,-218],[-798,-201],[-793,-226],
    [-808,-245],[-824,-253],[-849,-279],[-888,-311],[-948,-353]];
  deck.face(ring,water,0x396e68,[centre]);
  deck.face(centre,water,0x295e61);

  for (const line of armoured) {
    const rim=offset(line,3.7);
    for (let i=1;i<line.length;i++) {
      deck.face([[...line[i-1],water],[...line[i],water],
        [...rim[i],5.17],[...rim[i-1],5.17]],0,0x968977);
      deck.panel(rim[i-1],rim[i],3.84,5.17,0x877d68);
    }
    for (const i of [0,line.length-1])
      deck.slope(line[i],rim[i],rim[i],water,5.17,0xaa9a82);
  }

  // Only the portal of the tidal connection is exposed. The drain
  // continues below the motorway towards (-754.7,-342.3).
  const a=[-816,-271], b=[-812,-267], c=[-816,-263], d=[-819,-267];
  const concrete=0xc4b8a3;
  deck.panel(a,b,water,5.63,0x273837);
  deck.panel(a,d,water,5.94,concrete);
  deck.panel(b,c,water,5.94,concrete);
  slab(deck,[[-817,-271],[-816,-272],[-811,-267],[-812,-266]],5.6,6.12,concrete);
  for (const [p,q] of [[a,d],[b,c]]) beam([p[0],5.96,p[1]],[q[0],5.96,q[1]],.34,concrete);
}

// Reuse the district's instanced stones and crowns. Positions within
// the woodland and sizes under canopy are estimates.
export function southPondPlanting(plants,height,beam) {
  const rock=[0x867868,0xb4a598,0x958678,0xccc4b4,0x746f67];
  const leaves=[0x3f6a37,0x345b39,0x577641,0x51743c,0x496336];
  function row(line,spacing,plant) {
    for (let i=1;i<line.length;i++) {
      const [x,z]=line[i-1], dx=line[i][0]-x, dz=line[i][1]-z;
      const n=Math.ceil(Math.hypot(dx,dz)/spacing);
      for (let j=0;j<n;j++) {
        const t=(j+.5)/n;
        plant(x+t*dx,z+t*dz,j+3*i);
      }
    }
  }
  for (const bank of armoured) {
    for (const d of [.63,2.69]) {
      row(offset(bank,d),2.38,(x,z,i)=>{
        const r=1.29+.31*Math.sin(x*3.93+z);
        plants.push([x,4.19+d*.26,z,r,r*.52,rock[i%5]]);
      });
    }
  }
  // The shaded west bank has a few isolated rocks. Show only the tips
  // visible at this tide in the z20 image near OSM 822265496.
  for (const [x,z,r] of [[-1004,-376,1.51],[-1002.5,-376.4,1.32],[-1000.6,-377.2,.74],
    [-1005.6,-354,2],[-1004.3,-347.7,1.94],[-1006.6,-341.8,2.2]]) {
    plants.push([x,water-.12,z,r,r*.44,z<-370?0xbeb2a2:0x716d66]);
  }

  function grove(path,radius) {
    row(path,radius*1.52,(e,s,i)=>{
      const x=e+.97*Math.sin(i*2.6), z=s+1.2*Math.cos(x);
      const r=radius*(1+.21*Math.sin(z+x)), base=height(x,z);
      const y=base+r*(radius<2 ? .52 : 1.14);
      if (radius>=2) beam([x,base-.52,z],[x,y,z],.36,0x71513a);
      plants.push([x,y,z,r,r*.86,leaves[i%5]]);
    });
  }
  // Continuous cover west of the basin, with a clear rock shelf.
  grove([[-1049,-400],[-1035,-370],[-1012,-329],[-988,-265],[-951,-215]],6.75);
  grove([[-1040,-384],[-1015,-349],[-988,-281],[-938,-209]],4.2);
  grove([[-1054,-372],[-1032,-321],[-1000,-253],[-962,-212]],6.3);
  // Leave the bare stretches on the highway shoulder and the opening
  // above the culvert. Keep the railway-side crowns off the tracks.
  grove([[-1020,-407],[-980,-387],[-960,-380]],3.2);
  grove([[-919,-356],[-881,-331],[-852,-307]],3.4);
  grove([[-849,-300],[-829,-284]],2.1);
  grove([[-781,-236],[-775,-218],[-781,-192]],4.4);
  grove([[-921,-202],[-861,-194],[-800,-186]],2.6);
  grove([[-929,-206],[-864,-197],[-795,-188]],1.63);
}
