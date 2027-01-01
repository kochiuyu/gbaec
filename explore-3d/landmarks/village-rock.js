import { SCALE } from './survey-building.js';

// Profiles across the exposed western face. Southings run from the toe
// to the lip. The intermediate controls follow the 94 and 96 mPD
// contours from 7NE22A, checked against the textured model and roadside
// photos. The surface folds back below the shrubs at a variable height.
const outcrop = [
  // east, toe, 94 m, 96 m, lip south, lip height
  [516.6,1696.7,1695.1,1693.3,1691.1,97.85],
  [518,1696.55,1695.04,1693.5,1691.4,97.86],
  [520,1696.12,1694.87,1693.48,1691.35,97.89],
  [522,1695.28,1694.25,1692.96,1690.94,98.08],
  [524,1694.39,1693.44,1692.75,1690.55,97.82],
  [526,1693.65,1693.11,1692.34,1690.51,97.46],
  [528,1692.93,1692.74,1691.74,1690.24,97.19],
  [530,1692.19,1692.05,1691.41,1690.17,96.86],
  [532,1691.46,1691.26,1690.55,1689.13,96.75],
  [534,1690.71,1690.43,1689.25,1688.02,96.87],
  [536,1689.97,1689.79,1688.42,1687.51,96.82],
  [538,1689.23,1688.86,1687.35,1686.84,97.04],
  [539.5,1688.68,1688.25,1687.49,1686.98,97.43],
  [541.15,1688.22,1687.78,1687.21,1686.61,97.44],
];

// The roadside face is steeper than the bare-earth grid. Close the
// gap between its projected toe and the grid in Ground view as well.
export const cutFeet = [
  [...outcrop.map(([e,s])=>[e,s]), ...outcrop.map(([e,s])=>[e,s-1.55]).reverse()],
  [[543.3,1686.85],[553.58,1681.71],[553.58,1680.7],[543.3,1685.85]],
];

export function addVillageRock(THREE,root,point,ground,tube,leaves) {
  addNettedFace(THREE,root,point,ground,tube,leaves);
  // Build one continuous surface, folding the edges below the existing
  // bank. Inclined splits run across several courses. The joint pattern
  // is illustrative and never projects out into the parking bays.
  const positions=[],colors=[];
  let seed=1472;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grey=new THREE.Color(0x786d64), brown=new THREE.Color(0x40352f);
  function triangle(a,b,c,shade) {
    for(const p of [a,b,c]) {
      positions.push(p.x,p.y,p.z);
      colors.push(p.r*shade,p.g*shade,p.b*shade);
    }
  }
  const cols=76,rows=20;
  let last;
  for (let j=0;j<=rows;j++) {
    const row=[];
    for (let i=0;i<=cols;i++) {
      const u=i/cols,v=j/rows;
      const edge=Math.min(i,cols-i,j,rows-j);
      const shift=.22*Math.sin(i*.52+v*3)+.15*random()-.075;
      const e=516.6+24.55*u+shift*Math.min(edge/3,1);
      const k=outcrop.findIndex((p,n)=>n>0 && p[0]>=e);
      const a=outcrop[k-1], b=outcrop[k];
      const at=n=>a[n]+(b[n]-a[n])*(e-a[0])/(b[0]-a[0]);
      const lip=at(5);
      const h=91.68+(lip-91.68)*v + (edge ? .24*(random()-.5)+.085*Math.cos(i+j*.2) : 0);
      const t=h<94 ? 1+(h-91.68)/2.32 : h<96 ? 2+(h-94)/2 : 3+(h-96)/(lip-96);
      const band=Math.min(3,Math.floor(t));
      const s=at(band)+(at(band+1)-at(band))*(t-band);
      // Keep the stepped drain clear. The two faces end at its cheeks.
      const gutter=522.65-(h-93)*.26;
      const seam=1.85*i+v*5.4+Math.sin(.81*i)-.75*Math.cos(.4*j+i*.24);
      const crack=(.5+.5*Math.cos(seam))**6;
      const lipShadow=(.5+.5*Math.cos(.35*i+1.59*j+1.8*Math.sin(.3*i+.5*j)))**6;
      // The projecting slab just west of the pipes has a dark undercut.
      const slab=Math.max(0,1-((e-539)/1.6)**2)*(h>95.4?.53:-.2);
      const coarse=.19+.095*Math.sin(i*2.2+j*.23)+.24*random()-.24*crack-.18*lipShadow+slab;
      const south=Math.min(at(1),s+coarse) - Math.max(0,1-Math.abs(gutter-e)/.69)*.42;
      const top=edge ? Math.max(h,ground(e,south)+.045) : Math.min(h,ground(e,south))-.24;
      const {x,y,z}=point([e,south,top]);
      const tint=brown.clone().lerp(grey,.18+.25*random()+.24*Math.cos(.3*i-.24*j)+v*.24);
      tint.multiplyScalar(Math.max(.12,1-.64*crack-.42*lipShadow+Math.min(slab,0)));
      // Small plants grow from cracks and trail over the upper lip.
      if (edge && Math.abs(gutter-e)>1 && ((j===rows-1 && i%4===1) ||
          (j>3 && j<rows-3 && crack>.68 && lipShadow>.59))) {
        for (let n=0;n<4;n++) {
          const size=(j===rows-1 ? .29 : .12)*SCALE;
          const frame=new THREE.Matrix4().makeRotationY(i+n);
          frame.scale(new THREE.Vector3(size*1.35,size*(.67+.35*n),size));
          leaves.push([frame.setPosition(x+size*(n-1.5),y-size*.26*n,z+.045),[0x46562a,0x5d6836,0x4a5a31,0x647239][n]]);
        }
      }
      const vert={x,y,z,r:tint.r,g:tint.g,b:tint.b};
      row.push(vert);
      if (i && j) {
        const p=last[i-1],q=last[i],r=row[i-1];
        if ((i+j)%3) {
          triangle(p,q,r,.69+.35*random());
          triangle(r,q,vert,.8+.34*random());
        } else {
          triangle(p,q,vert,.69+.35*random());
          triangle(vert,r,p,.8+.34*random());
        }
      }
    }
    last=row;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const rock=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.96,side:THREE.DoubleSide,
  }));
  rock.name='village-cut-west';
  rock.receiveShadow=true;
  root.add(rock);
}

