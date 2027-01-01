// The avenue south of the Art Museum. Survey coordinates and elevations
// are in metres, including the exposed edges of the two stair flights.
import { SCALE, surveyToScene } from './survey-building.js';
import { railTube } from './library-rails.js';
import { addMuseumSideSteps } from './museum-side.js';
import { descent, poolStair, trailFork } from './museum-grade.js';

export const museumPaving = new Set([1379216538,1379216539,1442185675,1442185674,217710677,217710676]);
const brick=0xbb806a, ivory=0xe1ded0, iron=0x364245;
const shift = ([e,s,h],d) => [e,s,h+d];
const between = (a,b,t) => a.slice(0,3).map((v,i)=>v+(b[i]-v)*t);
const length = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);

export function addMuseumWalk(THREE,group,surfaces,barriers,stats) {
  const batches=new Map(), shades=new Map();
  function draw(kind,colour,a,b,c,d) {
    if (!batches.has(kind)) batches.set(kind,{positions:[],colors:[]});
    const {positions,colors}=batches.get(kind);
    if (!shades.has(colour)) shades.set(colour,new THREE.Color(colour));
    const paint=shades.get(colour);
    for (const [e,s,h] of d ? [a,b,c,a,c,d] : [a,b,c]) {
      const [x,z]=surveyToScene(e,s);
      positions.push(x,(h-12)*SCALE,z);
      colors.push(paint.r,paint.g,paint.b);
    }
  }
  const face=(...args)=>draw('detail',...args);
  const tube=(line,r,c)=>railTube(THREE,face,line,r,c);
  const ground=(x,z)=>surfaces.terrain(...surveyToScene(x,z))/SCALE+12;
  function skirt(a,b,c) {
    const low=([x,z,y])=>[x,z,Math.min(y-.22,ground(x,z)-.09)];
    face(c,a,b,low(b),low(a));
  }
  function block(x,z,w,d,h,t,c) {
    const ring=[[x,z,h],[x+w,z,h],[x+w,z+d,h],[x,z+d,h]];
    face(c,...ring);
    ring.forEach((a,i)=>{
      const b=ring[(i+1)%4];
      face(c,a,b,shift(b,-t),shift(a,-t));
    });
  }
  function guard(a,b) {
    const k=.045/length(a,b),u=(a[1]-b[1])*k,v=(b[0]-a[0])*k;
    const at=([x,z],r)=>[x+r*u,z+r*v];
    barriers.push([at(a,-1),at(a,1),at(b,1),at(b,-1)]);
  }
  function railing(line,heights,spacing,colour) {
    for (const h of heights) tube(line.map(p=>shift(p,h)),.028,colour);
    for (let i=1; i<line.length; i++) {
      const a=line[i-1], b=line[i], n=Math.ceil(length(a,b)/spacing);
      guard(a,b);
      for (let j=i===1 ? 0 : 1;j<=n;j++) {
        const p=between(a,b,j/n);
        tube([shift(p,-.16),shift(p,heights.at(-1))],.033,colour);
      }
    }
  }

  // Handrails follow the tread nosings. At a landing, run level up to
  // the first nose. Posts stand on the treads, clear of the exposed edge.
  function stairRail(profile,edges,side,start,end) {
    const hillside=profile===descent;
    const inset=.055, radius=.025, top=hillside ? .975 : .90, mid=hillside ? .52 : .465;
    const line=[];
    const entry=hillside && start===1;
    const exit=hillside && end===profile.length-1;
    // The upper return has about 0.54 m between the tube centres.
    // Ease the middle tube back to the photo estimate below the entrance.
    function height(p,h) {
      if (!entry || h===top) return h;
      const k=Math.max(0,Math.min(1,(p[2]-87.83)/(89-87.83)));
      return h-.08*k;
    }
    function post(p,lift) {
      tube([shift(p,-.06),shift(p,height(shift(p,lift),top)+lift)],.026,ivory);
      tube([shift(p,-.015),shift(p,.047)],.044,0x858785);
    }
    let prev, overrun=0;
    for (let i=start;i<=end;i++) {
      const [a,b]=edges[i];
      const t=inset/length(a,b);
      const foot=between(a,b,side ? 1-t : t);
      if (prev) {
        const count=profile[i][3]-profile[i-1][3];
        const span=length(prev,foot);
        const halfRise=count ? (prev[2]-foot[2])/(2*count) : 0;
        // At a riser the tread is half a rise above the fitted grade.
        // Extend the line of nosings by half a tread onto the landing.
        if (count && !overrun) line.push(shift(between(prev,foot,.5/count),halfRise));
        if (!count && overrun) line.push(between(prev,foot,Math.min(.5,overrun/span)));
        const intervals=Math.ceil(span/(hillside ? 1.8 : 1.6));
        for (let j=1;j<intervals;j++) {
          const u=count ? Math.round(j*count/intervals)/count : j/intervals;
          post(between(prev,foot,u),halfRise);
        }
        // Only the slab should overlap the outbound path. Set the last
        // post back on the final tread, following the line of nosings.
        const setback=exit && i===end ? .4/count : 0;
        const tip=between(foot,prev,setback);
        const base=[tip[0],tip[1],foot[2]];
        const grip=shift(tip,halfRise);
        guard(prev,base);
        line.push(grip);
        post(base,grip[2]-base[2]);
        overrun=count ? span/(2*count) : 0;
      } else {
        line.push(foot);
        post(foot,0);
      }
      prev=foot;
    }
    for (const h of [top,mid]) tube(line.map(p=>shift(p,height(p,h))),radius,ivory);
    if (entry) {
      // The folded end points back along the landing. The 2023
      // panoramas put the west bend about half a metre behind its post.
      const p=line[0],back=edges[0][side];
      const tip=between(p,back,.48/length(p,back));
      const at=(t,h)=>shift(between(p,tip,t),h);
      const hi=height(p,top),lo=height(p,mid);
      tube([at(0,hi),at(.82,hi),at(.95,hi-.017),at(1,hi-.06),
        at(1,lo+.06),at(.95,lo+.017),at(.82,lo),at(0,lo)],radius,ivory);
      guard(p,tip);
    }
  }

  function flights(profile,ends,widthAt,stone={riser:0x94867a,tread:0xd3c5af,landing:0xc1b6a4,side:0xb6ac9b}) {
    // Construct both edges from a shared mitre. Each level landing and
    // every tread finishes on the exact edge where the next begins.
    const normals=profile.slice(1).map((b,i)=>{
      const a=profile[i], d=length(a,b);
      return [(a[1]-b[1])/d,(b[0]-a[0])/d];
    });
    const edges=profile.map(([x,z,h],i)=>{
      const a=normals[i-1]||normals[0], b=normals[i]||a;
      const k=widthAt(i)/2/(1+a[0]*b[0]+a[1]*b[1]);
      return [-1,1].map(t=>[x+k*t*(a[0]+b[0]),z+k*t*(a[1]+b[1]),h]);
    });
    // Extend the end slabs just through the butt joint. Float32 survey
    // vertices can otherwise put the route endpoint outside the last tread.
    for (const i of [0,edges.length-1]) {
      const [dx,dz]=normals[i ? i-1 : 0];
      const pad=i ? .08 : -.08;
      for (const p of edges[i]) { p[0]+=dz*pad; p[1]-=dx*pad; }
    }
    let distance=0,start=0;
    for (let i=1;i<profile.length;i++) {
      const a=profile[i-1],b=profile[i],count=b[3]-a[3];
      distance+=length(a,b);
      let [p,q]=edges[i-1];
      for (let j=0;j<=count;j++) {
        const t=count ? Math.min(1,(j+.5)/count) : 1;
        const h=count ? a[2]+(b[2]-a[2])*j/count : b[2];
        const [u,v]=edges[i].map((end,k)=>{
          const [x,z]=between(edges[i-1][k],end,t);
          return [x,z,h];
        });
        if (j) {
          face(stone.riser,p,q,[q[0],q[1],h],[p[0],p[1],h]);
          p=[p[0],p[1],h]; q=[q[0],q[1],h];
        }
        draw('steps',count ? stone.tread : stone.landing,p,q,v,u);
        skirt(p,u,stone.side); skirt(q,v,stone.side);
        if (j<count) {
          const k=Math.min(.44,.048/length(p,u));
          draw('inlay',ivory,u,v,between(v,q,k),between(u,p,k));
        }
        p=u; q=v;
      }
      const id=ends?.get(i);
      if (id) {
        const steps=b[3]-start;
        stats.steps+=steps;
        stats.stairs++;
        stats.length+=distance;
        stats.features.push([id,steps,Math.round(distance),'museum-steps']);
        distance=0;
        start=b[3];
      }
    }
    return edges;
  }
  const pool=flights(poolStair,new Map([[poolStair.length-1,217710676]]),()=>1.66);
  for (const side of [0,1]) stairRail(poolStair,pool,side,1,pool.length-1);
  // LandsD mapped paving widths, not distances between the rails.
  const fork=descent.indexOf(trailFork);
  const widthAt=i=>i>=fork && descent[i][1]<=1893.76 ? 1.40 : 1.25;
  const edges=flights(descent,new Map([[fork,1379216538],[descent.length-1,1379216539]]),widthAt);
  stairRail(descent,edges,0,1,edges.length-1);
  // The inside of the turn is open to the near-level Alumni Trail.
  stairRail(descent,edges,1,1,fork-1);
  stairRail(descent,edges,1,fork+1,edges.length-1);
  // The brick apron flares to meet the avenue between curved shrub beds.
  // Continue each bed behind the free end of the folded rail.
  const mouth=[
    [[145.46,1837.40,88.94],[150.47,1838.46,88.73]],
    [[146.34,1837.77,88.96],[149.87,1838.58,88.82]],
    [[146.88,1838.20,88.97],[149.40,1838.92,88.88]],
    [[147.28,1839.14,88.98],[149.12,1839.46,88.95]],
    [edges[0][1],edges[0][0]],
  ];
  for (let i=1;i<mouth.length;i++) {
    const [a,b]=mouth[i-1],[c,d]=mouth[i];
    const rows=Math.round((length(a,c)+length(b,d))/.24);
    for (let j=0;j<rows;j++) {
      const [l,r]=[j/rows,(j+1)/rows].map(t=>[between(a,c,t),between(b,d,t)]);
      draw('path',brick,l[0],l[1],r[1],r[0]);
      // Stagger the short joints in successive courses.
      const n=Math.round(length(...l)/.23);
      const joint=0x965e4e;
      draw('inlay',joint,l[0],l[1],between(l[1],r[1],.075),between(l[0],r[0],.075));
      for (let k=1-j%2*.5;k<n;k++) {
        draw('inlay',joint,between(...l,k/n),between(...l,(k+.04)/n),
          between(...r,(k+.04)/n),between(...r,k/n));
      }
    }
    skirt(a,c,0xa69d90); skirt(b,d,0xa69d90);
  }

  // The broad paved apron in front of Benjamin Franklin Centre reaches
  // the kerb at the crossing and carries the walk around the planted bed.
  const front=[[103,1827,90.32],[109.8,1826.66,90.17],[117,1829.77,90.03],
    [123,1831.25,89.9],[129,1832.68,89.71],[132,1833.46,89.6]];
  let prev;
  for (const p of front) {
    const back=[p[0],1859.55,90.04];
    if (prev) {
      const [u,v]=prev;
      const tileA=between(u,v,(1840-u[1])/(v[1]-u[1]));
      const tileB=between(p,back,(1840-p[1])/(back[1]-p[1]));
      draw('path',brick,u,p,tileB,tileA);
      draw('path',brick,tileA,tileB,back,v);
      const joint=(a,b,c,d)=>draw('inlay',0xd5a78e,a,b,c,d);
      for (let k=0;k<10;k++) {
        const t=k/10;
        joint(between(tileA,v,t),between(tileB,back,t),between(tileB,back,t+.004),between(tileA,v,t+.004));
      }
      for (let x=Math.ceil(u[0]/2)*2;x<p[0];x+=2) {
        const t=(x-u[0])/(p[0]-u[0]), r=t+.08/(p[0]-u[0]);
        joint(between(tileA,tileB,t),between(v,back,t),between(v,back,r),between(tileA,tileB,r));
      }
      skirt(u,p,0xb19a87);
      skirt(v,back,0xb19a87);
    }
    prev=[p,back];
  }
  skirt(...prev,0xb19a87);
  block(112.2,1834.6,11,3.9,90.46,.67,0xd5cbbc);
  block(112.47,1834.87,10.46,3.36,90.51,.09,0x747839);
  barriers.push([[112.2,1834.6],[123.2,1834.6],[123.2,1838.5],[112.2,1838.5]]);
  for (let i=0; i<4; i++) {
    const x=111.8+i*2.8;
    block(x,1829.75,2.79,4.74,93.13,.15,0xdcdeda);
    block(x,1829.75,.085,4.74,93.18,.21,0x9babae);
    tube([[x+.08,1834.27,89.73],[x+.08,1834.27,93.05]],.07,iron);
  }
  addMuseumSideSteps({flights,guard,tube,shift,between,length,face,draw,skirt});
  addPlanting();
  for (const [kind,{positions,colors}] of batches) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    if (kind==='path'||kind==='steps') surfaces.add(geo,kind);
    const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
      side:THREE.DoubleSide,vertexColors:true,roughness:.9,
      polygonOffset:kind==='inlay',polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    }));
    mesh.name='museum-'+kind;
    mesh.receiveShadow=true;
    mesh.castShadow=kind==='detail';
    group.add(mesh);
  }

  function addPlanting() {
    // Use the road's own outside edge for the chain posts and downhill
    // rails. Leave openings to the museum crossing and the stair fork.
    for (const {side,line} of group.userData.museumEdges) {
      if (line.length<2) continue;
      const south=side<0;
      let run=[];
      for (const [x,s,y] of line) {
        const allowed=south ? x>132.8 && (x<145.3 || x>150.5) : x>174 && x<191.8;
        if (allowed) run.push([x,s,y]);
        else finish();
      }
      finish();
      function finish() {
        const posts=run.filter((p,i)=>i%3===0 || i===run.length-1);
        if (posts.length>1 && south) railing(posts,[.49,.99],2.4,ivory);
        if (!south) posts.forEach((p,i)=>{
          tube([shift(p,-.14),shift(p,1.04)],.037,iron);
          tube([shift(p,.96),shift(p,1.06)],.044,0xd8dd7a);
          if (i) {
            const q=posts[i-1];
            tube([shift(q,.93),shift(between(q,p,.25),.65),shift(between(q,p,.5),.56),
              shift(between(q,p,.75),.65),shift(p,.93)],.019,ivory);
            guard(p,q);
          }
        });
        run=[];
      }
    }

    // These two fixed barriers are separate from the stair grips.
    // The last posts flank the opening in the July 2023 panoramas.
    railing([[144.74,1837.29,88.96],[146.18,1839.52,88.97],[148.1,1841.37,89]],
      [.49,.99],2.4,ivory);
    railing([[151.18,1838.66,88.69],[150.85,1840.16,88.87],[149.58,1840.57,89]],
      [.49,.99],2.4,ivory);
    // A granite return retains the bank beside the east service lane.
    const wall=[[202.56,1816,95.55],[202.56,1822,93.7],[202.56,1833.6,86.15]];
    // The brick walk turns uphill in the gap between the service lane
    // and retaining wall. Carry the lean of the lane through the corner.
    let previous;
    for (let i=0;i<=23;i++) {
      const s=1811.5+i, x=208.3+(1840.1-s)*.008;
      const deck=surfaces.height(...surveyToScene(x,s),Infinity,'campus-roads');
      if (!Number.isFinite(deck)) continue;
      const y=deck/SCALE+12+.14;
      const left=[202.6,s,y],right=[x-1.92,s,y];
      if (previous) {
        draw('path',brick,previous[0],previous[1],right,left);
        skirt(previous[1],right,0xb3ab97);
        skirt(previous[0],left,0xb3ab97);
      }
      previous=[left,right];
    }
    // Both generic sidewalks stop short of the bell mouth. Join their
    // cut ends with a flush corner, tapering to the carriageway at its toe.
    if (previous) {
      const road=(x,z)=>surfaces.height(...surveyToScene(x,z),Infinity,'campus-roads')/SCALE+12;
      const end=[[202.6,1836.38,road(202.6,1839.7)+.09],[206.42,1836.68,road(206.42,1840)+.09]];
      draw('path',brick,previous[0],previous[1],end[1],end[0]);
      draw('path',brick,[200,1834.52,85.86],previous[0],end[0],[200,1836.12,85.77]);
      skirt(end[0],end[1],0xb3ab97);
      skirt(previous[1],end[1],0xb3ab97);
    }
    for (let i=1;i<wall.length;i++) {
      const a=wall[i-1],b=wall[i];
      const toe=([x,s])=>[x,s,ground(x+4,s)-.5];
      face(0xa69c8f,a,b,toe(b),toe(a));
      const west=([x,s,h])=>[x-.4,s,h];
      face(0xd2c7b7,a,b,west(b),west(a));
      skirt(west(a),west(b),0x9a928a);
    }
    railing(wall,[.91],1.85,0x869190);
    const globe=new THREE.SphereGeometry(1,9,6).toNonIndexed();
    const crown=new THREE.IcosahedronGeometry(1,0);
    function oval(geometry,x,s,h,w,d,r,c) {
      const pos=geometry.attributes.position;
      const at=i=>[x+w*pos.getX(i),s+d*pos.getZ(i),h+r*pos.getY(i)];
      for (let i=0;i<pos.count;i+=3) face(c,at(i),at(i+1),at(i+2));
    }
    function bush(x,s,w,d,h,c) {
      oval(crown,x,s,ground(x,s)+h*.37,w,d,h*.72,c);
    }
    // Young trees on the new slope have timber tripods and a low
    // yellow-green planting border, clear of the sight line at the bend.
    for (let i=0;i<8;i++) {
      const x=176.1+i*3.2,s=1830.1+(x-176)*.086,y=ground(x,s);
      tube([[x,s,y-.25],[x,s,y+3.7]],.068,0x695035);
      for (const [u,v] of [[-.75,.42],[.75,.42],[0,-.77]]) {
        tube([[x+u,s+v,ground(x+u,s+v)-.11],[x-u*.15,s-v*.15,y+2.25]],.036,0xb3966a);
      }
      oval(crown,x,s,y+3.78,1.37,1.27,1.58,i%2 ? 0x66813f : 0x50743d);
      oval(crown,x-.49,s+.46,y+3.35,.98,1.15,.84,0x416232);
    }
    for (let i=0;i<43;i++) {
      const x=174+i*.63, s=1831.72+(x-174)*.077;
      bush(x,s,.62,.53,.65+.12*Math.cos(i),i%3 ? 0x7e923b : 0xc2ac32);
    }
    // Sample high returns over the wooded bank (CEDD DSM minus DTM).
    // Cluster neighbouring crowns and use a clear trunk above the walks.
    const trees=[
      [146,1858,18.7],[190,1858,17.7],[170,1852,17],[178,1858,16.9],[162,1846,15.7],
      [180,1850,14.5],[190,1850,14],[156,1842,13.3],[140,1854,12.3],[136,1848,11.7],
      [200,1854,11.5],[164,1858,9.8],[154,1850,8.6],[174,1846,8.6],[146,1844,8.4],
      [138,1840,8.4],[134,1858,8],[138,1811,12.9],[142,1817,12.4],[152,1817,12.2],
      [184,1864,10.4],[189,1867,15.1],[175,1871,13.2],[187,1871,9.6],
      [178,1876,14.9],[190,1876,12.8],[175,1883,17.9],[187,1883,8.8],[196,1883,10.2],
      [178,1891,18.6],[188,1891,6.6],[178,1897,8.3],[190,1897,7.2],[196,1897,11.1],
      [178,1902,19.7],[181,1907,22.6],
      [134,1817,11.7],[160,1827,11.5],[152,1825,11.4],[165,1825,11.3],[154,1807,10.3],
    ];
    for (const [x,s,h] of trees) {
      const y=ground(x,s), w=Math.min(h*.413,5.95),mid=y+h-w*.85;
      tube([[x,s,y-.55],[x,s,mid]],.21,0x694930);
      const palette=[0x30592e,0x2d6034,0x46702f];
      oval(crown,x,s,mid,w,w*.92,w*.86,palette[(x+s)%3]);
      oval(crown,x-w*.43,s+w*.31,mid-.79,w*.78,w*.69,w*.68,palette[(x+s+1)%3]);
      if (h>10) oval(crown,x+w*.5,s-w*.38,mid+.3,w*.62,w*.7,w*.76,0x477334);
      if (x>134 && s<1860) bush(x+.3,s+.4,1.79,1.41,1.42,0x456029);
    }
    // Pockets of low foliage on the banks. Leave the west footway and
    // the open bend at the bottom clear, including the sightline downhill.
    for (const [x,s] of [[150,1846],[156,1843],[159,1847],[159,1852],[164,1849],
      [162,1854],[165,1857],[169,1854],[174,1857],[177,1859],[181,1861],
      [176,1866],[182,1867],[177,1870],[183,1873],[179,1876],[179,1879],
      [185,1881],[186,1886],[181,1889],[187,1891],[182,1894],[188,1896],[191,1899]]) {
      bush(x,s,1.13,.92,1.1,0x41662e);
      bush(x-.58,s+.63,.88,.74,.74,0x63813b);
      bush(x+.47,s-.75,.91,.83,.86,0x315736);
    }
    for (let i=4;i<18;i++) {
      const x=172+i*1.46;
      bush(x,1824.5+.68*Math.cos(i),1.19,1.45,2.17+.48*Math.sin(i),i%2 ? 0x385e30 : 0x4d6c33);
    }
    // No-entry disc visible above the new planting on University Avenue.
    const post=[195.9,1832.47,ground(195.9,1832.47)];
    tube([shift(post,-.18),shift(post,2.8)],.043,0x656563);
    for (const [s,r,c] of [[0,.37,0xf6f6f4],[.01,.33,0xb02224]]) {
      const center=[post[0],post[1]+s,post[2]+2.78];
      const edge=i=>[post[0]+Math.cos(i*Math.PI/9)*r,center[1],center[2]+Math.sin(i*Math.PI/9)*r];
      for (let i=0;i<18;i++) face(c,center,edge(i),edge(i+1));
    }
    block(post[0]-.24,post[1]+.015,.48,.024,post[2]+2.84,.12,0xffffff);
    for (let i=0;i<23;i++) {
      const east=i>=10,j=east ? i-10 : i;
      const x=(east ? 151.55 : 135)+j*.93;
      const s=(east ? 1839.98 : 1836.32)+j*.225;
      bush(x,s,1.3,1.01,1.33,i%3 ? 0x5b7d35 : 0x789042);
      bush(x,s-.43,.8,.58,.81,east ? (i%2 ? 0x994639 : 0x703e2d) : 0x848435);
    }
    for (const side of [0,1]) {
      const dir=side ? 1 : -1;
      const foliage=side ? [0x944034,0x6c3e2e,0xaca240] : [0x59773f,0x7b974d,0x92a761];
      const border=mouth.map(row=>row[side]);
      border.push(edges[1][1-side]);
      for (let i=1;i<border.length;i++) {
        const a=border[i-1],b=border[i];
        const curb=([x,z,y])=>[x+dir*.09,z,y+.07];
        face(0x968471,a,b,curb(b),curb(a));
        const count=Math.ceil(length(a,b)/.35);
        for (let j=0;j<count;j++) {
          const [x,z,h]=between(a,b,(j+.5)/count);
          const u=x+dir*.51;
          const y=h+.42+.10*Math.cos(5*i+j);
          oval(crown,u,z,h-.08,.56,.52,.86,0x405d2d);
          oval(crown,u,z,y,.47,.42,.43,foliage[(i+j)%3]);
          oval(crown,u-dir*.19,z+.05,y+.11,.25,.25,.26,foliage[(2*i+j)%3]);
        }
      }
    }
    for (const [x,s,level] of [[149.74,1840.06,92.3],[166.05,1851.38],[181.17,1862.24],
      [185.98,1887.88],[134,1851]]) {
      const y=ground(x,s), bulb=level ?? y+3.66;
      tube([[x,s,y-.35],[x,s,bulb-.17]],.067,iron);
      tube([[x,s,y-.1],[x,s,y+.61]],.13,iron);
      oval(globe,x,s,bulb,.26,.26,.26,0xfffaed);
    }
    for (let i=0;i<7;i++) {
      oval(crown,113.46+i*1.36,1836.6,91.11,1.1,1.24,1.25,i%2 ? 0x527e37 : 0x49733a);
    }
    globe.dispose();
    crown.dispose();
  }
}
