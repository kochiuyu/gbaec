// The two lakes, reed pool and tidal inlet have different bank colours.
// Bake a small colour atlas when the district loads. Distance to the actual
// shore is continuous across the triangles, even in re-entrant corners.
import * as THREE from 'three';

const tile=96, size=tile*2;
// Dark overhanging vegetation, open water, extent of reflected bank (m).
const palette={
  egret: [0x30483c,0x536f70,26],
  reeds: [0x45502d,0x62785d,13],
  tolo:  [0x233f37,0x366365,22],
  inlet: [0x485844,0x447174,11],
};

export function pondWater(parent) {
  const positions=[], uv=[], indices=[], pixels=new Uint8Array(size*size*4);
  function surface(ring,y,key) {
    const [bank,open,width]=palette[key], slot=Object.keys(palette).indexOf(key);
    const left=slot%2*tile, top=Math.floor(slot/2)*tile;
    const outline=ring.map(p=>new THREE.Vector2(...p));
    const box=new THREE.Box2().setFromPoints(outline);
    const {x:x0,y:z0}=box.min;
    const dx=(box.max.x-x0)/(tile-1), dz=(box.max.y-z0)/(tile-1);
    const start=positions.length/3;
    for(const [x,z] of ring) {
      positions.push(x,y,z);
      uv.push((left+.5+(x-x0)/dx)/size,(top+.5+(z-z0)/dz)/size);
    }
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(outline,[]))
      indices.push(start+a,start+c,start+b);

    const segments=ring.map(([x,z],i)=>{
      const [u,v]=ring[(i+1)%ring.length], a=u-x,b=v-z;
      return {x,z,a,b,inv:1/(a*a+b*b||1)};
    });
    const dark=new THREE.Color(bank), light=new THREE.Color(open), tint=new THREE.Color();
    for(let j=0;j<tile;j++) for(let i=0;i<tile;i++) {
      const x=x0+i*dx,z=z0+j*dz;
      let d=width*width;
      for(const edge of segments) {
        const u=x-edge.x,v=z-edge.z;
        const t=Math.min(1,Math.max(0,(u*edge.a+v*edge.b)*edge.inv));
        d=Math.min(d,(u-t*edge.a)**2+(v-t*edge.b)**2);
      }
      // Sheltered edges are darker. Break the reflection up gently,
      // without drawing another waterline inside the pond.
      const ripple=Math.sin(.17*x+.09*z+Math.sin(.12*z))*Math.cos(.34*z-.06*x);
      const sky=Math.sin(.043*x+.019*z+1.8*Math.sin(.076*z))*Math.cos(.031*z-.025*x);
      const t=THREE.MathUtils.smoothstep(Math.sqrt(d)/width+.09*ripple,0,1);
      tint.lerpColors(dark,light,t).multiplyScalar(1+.042*ripple+.088*sky).convertLinearToSRGB();
      const p=((top+j)*size+left+i)*4;
      pixels[p]=Math.round(255*tint.r);
      pixels[p+1]=Math.round(255*tint.g);
      pixels[p+2]=Math.round(255*tint.b);
      pixels[p+3]=255;
    }
  }
  function finish() {
    const map=new THREE.DataTexture(pixels,size,size);
    map.colorSpace=THREE.SRGBColorSpace;
    map.magFilter=map.minFilter=THREE.LinearFilter;
    map.needsUpdate=true;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const material=new THREE.MeshPhongMaterial({map,specular:0x303d41,shininess:17,toneMapped:false});
    material.color.multiplyScalar(1.6);
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name='tai-po-kau-water';
    mesh.userData.noCast=true;
    parent.add(mesh);
  }
  return {surface,finish};
}
