// Tolo Pond between East Rail and Tolo Highway. OSM 224754473 and
// 245447239, checked against Lands Department z19 imagery at
// 428450–456 / 228595–600. The water shares the district's local datum.
import { offset } from './ma-on-shan.js';

const water=4.24;
// The armour is confined to the highway side. Split it at the inlet,
// keeping the woodland edge opposite irregular and soft.
const crest=water+1.32;
const railBank=[[-927,-207],[-790,-188]];
// Offset range, surface levels and tint. Sample the same slope for the shrubs.
const railProfile=[
  [0,1.1,water,water+.18,0x685b47],
  [1.1,5,water+.18,water+1.42,0x58673a],
  [5,8,water+1.42,3.84,0x465834]
];
const armoured=[
  [[-1040,-407],[-1020,-400],[-960,-370],[-942,-364],[-881,-321],[-841,-288],[-819,-267]],
  [[-816,-263],[-800,-255],[-785,-237],[-781,-228],[-781,-220],[-790,-188]]
];

export function southPond(deck,{pond,slab,beam},ring) {
  // Recover the three bends lost to district simplification. The water
  // and stone apron must share this edge all the way to the drain.
  const [,north,bend,,,east]=armoured[0];
  ring=ring.flatMap(point=>{
    if (point[0]===-819) return [point,east];
    if (point[0]===-942) return [point,bend,north];
    return [point];
  });

  pond(ring,water,'tolo');

  for (const line of armoured) {
    // Keep the pale apron visible from the water. The shaded back of
    // the bank slopes into the highway verge instead of a vertical lip.
    const rim=offset(line,3.7), verge=offset(line,6.8);
    for (let i=1;i<line.length;i++) {
      deck.face([[...line[i-1],water],[...line[i],water],
        [...rim[i],crest],[...rim[i-1],crest]],0,0x97887a);
      deck.face([[...rim[i-1],crest],[...rim[i],crest],
        [...verge[i],3.85],[...verge[i-1],3.85]],0,0x6d7149);
    }
    for (const i of [0,line.length-1])
      deck.slope([...line[i],water-3.85],verge[i],rim[i],3.85,crest,0xa69881);
  }

  // The lower part of the railway embankment rises abruptly beyond
  // the narrow muddy fringe. Blend it back into the existing formation.
  const [west,eastEnd]=railBank;
  const section=([x,z],s,h)=>[x,z+s,h];
  for (const [start,end,bottom,top,tint] of railProfile) {
    deck.face([section(west,start,bottom),section(eastEnd,start,bottom),
      section(eastEnd,end,top),section(west,end,top)],0,tint);
    for (const [x,z] of railBank) {
      const endPoint=(d,y)=>({x,y,z:z+d});
      deck.quad(endPoint(start,3.8),endPoint(start,bottom),
        endPoint(end,top),endPoint(end,3.8),tint);
    }
  }

  // Only the portal of the tidal connection is exposed. The drain
  // continues below the motorway towards (-754.7,-342.3).
  const a=[-816,-271], b=[-812,-267], c=[-816,-263], d=[-819,-267];
  const concrete=0xbdb39f;
  deck.panel(a,b,water,5.63,0x273837);
  // A darker tidal band sits below the dry concrete wing walls.
  for (const [p,q] of [[a,d],[b,c]]) {
    deck.panel(p,q,water,water+.46,0x766f60);
    deck.panel(p,q,water+.46,5.94,concrete);
    beam([p[0],5.96,p[1]],[q[0],5.96,q[1]],.34,concrete);
  }
  slab(deck,[[-817,-271],[-816,-272],[-811,-267],[-812,-266]],5.6,6.12,concrete);
}

