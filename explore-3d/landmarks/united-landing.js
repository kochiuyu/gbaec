// United Road, above staircase 150007548. The LandsD 7-NE-17C photo
// mesh gives the outline. The roadside panoramas show the brick paving,
// pale mesh panels and striped mirror post. Hardware sizes are estimates.
import { SCALE, surveyToScene } from './survey-building.js';

const apron = [
  // East, kerb, rear edge, finished level in mPD. The two central
  // stations coincide with the posts either side of the stair opening.
  [54.8,1649.3,1651.03,138.14], [57.2,1648.97,1651.45,138.2],
  [59.7,1648.6,1652.16,138.22], [62.38,1648.31,1653.28,138.22],
  [63.63,1648.18,1653.63,138.22], [65.5,1648,1654.65,138.22],
];

function brickwork(THREE) {
  // Offset alternate rows by half a brick. Repeating 80 cm square.
  const pixels = new Uint8Array(128 * 128 * 4);
  const shades = [0xaf6656,0xad6759,0xb56e5a,0xaa6254,0xb86e5f];
  for (let y=0; y<128; y++) for (let x=0; x<128; x++) {
    const j=Math.floor(y/16), u=(x+16*(j%2))%128, i=Math.floor(u/32);
    const rgb = u%32 && y%16 ? shades[(i+j*3+i*i+j*j)%shades.length] : 0x834d41;
    const k=(128*y+x)*4;
    pixels[k]=rgb>>16;
    pixels[k+1]=rgb>>8;
    pixels[k+2]=rgb;
    pixels[k+3]=255;
  }
  const map = new THREE.DataTexture(pixels,128,128);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function addUnitedLanding(THREE, group, surfaces, barriers) {
  const deck=[], uv=[], edge=[], metal=[], wire=[];
  function face(batch, a, b, c, d) {
    for (const [e,s,h] of [a,b,c,a,c,d]) {
      const [x,z] = surveyToScene(e,s);
      batch.push(x,(h-12)*SCALE,z);
      if (batch === deck) uv.push((e-60)/.8,(s-1650)/.8);
    }
  }
  function side(a,b) {
    const base = ([e,s,h]) => [e,s,Math.min(h-.15,surfaces.terrain(...surveyToScene(e,s))/SCALE+11.95)];
    face(edge,a,b,base(b),base(a));
  }
  const front = ([e,s,,h]) => [e,s,h];
  const rear = ([e,,s,h]) => [e,s,h];
  for (let i=1; i<apron.length; i++) {
    const a=apron[i-1], b=apron[i];
    face(deck,front(a),rear(a),rear(b),front(b));
    side(rear(a),rear(b));
    side(front(a),front(b));
  }
  side(front(apron[0]),rear(apron[0]));
  // Fill the gap between the UC Down pavement and the two branches.
  // Taper the south arm onto the crest walk, clear of the first tread.
  const last=apron.at(-1);
  const tip=[68.9,1647.76,138.24], corner=[68.9,1650.64,138.24];
  const fork=[65.5,1650.92,138.22], inside=[67,1656.99,138.26], outside=[68.54,1656.04,138.3];
  face(deck,front(last),fork,corner,tip);
  face(deck,fork,rear(last),inside,outside);
  for (const [a,b] of [[front(last),tip],[tip,corner],[corner,fork],[fork,outside],
    [outside,inside],[inside,rear(last)]]) side(a,b);

  // The panel rails follow the same footprint used to stop walkers.
  function panel(a,b,high,start=false) {
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const nx=(a[1]-b[1])/len, nz=(b[0]-a[0])/len;
    function at(t,h,w=0) {
      return [a[0]+(b[0]-a[0])*t+nx*w,a[1]+(b[1]-a[1])*t+nz*w,a[2]+(b[2]-a[2])*t+h];
    }
    barriers.push([at(0,0,-.04),at(1,0,-.04),at(1,0,.04),at(0,0,.04)].map(p=>p.slice(0,2)));
    function bar(t,u,h,k) {
      const ring=[at(t,h,-.025),at(u,h,-.025),at(u,h,.025),at(t,h,.025)];
      const upper=ring.map(([e,s,y])=>[e,s,y+k-h]);
      for (let i=0; i<4; i++) {
        const j=(i+1)%4;
        face(metal,ring[i],ring[j],upper[j],upper[i]);
      }
      face(metal,...upper);
    }
    const n=Math.ceil(len/2.25);
    for (let i=start?0:1; i<=n; i++) bar(i/n-.028/len,i/n+.028/len,0,high?1.24:1);
    bar(0,1,.08,.125);
    bar(0,1,.955,1);
    if (high) bar(0,1,1.2,1.24);
    for (let h=.18; h<.95; h+=.062)
      face(wire,at(0,h),at(1,h),at(1,h+.006),at(0,h+.006));
    for (let d=.075; d<len; d+=.075) {
      const t=d/len, u=(d+.006)/len;
      face(wire,at(t,.12),at(u,.12),at(u,.96),at(t,.96));
    }
  }
  for (let i=1; i<=3; i++) panel(rear(apron[i-1]),rear(apron[i]),false,i===1);
  panel(rear(apron[4]),rear(last),true,true);
  panel(rear(last),inside,true);

  // At the foot of the stair, keep the bin, drain box and lamp at
  // the back of the brick walk. All dimensions here are approximate.
  const iron=[], blue=[], hedge=[], leaves=[];
  const footY=surfaces.height(...surveyToScene(-42.82,1691.48),Infinity,'campus-sidewalks');
  if (Number.isFinite(footY)) {
    const foot=footY/SCALE+12;
    function box(batch,e,s,w,d,h,k,solid=false) {
      const base=[[e-w/2,s-d/2],[e+w/2,s-d/2],[e+w/2,s+d/2],[e-w/2,s+d/2]];
      if (solid) barriers.push(base);
      const bottom=base.map(p=>[...p,foot+h]), top=base.map(p=>[...p,foot+k]);
      for (let i=0;i<4;i++) {
        const j=(i+1)%4;
        face(batch,bottom[i],bottom[j],top[j],top[i]);
      }
      face(batch,...top);
    }
    box(iron,-44.44,1690.28,.19,.19,-.3,.38,true);
    box(metal,-44.44,1690.28,.105,.105,.38,6.45);
    box(metal,-44.44,1691.05,.08,1.62,6.37,6.45);
    box(metal,-44.44,1692.1,.31,.86,6.31,6.46);
    box(wire,-41.58,1690.84,.48,.42,-.18,.93,true);
    box(blue,-41.58,1691.055,.39,.015,.13,.72);
    box(iron,-41.58,1691.055,.37,.015,.73,.85);
    box(edge,-40.66,1690.88,1,.56,-.2,.56,true);
    box(iron,-40.66,1690.88,.84,.44,.56,.57);
    for (let i=-7;i<=7;i++) box(wire,-40.66+i*.055,1690.88,.017,.44,.57,.58);
    box(iron,-42.8,1691.14,1.66,.2,.006,.014);
    for (let i=-15;i<=15;i++) box(wire,-42.8+i*.052,1691.14,.018,.2,.014,.019);

    // The low planted wall follows the fall of the road below the
    // suspended flights. Keep its top clear of the lowest treads.
    const crown=new THREE.IcosahedronGeometry(1).attributes.position;
    const bank = e => {
      const s=1690.68+(e+40.2)*.07;
      const pavement=surfaces.height(...surveyToScene(e,s+1.13),Infinity,'campus-sidewalks');
      return [e,s,(Number.isFinite(pavement) ? pavement/SCALE+12 : foot-.09*(e+40.2))+.41];
    };
    let a=bank(-40.2);
    for (let n=1;n<=24;n++) {
      const b=bank(-40.2+n*.36);
      const back=([e,s,y])=>[e,s-1.1,y], base=([e,s,y])=>[e,s,y-.96];
      face(n%3 ? edge : wire,a,b,base(b),base(a));
      face(edge,a,b,back(b),back(a));
      if (n===1) face(edge,a,base(a),base(back(a)),back(a));
      if (n===24) face(edge,b,base(b),base(back(b)),back(b));
      const [u,v]=surveyToScene(a[0]+.18,a[1]-.54);
      const h=(a[2]-12+.12)*SCALE;
      const bush=n%3 ? hedge : leaves;
      for (let i=0;i<crown.count;i++) {
        bush.push(u+crown.getX(i)*.48*SCALE,h+crown.getY(i)*(.32+.07*(n%4))*SCALE,
          v+crown.getZ(i)*.53*SCALE);
      }
      a=b;
    }
    const wall=[bank(-40.2),bank(-31.56)].map(p=>p.slice(0,2));
    // Only the front lip is at pavement level. The stairs cross over the bed.
    barriers.push([...wall,...wall.map(([e,s])=>[e,s-.06]).reverse()]);
  }

  function mesh(name,geo,props) {
    const item=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({roughness:.85,...props}));
    item.name='united-landing-'+name;
    item.receiveShadow=true;
    group.add(item);
    return item;
  }
  for (const [name,data,color] of [['brick',deck,0xffffff],['edge',edge,0x938579],
    ['frame',metal,0xd8d9ce],['wire',wire,0xa1a59f],['grates',iron,0x313b3a],['bin',blue,0x3680a7],
    ['hedge',hedge,0x426337],['leaves',leaves,0x647839]]) {
    if (!data.length) continue;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
    geo.computeVertexNormals();
    const props={color,side:THREE.DoubleSide};
    if (data===deck) {
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      props.map=brickwork(THREE);
      surfaces.add(geo,'path');
    }
    mesh(name,geo,props);
  }

  // Convex mirror just west of the stair. The pale and dark bands
  // alternate on its post. Keep the opening free on both sides.
  const e=61.72, s=1653.25;
  const [x,z]=surveyToScene(e,s);
  barriers.push([[e-.05,s-.05],[e+.05,s-.05],[e+.05,s+.05],[e-.05,s+.05]]);
  for (let j=0; j<7; j++) {
    const r=.051*SCALE;
    const post=mesh('pole',new THREE.CylinderGeometry(r,r,.39*SCALE,8),{color:j%2?0xedeae0:0x343536});
    post.position.set(x,(137.91-12+.39*j)*SCALE,z);
  }
  for (const [name,r,shift,color] of [['rim',.45,0,0xa73a23],['glass',.405,-.044,0x9cb9c2]]) {
    const disc=mesh(name,new THREE.SphereGeometry(r*SCALE,20,12),{color,roughness:.21});
    disc.scale.z=.24;
    disc.position.set(x,(140.56-12)*SCALE,z+shift*SCALE);
    disc.rotation.set(-.14,-.2,0);
  }
}
