/** Relief and distant settlement beyond the campus terrain. Coordinates are
 * survey metres until the final scene transform. See data/campus-detail.md. */
import * as THREE from 'three';
import { TATE_APPROACHES, southernHighwayLevel } from './campus-highways.js';

const clamp = x => Math.min(1, Math.max(0, x));
function noise(x, z) {
  const n = Math.sin(83.13*x + 147.935*z)*43958.25;
  return n - Math.floor(n);
}

export function foothills(data, project, scale, shoreline) {
  // The two banks share the source used by the harbour water boundary.
  const west=[[1076,2790],[1132,2844],...shoreline.slice(19).reverse()];
  const east=shoreline.slice(8,19);
  function edge(line,s) {
    for(let j=1;j<line.length;j++) {
      const [x,z]=line[j-1],[u,v]=line[j];
      if (s<=v) return x+(u-x)*clamp((s-z)/(v-z));
    }
    return line.at(-1)[0];
  }
  const bankLevel=(s,side)=>4+9.5*clamp(side>0 ? (s-3770)/130 : (s-2830)/150);
  const [left, top, step, unit, lines] = data.grid;
  const rows = lines.length, cols = atob(lines[0]).length;
  const geometry = new THREE.BufferGeometry();
  const xyz = new Float32Array(rows*cols*3);
  const rgb = new Float32Array(xyz.length);
  const indices = [];
  const forest = new THREE.Color(0x385c3f), valley = new THREE.Color(0x698a51);
  const high = new THREE.Color(0x999556), rock = new THREE.Color(0x8e8875);
  const haze = new THREE.Color(0x789698), color = new THREE.Color();

  for (let j=0; j<rows; j++) {
    const row = atob(lines[j]);
    for (let i=0; i<cols; i++) {
      const k = i + j*cols, e = left + i*step, s = top + j*step;
      const [x,z] = project(e,s), h = row.charCodeAt(i)*unit;
      // Recess coarse triangles, then add the precise riverwalls. Otherwise
      // each 30 m cell leaves a tooth of dry land in the water.
      const channel = s>=2800 && s<6070 && e>edge(west,s)-39 && (s<3188 || e<edge(east,s)+39);
      xyz.set([x, h && !channel ? scale*h : -1, z], k*3);
      if (!i || !j || (e > -420 && s <= 2780)) continue;
      indices.push(k-cols-1,k-1,k-cols, k-cols,k-1,k);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal;
  for (let k=0; k<xyz.length/3; k++) {
    const i=3*k, x=xyz[i], h=xyz[i+1]/scale, z=xyz[i+2], n=noise(x,z);
    color.copy(valley).lerp(forest,clamp(.10 + h/134 + .25*n))
      .lerp(high,clamp((h-180)/360 + (n-.5)*.26))
      .lerp(rock,clamp((.86-normal.getY(k))*2.6))
      .multiplyScalar(.89 + .26*n)
      .lerp(haze,clamp(Math.max(-x-680,z-680)/2100)*.46)
      .toArray(rgb,i);
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));

  // Interpolate the actual two triangles after campus rim grading. The
  // blank quadrant belongs to CUHK and its separate collision model.
  function height(e,s) {
    const u=(e-left)/step, v=(s-top)/step, i=Math.floor(u), j=Math.floor(v);
    if (i<0 || j<0 || i>=cols-1 || j>=rows-1 || (e>=-420 && s<2780)) return 0;
    const k=3*(i+j*cols)+1, dx=u-i, dz=v-j;
    const a=xyz[k], b=xyz[k+3], c=xyz[k+cols*3], d=xyz[k+cols*3+3];
    const y=dx+dz<=1 ? a+dx*(b-a)+dz*(c-a) : d+(1-dx)*(c-d)+(1-dz)*(b-d);
    if (s>=2790 && s<6060) {
      const l=edge(west,s)-e, r=e-edge(east,s);
      if (l>=0 && l<88) return Math.max(y/scale,bankLevel(s,-1));
      if (s>=3190 && r>=0 && r<88) return Math.max(y/scale,bankLevel(s,1));
      // The town's land plate continues below A Kung Kok, across the
      // original edge of the relief grid. Keep the village lanes above it.
      if (r>=88 && e>950 && s>=3500 && s<3800) return Math.max(y/scale,4);
    }
    return Math.max(0,y/scale);
  }

  function* populate(root) {
    const district = new THREE.Group();
    district.name='kau-to-and-fo-tan';
    district.userData.noBatch=true;
    const [x,z]=project(0,0);
    district.position.set(x,0,z);
    district.scale.setScalar(scale);
    root.add(district);
    southRidges(district,data.back);
    addRacecourse(district,data.tracks,height);
    yield;
    const cells=new Map();
    function cell(e,s) {
      const id=Math.floor(e/860)*100+Math.floor(s/860);
      if (!cells.has(id)) cells.set(id,{walls:[],solids:[],groves:[]});
      return cells.get(id);
    }
    const matrix=new THREE.Matrix4(), size=new THREE.Vector3(), tint=new THREE.Color();
    function instances(name, geo, mat, items) {
      if (!items.length) return;
      const mesh=new THREE.InstancedMesh(geo,mat,items.length);
      mesh.name=name;
      mesh.userData.noCast=true;
      items.forEach(([e,y,s,w,h,d,a,c],i)=>{
        matrix.makeRotationY(-a).scale(size.set(w,h,d)).setPosition(e,y,s);
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,tint.setHex(c));
      });
      mesh.computeBoundingSphere();
      district.add(mesh);
    }
    // Simplified building volumes. Seat slabs into the interpolated grade,
    // with a darker foundation on steep hills and lighter roof plant.
    const walls=[0xe6d9c6,0xe9e7dc,0xdfd4c0,0xeac0a2,0xced6da,0xe2d7cc,0xffedd8];
    for (const [e,s,w,d,angle,h] of data.blocks) {
      const n=noise(e,s), a=angle*Math.PI/180, target=cell(e,s);
      const y=height(e,s);
      if(y<1) continue;
      const u=Math.cos(a), v=Math.sin(a);
      let foot=y;
      for (const i of [-.5,.5]) for (const j of [-.5,.5]) {
        foot=Math.min(foot,height(e+w*i*u-d*j*v,s+w*i*v+d*j*u));
      }
      if(foot<y-.3) target.solids.push([e,(foot+y)/2-1,s,w,y-foot+2,d,a,0x8e887e]);
      target.walls.push([e,y+h/2-.45,s,w,h+.9,d,a,walls[Math.floor(n*walls.length)]]);
      const industrial=w*d>1600;
      const roof=industrial ? 0xc3cace : n<.28 && h<13 ? 0xa55e51 : 0xd0ccc2;
      target.solids.push([e,y+h+.22,s,w+.8,.6,d+.8,a,roof]);
      if(h>28 && w>11 && d>6) {
        target.solids.push([e,y+h*.93,s,w+.5,1.4,d+.5,a,0xe3dbc5]);
        target.solids.push([e,y+h*.33,s,w+.35,.86,d+.35,a,0xd5d1bd]);
      }
      if (h>15 && w>8 && d>4) {
        target.solids.push([e,y+h+1.45,s,w*.44,2.1,d*.54,a,0xdfdeda]);
        if (h>39) target.solids.push([e,y+h+3.5,s,w*.23,2.1,d*.37,a,0xc0bfbd]);
      }
    }
    // Sha Tin riverfront. Repeated silhouettes of the open round basins,
    // covered rectangular beds and silver roofs read from across the river.
    const drums=[];
    for (const [e,s,r] of data.works.tanks) {
      const y=height(e,s);
      drums.push([e,y+.4,s,r,3.2,r,0,0xbeb8ac], [e,y+2.08,s,r-.96,.23,r-.96,0,0x536769],
        [e,y+2.46,s,1.54,1.1,1.54,0,0xceccc3]);
      cell(e,s).solids.push([e,y+2.52,s,2*r,.56,1.38,noise(e,s)*Math.PI,0xe1d6be]);
    }
    const steel=new THREE.MeshLambertMaterial();
    instances('riverfront-basins',new THREE.CylinderGeometry(1,1,1,20),steel,drums);
    for (const [e,s,w,d,a] of data.works.beds) {
      const y=height(e,s), angle=a*Math.PI/180, parts=cell(e,s).solids;
      // The bright roofs and narrow ribs are visible in Lands imagery.
      const panel=e>1100 ? 0xc5cbc7 : 0x667276;
      parts.push([e,y-.1,s,w,4.2,d,angle,0xb7b5a7], [e,y+2,s,w-2,.25,d-2,angle,panel]);
      const n=Math.round(w/8);
      for(let i=1;i<n;i++) {
        const k=w*(i/n-.5);
        parts.push([e+k*Math.cos(angle),y+2.27,s+k*Math.sin(angle),.85,.38,d,angle,0xbcbfbb]);
      }
    }
    for (const [e,s,w,d,a] of data.works.wings) {
      const y=height(e,s),angle=a*Math.PI/180,parts=cell(e,s).solids;
      parts.push([e,y+1.7,s,w,6.5,d,angle,0xb2ae9f],[e,y+5,s,w+.5,.6,d+.5,angle,0xe4e2d8]);
    }
    yield;
    // Short segments keep the surface ribbons draped over the hills. Stop
    // before the modelled campus roads, which have their own retainer walls.
    const roadXYZ=[], roadRGB=[], roadIdx=[];
    const occupied=new Set();
    const code=(x,z)=>Math.floor(x/18)*512+Math.floor(z/18);
    function avoid(e,s,r) {
      for (let x=e-r;x<=e+r+17;x+=18) for (let z=s-r;z<=s+r+17;z+=18) occupied.add(code(x,z));
    }
    function ribbon(path,width,rail=false) {
      const start=roadXYZ.length/3;
      for (let j=1;j<path.length;j++) {
        const [x,z]=path[j-1],dx=path[j][0]-x,dz=path[j][1]-z;
        const len=Math.hypot(dx,dz), count=Math.ceil(len/6);
        const east=-dz/len*width/2, south=dx/len*width/2;
        for (let t=j===1?0:1;t<=count;t++) {
          const e=x+dx*t/count,s=z+dz*t/count;
          avoid(e,s,width/2+4);
          const k=roadXYZ.length/3;
          for(const side of [-1,1]) {
            const u=e+east*side,v=s+south*side;
            roadXYZ.push(u,height(u,v)+.47,v);
            roadRGB.push(...(rail ? [.38,.35,.32] : width>=10 ? [.034,.045,.06] : [.118,.132,.154]));
          }
          if(k>start) roadIdx.push(k-2,k-1,k, k-1,k+1,k);
        }
      }
    }
    function quad(a,b,c,d,color) {
      const k=roadXYZ.length/3;
      tint.setHex(color);
      for(const v of [a,b,c,d]) {
        roadXYZ.push(...v);
        roadRGB.push(tint.r,tint.g,tint.b);
      }
      roadIdx.push(k,k+1,k+2,k+2,k+1,k+3);
    }

    // The short paved strips stop at the previously modelled Ma On Shan
    // seawall. A lower toe hides the junction with the harbour water.
    function embankment(line,end,side) {
      const start=side>0 ? 3190 : line[0][1];
      const point=(s,offset,h)=>[edge(line,s)+side*offset,h,s];
      const level=s=>bankLevel(s,side);
      for(let s=start;s<end;s+=12) {
        const t=Math.min(end,s+12);
        const a=level(s), b=level(t);
        function band(u,v,y,z,color) {
          quad(point(s,u,a+y),point(t,u,b+y),point(s,v,a+z),point(t,v,b+z),color);
        }
        // Keep the sloping approach clear of both abutments. The service
        // paths run parallel to the western bank and meet the cycle bridges.
        const bridge = side>0 ? s>3632 && s<3692 :
          (s>3010 && s<3090) || (s>3470 && s<3545);
        if (side<0 || s>=3190) {
          band(0,0,-18,.22,0x988e7d);
          band(0,5,.22,.22,0xd0c6b6);
          band(5,10,.22,.22,0xb96455);
          band(10,19,.22,.22,0x699448);
          band(19,32,.22,.22,side>0 ? 0x758b55 : 0x575c5d);
          band(32,56,.22,.22,side>0 ? 0x728550 : 0x758b55);
          band(56,88,.22,0,side>0 ? 0x728550 : 0x758b55);
          const [e,h,z]=point(s,14,2.6+a);
          if (!bridge && s<5660 && (side<0 || s>3500)) cell(e,z).groves.push([e,h,z,3.3,3.6,3.3,s,0x416437]);
        }
      }
    }
    embankment(west,6060,-1);
    embankment(east,6060,1);

    // Tate’s Cairn Highway, Twin Bridges, Sha Tin Road and Fo Tan Road.
    // Join the bridge approaches to the graded riverbanks. The height
    // profiles are illustrative, outside the campus road simulation.
    function span(x,z,u,v,width,high,low=13.5) {
      const angle=Math.atan2(v-z,u-x);
      const nx=-Math.sin(angle), nz=Math.cos(angle);
      function at(t,offset,h) {
        const y=13.5+(low-13.5)*t+high*Math.sin(Math.PI*t);
        return [x+(u-x)*t+nx*offset,y+h,z+(v-z)*t+nz*offset];
      }
      const half=width/2;
      for(let j=0;j<24;j++) {
        const t=j/24,t1=(j+1)/24;
        quad(at(t,-half,1),at(t,half,1),at(t1,-half,1),at(t1,half,1),width>7?0x42494f:0xb68967);
        for(const k of [-half,half]) {
          quad(at(t,k,-1),at(t,k,1.68),at(t1,k,-1),at(t1,k,1.68),0xc9c9bd);
        }
        if(width>7 && j%2===0) {
          for (const center of [-width/6,width/6])
            quad(at(t,center-.13,1.04),at(t,center+.13,1.04),
              at(t1,center-.13,1.04),at(t1,center+.13,1.04),0xeae8dc);
        }
        if(j%4===2) {
          const [e,h,s]=at(t,0,-1);
          cell(e,s).solids.push([e,h*.5-1,s,2.1,h+2,width*.59,angle,0xb4b5af]);
        }
      }
    }
    span(1176,3054,1314.5,3180.2,16,3.5,10);
    span(1184,3041,1334.2,3179.6,16,3.5,10);
    span(862,3509.5,1031.7,3656.8,5,6,3.45);
    span(849,3523.1,1019.6,3675.1,5,6,3.45);
    span(-572,4980,-356,5331,19,9);
    span(-642,5159,-429,5344,17,5);
    // Continue both east-bank carriageways to the same surveyed ends
    // as the Tai Shui Hang flyovers. These links span the district clip.
    // Interpolate the grade with the bank instead of draping them into
    // the coarse relief below. The last two lines follow the western fork.
    function approach(path,width,grade,lanes=2,maOnShan=false) {
      // Shared section edges avoid slivers at the joints between bends.
      const normals=path.map(([e,s],i)=>{
        const a=path[Math.max(i-1,0)], b=path[Math.min(i+1,path.length-1)];
        const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        return [(b[1]-a[1])/len,(a[0]-b[0])/len];
      });
      const half=width/2;
      let dist=0;
      for (let i=1;i<path.length;i++) {
        const [e,s]=path[i-1], [x,z]=path[i], len=Math.hypot(x-e,z-s);
        const slices=Math.max(1,Math.ceil(len/5));
        const [nx,nz]=normals[i-1], [mx,mz]=normals[i];
        function point(t,k,offset) {
          const u=e+t*(x-e),v=s+t*(z-s);
          return [u+k*(nx+t*(mx-nx)),grade(u,v)+offset,v+k*(nz+t*(mz-nz))];
        }
        for(let j=0;j<slices;j++) {
          const t=j/slices, v=(j+1)/slices;
          const band=(l,r,h,color)=>quad(point(t,l,h),point(t,r,h),point(v,l,h),point(v,r,h),color);
          band(-half,half,0,maOnShan ? 0x4a515a : 0x333b45);
          // Clip each 4 m dash to the current deck triangles. Quantising
          // to a full slice stretched a dash around short bends.
          const pitch=maOnShan ? 10 : 12, dash=maOnShan ? 4 : 5;
          const start=dist+t*len, stop=dist+v*len;
          for(let q=Math.floor(start/pitch)*pitch;q<stop;q+=pitch) {
            if (q+dash<=start) continue;
            const from=(Math.max(q,start)-dist)/len, to=(Math.min(q+dash,stop)-dist)/len;
            for(let a=1;a<lanes;a++) {
              const k=width*(a/lanes-.5), w=maOnShan ? .095 : .11;
              quad(point(from,k-w,.045),point(from,k+w,.045),
                point(to,k-w,.045),point(to,k+w,.045),maOnShan ? 0xf4f1df : 0xe2e2df);
            }
          }
          for (const sign of [-1,1]) {
            const k=sign*half;
            band(k-sign*.22,k-sign*.06,.035,0xc0c1ba);
            quad(point(t,k,-5),point(v,k,-5),point(t,k,0),point(v,k,0),0xa39f91);
          }
          avoid(e+t*(x-e),s+t*(z-s),half+4);
        }
        dist+=len;
      }
    }
    const eastStart=roadIdx.length;
    // A Kung Kok Street connects the local road at the lower end of
    // Tai Shui Hang with the riverside route (OSM 150102492).
    const localGrade=(e,s)=>Math.max(height(e,s)+.32,4.32+10*clamp((s-3660)/159));
    approach([[1377.2,3533.4],[1351.3,3548],[1210.6,3626.5],[1144.5,3664.4],
      [1102.5,3691.3],[1076.7,3711.1],[1048.9,3735.3],[1022.5,3761.9],
      [989.1,3799.5],[961.8,3830]],8,localGrade,2,true);
    const eastGrade=(e,s)=>Math.max(4.32 + 10.3*clamp((s-3700)/127),
      Math.max(height(e,s),height(e-6,s-6),height(e+6,s+6))+.32+.26*clamp((s-3650)/40));
    approach([[1114.9,3616.9],[1103.1,3627.3],[1064.3,3661.8],[1030.3,3692.6],
      [994.2,3727.1],[936,3789.2],[871.7,3859.9],[818,3922],[758,4000],[707.7,4075.2]],11,eastGrade,2,true);
    approach([[1154,3628.8],[1132.2,3644.1],[1086,3677],[1063,3696.9],
      [1030.4,3726.8],[984.2,3773.2],[964.2,3795.6],[864.9,3906.2]],11,eastGrade,2,true);
    const eastRoad=([width,path])=>width>=9 && path.every(([e,s])=>s>=3830 && s<=4300 && e>580);
    for(const section of data.roads) if(eastRoad(section)) {
      const [width,path]=section;
      if (width===9) approach(path,8,localGrade,2,true);
      else approach(path,width,eastGrade,2,true);
    }
    const eastEnd=roadIdx.length;
    // Both ramps diverge from Tolo Highway. The northwest ends must
    // share its low deck, then lift to span the local access road.
    for (const path of TATE_APPROACHES) {
      const start=path[0][1];
      approach(path,16,(e,s)=>Math.max(height(e,s)+.42, .38+14.12*clamp((s-start)/207)),3);
    }
    // The first two lines meet the mapped through lanes. The last
    // line carries the narrower exit from the Ma Liu Shui interchange.
    const highway=(e,s)=>Math.max(southernHighwayLevel(s),height(e,s)+.65,
      height(e-6,s)+.45,height(e+6,s)+.45);
    approach([[786,2787],[780.9,2826.7],[765,2900]],12.9,highway,3);
    approach([[770,2780],[758,2843],[745.3,2900.6]],12.9,highway,3);
    approach([[743,2762],[736,2858],[733,2900],[728,2951]],6.2,highway,1);
    // The mainline continues beyond the detailed ramp geometry. Keep the
    // same edge markings through the bend and the merge on the river side.
    for(const section of data.roads) {
      if(eastRoad(section)) continue;
      const [width,path]=section;
      const [e,s]=path[0];
      if(width===11 && s<=3170 && e>=570 && e<=770) approach(path,12.9,highway,3);
      else ribbon(path,width);
    }
    data.rail.forEach(path=>ribbon(path,4,true));
    const roads=new THREE.BufferGeometry();
    roads.setAttribute('position',new THREE.Float32BufferAttribute(roadXYZ,3));
    roads.setAttribute('color',new THREE.Float32BufferAttribute(roadRGB,3));
    roads.setIndex(roadIdx);
    // Match the adjoining Tai Shui Hang deck under all three daylight
    // presets. The other bank uses the same unlit colours as Tolo Highway.
    roads.addGroup(0,eastStart,0);
    roads.addGroup(eastStart,eastEnd-eastStart,1);
    roads.addGroup(eastEnd,roadIdx.length-eastEnd,0);
    roads.computeVertexNormals();
    const asphalt=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false});
    asphalt.color.multiplyScalar(1.6);
    const network=new THREE.Mesh(roads,[
      new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),asphalt,
    ]);
    network.name='foothill-roads';
    network.userData.noCast=true;
    district.add(network);
    yield;
    for(const [e,s,w,d] of data.blocks) avoid(e,s,Math.hypot(w,d)/2+5);
    const greens=[0x325736,0x52703b,0x3f6936,0x4b7846,0x475928];
    // Forest above the two rows of A Kung Kok houses. Stay clear of
    // the river, the estate lanes and the Tai Shui Hang flyovers.
    for(let z=3640;z<4260;z+=13) for(let x=927;x<1460;x+=13) {
      const n=noise(x,z), e=x+13*n, s=z+13*noise(z,x);
      if (occupied.has(code(e,s)) || e+s<4790 || n<.1) continue;
      const h=height(e,s);
      if (h<13) continue;
      const r=6+5*noise(x+6,z);
      cell(e,s).groves.push([e,h+1.7,s,r,4+n*4,r*1.06,n*6,greens[Math.floor(n*13)%5]]);
    }
    // Broad clusters read as wooded folds beyond the detailed campus crowns.
    for(let z=728;z<4300;z+=18) for(let x=-2830;x<736;x+=18) {
      const n=noise(x,z), e=x+18*n, s=z+18*noise(z,x);
      if(e>-488 && s<2860 || occupied.has(code(e,s)) || (s>3300 && s+e>3560)) continue;
      const h=height(e,s);
      const grove=.4*Math.sin(e*.029+s*.023)+.3*Math.sin(s*.054)+.26*Math.sin(e*.046);
      if(h<16 || n<.20+grove*.33 || h>230+n*206) continue;
      const r=8+10*noise(x+6,z)+2.5*grove;
      cell(e,s).groves.push([e,h+1.45,s,r,4+n*6,r*1.06,n*6,greens[Math.floor(n*13)%5]]);
    }
    // One tileable facade texture. The number of storeys and window bays
    // follows each instance size so houses never inherit tower windows.
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=32;
    const pen=canvas.getContext('2d');
    pen.fillStyle='#fff'; pen.fillRect(0,0,32,32);
    pen.fillStyle='#687d89'; pen.fillRect(4,6,24,17);
    pen.fillStyle='#a2b0bd'; pen.fillRect(6,7,10,14);
    pen.fillStyle='#ebe8dc'; pen.fillRect(0,28,32,4);
    const tex=new THREE.CanvasTexture(canvas);
    tex.colorSpace=THREE.SRGBColorSpace;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    const facade=new THREE.MeshLambertMaterial({map:tex});
    facade.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        #ifdef USE_INSTANCING
          float width = length(abs(normal.x) > .5 ? instanceMatrix[2].xyz : instanceMatrix[0].xyz);
          vMapUv *= max(vec2(1.), floor(vec2(width/3.45,length(instanceMatrix[1].xyz)/3.2)+.5));
        #endif`);
    };
    const box=new THREE.BoxGeometry(), tree=new THREE.IcosahedronGeometry(1);
    const plain=steel;
    const foliage=new THREE.MeshLambertMaterial({emissive:0x132b13,emissiveIntensity:.48});
    for(const {walls,solids,groves} of cells.values()) {
      instances('foothill-facades',box,facade,walls);
      instances('foothill-roofs',box,plain,solids);
      instances('foothill-groves',tree,foliage,groves);
    }
  }
  return {geometry,height,populate};
}

