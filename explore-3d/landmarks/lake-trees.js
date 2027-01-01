import { lakeHeight, lakeDistance } from './lake-site.js';
import { surveyToScene, SCALE } from './survey-building.js';

// Trunks are offset inland from the aerial crowns. Open sight lines
// between the pavilion, bridge ends and Philosophy Path are intentional.
const trees=[
  [422,2116.8,9],[427,2128,11],[430,2123.6,8],[441,2118,8],[436,2115,10],[450,2113,8],[451,2106,9],
  [448,2101,10],[463,2093,9],[461,2099,12],[468,2095,9],[434,2151,7],[441,2151,8],[445,2155.5,9],
  [452,2151,11],[460,2150,8],[464,2151,10],[470,2149,8],[474,2112,10],[466,2119,8],[464,2126,10],
  [473,2124,8],[480,2114,9],[482,2130,7],[489,2132,6],[503,2147,7],[515,2148,6],
  [525,2150.5,8],[534,2155,9],[542,2161,7],[554,2177,7],[559,2189,6],[559,2198,8],
  [560,2206,6],[562,2220,9],[562,2233,7],[563,2247,10],[563,2255,7],[567,2264,9],
  [578,2262,7],[581,2257,9],[587,2251,9],[590,2244,8],[595,2236,12],[590,2224,9],
  [589,2217,12],[591,2211,9],[594,2204,13],[594,2195,10],[601,2187,9],[598,2183,11],
  [604,2181,10],[609,2175,11],[608,2164,9],[601,2161,8],[593.8,2156.6,11],[599,2159,8],
  [600,2145,6],[606,2144,12],[611,2135,9],[611,2126,9],[600,2120,7],[596,2116,6],
  [586,2114,5],[586,2105,9],[572,2102,7],[558,2095,7],
];
const willows=[[600.1,2134.9,6.9],[592.1,2122.9,6.7],[584,2114.7,7.4],
  [490,2148,6.5],[460,2126,6.4],[588,2180.4,8],[567,2100.5,7],[589,2160.2,8]];
const palms=[[477.1,2131.9,8.4],[478.5,2131.4,7.6],[480.6,2130.2,8.2],[484.1,2129.2,7.9],[484.7,2115.1,8.6]];

