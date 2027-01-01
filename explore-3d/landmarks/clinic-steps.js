import { SCALE, surveyToScene } from './survey-building.js';
import { railTube } from './library-rails.js';
import { CLINIC_PATH, CLINIC_SIDE, sidePoint } from './clinic-site.js';

const mix = (a,b,t) => a.map((x,i)=>x+t*(b[i]-x));
const up = ([x,z,y],h) => [x,z,y+h];
const span = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);

// A common cross section through each bend keeps both sides of the
// turning landings continuous. The two rails follow the same mitres.
function section(p,i,line) {
  function normal(a,b) {
    const d=span(a,b);
    return [(a[1]-b[1])/d,(b[0]-a[0])/d];
  }
  const before=i ? normal(line[i-1],p) : normal(p,line[i+1]);
  const [x,y]=before;
  const [u,v]=line[i+1] ? normal(p,line[i+1]) : before;
  const k=.73/(1+x*u+y*v);
  return [-k,k].map(t=>[p[0]+t*(x+u),p[1]+t*(y+v),p[2]]);
}

export function addClinicSteps(THREE,group,surfaces,barriers,stats) {
  const palette=new Map(), batches=new Map();
  function quad(kind,color,a,b,c,d) {
    if (!batches.has(kind)) batches.set(kind,{positions:[],colors:[]});
    const {positions,colors}=batches.get(kind);
    if (!palette.has(color)) palette.set(color,new THREE.Color(color));
    const tint=palette.get(color);
    for(const [e,s,h] of d ? [a,b,c,a,c,d] : [a,b,c]) {
      const [x,z]=surveyToScene(e,s);
      positions.push(x,(h-12)*SCALE,z);
      colors.push(tint.r,tint.g,tint.b);
    }
  }
  const detail=(...args)=>quad('detail',...args);
  const grey=0xb6aea0, stone=0xdbd3c1, metal=0x687677;
  const base=([e,s])=>[e,s,surfaces.terrain(...surveyToScene(e,s))/SCALE+11.86];
  const sections=CLINIC_PATH.map(section);

  // The west return and exposed treads show in 7-NE-22A tile 5.
  // Counts fit the measured levels and run lengths. The tree-covered
  // rear flight and rail dimensions cannot be counted from above.
  const counts={2:8,4:5,7:6,11:18};
  for(let i=1;i<sections.length;i++) {
    const [a,b]=sections[i-1], [c,d]=sections[i];
    const count=counts[i], n=count || 1;
    const length=span(CLINIC_PATH[i-1],CLINIC_PATH[i]);
    for(let j=0;j<n;j++) {
      const l=mix(a,c,j/n), r=mix(b,d,j/n);
      const p=mix(a,c,(j+1)/n), q=mix(b,d,(j+1)/n);
      if(count) {
        const rise=p[2]-l[2];
        detail(grey,l,r,up(r,rise),up(l,rise));
        // Stripe the upper edge of the riser on either pitch.
        const lip=f=>[f[0],f[1],Math.max(l[2],p[2])+.004];
        const inset=.13*Math.sign(rise);
        detail(0xf1ebd9,lip(l),lip(r),lip(mix(r,q,inset)),lip(mix(l,p,inset)));
        l[2]=p[2]; r[2]=q[2];
      }
      quad(count?'steps':'path',count?stone:0xc6beb1,l,r,q,p);
      for(const [t,u] of [[l,p],[r,q]]) detail(grey,t,u,base(u),base(t));
    }
    stats.length+=length;
    if(count) {
      stats.steps+=count;
      stats.stairs++;
      stats.features.push([i===11?150007020:150007438,count,length,'clinic-steps']);
    } else stats.paths++;
  }

  for(const [l,r] of [sections[0],sections.at(-1)]) detail(grey,l,r,base(r),base(l));

  function rail(points) {
    for(const h of [.48,.94]) railTube(THREE,detail,points.map(p=>up(p,h)),.024,metal);
    for(let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i], len=span(a,b);
      if(len<.01) continue;
      const count=Math.ceil(len/1.45);
      for(let j=i===1?0:1;j<=count;j++) {
        const p=mix(a,b,j/count);
        railTube(THREE,detail,[up(p,-.2),up(p,.94)],.029,metal);
      }
      const x=.034*(b[1]-a[1])/len, z=.034*(a[0]-b[0])/len;
      const side=([e,s],d)=>[e+x*d,s+z*d];
      barriers.push([side(a,-1),side(a,1),side(b,1),side(b,-1)]);
    }
  }
  for(const side of [0,1]) {
    rail(sections.slice(1,8).map(pair=>pair[side]));
    rail(sections.slice(10,12).map(pair=>pair[side]));
  }
  // A quarter turn behind the brick footway. The small first run,
  // long return and greenish metal handrails are visible in the image.
  // The hidden last nosing and exact rises are fitted to the door.
  function slab(a,b,c,d,kind='path') {
    quad(kind,stone,a,b,c,d);
    for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]]) detail(grey,p,q,base(q),base(p));
  }
  function level(u,v,x,z,h) {
    slab(sidePoint(u,v,h),sidePoint(x,v,h),sidePoint(x,z,h),sidePoint(u,z,h));
  }
  function flight(a,b,c,d,count) {
    for(let i=1;i<=count;i++) {
      const p=mix(a,c,i/count), q=mix(b,d,i/count);
      const l=mix(a,c,(i-1)/count), r=mix(b,d,(i-1)/count);
      l[2]=p[2]; r[2]=q[2];
      slab(l,r,q,p,'steps');
      const lip=f=>up(f,.005);
      detail(0xf2ecde,lip(l),lip(r),lip(mix(r,q,.14)),lip(mix(l,p,.14)));
    }
    stats.steps+=count;
    stats.stairs++;
    stats.features.push(['B396953111201062A0',count,span(a,c),'clinic-side-steps']);
  }
  level(7.1,-5,13.6,.01,72.96);
  flight(sidePoint(11.2,-3.25,72.96),sidePoint(12.9,-3.25,72.96),
    sidePoint(11.2,-2.35,73.44),sidePoint(12.9,-2.35,73.44),3);
  level(11.2,-2.35,12.9,-.55,73.44);
  flight(sidePoint(11.2,-2.35,73.44),sidePoint(11.2,-.55,73.44),
    sidePoint(9.1,-2.35,74.56),sidePoint(9.1,-.55,74.56),7);
  level(7.3,-2.35,9.1,.01,74.56);
  rail([sidePoint(11.2,-3.25,72.96),sidePoint(11.2,-2.35,73.44),
    sidePoint(9.1,-2.35,74.56),sidePoint(7.3,-2.35,74.56),sidePoint(7.3,-.15,74.56)]);
  rail([sidePoint(12.9,-3.25,72.96),sidePoint(12.9,-2.35,73.44),
    sidePoint(12.9,-.55,73.44),sidePoint(11.2,-.55,73.44),sidePoint(9.1,-.55,74.56)]);
  stats.paths+=3;
  stats.length+=CLINIC_SIDE.slice(1).reduce((len,p,i)=>len+span(CLINIC_SIDE[i],p),0);
  for(const [kind,{positions,colors}] of batches) {
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geom.computeVertexNormals();
    if(kind!=='detail') surfaces.add(geom,kind);
    const mesh=new THREE.Mesh(geom,new THREE.MeshStandardMaterial({
      vertexColors:true,side:THREE.DoubleSide,roughness:.85,
    }));
    mesh.name='clinic-'+kind;
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
}