// The far side of the Sha Tin valley is visible behind the lower campus.
// Use wider spacing here, leaving the surveyed foreshore in the near mesh.
function southRidges(parent,[east,south,step,unit,grid]) {
  const positions=[],colors=[],indices=[],tint=new THREE.Color();
  const low=new THREE.Color(0x445f47),high=new THREE.Color(0x7a8867);
  const haze=new THREE.Color(0x76999a);
  grid.forEach((row,j)=>{
    const bytes=atob(row), cols=bytes.length;
    for(let i=0;i<cols;i++) {
      const k=j*cols+i,h=bytes.charCodeAt(i)*unit;
      positions.push(east+step*i,h-3,south+step*j);
      tint.copy(low).lerp(high,clamp(h/370)).multiplyScalar(.9+.22*noise(i,j))
        .lerp(haze,.22+.35*clamp(j/grid.length)).toArray(colors,k*3);
      if(i && j) indices.push(k-cols-1,k-1,k-cols,k-cols,k-1,k);
    }
  });
  const geo=new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));
  mesh.userData.noCast=true;
  mesh.name='sha-tin-valley';
  parent.add(mesh);
}

// The nested turf and all-weather tracks, pond and parade ring are one
// low-detail landmark between the stands and the river.
function addRacecourse(parent,tracks,height) {
  const positions=[],colors=[],indices=[];
  const tint=new THREE.Color();
  const base=height(165,3920);
  function vertex(x,y,z,color) {
    tint.setHex(color).toArray(colors,positions.length);
    positions.push(x,base+y,z);
  }
  function field(ring,h,color) {
    const n=positions.length/3, outline=ring.slice(0,-1).map(([e,s])=>new THREE.Vector2(e,s));
    outline.forEach(p=>vertex(p.x,h,p.y,color));
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(outline,[])) indices.push(n+a,n+c,n+b);
  }
  function lane(ring,width,y,color) {
    const n=positions.length/3;
    ring.forEach(([x,z],i)=>{
      const a=ring[i===0?ring.length-2:i-1],b=ring[i===ring.length-1?1:i+1];
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      for(const side of [-.5,.5]) vertex(x+width*side*Math.sin(angle),y,z-width*side*Math.cos(angle),color);
      const k=n+i*2;
      if(i) indices.push(k-2,k-1,k,k,k-1,k+1);
    });
  }
  const [outer,inner,working,paddock,pond]=tracks;
  field(outer,.36,0x799d50);
  lane(outer,32,.58,0xe4e2c4);
  lane(outer,29,.72,0x5a9b42);
  lane(inner,23,.8,0xeae4ce);
  lane(inner,20,.98,0xb79466);
  lane(working,7,.92,0x6b934a);
  field(paddock,.67,0x6ea04a);
  lane(paddock,4,.8,0xefe1bf);
  field(pond,.74,0x367483);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name='sha-tin-racecourse';
  mesh.userData.noCast=true;
  parent.add(mesh);
}
