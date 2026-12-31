// Library Boulevard. Island outlines and three circular beds follow the
// 7-NE-22A-1 photo mesh. Street views show the palms, paired clipped hedges
// and broadleaf planting beside Lee Shau Kee. Species and heights are estimates.
import { SCALE, surveyToScene } from './survey-building.js';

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
  function palm(p,h) {
    trunk(p,.18,h,0x897b67);
    const peak=raise(p,h);
    trunk(peak,.15,.74,0x5d823b);
    for (let n=0;n<14;n++) {
      const a=n*2.4+h, l=2.85-.33*(n%3), lift=1.08+.6*(n%3);
      const at=(r,w,y)=>[p[0]+l*r*Math.cos(a)-w*Math.sin(a),
        p[1]+l*r*Math.sin(a)+w*Math.cos(a),peak[2]+y];
      const middle=at(.56,0,lift), tip=at(1,0,lift-2.05);
      for (const side of [-1,1]) {
        const rim=at(.57,side*.41,lift-.38);
        const green=[0x32613a,0x467d44,0x69953c][n%3];
        face(green,peak,middle,rim);
        face(green,middle,tip,rim);
      }
    }
  }
  const median=island([[1711.8,-24.95,-20.1],[1713,-25.2,-19.86],[1723,-25.2,-19.86],
    [1734,-25.2,-19.86],[1744,-25.2,-19.86],[1752,-25.2,-19.86],[1752.7,-24.9,-20.1]]);
  for (const [e,w,h,tint] of [[-24.54,1,.56,0x91ad38],[-23.32,1.46,.8,0x4e762e],
    [-21.68,1.46,.76,0x527c2e],[-20.46,.91,.53,0x87a934]]) {
    for (let s=1712;s<1752;s+=2)
      hedge(median(e,s),median(e,s+2),w,h+(s%6)*.012,tint);
  }
  for (let j=0;j<7;j++) palm(median(-22.48,1714+6.06*j),11.1+(j*7%5)*.65);
  const nose=island([[1757,-25,-19.94],[1758.25,-24.92,-20.1],[1759.55,-23.92,-20.77],[1760.12,-22.88,-21.92]]);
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
    for (let s=from;s<to+.01;s+=.5) {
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
  footway(1703,1757,s=>{
    const lip=kerb(-28,s,-1,.088);
    const edge=-33.46-1.6*Math.max(0,1707-s);
    return [[edge,s,lip[2]],lip];
  },0xbca399);
  footway(1708,1758,s=>{
    const lip=kerb(-17,s,1,.086);
    const width=3+Math.max(0,2-Math.abs(1740-s),2-.4*(s-1708));
    return [lip,[lip[0]+width,s,lip[2]]];
  },0xc2c4c2);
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

  const tip=island([[1704.6,-23.5,-21.53],[1705.6,-24.32,-20.74],[1707.5,-24.83,-20.19]]);
  hedge(tip(-22.5,1705.1),tip(-22.5,1707.18),2.2,.58,0x537a2f);
  palm(tip(-22.51,1706.24),10.1);

  // Leave the east doorway from Lee Shau Kee unobstructed at S1731.5.
  const leaves=new THREE.IcosahedronGeometry(1,0).attributes.position;
  for (const [e,s,h] of [[-34.1,1719,6.6],[-35.2,1726.6,7.4],[-34.8,1739.4,6.9],[-35.3,1748,7.65]]) {
    const [x,z]=surveyToScene(e,s);
    const y=surfaces.height(x,z)/SCALE;
    trunk([e,s,y],.29,h,0x62513b);
    barriers.push(Array.from({length:8},(_,i)=>around(e,s,.32,i*tau/8)));
    for (let k=0;k<6;k++) {
      const [u,v]=around(e,s,k ? 1.91 : 0,k*tau/5);
      const p=i=>[u+3.1*leaves.getX(i),v+3.3*leaves.getZ(i),y+h+(k?0:2.7)+3.24*leaves.getY(i)];
      for (let i=0;i<leaves.count;i+=3)
        face([0x3a6930,0x487c39,0x5b8836][k%3],p(i),p(i+1),p(i+2));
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
