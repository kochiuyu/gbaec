// University Library service court and the west stair of the Mall.
// Coordinates are HK survey east / south in local metres and height in mPD.
import { paveSlab } from '../campus-asphalt.js';
import { SCALE, surveyToScene } from './survey-building.js';
import { COURT_LEVEL, MALL_LEVEL, libraryCourtLevel } from './library-grade.js';
import { addLibraryGardens } from './library-gardens.js';
import { addLibraryBoulevard } from './library-boulevard.js';

// These graph links lie on the finished paving. A second strip fitted
// to bare ground would protrude through the steps and garden terrace.
export const libraryPaving = new Set([230240340,955764571,955764572,1072300295,1072300297,
  'central-walk-158-534','central-walk-532-533']);

// Leading edges in the LandsD 7-NE-22A textured mesh. The long interval
// is the intermediate landing. The photographs show clear centre space.
const nosings = [54.93,55.39,55.72,56.11,56.46,56.83,57.17,
  58.74,59.09,59.46,59.81,60.20,60.57,60.93];
const north = 1759.5, south = 1777, rise = (MALL_LEVEL-COURT_LEVEL)/nosings.length;

export function addLibraryCourt(THREE,group,surfaces,barriers) {
  // The standalone link preview has no roads or landmark deck.
  if (!group.getObjectByName('campus-roads')) return;
  const batches = new Map();
  function face(kind,colour,a,b,c,d) {
    if (!batches.has(kind)) batches.set(kind,{points:[],colors:[]});
    const {points,colors} = batches.get(kind);
    const paint = new THREE.Color(colour);
    for (const [e,s,h] of d ? [a,b,c,a,c,d] : [a,b,c]) {
      const [x,z] = surveyToScene(e,s);
      points.push(x,(h-12)*SCALE,z);
      colors.push(paint.r,paint.g,paint.b);
    }
  }
  function slab(kind,color,w,n,e,s,level) {
    const at = (x,z) => [x,z,typeof level==='number' ? level : level(x,z)];
    face(kind,color,at(w,n),at(w,s),at(e,s),at(e,n));
  }
  function wall(color,a,b,depth) {
    const down = ([x,z,h]) => [x,z,h-depth];
    face('detail',color,a,down(a),down(b),b);
  }
  function block(color,w,n,e,s,h,depth) {
    slab('detail',color,w,n,e,s,h);
    const ring = [[w,n,h],[w,s,h],[e,s,h],[e,n,h]];
    ring.forEach((p,i)=>wall(color,p,ring[(i+1)%4],depth));
  }

  // All three garden aisles lead straight onto the deck at S1757.
  slab('terrace',0xd7d1c6,61.5,1757,116.5,1780.55,MALL_LEVEL);
  for (let e=62; e<116; e+=2)
    slab('inlay',0xbcb6ac,e,1757,e+.031,1780.55,MALL_LEVEL+.007);
  for (let s=1758; s<=1780; s++)
    slab('inlay',0xc3bcb2,61.5,s,116.5,s+.028,MALL_LEVEL+.007);
  for (const s of [1765.9,1770.6])
    slab('inlay',0x9f998e,61.5,s,116.5,s+.19,MALL_LEVEL+.012);
  for (const s of [1757,1780.55])
    wall(0xb3a994,[61.5,s,MALL_LEVEL],[116.5,s,MALL_LEVEL],.65);
  wall(0xb3a994,[116.5,1757,MALL_LEVEL],[116.5,1780.55,MALL_LEVEL],.65);
  for (const [a,b] of [[1757,north],[south,1780.55]])
    wall(0xb3a994,[61.5,a,MALL_LEVEL],[61.5,b,MALL_LEVEL],2.85);

  for (let i=0;i<nosings.length;i++) {
    const x = nosings[i], h = COURT_LEVEL + rise*(i+1);
    slab('steps',0xc8c2b5,x,north,nosings[i+1] ?? 61.5,south,h);
    wall(0x938b7f,[x,north,h],[x,south,h],rise+.01);
    slab('inlay',0xeae4d8,x,north,x+.068,south,h+.006);
  }
  // Sloping masonry cheeks with a slender metal rail just inside each.
  for (const z of [north,south]) {
    const sign = z===north ? -1 : 1;
    const rail = z-sign*.075;
    const w = 54.48, e = 61.5, outside = z+sign*.36;
    barriers.push([[w,z],[e,z],[e,outside],[w,outside]]);
    const profile = [[w,0],[54.93,0],[57.17,7],[58.74,7],[60.93,14],[e,14]];
    for (let i=1;i<profile.length;i++) {
      const [a,j] = profile[i-1], [b,k] = profile[i];
      const y = COURT_LEVEL+j*rise+.84, h = COURT_LEVEL+k*rise+.84;
      const n = Math.min(z,outside), s = Math.max(z,outside);
      face('detail',0xf4efe7,[a,n,y],[a,s,y],[b,s,h],[b,n,h]);
      for (const side of [n,s]) wall(0xe7e1d6,[a,side,y],[b,side,h],1.55);
      face('detail',0xb3bbc0,[a,rail-.027,y+.095],[a,rail+.027,y+.095],
        [b,rail+.027,h+.095],[b,rail-.027,h+.095]);
      wall(0x727c83,[a,rail,y+.095],[b,rail,h+.095],.055);
      block(0x889497,a-.022,rail-.022,a+.022,rail+.022,y+.085,.46);
      if (i===1) wall(0xe7e1d6,[a,n,y],[a,s,y],1.2);
    }
  }

  // Shared paving around the return lane. At its mouth the two lanes
  // meet the sloping boulevard at different levels.
  const grade = (e,s) => libraryCourtLevel(e,s)+.035;
  function apron(color,w,n,e,s,offset=0,kind='path') {
    const xs = [w];
    for (let x=Math.ceil(w)+1;x<Math.min(2,e);x++) xs.push(x);
    xs.push(e);
    for (let i=1;i<xs.length;i++) {
      slab(kind,color,xs[i-1],n,xs[i],s,(x,z)=>grade(x,z)+offset);
    }
  }
  apron(0xffffff,-14.55,1758,54.93,1779,0,'drive');
  apron(0xac8472,-14.55,1757.65,53.7,1759.34,.095);
  apron(0xd2cbbc,-12.9,1764.95,44.5,1773.08,.08);
  apron(0xbfb7ad,44.5,1764.95,45,1773.08,.08);
  apron(0xffffff,-6,1779,36.6,1783.25,0,'drive');
  apron(0xcfc9bf,42,1779,54.9,1779.58,.045);
  for (const s of [1759.25,1764.93,1773,1783.1]) {
    const edge = s<1760 ? [-14.55,53.7] : s>1780 ? [-6,36.6] : [-12.9,45];
    apron(0xe4ddd0,edge[0],s,edge[1],s+.14,.105);
  }
  for (let x=-5.7;x<36.2;x+=2.59) apron(0xefe8d7,x,1779.32,x+.105,1783.08,.017,'inlay');

  // Fill both returns between the stair cheek walls and the buildings.
  for (const [n,s] of [[1757,north-.36],[south+.36,1779.58]]) {
    slab('path',0xd7d1c6,54.93,n,61.5,s,(x)=>COURT_LEVEL+(x-54.93)/6.57*(MALL_LEVEL-COURT_LEVEL));
  }
  addCourtDetails();
  for (const [kind,{points,colors}] of batches) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    if (kind!=='inlay' && kind!=='detail') surfaces.add(geo,kind==='drive' ? 'path' : kind);
    const mesh = new THREE.Mesh(geo,kind==='drive' ? paveSlab(THREE,geo) : new THREE.MeshStandardMaterial({
      vertexColors:true, roughness:.88, side:THREE.DoubleSide,
      polygonOffset:kind==='inlay',polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    }));
    mesh.name = 'library-court-'+kind;
    mesh.receiveShadow = true;
    mesh.castShadow = kind==='detail';
    group.add(mesh);
  }
  addLibraryGardens(THREE,group,barriers);
  addLibraryBoulevard(THREE,group,surfaces,barriers);
  return {risers:nosings.length,length:11};

  function addCourtDetails() {
    const ivory = 0xf4f3e6, yellow = 0xfbd35d;
    const paint = (a,b,c,d,tint=ivory) => apron(tint,a,b,c,d,.05,'inlay');
    for (let i=0;i<7;i++) {
      paint(-13.4,1759.58+.76*i,-10.6,1759.99+.76*i,yellow);
      paint(-13.4,1773.41+.76*i,-10.6,1773.82+.76*i,yellow);
    }
    for (const [x,z,dir] of [[7,1762.4,1],[37,1762.4,1],[26,1776.2,-1],[1,1776.2,-1]]) {
      const v = (u,t) => [x+dir*u,z+t,grade(x+dir*u,z+t)+.045];
      face('inlay',ivory,v(-1.6,-.12),v(-1.6,.12),v(.13,.12),v(.13,-.12));
      face('inlay',ivory,v(.06,-.58),v(.06,.58),v(1.6,0));
    }
    for (const z of [1759.49,1761.65]) paint(27.5,z,36.3,z+.11,yellow);
    for (const e of [27.5,36.2]) paint(e,1759.49,e+.11,1761.65,yellow);
    for (const [x,dir] of [[27.6,1],[36.2,-1]]) {
      for (let i=0;i<3;i++) {
        const a=x+i*.31*dir;
        const p=(e,s)=>[e,s,COURT_LEVEL+.084];
        face('inlay',yellow,p(a,1759.55),p(a+dir*.8,1761.65),
          p(a+dir*.92,1761.65),p(a+dir*.12,1759.55));
      }
    }
    // Pale paving outside the lift and on the arrival side of the island.
    for (const x of [-11,-9,-7,-5,-3,35,37,39,41,43]) {
      apron(0xb4ab9e,x,1765.06,x+.042,1773,.096,'inlay');
    }
    for (let i=0;i<22;i++) {
      const arc=(t,r)=>[44.5+r*Math.sin(t*Math.PI/22),1769+r*Math.cos(t*Math.PI/22),COURT_LEVEL+.08];
      face('inlay',ivory,arc(i,4.22),arc(i,4.32),arc(i+1,4.32),arc(i+1,4.22));
    }
    // Granite courses around the long planter, flared towards the base.
    for (const [s,side] of [[1766,-1],[1771.9,1]]) {
      for (let i=0;i<4;i++) {
        const edge=s+side*(.34-.075*i);
        const y=COURT_LEVEL+.22+.113*i;
        block(i%2 ? 0xbcb9a9 : 0xcac7b9,-2.75,edge-.045,34.4,edge+.045,y,.125);
      }
    }
    // Recessed service openings along the south wall of the Library.
    for (const e of [-4.2,2.25,9.8,16.25]) {
      const base=grade(e,1758);
      block(0x495052,e-1.99,1757.44,e+1.99,1758.06,base+2.92,2.92);
      for (let j=0;j<13;j++)
        block(0x636e70,e-1.9,1758.06,e+1.9,1758.09,base+.25+j*.208,.052);
      block(0xe8e6df,e-2.13,1757.4,e+2.13,1758.53,base+3.13,.17);
    }

    const globe = new THREE.SphereGeometry(.23,10,6).toNonIndexed();
    const pos = globe.attributes.position;
    for (const [e,s] of [[-3.6,1765.5],[-3.6,1772.46],[35,1765.5],[35,1772.46],
      [53.95,1759.25],[53.95,1777.26]]) {
      const y = grade(e,s);
      block(0x404345,e-.06,s-.06,e+.06,s+.06,y+3.42,3.42);
      block(0x363b3c,e-.14,s-.14,e+.14,s+.14,y+.49,.49);
      block(0x434947,e-.15,s-.15,e+.15,s+.15,y+3.42,.09);
      const at=i=>[e+pos.getX(i),s+pos.getZ(i),y+3.58+pos.getY(i)];
      for (let i=0;i<pos.count;i+=3) face('detail',0xf7f6ea,at(i),at(i+1),at(i+2));
      barriers.push([[e-.12,s-.12],[e+.12,s-.12],[e+.12,s+.12],[e-.12,s+.12]]);
    }
    globe.dispose();
    for (const e of [-9.65,-8,-6.35]) {
      const y=grade(e,1769);
      block(0xe6e1d9,e-.19,1768.81,e+.19,1769.19,y+.41,.41);
      block(0xc8ced0,e-.063,1768.94,e+.063,1769.06,y+8.15,8);
    }
  }
}
