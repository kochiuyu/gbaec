import { lakeHeight } from './lake-site.js';
import { surveyToScene, SCALE } from './survey-building.js';
import { crescent, roadSection } from './ying-site.js';

// CEDD 7-NE-22A/B crown peaks, checked against the LandsD orthophoto.
// The trunks are inferred. On the stair bank and the island, place the
// stems behind the retaining walls, clear of the lower road and landings.
const trees = [
  [610,2023,12],[615.5,2033,13],[601,2035,15],[632,2025,16],[637.5,2027,13],
  [634,2032,13],[644,2034,12],[626.5,2039,13],[636,2042,12],[624,2044,12],
  [611,2042,9],[594,2049,10],[606,2047,8],[608,2054,8],[584,2060,9],
  [588,2070,9],[598.9,2073.3,10],[604,2065.5,8],[610,2068.4,5],
  [616.5,2071.8,5.4],[625.5,2073.6,7],[631.1,2075.1,6.3],
  [613.6,2082.6,12.8],[621.9,2085.5,11.9],[627.7,2090.5,9.4],
  [629.7,2095,10],[638.6,2089,9],[644.8,2084,8],
  [609.7,2089.1,13.6],[575,2085,12],[590.7,2092.6,7.3],
  [602,2098,13.6],[610.3,2103,13.8],[618.8,2109,12.9],
];

