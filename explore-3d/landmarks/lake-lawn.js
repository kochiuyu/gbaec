// Philosophy Path below Chung Chi Tang. The College Lake photographs
// (www.ccc.cuhk.edu.hk/en/content.php?wid=401) show the topiary from the
// water, reading right to left. Local coordinates go east and downhill.
// Each array is a continuous line of clipped shrubs, in a 14 x 14 square.
import { SCALE, surveyToScene } from './survey-building.js';

const motto = [
  // 善
  [[4,.2,5,1.5],[10,.2,9,1.5],[1.8,2,12.2,2],[2.5,4.1,11.5,4.1],
   [1.6,6.1,12.4,6.1],[7,2,7,9],[3,6.4,4.1,8],[11,6.4,10,8],
   [.4,8.9,13.6,8.9],[3,13.8,3,10.7,11,10.7,11,13.8],[3,13.5,11,13.5]],
  // 至
  [[1.1,.7,12.8,.7],[5.5,.9,2,5.4,11,4.8],[9,3,12.3,6.2],
   [7,5.5,7,13.2],[2,9.1,12,9.1],[.3,13.3,13.7,13.3]],
  // 於
  [[2.1,.4,3.5,2.1],[.3,3.4,6.2,3.4],[2.4,3.4,2.1,8,.4,13.3],
   [2.3,6.4,5.3,6.4,4.8,12.3,4.1,13.4,2.6,13],[9.6,.5,8.1,4.2,6.3,6.8],
   [9.6,1.1,11.6,4.6,13.8,6.5],[8.6,7,11.1,9.3],[8.1,10.9,11.8,13.5]],
  // 止
  [[7.2,.4,7.2,13],[7.2,5.4,12.9,5.4],[2.6,4.5,2.6,13.1],[.3,13.2,13.7,13.2]],
];

// Drape the strokes over the bank. Top and side faces share the same
// irregular clipped edge. Connecting the samples avoids gaps on slopes.
function addTopiary(THREE,group,point) {
  const vertices=[], colours=[];
  const leaf=new THREE.Color(0x74973c), stem=new THREE.Color(0x375529);
  const face=(a,b,c,d,colour)=>{
    for (const p of [a,b,c,c,b,d]) {
      vertices.push(...p.toArray());
      colours.push(colour.r,colour.g,colour.b);
    }
  };
  let k=0;
  for (const [index,glyph] of motto.entries()) {
    const position=(u,v)=>{
      const e=519.6+index*7.65+u*.36;
      return [e,2080.8+.12*(e-519)+(v-7)*.29];
    };
    for (const line of glyph) {
      for (let j=2;j<line.length;j+=2) {
        const [e,s]=position(line[j-2],line[j-1]);
        const [x,z]=position(line[j],line[j+1]);
        const len=Math.hypot(x-e,z-s), dx=(x-e)/len, dz=(z-s)/len;
        const count=Math.ceil(len/.3);
        let last;
        for (let i=0;i<=count;i++) {
          const t=(len+.2)*i/count-.1;
          const width=.176+.012*Math.sin(++k*9.1), height=.29+.019*Math.cos(k*3.9);
          const edge=side=>point(e+dx*t-dz*side,s+dz*t+dx*side,height);
          const a=edge(-width), b=edge(width);
          const c=a.clone(), d=b.clone();
          c.y-=.48*SCALE;
          d.y-=.48*SCALE;
          if (last) {
            const [l,r,u,v]=last;
            face(l,r,a,b,leaf.clone().multiplyScalar(.91+.09*Math.sin(k*1.9)));
            face(l,u,a,c,stem);
            face(r,v,b,d,stem);
          }
          if (i===0 || i===count) face(a,b,c,d,stem);
          last=[a,b,c,d];
        }
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geo.computeVertexNormals();
  const hedge=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    vertexColors:true,side:THREE.DoubleSide,roughness:.98,
  }));
  hedge.name='chung-chi-motto';
  hedge.receiveShadow=true;
  group.add(hedge);
}

// The line of cypresses is on the water side of the walk. Crown centres
// and heights come from the 7-NE-22A surface, adjusted for trunk clearance
// on the two diverging paths. Branch shapes and furniture positions are
// approximate under the trees.
const cypresses=[
  [498.1,2093.7,14.4],[504.8,2090.6,16.6],[510.2,2091.2,13.7],
  [518.4,2090.4,15.3],[522.9,2091.1,17.2],[528.5,2091.5,12.1],
  [535.3,2091.7,13.5],[552.1,2093.4,15.6],[561.8,2095.8,11.4],
];

