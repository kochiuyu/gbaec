// Library Boulevard. Island outlines and three circular beds follow the
// 7-NE-22A-1 photo mesh. Street views show the palms, paired clipped hedges
// and broadleaf planting beside Lee Shau Kee. Species and heights are estimates.
import { SCALE, surveyToScene } from './survey-building.js';

import { railTube } from './library-rails.js';

const tau = Math.PI * 2;
const raise = ([e,s,y],h) => [e,s,y+h];
const blend = (a,b,t) => a + (b-a)*t;
const interpolate = (a,b,t) => a.map((x,i) => blend(x,b[i],t));
const around = (e,s,r,t) => [e+r*Math.cos(t),s+r*Math.sin(t)];

export function addLibraryBoulevard(THREE,group,surfaces,barriers) {
  const positions=[], colours=[], shades=new Map();
  // Points are survey east, south, then metres above the scene datum.
  function face(color,a,b,c,d) {
    if (!shades.has(color)) shades.set(color,new THREE.Color(color));
    const shade=shades.get(color);
    for (const [e,s,y] of d ? [a,b,c,a,c,d] : [a,b,c]) {
      const [x,z]=surveyToScene(e,s);
      positions.push(x,y*SCALE,z);
      colours.push(shade.r,shade.g,shade.b);
    }
  }
  function road(e,s) {
    const [x,z]=surveyToScene(e,s);
    const deck=surfaces.height(x,z,Infinity,'campus-roads');
    return Number.isFinite(deck) ? deck/SCALE : surfaces.terrain(x,z)/SCALE+.2;
  }
  // A strip of planted ground between the two lanes. Use the same
  // crossfalls for all the beds, including the edge along the slip road.
  function island(rows) {
    const left=[], right=[];
    for (const [s,w,e] of rows) {
      const west=road(w-2.4,s), east=road(e+2.4,s);
      left.push([w,s,west+.14]);
      right.push([e,s,east+.14]);
      const i=left.length-1;
      if (i) face(0x8aa657,left[i-1],left[i],right[i],right[i-1]);
    }
    const edge=left.concat(right.slice().reverse());
    const toe=([e,s,y])=>[e,s,Math.min(y-.31,surfaces.terrain(...surveyToScene(e,s))/SCALE-.06)];
    barriers.push(edge.map(p=>p.slice(0,2)));
    for (let i=0;i<edge.length;i++) {
      const a=edge[i], b=edge[(i+1)%edge.length];
      face(0xc2bdb1,a,b,toe(b),toe(a));
    }
    return (e,s,h=0) => {
      let i=1;
      while (i<rows.length-1 && s>rows[i][0]) i++;
      const t=(s-rows[i-1][0])/(rows[i][0]-rows[i-1][0]);
      const a=interpolate(left[i-1],left[i],t);
      const b=interpolate(right[i-1],right[i],t);
      return [e,s,h+blend(a[2],b[2],(e-a[0])/(b[0]-a[0]))];
    };
  }
  function hedge(a,b,width,height,color) {
    const dx=b[0]-a[0], dz=b[1]-a[1], k=.5*width/Math.hypot(dx,dz);
    const shift=([x,z,y],r) => [x+dz*k*r,z-dx*k*r,y];
    const top=[shift(a,-1),shift(b,-1),shift(b,1),shift(a,1)].map(p=>raise(p,height));
    for (let j=0;j<4;j++) {
      const u=top[j],v=top[(j+1)%4];
      face(color,u,v,raise(v,-height-.08),raise(u,-height-.08));
    }
    face(color,...top);
  }
  function trunk([e,s,y],r,h,color) {
    const ring=Array.from({length:8},(_,j)=>[...around(e,s,r,tau*j/8),y]);
    for (let j=0;j<8;j++) {
      const p=ring[j],q=ring[(j+1)%8];
      face(color,raise(p,-.25),raise(q,-.25),raise(q,h),raise(p,h));
    }
  }
  // Crown tops come from the 2020 DSM minus DTM. Subtract the bed
  // and the frond lift to get the visible length of each trunk.
  function palm(p,top) {
    const h=top-2.62;
    trunk(p,.18,h,0x897b67);
    const peak=raise(p,h);
    trunk(peak,.15,.74,0x5d823b);
    for (let n=0;n<17;n++) {
      const a=n*2.4+h, l=2.76-.24*(n%3), lift=1.04+.67*(n%3);
      const at=(r,w,y)=>[p[0]+l*r*Math.cos(a)-w*Math.sin(a),
        p[1]+l*r*Math.sin(a)+w*Math.cos(a),peak[2]+y];
      const spine=at(.47,0,lift), tail=at(.81,0,lift-.8);
      for (const side of [-1,1]) {
        const green=[0x346543,0x427444,0x679644][n%3];
        const edge=at(.48,side*.42,lift-.29);
        const end=at(.85,side*.25,lift-1.06);
        face(green,peak,spine,edge);
        face(green,spine,tail,end,edge);
        face(green,tail,at(1,0,lift-2.08),end);
      }
    }
  }
  const median=island([[1711.8,-24.95,-20.1],[1713,-25.2,-19.86],[1723,-25.2,-19.86],
    [1734,-25.2,-19.86],[1744,-25.2,-19.86],[1752,-25.2,-19.86],[1752.7,-24.9,-20.1]]);
  for (const [e,w,h,tint] of [[-24.75,.69,.27,0x548034],[-23.9,.6,.34,0x92ae3c],
    [-22.55,1.98,.49,0x416330],[-21.2,.6,.34,0x92ae3c],[-20.32,.69,.27,0x548034]]) {
    for (let s=1712;s<1752;s+=2)
      hedge(median(e,s),median(e,s+2),w,h+(s%6)*.008,tint);
  }
  for (const [s,top] of [[1715.3,12.6],[1721.5,12.5],[1727,10.3],
    [1733.6,11.7],[1739.3,10.7],[1745.2,12.8]]) palm(median(-22.4,s),top);
  const nose=island([[1757,-25,-19.94],[1758.25,-24.92,-20.1],[1759.55,-23.92,-20.77],[1760.12,-22.88,-21.92]]);
  palm(nose(-22.35,1757.95),13.4);
  const corners=[nose(-24.31,1757.52),nose(-20.56,1757.52),nose(-22.38,1759.6)];
  corners.forEach((p,j)=>hedge(p,corners[(j+1)%3],.62,.53,0x577936));

  const lawn=island([[1766.5,-24.2,-22.27],[1767.14,-25.55,-20.89],[1769.2,-26.34,-19.98],
    [1774,-26.97,-19.9],[1779,-28.81,-19.9],[1784,-31.06,-19.89],[1789,-33.8,-19.87],
    [1793,-36.26,-19.58],[1796,-37.86,-19.42],[1798,-39.46,-19.27],[1800,-41.55,-19.1],
    [1803,-43.24,-18.94],
    [1806,-43.94,-19.10],[1809,-42.98,-20.1],[1812,-40.12,-22.43],[1814,-36.3,-25.64],
    [1815.06,-33.67,-28.14]]);
  // Concentric hedges, the segmented wheel and the scalloped flower bed.
  function arc(e,s,inner,outer,h,color,start=0,end=tau,n=28) {
    const p=(r,t)=>lawn(...around(e,s,r,t),h);
    for (let i=0;i<n;i++) {
      const a=blend(start,end,i/n), b=blend(start,end,(i+1)/n);
      const u=p(inner,a),v=p(inner,b),w=p(outer,b),x=p(outer,a);
      face(color,u,w,x);
      if (inner) face(color,u,v,w);
      const wall=(a,b)=>face(color,a,b,raise(b,-h-.13),raise(a,-h-.13));
      wall(w,x);
      if (inner) wall(u,v);
      if (end-start<tau && !i) wall(x,u);
      if (end-start<tau && i===n-1) wall(v,w);
    }
  }
  const rings=[[-23.55,1774.7,2.33],[-27.14,1787.14,4.65],[-32.9,1804.24,4.21]];
  for (const [e,s,r] of rings) arc(e,s,r-.33,r,.49,0x406331);
  arc(-23.55,1774.7,0,1.62,.34,0xb1c944);
  arc(-23.55,1774.7,0,.94,.51,0x598236);
  arc(-27.14,1787.14,0,1.05,.38,0x834459);
  for (let i=0;i<10;i++)
    arc(-27.14,1787.14,1.25,3.73,.35,[0x526827,0x90b630,0x733f57][i%3],i*tau/10,(i+.79)*tau/10,4);
  arc(-32.9,1804.24,0,2.96,.32,0xb2c548);
  for (let i=0;i<14;i++) arc(...around(-32.9,1804.24,2.58,i*tau/14),0,.53,.48,0x764955,0,tau,8);
  arc(-32.9,1804.24,0,.98,.6,0x517630);

  // Short clipped lengths sit just inside the rim of the lower island.
  const rim=[[-24.5,1767.8],[-26.4,1775],[-28.6,1780.5],[-31.2,1786],[-34.2,1791.2],
    [-37.2,1796.4],[-41.1,1800.4],[-43,1805.1],[-41.6,1809.5],[-37.4,1812.9],
    [-33.2,1814.3],[-28.5,1814.3],[-24.6,1812.9],[-21,1810.8],[-19.65,1806.4],
    [-19.78,1800.8],[-20.13,1795],[-20.44,1789],[-20.56,1783],[-20.56,1777],[-20.64,1771.3]];
  for (let i=1;i<rim.length;i++) {
    const a=rim[i-1], b=rim[i];
    hedge(lawn(...interpolate(a,b,.1)),lawn(...interpolate(a,b,.9)),.36,.37,0x476631);
  }

  // The two arms are one-way. Carry the exterior footways and the
  // crossing refuges on the same grade as the asphalt, even near the
  // junction where the inbound and outbound carriageways diverge.
  const paving=[];
  function footway(from,to,row,tint) {
    const rows=[];
    const count=Math.ceil((to-from)/.5);
    for (let i=0;i<=count;i++) {
      const s=blend(from,to,i/count);
      const next=row(s);
      if (rows.length) {
        const [a,b]=rows.at(-1), [c,d]=next;
        face(tint,a,c,d,b);
        paving.push(...positions.slice(-18));
        for (const [p,q] of [[a,c],[d,b]]) {
          // The bevel tucks under the asphalt. Include it in the walking
          // surface so no sub-centimetre seam can expose the terrain.
          if (p[3]) {
            face(0xc8c1b5,p,q,q[3],p[3]);
            paving.push(...positions.slice(-18));
          }
          face(0xc8c1b5,p,q,raise(q,-.58),raise(p,-.58));
        }
      }
      rows.push(next);
    }
    for (const [a,b] of [rows[0],rows.at(-1)])
      face(0xc8c1b5,a,b,raise(b,-.58),raise(a,-.58));
  }
  // Both lanes ease into slight curves. Find the footprint at each
  // profile, keeping the kerb clear of the carriageway at the bends.
  function kerb(e,s,side,rise) {
    let inside=1.9, outside=3.55;
    for (let i=0;i<10;i++) {
      const d=(inside+outside)/2;
      const [x,z]=surveyToScene(e+side*d,s);
      if (Number.isFinite(surfaces.height(x,z,Infinity,'campus-roads'))) inside=d;
      else outside=d;
    }
    const y=road(e+side*inside,s);
    const toe=[e+side*(inside-.004),s,y-.043];
    return [e+side*(outside+.022),s,y+rise,toe];
  }
  // Network 150007506 follows the brick pavement at the kerb.
  // Behind the trees, 150007472 continues beside Lee Shau Kee.
  const westEdge=s=>-33.46-1.4*THREE.MathUtils.smoothstep(1719-s,0,3)
    -1.08*Math.max(0,1707-s);
  footway(1703,1766,s=>{
    const lip=kerb(-28,s,-1,.088);
    const edge=westEdge(s);
    return [[edge,s,lip[2]],lip];
  },0xbca399);
  // The inner walk passes behind the planters. A level strip at each
  // landing and the breaks in the street photos correspond to drops in
  // CEDD DSM 7-NE-22A. The split into individual steps is approximate.
  const eastKerb=s=>kerb(-17,s,1,.086);
  const tiers=[[1708,eastKerb(1708)[2]],[1709.5,eastKerb(1709.5)[2]]];
  const smooth=[...tiers];
  for (const [s,count,top,bottom] of [
    [1718.12,2,103.17,102.87],[1722.72,4,102.84,102.16],
    [1731.34,5,101.96,101.21],[1745.48,3,100.85,100.37],
    [1750.54,3,100.33,99.82],[1753.03,3,99.75,99.30],
  ]) {
    // Stay flush with the crossing to the west door under the canopy.
    if (s===1745.48) {
      const approach=[[1735,101.02-12],[1739.74,eastKerb(1739.74)[2]],
        [1740.4,eastKerb(1740.4)[2]],[1743.3,100.88-12]];
      tiers.push(...approach);
      smooth.push(...approach);
    }
    const tread=.36;
    for (let i=0;i<count;i++) {
      const at=s+i*tread;
      tiers.push([at,blend(top,bottom,i/count)-12],[at,blend(top,bottom,(i+1)/count)-12]);
    }
    smooth.push([s-tread,top-12],[s+(count-1)*tread,bottom-12]);
  }
  tiers.push([1754.7,eastKerb(1754.7)[2]],[1758,eastKerb(1758)[2]]);
  for (let i=1;i<tiers.length;i++) {
    const [from,a]=tiers[i-1], [to,b]=tiers[i];
    if (to===from) continue;
    footway(from,to,s=>{
      const lip=eastKerb(s), level=blend(a,b,(s-from)/(to-from));
      const widening=Math.max(0,1.15-Math.abs(1740-s)*.55,2-.4*(s-1708));
      return [[lip[0],s,level,lip[3]],[-10.69+widening,s,level]];
    },0xc19783);
  }

  // Double silver rails along the building side, set back from the
  // through walk. The door and its transverse approach remain clear.
  function frontage(e,s,h) {
    const i=smooth.findIndex(([t])=>t>=s);
    const [n,a]=smooth[i-1], [m,b]=smooth[i];
    return [e,s,blend(a,b,(s-n)/(m-n))+h];
  }
  for (const [n,s] of [[1717.4,1724.6],[1729.5,1735.3],[1743.65,1752.23]]) {
    const e=-10.96;
    const stations=[n,...smooth.map(p=>p[0]).filter(t=>t>n&&t<s),s];
    barriers.push([[e-.14,n],[e+.14,n],[e+.14,s],[e-.14,s]]);
    for (let i=1;i<stations.length;i++) {
      const a=stations[i-1],b=stations[i];
      hedge(frontage(e,a,-.34),frontage(e,b,-.34),.28,.57,0xebe3d9);
    }
    for (const h of [.69,.94])
      railTube(THREE,face,stations.map(t=>frontage(e,t,h)),.0225,0xc4cdd0);
    const posts=Math.ceil((s-n)/1.48);
    for (let i=0;i<=posts;i++) {
      const t=blend(n,s,i/posts);
      railTube(THREE,face,[frontage(e,t,.2),frontage(e,t,.94)],.025,0x9da7aa);
    }
  }
  // Keep each tile on the same grade as the adjoining through walk.
  // Join the two footways at both ends and across the doorway.
  const earth=(e,s)=>surfaces.terrain(...surveyToScene(e,s))/SCALE;
  const westGrade=(e,s,kerbY)=>Math.max(earth(e,s)+.085,kerbY);
  for (const [start,end,joined] of [[1715,1717,true],[1717,1730,false],
    [1730,1733,true],[1733,1754,false],[1754,1766,true]]) {
    for (const [a,b] of [[-44,-42],[-42,-40],...(joined ? [[-40,-38],[-38,-36],[-36,null]] : [])]) {
      footway(start,end,s=>{
        const y=kerb(-28,s,-1,.088)[2];
        const edge=b ?? westEdge(s);
        return [[a,s,westGrade(a,s,y)],[edge,s,westGrade(edge,s,y)]];
      },0xb99483);
    }
  }

  // Planting in front of Tin Ka Ping, between the traffic and the walk.
  // Keep the pedestrian entrance open across the paving at S1740.
  function planter(w,e,n,s,colour) {
    const point=(x,t,h)=>frontage(x,t,h);
    const mid=(w+e)/2;
    barriers.push([[w,n],[e,n],[e,s],[w,s]]);
    const cuts=[n,...smooth.map(a=>a[0]).filter(t=>t>n&&t<s),s];
    for (let i=1;i<cuts.length;i++) {
      const a=cuts[i-1],b=cuts[i];
      hedge(point(mid,a,-1.05),point(mid,b,-1.05),e-w,1.43,0xe6e2d6);
      const l=Math.max(a,n+.09),r=Math.min(b,s-.09);
      if (l<r) hedge(point(mid,l,.38),point(mid,r,.38),e-w-.16,.34,colour);
    }
  }
  for (const [n,s] of [[1713.3,1718.5],[1718.56,1723.5],[1723.56,1728.5],
    [1728.56,1733.5],[1733.56,1738.75],[1742,1746.5],[1746.56,1752.3]]) {
    planter(-14.31,-13.28,n,s,0x486e32);
  }
  planter(-11.2,-10.4,1713.4,1717.32,0x5f7f37);

  const crossings=[1709.5,1754.7];
  for (const s of crossings) {
    footway(s-2,s+2,t=>[kerb(-28,t,1,.049),kerb(-17,t,-1,.049)],0xaaa9a5);
  }
  // Match the depth bias on the adjoining road markings. Otherwise the
  // asphalt hides the crossings at shallow viewing angles.
  const paintStart=positions.length;
  for (const s of crossings) {
    for (const e of [-28,-17]) {
      for (let i=0;i<6;i++) {
        const x=e-2.17+.79*i;
        stripe(x,s-1,x+.4,s+1,0xffcf61);
      }
    }
  }
  const path=new THREE.BufferGeometry();
  path.setAttribute('position',new THREE.Float32BufferAttribute(paving,3));
  surfaces.add(path,'campus-sidewalks');

  function paint(e,s) { return [e,s,road(e,s)+.032]; }
  function stripe(w,n,e,s,color=0xf1f0df) {
    for (let t=n;t<s;t+=.5) {
      const u=Math.min(s,t+.5);
      face(color,paint(w,t),paint(w,u),paint(e,u),paint(e,t));
    }
  }
  stripe(-31.37,1701.69,-26.53,1702.01);
  for (let i=0;i<6;i++) stripe(-19.84,1760.8+.77*i,-19.65,1761.11+.77*i);
  const yieldCorners=[[-23.13,1762.95],[-20.61,1763.68],[-20.61,1762.22]];
  const yieldInset=[[-22.55,1762.95],[-20.77,1763.48],[-20.77,1762.42]];
  for (let i=0;i<3;i++) {
    const j=(i+1)%3;
    face(0xf1f0df,paint(...yieldCorners[i]),paint(...yieldCorners[j]),
      paint(...yieldInset[j]),paint(...yieldInset[i]));
  }
  const bias={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2};
  const lines=new THREE.BufferGeometry();
  lines.setAttribute('position',new THREE.Float32BufferAttribute(positions.splice(paintStart),3));
  lines.setAttribute('color',new THREE.Float32BufferAttribute(colours.splice(paintStart),3));
  lines.computeVertexNormals();
  const markings=new THREE.Mesh(lines,new THREE.MeshStandardMaterial({
    vertexColors:true,side:THREE.DoubleSide,roughness:.5,...bias,
  }));
  markings.name='library-boulevard-crossings';
  markings.receiveShadow=true;
  group.add(markings);

  const tip=island([[1702.24,-23.04,-21.97],[1702.74,-24.28,-20.9],
    [1703.5,-24.92,-20.21],[1707.42,-25.05,-19.97]]);
  hedge(tip(-22.5,1705.1),tip(-22.5,1707.18),2.2,.58,0x537a2f);
  palm(tip(-22.53,1702.9),10.6);

  // The darker hedge fronts a variegated verge. Keep the two
  // planted strips out of the walks and the cross path to the door.
  for (const [n,s] of [[1717,1730],[1733,1754]]) {
    const w=-39.95, e=-33.52;
    barriers.push([[w,n],[e,n],[e,s],[w,s]]);
    for (const [x,width,h,shade] of [[-33.86,.62,.43,0x693d45],[-34.72,1,.55,0x93a54a],
      [-36.94,3.44,.33,0x477438],[-39.25,1.12,.47,0x547735]]) {
      for (let t=n+.08;t<s-.1;t+=1.5) {
        const at=t=>[x,t,earth(x,t)];
        hedge(at(t),at(Math.min(s-.08,t+1.51)),width,h+.055*Math.sin(t*4),shade);
      }
    }
  }
  const leaves=new THREE.IcosahedronGeometry(1,0).attributes.position;
  for (const [s,top] of [[1718.8,11.7],[1725.9,10.8],[1740.6,9.1],[1749.5,7.7]]) {
    const e=-36.6, y=earth(e,s);
    const r=Math.min(top*.32,3.16);
    trunk([e,s,y],.31,top-r,0x62513b);
    for (let k=0;k<7;k++) {
      const [u,v]=around(e,s,k ? 1.88 : 0,k*tau/6);
      const p=i=>[u+2.94*leaves.getX(i),v+3.04*leaves.getZ(i),
        y+top-r-(k ? r*.49 : 0)+r*leaves.getY(i)];
      for (let i=0;i<leaves.count;i+=3)
        face([0x366535,0x487739,0x5b803e][k%3],p(i),p(i+1),p(i+2));
    }
  }
  // The narrow crowns behind the paired rails end at the entrance
  // canopy. Beyond S1735 the DSM picks up the canopy and façade.
  planter(-10.62,-9.18,1725.1,1735.35,0x425e32);
  for (const [s,top] of [[1726.2,4.2],[1729.1,3.9],[1731.5,3.6],[1734.1,4.1]]) {
    const [e,,y]=frontage(-9.9,s,0);
    trunk([e,s,y],.1,1.55,0x6b5940);
    for (const side of [-1,1]) {
      const r=(top-.84)*.42;
      const p=i=>[e+.49*leaves.getX(i),s+side*.24+.69*leaves.getZ(i),
        y+top-r-(side<0 ? .33 : 0)+r*leaves.getY(i)];
      for (let i=0;i<leaves.count;i+=3)
        face(side<0 ? 0x294931 : 0x386038,p(i),p(i+1),p(i+2));
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
    color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.95,
  }));
  mesh.name='library-boulevard-gardens';
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
  // A single atlas for all four painted legends. Split along the road
  // profile so the first STOP marking follows the crest of Central Avenue.
  if (typeof document==='undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=256;
  canvas.height=512;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle='#f1f0df';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  for (const [i,en,zh] of [[0,'STOP','停'],[256,'SLOW','慢駛']]) {
    ctx.save();
    ctx.scale(1,1.9);
    ctx.font='bold 74px sans-serif';
    ctx.fillText(en,128,(i+68)/1.9,240);
    ctx.restore();
    ctx.font='bold 106px sans-serif';
    ctx.fillText(zh,128,i+188);
  }
  const marks=[],uv=[];
  for (const [e,s,dir] of [[-28.55,1704.35,-1],[-28,1725,-1],[-17,1748,1],[-17,1769.6,1]]) {
    function vertex(side,t) {
      const [x,z,y]=paint(e-dir*side*1.16,s+dir*(2.08-4.16*t));
      const [u,v]=surveyToScene(x,z);
      marks.push(u,y*SCALE,v);
      uv.push((side+1)/2,(s<1710?1:.5)-t/2);
    }
    for (let i=0;i<10;i++) {
      const a=i/10,b=(i+1)/10;
      vertex(-1,a); vertex(-1,b); vertex(1,b);
      vertex(-1,a); vertex(1,b); vertex(1,a);
    }
  }
  const glyphs=new THREE.BufferGeometry();
  glyphs.setAttribute('position',new THREE.Float32BufferAttribute(marks,3));
  glyphs.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const legends=new THREE.Mesh(glyphs,new THREE.MeshBasicMaterial({map:texture,alphaTest:.4,side:THREE.DoubleSide,...bias}));
  legends.name='library-boulevard-markings';
  group.add(legends);
}