// Reuse the district's instanced stones and crowns. Positions within
// the woodland and sizes under canopy are estimates.
export function southPondPlanting(plants,height,beam) {
  const rock=[0x867868,0xb4a598,0x958678,0xccc4b4,0x746f67];
  const leaves=[0x3f6334,0x2e5233,0x596e38,0x527246,0x436033];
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
  // Two courses of pale granite. Stagger individual stones across and
  // along the slope, keeping both courses clear of the tidal opening.
  for (const bank of armoured) {
    for (const d of [.75,2.65]) {
      row(offset(bank,d),2.12,(e,s,i)=>{
        const x=e+.32*Math.cos(s*3), z=s+.28*Math.sin(e*4);
        const r=1.09+.42*Math.sin(x*3.93+z);
        const y=water+d*(crest-water)/3.7-.08;
        plants.push([x,y,z,r,r*(.45+.12*Math.sin(z)),rock[i%5]]);
      });
    }
  }
  // The shaded west bank has a few isolated rocks. Show only the tips
  // visible at this tide in the z20 image near OSM 822265496.
  for (const [x,z,r] of [[-1004,-376,1.51],[-1002.5,-376.4,1.32],[-1000.6,-377.2,.74],
    [-1005.6,-354,2],[-1004.3,-347.7,1.94],[-1006.6,-341.8,2.2]]) {
    plants.push([x,water-.12,z,r,r*.44,z<-370?0xbeb2a2:0x716d66]);
  }

  // Heights above the modelled bank, guided by the 90th percentile
  // of CEDD 2020 DSM minus DTM in small patches on sheets 7NE11A and
  // 7NE11B. Sample in patches, with shorter growth below the trees.
  function bankHeight(x,z) {
    const ground=height(x,z);
    const [[x0,z0],[x1,z1]]=railBank;
    if (x<x0 || x>x1) return ground;
    const d=z-z0-(z1-z0)*(x-x0)/(x1-x0);
    for (const [start,end,bottom,top] of railProfile)
      if (d>=start && d<=end)
        return Math.max(ground,bottom+(top-bottom)*(d-start)/(end-start));
    return ground;
  }
  function grove(path,radius,top,spread) {
    row(path,radius*1.55,(e,s,i)=>{
      const x=e+spread*Math.sin(i*2.6), z=s+spread*Math.cos(e);
      const r=radius*(1+.23*Math.sin(z+x));
      const base=bankHeight(x,z), h=top*(1+.16*Math.cos(x-z));
      const half=Math.min(r*.88,h*.57), y=base+h-half;
      if (h>2*half) beam([x,base-.4,z],[x,y,z],Math.min(.39,r*.092),0x69513e);
      plants.push([x,y,z,r,half,leaves[i%5]]);
      if (top<4 || i%3===1) return;
      const a=2.4*i, dx=x+.86*r*Math.sin(a), dz=z+.86*r*Math.cos(a);
      const low=1.24+.37*Math.cos(e);
      plants.push([dx,bankHeight(dx,dz)+low*.53,dz,r*.58,low,leaves[(i+2)%5]]);
    });
  }

  // Shaded west bank. Canopy peaks behind the shelf, then falls away
  // into the low, partly open scrub visible beside the railway.
  grove([[-1053,-397],[-1035,-370],[-1025,-352]],5,6.4,1.85);
  grove([[-1025,-352],[-1009,-321],[-991,-267]],6.2,10.7,2.3);
  grove([[-991,-267],[-972,-238],[-950,-214]],5.2,8.1,1.94);
  grove([[-1054,-378],[-1030,-312],[-1000,-253],[-962,-212]],5.85,6.8,2.4);
  grove([[-1040,-390],[-1018,-356],[-1004,-329],[-983,-270]],3.38,4.1,1.4);
  grove([[-998,-322],[-980,-271],[-950,-230]],2.19,1.62,.89);
  grove([[-965,-235],[-949,-218],[-934,-208]],4.42,7.3,1.24);

  // Gaps and clumps on the outer shoulder follow wood polygons
  // 822265497–505. Leave the pale armour at the drain uncovered.
  grove([[-1029,-411],[-1019,-410]],3.44,6.8,.77);
  grove([[-1017,-405],[-991,-394],[-975,-386]],2.99,4.2,1.05);
  grove([[-959,-377],[-951,-375]],3.92,8.7,.58);
  grove([[-946,-372],[-928,-362],[-916,-351]],3.18,4.5,.83);
  grove([[-914,-350],[-889,-332]],2.37,2.2,.93);
  grove([[-887,-330],[-874,-321],[-860,-311],[-845,-299]],2.54,3.6,1.15);
  grove([[-844,-299],[-836,-294],[-825,-283]],2.09,3.24,.81);
  grove([[-822,-279],[-818,-276]],1.87,2.6,.55);
  grove([[-799,-259],[-788,-249]],2.12,2.55,.41);
  grove([[-786,-246],[-779,-238]],2.51,5.22,.52);

  // The bare east apron separates two stands. The taller crowns are
  // inland of the gravel, on the triangle between off-ramp and rail.
  grove([[-777,-235],[-774,-224],[-773,-217]],3.62,6.96,1.04);
  grove([[-778,-213],[-779,-205]],2.51,4.83,.86);
  grove([[-782,-198],[-781,-186]],4.18,8.95,1.07);
  grove([[-771,-216],[-766,-207],[-762,-196]],4.66,9.78,1.02);
  grove([[-769,-201],[-770,-192],[-773,-186]],3.69,6.45,.93);
  grove([[-761,-198],[-754,-188]],5.27,11.94,.86);

  // Railway embankment, OSM 822265494. Keep the gap east of the
  // western group and vary the height along the lower fringe.
  grove([[-929,-205],[-911,-202]],1.83,1.13,.46);
  grove([[-904,-200],[-891,-199],[-871,-196],[-855,-193]],2.88,4.37,.88);
  grove([[-848,-194],[-834,-191]],2.61,4.42,.86);
  grove([[-827,-190],[-820,-189]],2.85,4.45,.72);
  grove([[-817,-189],[-806,-187]],2.23,2.91,.8);
  grove([[-803,-186],[-794,-185]],3.61,8.34,.51);
  grove([[-908,-202],[-865,-197],[-835,-192],[-795,-187]],1.63,1.45,.59);
}