export function addYingPlanting(THREE,group,{face,beam,post},ground) {
  const crowns=[], limbs=[];
  const point=(e,s,h)=>{
    const [x,z]=surveyToScene(e,s);
    return new THREE.Vector3(x,lakeHeight(h),z);
  };
  function leaf(e,s,h,w,height,d,tone,turn) {
    const m=new THREE.Matrix4().makeRotationY(turn);
    m.scale(new THREE.Vector3(w*SCALE,height*SCALE,d*SCALE));
    crowns.push([m.setPosition(point(e,s,h)),tone]);
  }
  const axis=new THREE.Vector3(0,1,0);
  function stem(a,b,r) {
    const delta=b.clone().sub(a), len=delta.length();
    const turn=new THREE.Quaternion().setFromUnitVectors(axis,delta.normalize());
    limbs.push([new THREE.Matrix4().compose(a.clone().lerp(b,.5),turn,
      new THREE.Vector3(r*SCALE,len,r*SCALE)),0x5a4436]);
  }
  const greens=[0x294e34,0x436434,0x365d39,0x365831,0x517337,0x335537];
  trees.forEach(([e,s,h],i)=>{
    const y=ground(e,s), fork=point(e,s,y+.39*h);
    stem(point(e,s,y-.65),fork,.027*h);
    for(let j=0;j<5;j++) {
      const a=2.4*j+i,w=h*(j===4?.045:.167);
      const u=e+w*Math.cos(a),v=s+w*Math.sin(a);
      const z=y+h*(j===4?.84:.68+.06*Math.sin(5*a));
      stem(fork,point(u,v,z),.012*h);
      leaf(u,v,z,h*.217,h*.19,h*.242,greens[(i*5+(j%2))%6],a);
    }
  });

  // The two landings on the YIA stair have clipped round shrubs.
  for(const [t,h] of [[.318,12.04],[.68,13.68]]) {
    const e=662.6+7.3*t-.7166,s=2112.7-7.5*t-.6975;
    post([e,s,h],.58,.28,0x84837f);
    for(let k=0;k<6;k++) leaf(e+.24*Math.cos(k),s+.24*Math.sin(k),h+.53+.08*Math.sin(4*k),
      .38,.39,.37,k%2?0x718337:0x576d2c,k);
  }
  // Clipped hedge on the traffic island, with an opening for the
  // short return stairs and the trunk immediately to their east.
  for(let j=0;j<15;j++) {
    const t=j/14, e=611.1+7.2*t, s=2089.72+4.22*t;
    leaf(e,s,Math.max(10.77,ground(e,s)+.22),.53,.5+.07*Math.sin(j),.365,j%3?0x487339:0x567d38,-.57);
  }
  for(const [x,z,dx,dz,n] of [
    [598.3,2070.1,1,.29,10],[607.1,2064.3,-.5,-1,9],
    [614,2076.5,1.03,-.29,12],[623,2082.3,.84,.38,12],
    [630.5,2092,.9,-.23,7],[633,2097,.55,-.71,5],
    [582,2068,.67,-.85,7],[614,2037,-.31,1,8],
  ]) {
    for(let i=0;i<n;i++) {
      const e=x+i*dx,s=z+i*dz+.22*Math.sin(i),r=.71+.24*Math.cos(i*4.2);
      leaf(e,s,ground(e,s)+.23,r*1.3,r,r,greens[i%6],i);
    }
  }

  // The whitewashed rock cut follows the inside of the lower hairpin.
  // Facet only the exposed toe, leaving the bank above it wooded.
  const toe=[[596.1,2074],[596.8,2076.2],[598.2,2078.1],[599.65,2079.1],[600.8,2079.4]];
  const stone=[0xbdbcb1,0xacaea6,0xd2d1c7,0xc4c2b9,0xb5b5ad];
  let prev;
  for(let i=0;i<toe.length-1;i++) {
    const [x,z]=toe[i],[u,v]=toe[i+1];
    for(let j=i?1:0;j<=4;j++) {
      const k=4*i+j,e=x+(u-x)*j/4,s=z+(v-z)*j/4;
      const p=(r,h)=>[e+r*Math.cos(k*.09),s-r*Math.sin(k*.09),h];
      const floor=12.4-.02*k;
      const row=[p(-.3,floor-.55),p(.09*Math.cos(4*k),floor+.68+.18*Math.sin(k)),
        p(.46+.14*Math.sin(k),floor+1.26+.19*Math.cos(5*k)),p(1.45,ground(e+1,s-1)-.18)];
      if(prev) for(let a=0;a<3;a++) face(null,stone[(k+a*3)%5],prev[a],prev[a+1],row[a+1],row[a]);
      prev=row;
    }
  }

  // Paired blue and turquoise banners, seen from both directions
  // on Pond Crescent. Align their faces across the road.
  const metal=0xa9ada7;
  function light(e,s,base,dx,dz,banners=false) {
    const h=banners?6.8:4.5;
    const p=(d,y)=>[e+dx*d,s+dz*d,base+y];
    const drop=Math.max(.45,base-ground(e,s)+.3);
    post(p(0,-drop),.135,h+drop,metal);
    post(p(0,-drop),.205,drop+.39,0x636b67);
    beam(p(0,h),p(1.46,h),.09,.09,metal);
    beam(p(1.16,h-.046),p(1.68,h-.046),.25,.125,0x677072);
    beam(p(1.2,h-.12),p(1.65,h-.12),.215,.047,0xffebb9);
    if(!banners) return;
    for(const y of [2.67,4.43]) beam(p(-.84,y),p(.84,y),.04,.04,metal);
    for(const side of [-1,1]) {
      const l=.09*side,r=.79*side;
      face(null,side<0?0x328ab8:0x42a899,p(l,2.68),p(r,2.68),p(r,4.42),p(l,4.42));
      // Offset the white accent from the banner on both sides.
      for(const sign of [-1,1]) {
        const accent=(t,y)=>{
          const [x,z,h]=p(t,y);
          return [x+sign*.009*dz,z-sign*.009*dx,h];
        };
        face(null,0xe3f0dc,accent(l,3.15),accent(r,3.47),accent(r,3.59),accent(l,3.27));
      }
    }
  }
  for(const [e,s,dx,dz] of [[596.1,2093.1,.49,-.87],[630.9,2121.3,.73,-.68],
    [619.8,2095.68,-.62,.79]]) {
    light(e,s,roadSection(e,s,crescent)[1]+.14,dx,dz,true);
  }
  for(const [e,s] of [[597.7,2077.5],[611,2077.21],[623.4,2077.4],[636,2074.2]])
    light(e,s,ground(e,s),0,1);

  // Colour-coded recycling point against the foot of the YIA slope.
  beam([630.04,2102.88,10.74],[632.19,2104.9,10.74],.84,.56,0xa8a599);
  for(const [i,col] of [0x246ba1,0xe6bc35,0x9a5632,0x46723c].entries()) {
    const e=630.38+i*.49,s=2103.2+i*.46,y=11.02;
    const edge=h=>[[e-.201,s-.19,h],[e+.201,s+.19,h]];
    beam(...edge(y+.41),.55,.82,col);
    beam(...edge(y+.87),.57,.135,0x3a4241);
    beam(...edge(y+.964),.61,.084,col);
  }

  for(const [name,geo,items] of [
    ['crowns',new THREE.IcosahedronGeometry(1,1),crowns],
    ['branches',new THREE.CylinderGeometry(.6,1,1,7),limbs],
  ]) {
    const mesh=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:1}),items.length);
    mesh.name='ying-lin-'+name;
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new THREE.Color(c));});
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
}