export function lakePlanting(THREE,group,{face,beam},ground,random) {
  const crowns=[];
  const point=(x,z,y)=>{
    const [u,v]=surveyToScene(x,z);
    return new THREE.Vector3(u,lakeHeight(y),v);
  };
  function leaf(x,z,y,w,h,d,colour) {
    const frame=new THREE.Matrix4().makeRotationY(6*random());
    frame.scale(new THREE.Vector3(w*SCALE,h*SCALE,d*SCALE));
    crowns.push([frame.setPosition(point(x,z,y)),colour]);
  }
  const green=[0x284c28,0x4b702e,0x386232,0x577a32,0x1f4629];
  function plant([x,z,h],kind) {
    if(lakeDistance(x,z)<.5) return;
    const y=ground(x,z);
    const top=point(x,z,y+h*.74);
    const trunk=(a,b,r,col)=>{
      const d=b.clone().sub(a),rot=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());
      shafts.push([new THREE.Matrix4().compose(a.clone().lerp(b,.5),rot,new THREE.Vector3(r*SCALE,d.length(),r*SCALE)),col]);
    };
    trunk(point(x,z,y-.25),top,kind==='willow'?.19:.24,0x5c4732);
    if(kind==='fan') {
      const hub=point(x,z,y+h-.95);
      trunk(top,hub,.26,0x604834);
      for(let k=0;k<22;k++) {
        const angle=k*2.4,co=Math.cos(angle),si=Math.sin(angle),reach=1.35+random()*1.25;
        const base=y+h-.95;
        const p=(r,t,v=0)=>[x+co*r+si*v,z+si*r-co*v,base+t];
        const lift=random()*1.45-.55;
        const tip=p(reach,lift-.75),joint=p(reach*.56,lift);
        beam(p(0,0),joint,.078,.074,0x65752a);
        for(const sign of [-1,1]) face(null,green[k%5],joint,p(reach*.78,lift+.09,sign*.56),p(reach,lift-.52,sign*.28),tip);
      }
      return;
    }
    const colour=green[Math.floor(random()*green.length)];
    for(let i=0;i<5;i++) {
      const a=i*2.4,co=Math.cos(a),si=Math.sin(a),wide=h*.17;
      const u=x+co*wide,v=z+si*wide;
      const mid=y+h*(.61+random()*.24);
      trunk(point(x,z,y+h*.34),point(u,v,mid),.109,0x554736);
      leaf(u,v,mid,wide*1.24,h*.215,wide*1.42,colour);
    }
    if(kind==='willow') {
      for(let i=0;i<27;i++) {
        const a=i*2.4,r=h*(.27+.135*random()),u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;
        const len=h*(.1+.22*random());
        leaf(u,v,y+h*.72-len,.22+random()*.28,len,.21,i%3?0x74873a:0x607936);
      }
    }
  }
  const shafts=[];
  trees.forEach(p=>plant(p,'tree'));
  palms.forEach(p=>plant(p,'fan'));
  willows.forEach(p=>plant(p,'willow'));
  // Rounded bank shrubs and the low clipped line at the water's edge.
  for(const [a,b] of [
    [[475.9,2134.2],[491,2132.25]],[[491,2132.25],[502.2,2132.26]],
    [[502.2,2132.26],[507.5,2127.5]],[[508.1,2126],[509,2115]],
    [[507.3,2111.3],[499.7,2108.5]],[[465,2133],[471.8,2133.9]],
    [[459.5,2126],[463.9,2119]],[[469,2114],[477,2109]],
    [[441,2127.9],[431,2131]],[[438,2150.1],[456,2150.1]],
    [[478.5,2147.3],[485,2146.7]],[[510,2146.7],[525,2149.7]],
    [[540,2158],[548,2166]],[[558.4,2177.8],[562.1,2189]],
    [[563.4,2194],[564.9,2232]],[[565.6,2237],[566,2258]],
    [[588,2231],[584,2243]],[[586,2210],[591,2201]],
    [[589,2157],[596,2144]],[[602,2143],[603,2134]],
    [[597,2126],[576,2107]],[[571,2104],[558.1,2096.4]]
  ]) {
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.84);
    for(let i=0;i<=n;i++) {
      const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
      if(lakeDistance(x,z)<.41) continue;
      const high=z>2174 || x>580;
      leaf(x,z,ground(x,z)+.43,.74,(high?.78:.49)+.24*random(),.69,green[i%4]);
    }
  }
  // Retain the open strip along the lettering. The tree and low
  // planting sit on the other side of the Pond Crescent switchback.
  for(const t of [[414,2149.5,10],[409,2140.4,8],[510.7,2079.7,9.5],
    [518.3,2076.4,10],[467.2,2086.2,9],[471,2089.3,7]]) plant(t,'tree');
  for(const [x,s,dx,dz] of [[512.5,2080.7,.09,.4],[510.7,2077.65,.12,.38],
    [468.5,2082.6,.16,.37],[475.85,2085.1,.12,.36],[516.41,2075.6,.12,.23]]) {
    for(let j=0;j<10;j++) {
      const u=x+j*dx,v=s+j*dz,r=.34+.23*random();
      leaf(u,v,ground(u,v)+r*.56,r*1.2,r,r,green[j%4]);
    }
  }
  // Looking uphill from the west path, the hedge steps up to the
  // right of the flight. Keep the lower return of the rail exposed.
  for(let i=0;i<=9;i++) {
    const t=i/9, x=417.55+t*4.2, s=2146.61+t*.87;
    const r=i<5 ? .75 : .46;
    leaf(x,s,ground(x,s)+r*.76,.64,r,.53,i<5?green[i%3]:0x809336);
  }
  for(const [name,batch,geometry] of [['leaves',crowns,new THREE.IcosahedronGeometry(1,1)],['trunks',shafts,new THREE.CylinderGeometry(.68,1,1,7)]]) {
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({roughness:1}),batch.length);
    mesh.name='excellentiam-'+name;
    batch.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new THREE.Color(c));});
    mesh.receiveShadow=true;
    mesh.castShadow=true;
    group.add(mesh);
  }
}