// The lower face east of the blue valves is draped in steel mesh.
// Fit the toe behind the parallel bay, then return the ends and crest
// into the ground. The diamonds share the rock material so that distant
// views can use mipmaps instead of drawing individual wires.
function addNettedFace(THREE, root, point, ground, tube, leaves) {
  const n=64, pixels=new Uint8Array(4*n*n);
  for (let i=0; i<n*n; i++) {
    const x=i%n, y=Math.floor(i/n);
    const edge=Math.min((x+y)%n, (x-y+n)%n);
    const shade=edge<3 ? 155 : 255;
    pixels.set([shade,shade,shade,255],i*4);
  }
  const net=new THREE.DataTexture(pixels,n,n);
  net.wrapS=net.wrapT=THREE.RepeatWrapping;
  net.magFilter=THREE.LinearFilter;
  net.minFilter=THREE.LinearMipmapLinearFilter;
  net.generateMipmaps=true;
  net.needsUpdate=true;

  // Height samples from the 7-NE-22A model and the kerb line. The
  // reconstructed rock texture, wire pitch and tie spacing are estimates.
  const positions=[],uv=[],colours=[];
  const nx=24, ny=13;
  let seed=351;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rows=[];
  for (let j=0;j<=ny;j++) {
    const row=[];
    for (let i=0;i<=nx;i++) {
      const u=i/nx, v=j/ny;
      const e=543.3+10.28*u+.24*(rand()-.5);
      const s=1687-.5*(e-543)-2.80*v+.16*(rand()-.5);
      const y=ground(e,s);
      const edge=!j || j===ny || !i || i===nx;
      const h=edge ? y-.12 : Math.max(y+.06,91.98+6.48*v+.17*u+.35*(rand()-.5));
      row.push([e,s,h]);
    }
    rows.push(row);
  }
  function triangle(a,b,c) {
    const stone=new THREE.Color(0x493e37).lerp(new THREE.Color(0x958476),rand()*.67);
    for (const p of [a,b,c]) {
      positions.push(...point(p).toArray());
      colours.push(stone.r,stone.g,stone.b);
      // Project along the bay and uphill to avoid skew across the ledges.
      uv.push(((p[0]-543)*.894-(p[1]-1687)*.447)/.165,
        ((p[2]-92)*.92-((p[0]-543)*.447+(p[1]-1687)*.894)*.39)/.215);
    }
  }
  for (let j=1;j<=ny;j++) {
    for (let i=1;i<=nx;i++) {
      const a=rows[j-1][i-1], b=rows[j-1][i], c=rows[j][i], d=rows[j][i-1];
      triangle(a,b,c);
      triangle(c,d,a);
    }
    for (const i of [5,10,15,20]) {
      const raised=([e,s,h])=>[e+.018,s+.036,h+.021];
      tube(raised(rows[j-1][i]),raised(rows[j][i]),.026,0x5f655f);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    map:net,vertexColors:true,roughness:.95,side:THREE.DoubleSide,
  }));
  mesh.receiveShadow=true;
  mesh.name='village-cut-netting';
  root.add(mesh);
  // Scrub hangs from the lip and climbs up beside the valve block.
  for (let j=2;j<ny;j++) {
    for (let i=1;i<nx;i++) {
      if (i>2 && i<21 && j<10+rand()*2) continue;
      const [e,s,h]=rows[j][i], r=(.22+rand()*.32)*SCALE;
      const frame=new THREE.Matrix4().makeRotationY(rand()*Math.PI);
      frame.scale(new THREE.Vector3(r*1.2,r*1.1,r));
      leaves.push([frame.setPosition(point([e,s+.09,h+.04])),[0x405121,0x344820,0x646a37][i%3]]);
    }
  }
}
