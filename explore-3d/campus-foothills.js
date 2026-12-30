/** Relief and distant settlement beyond the campus terrain. Coordinates are
 * survey metres until the final scene transform. See data/campus-detail.md. */
import * as THREE from 'three';
import { terrainPatch } from './receiving-hill.js?terrace=1';
import { stationBank, stationWoods } from './ma-liu-shui.js';
import { buildSouthernCycle } from './southern-cycle.js';
import { openPenfoldWells, penfoldAccess, penfoldLift } from './penfold-tunnel.js';
import { eastBankRise, eastPromenade, shaTinWalks } from './sha-tin.js';
import { TATE_APPROACHES, TATE_JOIN, HOTEL_SLIP_JOIN, southernHighwayLevel } from './campus-highways.js';

const clamp = x => Math.min(1, Math.max(0, x));
function noise(x, z) {
  const n = Math.sin(83.13*x + 147.935*z)*43958.25;
  return n - Math.floor(n);
}

// A Kung Kok village court, OSM 299581529. Fit the short playing area
// inside the mapped perimeter and leave the east side open to the lane.
function villageBasketball({solids,groves},height) {
  const e=1138.5,s=3691,angle=-.529,c=Math.cos(angle),v=Math.sin(angle);
  const y=height(e,s)+.24, chalk=0xe8e1c8, steel=0x355550;
  function bar(u,z,l,w,h,r,tint) {
    solids.push([e+c*u-v*z,y+h,s+v*u+c*z,l,r,w,angle,tint]);
  }
  bar(0,0,23.8,13.6,-.62,1.24,0x939080);
  bar(0,0,23.6,13.4,.024,.048,0x638674);
  bar(0,0,.11,10.8,.06,.03,chalk);
  for (const side of [-1,1]) {
    bar(side*8.7,0,3.56,3.9,.06,.03,0xb9775e);
    bar(side*10.5,0,.12,11,.08,.036,chalk);
    bar(0,side*5.45,21,.1,.08,.036,chalk);
    bar(side*10.82,0,.14,.14,1.68,3.36,steel);
    bar(side*10,0,1.61,.1,3.38,.12,steel);
    bar(side*9.2,0,.1,1.72,3.46,1.02,chalk);
    bar(side*8.92,0,.5,.51,3.05,.085,0xd46432);
    for(let j=-2;j<=2;j++) bar(side*11.6,j*3.22,.11,.11,1.47,2.94,steel);
    for (const h of [.6,1.6,2.86]) bar(side*11.6,0,.075,12.9,h,.08,steel);
  }
  for (const [x,z] of [[1124,3688],[1120,3694],[1133,3705],[1139,3705],[1153,3684]]) {
    groves.push([x,height(x,z)+2.1,z,3,3.6,3,.3,0x48733b]);
  }
}

// The 5 m terrain grid shows a steep western face and a wooded spur
// between the stable wall and the riverside path. Taper the ends back
// under the graded bank without lifting either of the neighbouring decks.
function stableBank({groves},quad) {
  const rows=[
    [4466,13,13,13,13,13],
    [4476,13,23,24,20,13],
    [4486,13,27,28,22,13],
    [4496,13,25,25,17,13],
    [4506,13,25,21,14,13],
    [4517,13,13,13,13,13],
  ];
  let last;
  for(const [s,...heights] of rows) {
    const strip=[-34,-29,-23,-15,-6].map((e,i)=>[e,heights[i],s]);
    if (last) for(let i=0;i<4;i++) {
      quad(last[i],strip[i],last[i+1],strip[i+1],i===0 ? 0x737864 : 0x445f37);
    }
    if (heights[1]>13) for(const i of [1,2,3]) {
      const [e,y]=strip[i], n=noise(e,s);
      groves.push([e,y+.6,s+n*3,3+n,4+n,4+n*1.2,n*6, n<.5 ? 0x3e663a : 0x4c703d]);
    }
    last=strip;
  }
}

// The 30 m ridge overlaps both the harbour terrain and the campus at
// Yau King Lane. Cap its posts below the finer surfaces on the downhill
// side of the cut. Columns -540 to -420, rows 560 to 830. The 16B terrain
// and aerials show a low terrace beside the pitches, rising west of the
// outer pavement. At the last row ease back into the 10 m village inset.
const yauKingCut = [
  [5.5, 3.35, 3.35, 3.35, 3.35],
  [5.3, 3.35, 3.35, 3.35, 3.35],
  [4.6, 3.35, 3.35, 3.35, 3.35],
  [3.1, 2.85, 2.85, 2.85, 2.85],
  [4.5, 1.35, 1.35, 1.35, 1.35],
  [6.8,  .05,   .05,   .05,   .05],
  [13.5, 2.2,   .05,   .05,   .05],
  [18.9,10.8,   .05,   .05,   .05],
  [44.2,31.3, 15.25,   .05,   .05],
  [37.5,36.9, 25.6,   8.4,  1.25],
];

