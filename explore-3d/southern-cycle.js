// University Station to the Shui Chong Street footbridge. Survey [east,
// south, height], before the scene transform. OSM 1076075949 carries
// two cycling lanes and a separate walking lane on the highway side.
// Use the open LandsD 3D Map samples (mPD minus 5.14), interpolate across
// the tree canopy, then ease onto the higher Sha Tin datum past the steps.
// Set back the line by the Hyatt garden to clear the retaining wall.
export const SOUTH_CYCLE = [
  [625.7,2614.2,1.35],[640.4,2650.9,2.03],[645,2665,2.18],[648.1,2675.1,2.4],
  [653.9,2690,2.73],[663.9,2708,2.85],[668.1,2716.9,3.12],[672.6,2723.9,3.18],
  [680.9,2734,3.34],[687.4,2740.3,3.33],[709.5,2763.2,3.26],[711.1,2765.1,3.26],
  [713.2,2769.4,3.26],[719.1,2781.5,3.22],[721,2785.7,3.16],[722.9,2796.7,2.94],
  [723.5,2803.7,2.9],[723.8,2815,2.86],[724.4,2843.6,3.24],[724.4,2868.2,3.48],
  [724.7,2877.8,3.5],[724.6,2881.1,3.5],[724,2889.9,3.55],[722.4,2902.3,3.86],
  [719.6,2915.3,4.53],[718.1,2922.6,5.03],[713.6,2934.9,6.03],[707.3,2951.2,7.46],
  [691.2,2991.1,10.94],[675.6,3028.2,14.12],
];

// 1076075950 / 1076075948 follow the open surface track. The parallel
// cutting into the tunnel under the station is not a surface route.
const bike = [
  [590.3,2469,.17],[590,2489.8,.17],[590.9,2504,.17],[592.7,2516.3,.19],
  [598,2539.1,.23],[603.5,2557.5,.28],[618.6,2599.5,1.04],[623.2,2610.7,1.27],
  SOUTH_CYCLE[0],
];
const foot = [
  [601.2,2493.8,.28],[598.9,2494.3,.23],[598.2,2495.3,.19],[597.8,2499,.19],[599.3,2506.6,.19],
  [602.4,2516.8,.2],[610.6,2539.3,.23],[612.7,2547,.25],[620,2568.4,.47],
  [625.2,2585.2,.78],[624.6,2604.9,1.15],[626.2,2609.7,1.26],[626.7,2611.8,1.3],
  SOUTH_CYCLE[0],
];
const cycle=0xb46253, pave=0xd9ceba, white=0xf4f0e1, stone=0x988f80;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

export function buildSouthernCycle(THREE,walks) {
  const root=new THREE.Group();
  root.name='ma-liu-shui-cycle';
  // Separate the walking triangles from vertical faces and painted lines.
  function batch(name,walkable) {
    const xyz=[],rgb=[],idx=[],color=new THREE.Color();
    function quad(a,b,c,d,tint) {
      const i=xyz.length/3;
      color.setHex(tint);
      for (const [e,s,h] of [a,b,c,d]) {
        xyz.push(e,h,s);
        rgb.push(color.r,color.g,color.b);
      }
      idx.push(i,i+1,i+2,i+2,i+1,i+3);
      // Ground view switches from indexLandings to the Sha Tin mesh at
      // south 3000. Register the full straddling quads in both indices.
      if(walkable && Math.max(a[1],b[1],c[1],d[1])>=3000) walks.push([b,a,c,d]);
    }
    function finish() {
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
      geometry.setIndex(idx);
      geometry.computeVertexNormals();
      const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
        vertexColors:true,roughness:.92,side:THREE.DoubleSide,
      }));
      mesh.name=name;
      if(walkable) mesh.userData.walkDeck='campus-sidewalks';
      mesh.receiveShadow=true;
      root.add(mesh);
    }
    return {quad,finish};
  }
  const surface=batch('south-cycle-paving',true),detail=batch('south-cycle-detail',false);
  // Each shared section goes from the rail side towards the highway.
  function section(line,i) {
    const [e,s,h]=line[i],a=line[Math.max(0,i-1)],b=line[Math.min(i+1,line.length-1)];
    const length=dist(a,b),dx=(b[1]-a[1])/length,dz=(a[0]-b[0])/length;
    return offset=>[e+offset*dx,s+offset*dz,h];
  }
  const up=([e,s,h],dy)=>[e,s,h+dy];
  function strip(rows,tint,dash,kerbs) {
    let distance=0;
    for(let i=1;i<rows.length;i++) {
      const [a,b]=rows[i-1],[c,d]=rows[i];
      surface.quad(a,c,b,d,tint);
      const length=dist(mix(a,b,.5),mix(c,d,.5));
      function mark(start,end,u,v) {
        const point=(t,f)=>up(mix(mix(a,b,f),mix(c,d,f),t),.028);
        detail.quad(point(start,u),point(end,u),point(start,v),point(end,v),white);
      }
      if(dash) {
        for(let k=Math.floor(distance/7)*7;k<distance+length;k+=7) {
          if(k+2.5<=distance) continue;
          // Leave the landing unrestricted at the foot of the rail crossing.
          if(a[1]>2876 && a[1]<2884) continue;
          mark(Math.max(0,(k-distance)/length),Math.min(1,(k+2.5-distance)/length),.48,.52);
        }
      }
      if(kerbs.includes(0)) detail.quad(a,c,up(a,-4.2),up(c,-4.2),stone);
      if(kerbs.includes(1)) detail.quad(b,d,up(b,-4.2),up(d,-4.2),stone);
      distance+=length;
    }
  }
  const shared=SOUTH_CYCLE.map(([,s],i)=>{
    const at=section(SOUTH_CYCLE,i);
    // Taper the walking lane into the 3.1 m shared abutment in sha-tin.js.
    const t=Math.max(0,(s-2991.1)/(3028.2-2991.1));
    return [at(-2.5+.95*t),at(.8+.12*t),at(2.5-.95*t)];
  });
  function branch(line,w,end) {
    const rows=line.map((_,i)=>{
      const at=section(line,i);
      return [at(-w/2),at(w/2)];
    });
    if(end) rows[rows.length-1]=end;
    return rows;
  }
  // OSM 772686743 is the short link into the covered Exit B pavement.
  strip(branch([[591.85,2469,.17],[595.2,2468.9,.28]],1.9),pave,false,[0,1]);
  const [west,divider,east]=shared[0];
  const bikeRows=branch(bike,3.1,[west,divider]);
  const footRows=branch(foot,1.9,[divider,east]);
  // Close the taper at the merge. The two approach centrelines otherwise
  // leave a triangular notch deep enough to strand a walker on the kerb.
  const join=footRows.at(-2);
  const edge=bikeRows.at(-2)[1];
  const split=mix(edge,divider,.5);
  join[0]=split;
  bikeRows.splice(-1,0,[mix(bikeRows.at(-2)[0],west,.5),split]);
  strip(bikeRows,cycle,true,[0,1]);
  strip(footRows,pave,false,[0,1]);
  strip(shared.map(([a,b])=>[a,b]),cycle,true,[0]);
  strip(shared.map(([,b,c])=>[b,c]),pave,false,[1]);
  for(let i=1;i<shared.length;i++) {
    const stripe=([a,b])=>[up(mix(a,b,.957),.028),up(b,.028)];
    const [a,b]=stripe(shared[i-1]),[c,d]=stripe(shared[i]);
    detail.quad(a,c,b,d,white);
  }
  surface.finish();
  detail.finish();
  return root;
}
