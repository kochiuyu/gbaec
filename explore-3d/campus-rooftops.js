/** Small service structures on exposed, flat roof faces. The baked record
 * uses survey east/south, scene Y in hundredths, bearing, length, depth and
 * treatment. All cells share a single geometry and material. */
import * as THREE from 'three';

export function campusRooftops(root, rows, project, scale) {
  const groups=new Map();
  const geometry=new THREE.BoxGeometry();
  const material=new THREE.MeshLambertMaterial();
  const matrix=new THREE.Matrix4(), size=new THREE.Vector3(), color=new THREE.Color();
  for (const [e,s,level,degrees,length,depth,kind] of rows) {
    const [x,z]=project(e,s);
    const angle=degrees*Math.PI/180, c=Math.cos(angle), d=Math.sin(angle);
    const key=Math.floor(x/150)*32+Math.floor(z/150);
    if (!groups.has(key)) groups.set(key,{base:[],trim:[]});
    const cell=groups.get(key);
    function box(u,y,v,w,h,l,tint,fine=false) {
      const item=[x+scale*(u*c-v*d),level/100+scale*y,z+scale*(v*c+u*d),w,h,l,angle,tint];
      (fine ? cell.trim : cell.base).push(item);
    }
    const run=length-.22, span=depth-.22;
    if (kind===0) {
      // Dark glazed banks with narrow aluminium seams.
      box(0,.17,0,length,.38,depth,0x98a4a5);
      box(0,.39,0,run,.085,span,0x33485b);
      const count=Math.round(length/1.42);
      for (let j=1;j<count;j++) box(run*(j/count-.5),.45,0,.055,.04,span,0xa6b6bb,true);
      box(0,.45,0,run,.04,.06,0xb5c1c6,true);
    } else if (kind===1) {
      // A shared sill, cabinets, louvred tops and pale cross-members.
      box(0,.10,0,length,.26,depth,0x999792);
      const low = (Math.round(e*10) + Math.round(s*10)) % 3 === 0;
      const height = low ? .67 : 1.075;
      box(0,(height+.21)/2,0,run,height-.21,span,low ? 0xd0d4ce : 0xc4c5bd);
      box(0,height+.025,0,run-.3,.07,span-.3,low ? 0xa1a8a6 : 0x859193);
      const count=Math.ceil(run/(low ? 2.65 : 1.9));
      for (let j=1;j<count;j++) box(run*(j/count-.5),height+.07,0,.16,.11,span-.2,0xe2e3df,true);
      if(!low && depth>2.1) box(0,height+.07,0,run-.18,.11,.12,0xdbddd7,true);
    } else {
      // Short service headhouse with a recessed vent and coping.
      const h=depth>2.4 ? 2.24 : 1.46;
      box(0,h/2-.02,0,run,h+.04,span,0xbbb8ac);
      box(0,h+.08,0,length,.17,depth,0xe9e7df);
      box(.15*run,h*.56,-span/2,run*.43,h*.49,.08,0x788182,true);
      box(-.26*run,h+.24,0,run*.26,.18,span*.53,0xadaba4,true);
    }
  }
  const close=[];
  for (const [key,cell] of groups) {
    for(const [type,items] of Object.entries(cell)) {
      if (!items.length) continue;
      const mesh=new THREE.InstancedMesh(geometry,material,items.length);
      mesh.name='campus-roof-'+type+'-'+key;
      mesh.userData.noCast=true;
      mesh.receiveShadow=true;
      items.forEach(([x,y,z,w,h,l,a,tint],i)=>{
        matrix.makeRotationY(-a).scale(size.set(w*scale,h*scale,l*scale)).setPosition(x,y,z);
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,color.setHex(tint));
      });
      mesh.computeBoundingSphere();
      root.add(mesh);
      if(type==='trim') close.push(mesh);
    }
  }
  root.userData.roofDetail=camera=>{
    for (const mesh of close) mesh.visible=mesh.boundingSphere.distanceToPoint(camera.position)<170;
  };
}