export function foothills(data, project, scale, shoreline, western) {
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
  geometry.userData.westernSurvey = !!western;
  const inset = western?.westernRelief;
  const extra = inset ? (1+inset.width/inset.step)*(1+inset.depth/inset.step) : 0;
  const xyz = new Float32Array((rows*cols+extra)*3);
  const rgb = new Float32Array(xyz.length);
  const indices = [];
  const forest = new THREE.Color(0x385c3f), valley = new THREE.Color(0x698a51);
  const high = new THREE.Color(0x999556), rock = new THREE.Color(0x8e8875);
  const haze = new THREE.Color(0x789698), color = new THREE.Color();

  for (let j=0; j<rows; j++) {
    const row = atob(lines[j]);
    for (let i=0; i<cols; i++) {
      const k = i + j*cols, e = left + i*step, s = top + j*step;
      // Resolve the narrow wooded outcrop beside the stables separately.
      // Its 30 m sample otherwise slopes right across the exercise yard.
      const [x,z] = project(e,s);
      // A second isolated high sample on the Yuen Wo Road loop also
      // crosses the mapped pavement. Match the surrounding flat bank.
      const level=(e===-30 && s===4490) || (e===-540 && s===4940);
      let h = level ? 13.5 : row.charCodeAt(i)*unit;
      // The campus subtracts 12 m from the survey elevations. Carry
      // that datum through the two Cheung Shue Tan approaches, fading
      // into the wider relief beyond the western junction.
      if (e<=-480 && e>-690 && s>800 && s<1190) {
        const blend=clamp(Math.min((e+690)/150,(s-800)/100,(1190-s)/120));
        h=Math.max(0,h-12*blend);
      }
      if (e>=-540 && e<=-420 && s>=560 && s<=830) {
        h=Math.min(h,yauKingCut[(s-560)/30][(e+540)/30]);
      }
      if (western) h=western.westernGrade(e,s,h);
      // Recess coarse triangles, then add the precise riverwalls. Otherwise
      // each 30 m cell leaves a tooth of dry land in the water.
      const channel = s>=2800 && s<6070 && e>edge(west,s)-39 && (s<3188 || e<edge(east,s)+39);
      xyz.set([x, h && !channel ? scale*h : -1, z], k*3);
      if (!i || !j || (e > -420 && s <= 2780)) continue;
      if (inset && e>inset.west && e<=inset.west+inset.width &&
          s>inset.north && s<=inset.north+inset.depth) continue;
      // The 2 m campus cut reaches s=2840. Resume below it at 3 m
      // spacing, instead of leaving the old DEM across the corridor.
      if (e>330 && e<=420 && s>2780 && s<=2900 ||
          e>420 && e<=780 && s>2780 && s<=3260 ||
          e>180 && e<=420 && s>3200 && s<=3380) continue;
      indices.push(k-cols-1,k-1,k-cols, k-cols,k-1,k);
    }
  }
  // Subdivide on complete coarse cells. Keep the perimeter on the old
  // triangles so the new slopes share their edge and terrain colours.
  let village;
  if (inset) {
    const {west, north, width, depth, step} = inset;
    village = terrainPatch(west,north,width,depth,step,(e,s)=>
      inset.level(e,s,coarse(Math.min(e,west+width-.0001),s)));
    const count=1+width/step;
    let k=rows*cols;
    for (let s=north;s<=north+depth;s+=step) {
      for (let e=west;e<=west+width;e+=step,k++) {
        const [x,z]=project(e,s);
        xyz.set([x,village.height(e,s)*scale,z],k*3);
        if (e>west && s>north) indices.push(k-count-1,k-1,k-count,k-count,k-1,k);
      }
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

  openPenfoldWells(geometry,project,scale);

  // Interpolate the actual two triangles after campus rim grading. The
  // blank quadrant belongs to CUHK and its separate collision model.
  function coarse(e,s) {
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

  const walks=[], guards=[], belowGround=new Set();
  const cycle=buildSouthernCycle(THREE,walks);
  const patches=[];
  function height(e,s) {
    if (e>=180 && e<=780 && s>=2840 && s<=3380) {
      for (const patch of patches) {
        const h=patch.height(e,s);
        if (h!==undefined) return h;
      }
    }
    return village?.height(e,s) ?? coarse(e,s);
  }
  function* populate(root,terrain,blocked) {
    const district = new THREE.Group();
    district.name='kau-to-and-fo-tan';
    district.userData.noBatch=true;
    const [x,z]=project(0,0);
    district.position.set(x,0,z);
    district.scale.setScalar(scale);
    root.add(district);
    district.add(cycle);
    const campusLevel=(e,s)=>terrain ? terrain(...project(e,s))/scale : coarse(e,s);
    function southPatch(left,top,width,depth) {
      const patch=terrainPatch(left,top,width,depth,3,(e,s)=>{
        const h=coarse(e,s);
        const rim=clamp((s-2840)/24);
        if (!rim) return campusLevel(e,s);
        const bank=stationBank(e,s,h);
        return rim<1 ? bank*rim+campusLevel(e,2840)*(1-rim) : bank;
      });
      patches.push(patch);
      const pos=[],rgb=[],idx=[];
      patch.add(pos,rgb,idx,(e,s)=>[e,s],forest);
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setIndex(idx);
      g.computeVertexNormals();
      for (let i=0;i<pos.length;i+=3) {
        const n=noise(pos[i],pos[i+2]), slope=g.attributes.normal.getY(i/3);
        color.copy(forest).lerp(valley,.15+n*.28).lerp(rock,clamp((.81-slope)*2.1)).toArray(rgb,i);
      }
      g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
      const cut=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));
      cut.name='ma-liu-shui-cutting';
      cut.userData.noCast=true;
      district.add(cut);
    }
    southPatch(330,2840,90,60);
    southPatch(420,2840,360,420);
    southPatch(180,3200,240,180);
    southRidges(district,data.back);
    addRacecourse(district,data.tracks,height);
    yield;
    const cells=new Map();
    function cell(e,s) {
      const id=Math.floor(e/860)*100+Math.floor(s/860);
      if (!cells.has(id)) cells.set(id,{walls:[],solids:[],groves:[]});
      return cells.get(id);
    }
    villageBasketball(cell(1138,3691),height);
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
      if (western?.replacedWesternBlock(e,s)) continue;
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
    const roadTint=new THREE.Color(0x2f3338).toArray();
    function ribbon(path,width,rail=false) {
      const start=roadXYZ.length/3;
      const nearJunction=path.some(([e,s])=>e>340 && e<620 && s>=3000 && s<3220);
      const rgb=rail ? [.38,.35,.32] : nearJunction ? roadTint :
        width>=10 ? [.034,.045,.06] : [.118,.132,.154];
      const shuiChong=width===5 && path[0][0]===578.4 && path[0][1]===3242.3;
      const village=path[0][0]===-521.8 && path[0][1]===999.8;
      for (let j=1;j<path.length;j++) {
        const [x,z]=path[j-1],dx=path[j][0]-x,dz=path[j][1]-z;
        const len=Math.hypot(dx,dz), count=Math.ceil(len/(village ? 1 : 6));
        const east=-dz/len*width/2, south=dx/len*width/2;
        for (let t=j===1?0:1;t<=count;t++) {
          const e=x+dx*t/count,s=z+dz*t/count;
          avoid(e,s,width/2+4);
          const k=roadXYZ.length/3;
          for(const side of [-1,1]) {
            const u=e+east*side,v=s+south*side;
            // Keep the outside wheel track above the lip of the campus
            // hillside apron. Ease the rise along the northern approach.
            const lip=village ? .49*clamp((17-Math.abs(v-950))/10) : 0;
            roadXYZ.push(u,height(u,v)+.47+lip,v);
            roadRGB.push(...rgb);
          }
          if(k>start) {
            roadIdx.push(k-2,k-1,k, k-1,k+1,k);
            // Only the local street beside the trail. Stop at its last
            // complete segment before the Ma Liu Shui highway merge.
            if (shuiChong && s>=3014.4) walks.push([k-1,k-2,k,k+1].map(i=>
              [roadXYZ[i*3],roadXYZ[i*3+2],roadXYZ[i*3+1]]));
          }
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
      // Narrow the riverside service strip beside the stables and HKSI.
      // The cycle path and pedestrian promenade keep their full widths.
      const point=(s,offset,h)=>{
        if(side<0 && offset>10 && offset<=32) {
          const pinch=clamp(Math.min(s-4350,4760-s)/52);
          offset-=(offset-10)*.74*pinch;
        }
        // Lift only the strip carrying the promenade, with a retaining
        // wall behind the cycleway. Tate's Cairn Highway keeps its grade.
        const rise=side>0 ? eastBankRise(s)*clamp((28-offset)/3) : 0;
        return [edge(line,s)+side*offset,h+rise,s];
      };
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
          // The walking and cycling strips at the Twin Bridges now
          // follow the mapped paths. Keep the bank underneath as grass.
          const mapped=side>0 ? s<4040 : s>=3500 && s<4870;
          if (mapped) band(0,10,.22,.22,0x739155);
          else {
            band(0,5,.22,.22,0xd0c6b6);
            band(5,10,.22,.22,0xb96455);
          }
          band(10,19,.22,.22,0x699448);
          if (side>0 && s<3900) {
            band(19,25,.22,.22,0x728550);
            band(25,28,.22,.22,0x988e7d);
            band(28,32,.22,.22,0x728550);
          } else band(19,32,.22,.22,side>0 ? 0x728550 : s>4350 && s<4880 ? 0x758b55 : 0x575c5d);
          band(32,56,.22,.22,side>0 ? 0x728550 : 0x758b55);
          band(56,88,.22,0,side>0 ? 0x728550 : 0x758b55);
          const [e,h,z]=point(s,mapped && side>0 ? 4 : 14,2.6+a);
          const verge=side>0 || s<4330 || s>4940;
          if (!bridge && verge && s<5660 && (side<0 || s>3500)) cell(e,z).groves.push([e,h,z,3.3,3.6,3.3,s,0x416437]);
        }
      }
    }
    embankment(west,6060,-1);
    embankment(east,6060,1);
    // Capture the rendered winding paths in Penfold Park as well as
    // the public riverbank routes. Triangles share the same diagonal
    // as quad(). The walker uses [east,south,height] survey metres.
    const paving=(a,b,c,d,color)=>{
      quad(a,b,c,d,color);
      walks.push([b,a,c,d].map(([x,h,z])=>[x,z,h]));
    };
    shaTinSports(height(165,3920),cell,quad,paving);
    const guard=(a,b,r)=>guards.push([a,b,r]);
    shaTinWalks({quad,paving,cell,bankLevel,guard});
    const covered=(...args)=>{
      paving(...args);
      belowGround.add(walks.at(-1));
    };
    penfoldAccess({cell,quad,paving,covered,guard});
    stableBank(cell(-29,4490),quad);

    // Tate’s Cairn Highway, Sha Tin Road and Fo Tan Road.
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
        quad(at(t,-half,1),at(t,half,1),at(t1,-half,1),at(t1,half,1),0x42494f);
        for(const k of [-half,half]) {
          quad(at(t,k,-1),at(t,k,1.68),at(t1,k,-1),at(t1,k,1.68),0xc9c9bd);
        }
        if(j%2===0) {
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
    // The western span arrives above Tolo Highway. The eastern one
    // still joins its coastal carriageway at road level.
    for (const [i,path] of TATE_APPROACHES.entries()) {
      const start=path[0][1];
      const grade=s=>i===0
        ? TATE_JOIN-.6*clamp((s-start)/56)+(15.1-TATE_JOIN)*clamp((s-start-56)/151)
        : .38+14.12*clamp((s-start)/207);
      approach(path,16,(e,s)=>Math.max(height(e,s)+.42,grade(s)),3);
    }
    // The first two lines meet the mapped through lanes. The last
    // line carries the narrower exit from the Ma Liu Shui interchange.
    const highway=(e,s)=>Math.max(southernHighwayLevel(s),height(e,s)+.65,
      height(e-6,s)+.45,height(e+6,s)+.45);
    approach([[786,2787],[780.9,2826.7],[765,2900]],12.9,highway,3);
    approach([[770,2780],[758,2843],[745.3,2900.6]],12.9,highway,3);
    approach([[743,2762],[736,2858],[733,2900],[728,2951]],6.2,(e,s)=>
      Math.max(HOTEL_SLIP_JOIN-.075*(s-2762),highway(e,s)),1);
    // The mainline continues beyond the detailed ramp geometry. Keep the
    // same edge markings through the bend and the merge on the river side.
    for(const section of data.roads) {
      if(eastRoad(section) || western?.replacesWestRoad(section)) continue;
      // Superseded by the detailed Tai Po Road deck from Lai Ping Road.
      if (section[1][0][0]===466.8 && section[1].at(-1)[0]===642.8) continue;
      const [width,path]=section;
      const [e,s]=path[0];
      if(width===11 && s<=3170 && e>=570 && e<=770) approach(path,12.9,highway,3);
      else ribbon(path,width);
    }
    // The two mapped tracks are now continuous to the Racecourse fork.
    for (const path of data.rail) {
      const north=Math.min(path[0][1],path.at(-1)[1]);
      const south=Math.max(path[0][1],path.at(-1)[1]);
      if (north>=2900 && south<=3349 && path[0][0]>220 && path[0][0]<690) continue;
      ribbon(path,4,true);
    }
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
    for(const [e,s,w,d] of data.blocks) {
      if (!western?.replacedWesternBlock(e,s)) avoid(e,s,Math.hypot(w,d)/2+5);
    }
    const greens=[0x325736,0x52703b,0x3f6936,0x4b7846,0x475928];
    // Aerial imagery shows continuous cover on the west cut and two
    // separate narrow strips between the transport corridors. Reuse the
    // existing instancing pass but vary crown radius and trunk height.
    const trunks=[],crowns=[];
    for (let x=365;x<746;x+=5) for (let z=2648;z<3130;z+=5) {
      const n=noise(x,z), e=x+5*n, s=z+5*noise(z,x);
      const r=2.9+noise(x+7,z)*2.7;
      if (n<.11 || !stationWoods(e,s,r) || s<2840 && blocked?.(e,s,r+.65)) continue;
      if (s>2860 && e<620 && occupied.has(code(e,s))) continue;
      const y=s<2840 ? campusLevel(e,s) : height(e,s);
      const h=3.6+3.2*noise(z+11,x);
      trunks.push([e,y+h/2-1,s,.26,h+2,.26,n*6,0x63513d]);
      crowns.push([e,y+h,s,r,r*.94,r*1.12,n*6,greens[Math.floor(n*23)%5]]);
    }
    const leaves=new THREE.MeshLambertMaterial({emissive:0x182f12,emissiveIntensity:.58});
    instances('ma-liu-shui-trunks',new THREE.CylinderGeometry(.62,1,1,5),leaves,trunks);
    instances('ma-liu-shui-canopy',new THREE.IcosahedronGeometry(1,0),leaves,crowns);
    // Replace the coarse groves at the west rim. A shaded cell still
    // has to clear the mapped roads, walkable edges and new roof rings.
    if (western) {
      const stems=[], foliage=[];
      for (let j=0;j<144;j++) for (let i=0;i<64;i++) {
        if (!western.wooded(i,j)) continue;
        const n=noise(i,j), e=-978+10*i+6*n, s=822+10*j+6*noise(j,i);
        if (n<.08 || e>-410 && n<.56 || occupied.has(code(e,s))) continue;
        const r=4.4+3.6*noise(i+8,j), pad=r+.6;
        if (western.onWestRoad(e,s,pad) || blocked?.(e,s,pad)) continue;
        const y=Math.max(height(e,s),e>=-490 ? campusLevel(e,s) : 0);
        if (y<.3) continue;
        const h=4.4+noise(j+11,i)*3.8;
        stems.push([e,y+h/2-1,s,.38,h+2,.38,n*6,0x5e4f39]);
        foliage.push([e,y+h,s,r,.78*r,r,n*6,greens[Math.floor(n*23)%5]]);
      }
      // Smaller roadside crowns fill the narrow strips that cannot
      // fit a forest cell. Reuse the two western instance buffers.
      for (const [e,s,size] of western.gardenCanopy) {
        const r=size/10, pad=r+.38;
        if (western.onWestRoad(e,s,pad) || blocked?.(e,s,pad)) continue;
        const y=Math.max(height(e,s),e>=-490 ? campusLevel(e,s) : 0);
        const shrub=r<2, h=shrub ? r*.54 : r*1.52;
        const n=noise(e,s);
        if (!shrub) stems.push([e,y+h/2-.48,s,.18,h+.96,.18,n*6,0x715842]);
        foliage.push([e,y+h,s,r,r*(shrub ? .72 : .94),r*.93,n*6,greens[Math.floor(n*17)%5]]);
      }
      instances('western-tree-trunks',new THREE.CylinderGeometry(.62,1,1,5),leaves,stems);
      instances('western-tree-crowns',new THREE.IcosahedronGeometry(1,0),leaves,foliage);
    }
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
      if (western && e>=-990 && e<-340 && s>810 && s<2270) continue;
      if(e>=355 && e<754 && s<=3148 || e>=424 && e<555 && s>3148 && s<3208 || e>-488 && s<2860 || occupied.has(code(e,s)) || (s>3300 && s+e>3560)) continue;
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
  // Orbit clearance follows the raised pedestrian shelf. Keep the
  // original terrain sampler for road construction and the indexed
  // paving for choosing the walker's exact floor on either bank.
  function cameraHeight(e,s) {
    const base=height(e,s);
    if (s<3208.8 || s>3900) return base;
    const r=e-edge(east,s);
    if (r<0 || r>=28) return base;
    const bank=bankLevel(s,1), deck=eastPromenade(s,bankLevel);
    return Math.max(base,bank+(deck-bank)*clamp((28-r)/3));
  }
  return {geometry,height:cameraHeight,populate,cycle,walks,guards,belowGround,penfoldLift};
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

// The nested turf and all-weather tracks, ponds and parade ring.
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
  field(outer,.36,0x758f50);
  field(working,.4,0x889f59);
  lane(outer,32,.58,0xe4e2c4);
  lane(outer,29,.72,0x4f8741);
  lane(inner,23,.8,0xeae4ce);
  lane(inner,20,.98,0x956f51);
  lane(working,9,.84,0xefe5c9);
  lane(working,7,.92,0xb59a78);
  field(paddock,.67,0x6ea04a);
  lane(paddock,4,.8,0xefe1bf);
  // Northern pond from the mapped ring, smaller waters traced on the
  // imagery. Keep the pale margins clear of the paths by the west lawn.
  for (const water of [pond,
    [[207,3992],[219,3980],[232,3985],[251,3974],[262,3954],[267,3972],
      [265,3992],[254,4008],[238,4016],[220,4012],[205,4005],[207,3992]],
    [[336,3910],[341,3899],[353,3892],[358,3895],[355,3909],[348,3918],[338,3917],[336,3910]],
  ]) {
    lane(water,2.8,.68,0xc7b898);
    field(water,.74,0x367483);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  openPenfoldWells(geometry,(x,z)=>[x,z],1);
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name='sha-tin-racecourse';
  mesh.userData.noCast=true;
  parent.add(mesh);
}

// Hong Kong Sports Institute and Penfold Park. These use the same flat
// grade as the track and the existing foothill batches. Measurements in
// metres are local to each compound, with angles clockwise from east.
function shaTinSports(base, cell, quad, paving) {
  const white=0xf4f1dd, steel=0x536775, cream=0xe3ddcd;
  function frame(e,s,degrees) {
    const a=degrees*Math.PI/180, c=Math.cos(a), t=Math.sin(a);
    const point=(x,z,y=0)=>[e+x*c-z*t,base+y,s+x*t+z*c];
    function slab(x,z,w,d,y,color) {
      quad(point(x-w/2,z-d/2,y),point(x-w/2,z+d/2,y),
        point(x+w/2,z-d/2,y),point(x+w/2,z+d/2,y),color);
    }
    function box(x,z,w,d,bottom,h,color) {
      cell(e,s).solids.push([...point(x,z,bottom+h/2),w,h,d,a,color]);
    }
    // Two half circles joined by straights, or a circle for the courts.
    function oval(x,z,r,straight,y,w,color,steps=10,grassEnd=0,draw=quad) {
      let first, prev;
      for(const sign of [1,-1]) for(let i=0;i<=steps;i++) {
        const angle=i*Math.PI/steps;
        const edge=radius=>point(x+sign*radius*Math.cos(angle),
          z+sign*(straight/2+radius*Math.sin(angle)),y);
        // Meet the rectangular turf at its edges so the track cannot
        // show through at a shallow camera angle.
        let inner=r-w;
        if(grassEnd) inner=Math.min(inner/Math.abs(Math.cos(angle)),grassEnd/Math.sin(angle));
        const pair=[edge(r),edge(inner)];
        if (!first) first=pair;
        if (prev && (i || straight)) draw(...prev,...pair,color);
        prev=pair;
      }
      if(straight) quad(...prev,...first,color);
    }
    return {slab,box,oval,point};
  }

  // OSM 1071046920–31. The first pair sits under the large white roof.
  // The next two pairs are blue-green, the last is terracotta. The
  // basketball pair has a darker hard surface at the river end.
  const courts=frame(-126.3,4526.5,-3.35);
  for(const [z,length,apron,paint] of [[-72,36,0x859879,0x54768c],
    [-36,36,0x82956c,0x507793],[0,36,0x82956c,0x507793],[37,38,0xb66750,0xc67a5d]]) {
    courts.slab(0,z,39,length,.48,apron);
    for(const x of [-9.7,9.7]) {
      courts.slab(x,z,11,23.8,.52,paint);
      for(const k of [-1,1]) {
        for(const offset of [4.12,5.49]) courts.slab(x+k*offset,z,.16,23.8,.56,white);
        courts.slab(x,z+k*11.89,11,.16,.56,white);
        courts.slab(x,z+k*6.4,8.23,.16,.56,white);
      }
      courts.slab(x,z,.16,12.8,.56,white);
      courts.box(x,z,12.8,.12,.5,1,steel);
      courts.box(x,z,12.8,.14,1.5,.1,white);
    }
  }
  courts.slab(0,72,39,32,.48,0x526367);
  for (const x of [-9.7,9.7]) {
    courts.slab(x,72,15,.16,.56,white);
    courts.oval(x,72,1.8,0,.56,.15,white);
    for(const k of [-1,1]) {
      courts.slab(x+k*7.5,72,.16,28,.56,white);
      courts.slab(x,72+k*14,15,.16,.56,white);
      courts.slab(x,72+k*11.1,4.9,5.8,.52,0x777b73);
      courts.oval(x,72+k*8.2,1.8,0,.56,.15,white);
      courts.box(x,72+k*15,.27,.27,.5,3.5,steel);
      courts.box(x,72+k*13.9,.22,2.35,3.9,.24,steel);
      courts.box(x,72+k*12.8,1.8,.14,3.5,1.1,white);
      courts.oval(x,72+k*12.5,.26,0,3.55,.08,0xd96330,6);
    }
  }
  for (const x of [-19.4,0,19.4]) {
    courts.box(x,-1,.15,178,3.9,.16,steel);
    for(let z=-90;z<=88;z+=8) courts.box(x,z,.19,.19,.46,3.5,steel);
  }
  for(const z of [-90,-54,-18,18,56,88]) courts.box(0,z,39,.17,3.9,.16,steel);
  for(const x of [-21,21]) for(const z of [-104,-92,-80,-68,-56]) courts.box(x,z,.65,.65,0,11,cream);
  courts.box(0,-80,45.6,51.4,11,1.2,white);
  courts.box(0,-80,42,48,12.2,.18,0xe9e6dd);

  // The 400 m oval sits within the red apron (26255365, 1226671986).
  const field=frame(-203,4600,-3.35), red=0xb35f52;
  const grassEnd=34.8*Math.tan(Math.PI/11);
  field.oval(0,0,46.3,84.4,.49,11.5,red,22,grassEnd);
  field.slab(0,0,69.6,84.4+2*grassEnd,.49,0x71884b);
  for(let i=0;i<=8;i++) field.oval(0,0,36.5+1.22*i,84.4,.61,.17,0xf2dbc7,22);
  for(const k of [-1,1]) {
    field.slab(k*33,0,.19,101,.59,white);
    field.slab(0,k*50,66,.19,.59,white);
    field.slab(0,k*42,40,.19,.59,white);
    for(const x of [-20,20]) field.slab(x,k*46,.19,8,.59,white);
    field.box(0,k*50,7.3,.12,2.9,.14,white);
    for(const x of [-3.6,3.6]) field.box(x,k*50,.15,.15,.54,2.4,white);
    field.slab(k*41,k*42,10,.3,.63,white);
  }
  field.box(51,0,5,104,5,.58,white);
  for(let z=-51;z<=51;z+=17) field.box(51,z,.4,.4,.15,5,steel);
  field.oval(0,0,9.15,0,.59,.2,white);
  field.slab(0,0,66,.19,.59,white);

  for(const k of [-1,1]) for(const side of [-1,1]) {
    field.box(k*47,side*51,.6,.6,0,22,steel);
    field.box(k*47,side*51,.55,5.5,22,2.2,white);
  }

  // Sports Complex, trackside seating and the swimming hall. Roof
  // sections and heights are approximate, with the visible roof lights
  // and photovoltaic strips picked out against the pale slabs.
  const hall=frame(-239.7,4453.2,-48.7);
  hall.box(0,0,126,62,0,17,cream);
  hall.box(0,0,128,64,17,1.2,white);
  hall.box(-17,-6,92,48,18.2,.2,0xb8b9b8);
  for(let x=-57;x<=25;x+=14) hall.box(x,-6,2,3,18.4,.38,white);
  for(const z of [-20,22]) for(let i=0;i<7;i++) hall.box(46,z+1.35*(i-3),27,1,18.2,.25,steel);
  const wing=frame(-222,4482,-3.35);
  wing.box(0,0,48,46,0,10,cream);
  wing.box(0,0,49,47,10,.65,0xc7c5c1);
  wing.box(14,11,15,15,10.65,.7,white);
  wing.box(14,11,12,12,11.35,.21,steel);
  const stand=frame(-270,4618,-3.35);
  stand.box(-2,0,15,123,0,11,cream);
  stand.box(0,0,20,126,11,1,white);
  for(let i=0;i<5;i++) stand.box(6+i*1.4,0,1.5,118,0,8-i*1.5,0x6e8a8a);
  const pool=frame(-311,4600,41);
  pool.box(0,0,42,36,0,8,cream);
  pool.box(0,0,43,37,8,.8,0xb8c3bf);

  // Four U-shaped stable blocks with open circular yards, between the
  // courts and the river. The entries of the two rows face each other.
  for(const [e,s,side] of [[-66,4499,1],[-69,4438,1],[-5,4433,-1],[-8,4372,-1]]) {
    const stable=frame(e,s,-3.3);
    stable.slab(0,0,56,53,.32,0x828176);
    stable.oval(5*side,0,11.8,0,.42,2.5,0xc1b197);
    stable.oval(5*side,0,9.3,0,.42,9.3,0x6c8550);
    for(const [x,z,w,d] of [[-19*side,0,17,53],[9*side,-20,39,13],[9*side,20,39,13]]) {
      stable.box(x,z,w,d,0,9,cream);
      stable.box(x,z,w+.6,d+.6,9,.65,white);
      stable.box(x,z,w-5,d-5,9.65,.2,0x68787e);
    }
  }
  const yard=frame(-102,4344,-49.9);
  yard.slab(0,0,98,42,.45,cream);
  yard.slab(0,0,96,40,.5,0xd7b586);
  yard.oval(38,11,8,0,.55,.7,steel);

  // Training ovals on either side of the racecourse. The southwest
  // sand strip and neighbouring stable roofs parallel the turf chute.
  const training=frame(574,3638,-49);
  training.oval(0,0,41,37,.48,13,0xceb28b,16);
  training.oval(0,0,28,37,.48,28,0x728347,16);
  training.oval(0,0,29,37,.6,.9,cream,16);
  training.oval(0,0,39,37,.6,.8,cream,16);
  const trainingYard=frame(511,3583,-49);
  trainingYard.slab(0,0,52,45,.48,0xd8b88f);
  const sand=frame(-297,4414,40.1);
  sand.oval(0,0,17,58,.48,17,0xe0c5a7);
  sand.slab(0,0,34,58,.5,0xe0c5a7);
  sand.oval(0,0,17,58,.58,.9,cream);

  // The southwest starting chute joins the turf on the same tangent
  // (1068023548). Stop short of the service road at its closed end.
  const chute=frame(-245,4280,129.6);
  chute.slab(0,0,557,31,.62,cream);
  chute.slab(0,0,557,29,.72,0x4f8741);

  // The grandstand terraces sit on the two existing podiums. Retain
  // their rear service blocks and step the seating down towards the turf.
  for(const [e,s,d,a,h] of [[-3.3,3860.6,61.6,130,4],[144.7,3679,80.1,128,6]]) {
    const deck=frame(e,s,a), edge=-d/2;
    // The end towers cut into the terraces at different angles.
    const limits=t=>e<0 ? [-105,t<13.6 ? 105 : 95-3.75*(t-13.6)] : [-92+.76*t,105];
    for(let row=0;row<9;row++) {
      const t=2+row*2.4, [left,right]=limits(t+1.25);
      deck.box((left+right)/2,edge+t,right-left,2.5,h+.5,1+row*1.12,row%3===0?0x718c8d:0x486e70);
      for(let x=-80;x<=80;x+=20) {
        if(x>left+1 && x<right-1) deck.slab(x,edge+t,1.2,2.4,h+1.54+row*1.12,0xc9c6b5);
      }
    }
    const [left,right]=limits(23), bay=(right-left)/9;
    for(let i=0;i<9;i++) {
      const x=left+(i+.5)*bay;
      deck.box(x,edge+22,bay-.44,2,h+11.4,7,0x476371);
      deck.box(x,edge+18,bay-.18,10,h+18.4,.7,white);
    }
  }

  // Six pale roof bays above the parade ring. Each span uses a handful
  // of facets so that its shallow arch reads even in the overhead view.
  const canopy=frame(125,3623,-46);
  for(let i=-3;i<3;i++) {
    for(let j=0;j<6;j++) {
      const u=i*15+j*2.5, p=k=>36+2.8*Math.sin(k*Math.PI/6);
      quad(canopy.point(u,-35,p(j)),canopy.point(u,35,p(j)),
        canopy.point(u+2.5,-35,p(j+1)),canopy.point(u+2.5,35,p(j+1)),
        [0xb0b7ba,0xe2e5dc,0xfffdf2,0xf6f3e5,0xe0e0d7,0xc5ccc9][j]);
    }
  }
  for(let x=-45;x<=45;x+=15) {
    canopy.box(x,-32,1.1,1.1,0,36,cream);
    canopy.box(x,32,1.1,1.1,6.5,29.5,cream);
  }

  // Penfold Park. Follow the paths inside the service loop, including
  // the circular west lawn, the sidings by the pond and the sand rings.
  function path(points,width=3.3,y=.55,color=0xe0cbab) {
    let prev;
    points.forEach(([x,z],i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)];
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const dx=width*(b[1]-a[1])/(2*length),dz=width*(a[0]-b[0])/(2*length);
      const pair=[[x+dx,base+y,z+dz],[x-dx,base+y,z-dz]];
      if(prev) paving(...prev,...pair,color);
      prev=pair;
    });
  }
  for(const branch of [
    [[46,4087],[32,4100],[30,4121],[33,4132],[46,4146],[55,4162],[83,4177],[98,4181],
      [129,4180],[138,4175],[210,4092],[264,4047],[365,3932],[380,3906],[431,3856],[443,3829],
      [446,3812],[442,3778],[436,3764],[428,3740],[419,3732],[392,3720],[355,3721]],
    [[435,3764],[408,3776],[352,3795],[314,3816],[277,3842],[266,3873],[250,3882],[236,3901],
      [236,3920],[241,3939],[232,3954],[200,3972],[168,3980],[157,3991],[152,4018],[164,4025],[144,4065]],
    [[380,3906],[375,3890],[382,3856],[378,3846],[369,3839],[309,3858],[286,3878]],
    [[164,4025],[191,4013],[206,4013],[216,4018],[225,4030],[250,4028],[298,3972]],
    [[286,3878],[277,3889],[265,3906],[253,3910],[236,3912]],
    [[298,3972],[314,3965],[327,3975]],
    [[197,4013],[208,4040],[224,4048]],
    [[250,4028],[238,4046],[224,4048],[215,4053],[209,4066],[187,4050],[179,4052],[172,4066],
      [174,4090],[162,4128],[147,4148],[119,4161],[95,4157],[54,4132],[56,4112],[40,4075],[47.59,4065.5],[49.46,4063.07]],
    [[56,4112],[72,4120],[76,4133],[74,4145]],
    [[72,4120],[78,4096],[102,4114],[124,4119],[137,4120],[169,4107]],
    [[137,4120],[129,4140],[149,4146]],[[144,4083],[182,4091]],[[103,4074],[83,4070],[45,4087]],
  ]) path(branch);
  frame(125,4074,0).oval(0,0,22,0,.55,3.5,0xe0cbab,24,0,paving);
  frame(187,4092,0).oval(0,0,6.5,0,.55,3,0xe0cbab,16,0,paving);
  for(const [x,z,w,d,a] of [[354,3761,62,51,-26.4],[190.6,3932,22.6,62,-19],
    [214,3916,22,62,-18.5]]) {
    const ring=frame(x,z,a);
    ring.slab(0,0,w,d,.62,white);
    ring.slab(0,0,w-2,d-2,.7,0xe0bf93);
    for(const k of [-1,1]) {
      ring.box(k*w/2,0,.32,d,.67,.86,cream);
      ring.box(0,k*d/2,w,.32,.67,.86,cream);
    }
  }
  // Individual crowns suggest clusters visible at this scale. Avoid
  // the training surfaces, service lanes, railings and covered courts.
  for(const [x,z] of [[124,4067],[84,4087],[99,4099],[111,4102],[126,4107],[145,4103],
    [111,4142],[94,4124],[46,4114],[66,4151],[98,4170],[123,4169],[150,4131],[182,4104],
    [85,4059],[114,4037],[137,4023],[151,3983],[172,3999],[175,3993],[193,3990],[223,3970],
    [242,3961],[255,3938],[264,3926],[235,3880],[229,3849],[287,3785],[307,3764],
    [324,3819],[400,3765],[409,3757],[412,3747],[399,3757],[397,3736],[345,3865],[351,3872],
    [-164,4407],[-170,4438],[-178,4472],[-174,4482],[-188,4505],[-300,4538],[-249,4684],
    [-239,4692],[-220,4698],[-232,4711],[-210,4703],[-194,4697],[-89,4550],[-83,4538]]) {
    const r=3.5+noise(x,z)*2.8;
    cell(x,z).groves.push([x,base+r*.89,z,r,r*.91,r*1.1,x,noise(z,x)>.5?0x315b37:0x597c42]);
  }
}