export function addLakeLawn(THREE,group,getGroundY) {
  const point=(e,s,h=0)=>{
    const [x,z]=surveyToScene(e,s);
    return new THREE.Vector3(x,getGroundY(x,z)+h*SCALE,z);
  };
  addTopiary(THREE,group,point);
  const boxes=[], stems=[], leaves=[];
  function part(batch,base,x,y,z,w,h,d,tint,yaw=0) {
    const matrix=new THREE.Matrix4().makeRotationY(yaw);
    matrix.scale(new THREE.Vector3(w*SCALE,h*SCALE,d*SCALE));
    matrix.setPosition(base.x+x*SCALE,base.y+y*SCALE,base.z+z*SCALE);
    batch.push([matrix,tint]);
  }
  const black=0x282d2c;
  for (const [e,s] of [[488.4,2092.6],[513.25,2084.6],[519.4,2088.8],[537.6,2091.55]]) {
    const base=point(e,s);
    for (const [mid,r,h] of [[.14,.19,.51],[1.22,.084,1.81],[.42,.13,.092],
      [2.07,.15,.076],[2.15,.31,.065],[2.61,.39,.057],[2.71,.13,.16]]) {
      part(stems,base,0,mid,0,r,h,r,black);
    }
    part(boxes,base,0,2.38,0,.232,.405,.232,0xeee5c9);
    for (const x of [-.122,.122]) for (const z of [-.122,.122])
      part(boxes,base,x,2.38,z,.024,.42,.024,black);
  }
  // Stone seats on the west bank and a backless timber bench further east.
  for (const e of [483.6,485.25,486.9]) {
    part(leaves,point(e,2092.6-.16*(e-483.6)),0,.13,0,.82,.38,.51,0x998b86,.14);
  }
  for (let n=0;n<25;n++) {
    const e=477+.49*n, s=2095.2-.17*(e-477);
    part(leaves,point(e,s),0,.3,0,.53,.47,.45,n%3===1?0x41622d:0x355a31,n);
  }
  const angle=.29, centre=point(559.6,2094.8);
  const feet=[-.65,.65].map(x=>point(559.6+x*Math.cos(angle),2094.8+x*Math.sin(angle)));
  centre.y=Math.max(...feet.map(p=>p.y));
  for (const foot of feet) {
    const height=(centre.y-foot.y)/SCALE+.54;
    part(boxes,foot,0,height/2-.12,0,.11,height,.31,0x382d23,-angle);
  }
  for (const d of [-.15,0,.15])
    part(boxes,centre,-d*Math.sin(angle),.445,d*Math.cos(angle),1.96,.068,.136,0x78523b,-angle);
  // Flared bases, long clear trunks and a tapering crown in summer leaf.
  for (const [n,[e,s,h]] of cypresses.entries()) {
    const root=point(e,s), bark=0x684933;
    part(stems,root,0,.23,0,.59,.99,.59,bark);
    part(stems,root,0,h*.28,0,.405,h*.56,.405,bark);
    part(stems,root,0,h*.67,0,.22,h*.53,.22,bark);
    for (let i=0;i<16;i++) {
      const t=i/15, a=n+i*2.4, radius=h*(.066+.066*Math.sin(Math.PI*(.2+.79*t)));
      const spread=h*(.106-.092*t);
      const x=Math.sin(a)*spread, y=h*(.31+.61*t), z=Math.cos(a)*spread;
      if (i<8) {
        const rise=spread*.45, length=Math.hypot(spread,rise);
        const branch=new THREE.Matrix4().makeRotationFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),
            new THREE.Vector3(x,rise,z).normalize()));
        branch.scale(new THREE.Vector3(.1*SCALE,length*SCALE,.1*SCALE));
        branch.setPosition(root.x+x*.5*SCALE,root.y+(y-rise*.5)*SCALE,root.z+z*.5*SCALE);
        stems.push([branch,bark]);
      }
      part(leaves,root,x,y,z,
        radius,.85*radius,radius*.88,[0x436329,0x507433,0x69843d,0x4f7136][(i+n)%4],a);
    }
  }
  for (const [name,batch,geometry] of [
    ['furniture',boxes,new THREE.BoxGeometry()],
    ['posts',stems,new THREE.CylinderGeometry(.46,.5,1,8)],
    ['cypresses',leaves,new THREE.IcosahedronGeometry(1,0)],
  ]) {
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({roughness:.94}),batch.length);
    batch.forEach(([matrix,tint],i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new THREE.Color(tint));
    });
    mesh.name='philosophy-path-'+name;
    mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
}
