// Survey metres. These paths use the same road buffer and instance batches
// as the Sha Tin relief. Only the finished walking strips go into paving().
// See SHA-TIN.md for source ways, model levels and access limitations.
const cream=0xe1d7c7, stone=0xc8bfae, stripe=0xf4f0e1, steel=0x557175;
const asphalt=0x515960, cycle=0xb46253;
const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

// The old relief raises the west riverfront 7.59 m more than the
// opposite bank. Carry the west datum across both bridges. Ease back
// into the existing promenade on either side, including the cycleway.
export function eastBankRise(s) {
  return 7.59*Math.max(0,Math.min(1,(s-3208.8)/(3580.7-3208.8),(3900-s)/130));
}

// Interpolate the eastern ramps for both adjacent paths. The two
// landing levels are only 16 cm apart. Blend back into the existing
// Tai Shui Hang paving at (1433.2, 3208.8).
const eastProfile=[[3208.8,4.44],[3472,5.88],[3580.7,6.39],[3614.6,6.38],[3622.8,6.61],
  [3627.9,6.61],[3649.2,8.1],[3654.8,8.26],[3661.6,8.26],[3670.4,8.1],
  [3680.7,8.1],[3688.3,7.69],[3717.1,4.7],[3721.6,4.44]];
export function eastPromenade(s,bankLevel) {
  if (s<=eastProfile[0][0] || s>=eastProfile.at(-1)[0]) return bankLevel(s,1)+.44+eastBankRise(s);
  const i=eastProfile.findIndex(([z])=>s<z);
  const [z,h]=eastProfile[i-1],[t,y]=eastProfile[i];
  return h+(y-h)*(s-z)/(t-z)+eastBankRise(s);
}

export function shaTinWalks({quad,paving,cell,bankLevel,guard}) {
  function box(x,y,z,l,h,w,a,c) {
    cell(x,z).solids.push([x,y,z,l,h,w,a,c]);
  }
  const up=(p,h)=>[p[0],p[1]+h,p[2]];
  // Use the same endpoints for the bars and the walking boundary. The
  // rail is attached to its deck height, including on ramps and steps.
  function railing(ring,style,sides=[0,1]) {
    const river=style==='river', bank=style==='bank', stair=style==='stair';
    const tint=stair ? steel : 0xd5dcdb;
    const top=stair ? 1.02 : bank ? 1.08 : 1.2;
    const spacing=river ? 1.55 : stair ? 1.2 : 2.45;
    for (const side of sides) {
      for (let j=1;j<ring.length;j++) {
        const a=ring[j-1][side],b=ring[j][side];
        guard([a[0],a[2],a[1]],[b[0],b[2],b[1]]);
        const wall=(lo,hi,c)=>quad(up(a,lo),up(a,hi),up(b,lo),up(b,hi),c);
        wall(top-(river ? .045 : .085),top,bank ? 0x925640 : tint);
        if (river) wall(.105,.14,tint);
        else if (!stair) {
          wall(.31,.37,tint);
          wall(.66,.72,tint);
        }
        const length=Math.hypot(a[0]-b[0],a[2]-b[2]);
        if (stair) {
          // A vertical ribbon alone vanishes from above. Give the grip
          // a top face between the same posts as the walk boundary.
          const cap=p=>{
            const dx=(a[2]-b[2])*.034/length,dz=(b[0]-a[0])*.034/length;
            return [[p[0]-dx,p[1]+top,p[2]-dz],[p[0]+dx,p[1]+top,p[2]+dz]];
          };
          quad(...cap(a),...cap(b),tint);
        }
        const n=Math.max(1,Math.round(length/spacing));
        for (let i=0;i<n;i++) {
          const [x,y,z]=mix(a,b,i/n);
          const embed=stair ? .09 : 0;
          box(x,y+(top-embed)/2,z,.075,top+embed,.075,0,tint);
          // Twelve slim uprights between posts on the river bridges.
          if (river) for (let k=1;k<=12;k++) {
            const t=(i+k/13)/n;
            const l=up(mix(a,b,t-.012/length),.14),r=up(mix(a,b,t+.012/length),.14);
            quad(l,r,up(l,1.02),up(r,1.02),tint);
          }
        }
      }
      const [x,y,z]=ring.at(-1)[side];
      box(x,y+top/2,z,.075,top,.075,0,tint);
    }
  }
  // A shared normal at each bend keeps the rendered joints and the walk
  // triangles closed. The third coordinate of a sample is the deck level.
  function strip(line,width,color,grade,{draw=paving,dash=false,lip=0,mixed=false,drains=false,first,last}={}) {
    const ring=line.map(([x,z,y],i)=>{
      const a=line[Math.max(0,i-1)],b=line[Math.min(i+1,line.length-1)];
      const k=width/(2*dist(a,b)), dx=k*(a[1]-b[1]), dz=k*(b[0]-a[0]);
      const h=y ?? (typeof grade==='function'?grade(z):grade);
      return [[x-dx,h,z-dz],[x+dx,h,z+dz]];
    });
    // Reuse the deck section exactly where a narrower approach flares
    // into a footbridge. Independent end normals leave triangular holes.
    if (first) ring[0]=first;
    if (last) ring[ring.length-1]=last;
    let next=2;
    for(let j=1;j<ring.length;j++) {
      const a=ring[j-1],b=ring[j],length=dist(line[j-1],line[j]);
      draw(...a,...b,color);
      if (dash || mixed) {
        const tick=(t,k)=>{
          const p=mix(mix(...a,.5+k/width),mix(...b,.5+k/width),t);
          p[1]+=.035;
          return p;
        };
        // Reserve a separate walking strip on the shared span.
        if (mixed) {
          quad(tick(0,1.03),tick(0,1.16),tick(1,1.03),tick(1,1.16),stripe);
          // Narrow drainage channels just inside the southern span's rails.
          if (drains) for (const k of [-1,1]) {
            const l=k*(width/2-.22),r=k*(width/2-.45);
            quad(tick(0,l),tick(0,r),tick(1,l),tick(1,r),0x4b4238);
          }
        }
        const centre=mixed ? -.58 : 0;
        for (;next<length;next+=8) {
          const from=next/length,to=Math.min(1,(next+2.8)/length);
          quad(tick(from,centre-.083),tick(from,centre+.083),tick(to,centre-.083),tick(to,centre+.083),stripe);
        }
        next-=length;
      }
      if (lip) for (const side of [0,1]) {
        const p=a[side],q=b[side];
        quad(p,up(p,-lip),q,up(q,-lip),stone);
      }
    }
    return ring;
  }
  // n equal risers in the central run. Share the end cross sections of
  // the level landings with the approaches, including turns under trees.
  function steps(a,b,n,width,run) {
    const fraction=run/dist(a,b);
    const section=(t,i)=>{
      const [x,z]=mix(a,b,t),h=a[2]+(b[2]-a[2])*i/n;
      const k=width/(2*dist(a,b));
      const dx=k*(a[1]-b[1]),dz=k*(b[0]-a[0]);
      return [[x-dx,h,z-dz],[x+dx,h,z+dz]];
    };
    const first=section(0,0),last=section(1,n);
    let start=first;
    for(let i=0;i<=n;i++) {
      const t=.5+((i+.5)/n-.5)*fraction;
      const end=i===n?last:section(t,i);
      paving(...start,...end,i%2?stone:cream);
      if (i>0) {
        const inset=.055/Math.hypot(end[0][0]-start[0][0],end[0][2]-start[0][2]);
        const edge=start.map((p,j)=>up(mix(p,end[j],inset),.018));
        quad(up(start[0],.018),up(start[1],.018),...edge,0xe5cf9f);
      }
      for(const side of [0,1]) {
        const p=start[side],q=end[side];
        quad(p,up(p,-1.9),q,up(q,-1.9),stone);
      }
      if (i<n) {
        start=section(t,i+1);
        quad(...end,...start,stone);
      }
    }
    railing([first,section((1-fraction)/2,0),section((1+fraction)/2,n),last],'stair');
    return {first,last};
  }
  function lamp(x,y,z,a) {
    box(x,y+2.3,z,.14,4.6,.14,a,steel);
    box(x+.43*Math.cos(a),y+4.54,z+.43*Math.sin(a),1.16,.18,.42,a,stripe);
  }

  // Sample the two LandsD meshes independently. Distances are measured
  // along each span from the west. The small transverse shift keeps the
  // deck edges on the survey while preserving the four path junctions.
  const northWest=15.90,southWest=15.73,northEast=15.85,southEast=15.69;
  function crossing(a,b,width,color,profile) {
    const shared=color===cycle, angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const line=[a,...profile.map(([d,h])=>{
      const shift=shared ? 1.27-.0062*d : -.57+.0076*d;
      return [a[0]+d*cos-shift*sin,a[1]+d*sin+shift*cos,h+8.74];
    }),b];
    const deck=strip(line,width,color,null,{lip:shared?1.7:1.82,mixed:shared,drains:shared});
    // The promenade joins the side of the southern span at its east end.
    railing(shared?deck.slice(0,-1):deck,'river');
    // Fill the two abutments down to the local bank, with the top
    // just below the paving. Keep the abutments out of the river.
    box(a[0]+cos,a[2]-1.3,a[1]+sin,2,2.5,width-.12,angle,stone);
    box(b[0]-4*cos,b[2]-2.3,b[1]-4*sin,8,4.5,width-.2,angle,stone);
    // The mesh has six distinct pier groups per span. Additional
    // samples describe the crest and the east landing.
    for (let i=0;i<profile.length;i++) {
      if (profile[i][2]===false) continue;
      const [x,z,h]=line[i+1];
      box(x,h-1.9,z,3,.65,width*.95,angle,stone);
      box(x,h/2-1.5,z,1.65,h-1.2,width*.58,angle,stone);
      if (!shared) {
        // Dark hooked standards facing inwards over the pedestrian deck.
        const at=(u,y,w,d,c)=>box(x+(6.1-u)*sin,h+y,z-(6.1-u)*cos,w,d,w,angle,c);
        const iron=0x66423d;
        at(0,2.2,.11,4.4,iron);
        for (let j=0;j<=8;j++) {
          const theta=Math.PI*j/8;
          at(.19*(1-Math.cos(theta)),4.4+.21*Math.sin(theta),.08,.105,iron);
        }
        at(.38,4.34,.27,.12,iron);
        at(.38,4.21,.21,.14,stripe);
      }
    }
  }
  crossing([873.7,3519.7,northWest],[1031.7,3656.8,northEast],12.8,stone,
    [[7,7.35,false],[18.9,7.37],[50,7.43],[83.5,7.48],[117,7.41],
      [150.7,7.44],[182.6,7.35],[202,7.26,false]]);
  crossing([862,3534.6,southWest],[1019.6,3675.1,southEast],6.8,cycle,
    [[17.9,7.03],[49.2,7.05],[82.8,7.03],[102,7.16,false],[115.6,7.11],
      [133,7,false],[149.9,7.01],[181.8,7.00],[204,6.95,false]]);
  strip([[892.4,3474.6,14.8],[882.7,3486,15.08],[862.4,3509.8,15.12]],3.25,cream,null,{lip:2});
  strip([[862.4,3509.8,15.12],[864,3511.2,15.12],[867,3513.7,15.83],[873.7,3519.7,northWest]],4.4,stone,null,{lip:2.5});
  // LandsD 150023185/151/238 turns at the foot of the upper stair.
  // Set the heading perpendicular to the three pale nosings in the
  // 7-SE-2D-2 texture. Interpolate the rise between the landings.
  const upper=steps([862.72,3520.47,15.44],[864.46,3519.43,15.83],3,2.65,1);
  strip([[852.2,3525,15.7],[854.6,3523.8,southWest],[858.7,3521.7,southWest],[862.72,3520.47,15.44]],
    3,cream,null,{lip:2.5,last:upper.first});
  strip([[864.46,3519.43],[868.6,3514]],3,cream,15.83,{lip:2.5,first:upper.last});
  // The LiDAR profile levels out before the cycle track. Leave that
  // landing level and end the handrails before the turn onto the bridge.
  const lower=steps([855.4,3539.9,14.37],[857.5,3537.3,15.66],8,2.15,2.8);
  strip([[857.5,3537.3,15.66],[858.9,3535.5,15.69],[860.8,3533.6,southWest]],
    3,stone,null,{lip:2.5,first:lower.last});
  const landing=strip([[853.2,3544.5,14.2],[855.4,3539.9,14.37]],3,cream,null,{lip:.9,last:lower.first});

  // West-bank trail. The two alignments diverge near the stables and
  // wrap the Fo Tan nullah at the south end of the sports institute.
  strip([[-341.3,4854.4,14.69],[-339.4,4856.9,14.69],[-337.7,4858.6,14.68],[-327.2,4868.9,13.98],
    [-318.7,4869.2,13.96],[-314.1,4863.9],
    [111.9,4378.5],[115.5,4373.1],[133.2,4355.5],[137.7,4356.2],[142.9,4352],[587.9,3845.7],
    [796.2,3607.4],[847.8,3550.4],[853.2,3544.5,14.2]],3.25,cream,13.94,{lip:.9,last:landing[0]});
  strip([[-338.5,4853.1,14.66],[-308.4,4854.2],[-176.3,4698.5],[116.4,4365.9],[125.5,4358.2],
    [132.7,4352.7],[136,4351.5],[138.4,4351.4],[142.5,4348.5],[144.1,4346.7],[840.7,3554.3],
    [845.3,3548.5,14],[849.3,3543.5,14.18],[851.4,3540.6,14.34],[851.8,3539.4,14.43],
    [850.5,3534.6,14.78],[848.9,3532.8,14.94],[836.9,3522,15.53],[835.4,3518.7,15.57],
    [835.5,3517.4,15.59],[838.1,3513,15.58]],3.6,cycle,13.9,{draw:quad,dash:true,lip:2.3});
  for(let i=0;i<33;i++) lamp(825-i*30.76,13.73,3564+i*35,.72);

  // Route to Shui Chong Street, separate from the fenced works driveway.
  // The clear west-bank footway reads 5.20 mPD at 13.94 in this model.
  // Retain that +8.74 m translation through to the highway overpass.
  strip([[862,3534.6,southWest],[860.8,3533.6,southWest],[854.5,3527.5,15.7],[838.1,3513,15.61],
    [812.6,3490.8,15.6],[810.8,3489.2,15.6],[747.5,3433.9,15.63],[684.3,3378.7,15.14],
    [638.1,3337.7,15.08],[571.1,3279.8,15.14],[562.1,3272.6,15.16],[560.2,3270.8,15.16]],
    4.25,cycle,null,{lip:2.5,dash:true});
  strip([[560.2,3270.8,15.16],[558.6,3261.3,15.06],[559.6,3257,14.98],[565.5,3246.8,14.64],
    [568.6,3241.9,14.47],[568.5,3239.1,14.45],[578.2,3226.6,14.36]],2.7,cream,null,{lip:2});
  strip([[560.2,3270.8],[552.7,3274.8]],2.4,cream,15.16,{lip:2});

  // Tolo Highway. The southeast ramp already rises beside Shui Chong
  // Street, well before it clears the trees at (612,3177). The crossing
  // falls towards East Rail, then the northwest ramp resumes the descent.
  strip([[578.2,3226.6,14.36],[581.7,3222.7,14.37],[583.2,3221.4,14.41],[590.1,3214.4,14.7],
    [654.3,3147.8,15.6],[727.5,3062.5,14.79],[732.1,3057,14.7],[743.3,3042.9,14.52],
    [755.7,3012.6,14.1]],4.6,cycle,null,{mixed:true,lip:2.4});
  // Route 290054897 bends west under the trees. The terrain model
  // samples the verge below the rising deck on the old shortcut.
  const high=23.26,low=21.62;
  const overpass=strip([[579.9,3203.8,15.83],[587.7,3197.6,16.59],[601.8,3186.3,18.18],[607,3182.2,18.71],
    [612.2,3177.2,19.2],[623.7,3167.5,20.42],[629.8,3161.6,21.06],[639.7,3151.6,22.1],
    [647.9,3143.3,23],[650.6,3140.9,high],[647.9,3138.1,23.16],[640,3130.5,22.73],
    [623.6,3115,21.78],[620.6,3112.2,low],[623.1,3109.2,21.47],[635.7,3093.8,19.99],
    [644.5,3082.8,18.93],[655.6,3069.3,17.49]],4.8,0x877675,null,{lip:.92});
  railing(overpass,'bridge');
  strip([[587.8,3231.4,13.97],[586.3,3229.3,13.99],[583.3,3225,14.36],
    [581.7,3222.7,14.37],[579.9,3220.8,14.41],[576.9,3217.6,14.92],
    [574.5,3213.1,15.38],[575.1,3208.9,15.57],[579.9,3203.8,15.83]],3,cream,null,{lip:2.6,last:overpass[0]});
  // Broad abutments and small intermediate piers follow LandsD
  // infrastructure I396892968503062H0. Keep both carriageways clear.
  for(const [e,z,h,w=1] of [[593,3193.3,17.18],[605,3183.8,18.53],[612.5,3177.4,19.2,3],
    [621.6,3169.5,20.18,3],[628.3,3163.1,20.9],[633.7,3157.7,21.54],[639,3152.2,22.13],
    [644.4,3146.7,22.72],[649.2,3141.3,high,3],[621.8,3112.3,low,3],
    [628.1,3103,20.76],[631.9,3098.4,20.25],[635.6,3094,19.85],[639.9,3088.8,19.49,3],
    [647.4,3077.3,18.34,3]]) {
    box(e,(h+12.3)/2,z,w,h-14.3,1,.76,stone);
    box(e,h-1.1,z,4.1,.46,1.5,.76,stone);
  }
  strip([[655.6,3069.3,17.49],[658.4,3064.9,17.1]],2.7,cream,null,{lip:4.2,first:overpass.at(-1)});
  strip([[658.4,3064.9,17.1],[668.1,3046,15.55],[675.6,3028.2,14.12]],3.1,cycle,null,
    {draw:quad,dash:true,lip:4.2});

  const east=s=>eastPromenade(s,bankLevel);
  strip([[703.6,4016.2],[705.6,4013.5],[807.6,3900],[924.6,3770],[933.5,3760.1],
    [968.4,3721.6],[972.5,3717.1],[1007.2,3688.3],[1013.6,3680.7],[1017.9,3675.6],
    [1020.5,3672.7],[1025,3667.7],[1030.3,3661.6],[1032.5,3661.2],[1034.2,3659],
    [1038,3654.8],[1039.8,3649.2],[1057.4,3627.9],[1061.6,3622.8],[1069,3614.6],[1099.5,3580.7],
    [1196.8,3472],[1332.3,3321.7],[1347.6,3304.6],[1433.2,3208.8]],3.3,cream,east,{lip:4.5});
  strip([[1031.7,3656.8],[1034.2,3659],[1032.5,3661.2]],4.6,stone,northEast,{lip:4.5});
  strip([[1019.6,3675.1],[1017.8,3673.3],[1017.1,3670.7],[1020.1,3670.9],
    [1022.7,3670.4]],2.7,cream,southEast,{lip:4.5});
  strip([[706.5,4018.2],[813,3900],[929.4,3770],[974,3720.3],[976.9,3717.6],
    [1009.7,3690.8],[1021.8,3677.2],[1027.9,3670.1],[1033.2,3664],[1032.5,3661.2],
    [1038,3654.8],[1043.2,3652.7],[1070,3617.9],[1100.2,3584],[1215.4,3456.3]],
    3.6,cycle,s=>east(s)-.035,{draw:quad,dash:true,lip:4.5});
  for(let i=0;i<10;i++) lamp(1056+i*35.1,east(3635-i*39)-.22,3635-i*39,3.8);

  // Stable Block 20 (556471706). Two pitched wings form an L beside
  // the steep west stairs. Small openings beneath the pale hip roofs.
  function stable(x,z,len,w,angle) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const pt=(u,v,h)=>[x+c*u-s*v,h,z+s*u+c*v];
    box(x,18.2,z,len,9.4,w,angle,0xf0e8d8);
    const l=len/2+.5,b=w/2+.5;
    for (const side of [-1,1]) {
      const end=side*l,peak=side*(l-b*.65);
      quad(pt(-l,side*b,22.9),pt(l,side*b,22.9),
        pt(-l+b*.65,0,25.2),pt(l-b*.65,0,25.2),side<0?0xcad1c0:0xb5c6b4);
      quad(pt(end,-b,22.9),pt(end,b,22.9),pt(peak,0,25.2),pt(peak,0,25.2),0xbcc5ba);
      for(let u=-l+3;u<l-1.8;u+=3.6) {
        const [e,h,t]=pt(u,side*w/2,17.2);
        box(e,h,t,2.35,5.7,.12,angle,0x625b51);
        box(e,21.4,t,2.35,.8,.12,angle,0x62757a);
      }
    }
  }
  stable(806.75,3535.05,45.9,10.6,.715);
  stable(803.9,3512.65,11.2,18.4,.715);
  sportsAccess({strip,steps,railing,lamp,box,quad,cell});
  penfold({strip,box,cell});
}

// Yuen Wo Road and both footways across the Fo Tan nullah, around the
// institute gate, then into the drive along the front of the pool.
function sportsAccess({strip,steps,railing,lamp,box,quad,cell}) {
  const road=(line,width=5.8)=>strip(line,width,asphalt,14.1,{lip:.68,dash:width>5});
  const path=line=>strip(line,2.7,cream,14.16,{lip:1.5});
  // The canal is represented by a water inset and parallel wall caps
  // on the raised terrain. Stop it behind the river mouth retaining wall.
  // The masked water in 7SE6D spans ~26 m. Keep both banks dry.
  const canal=[[-557,4691.4],[-465,4772.8],[-333.2,4889.5]];
  strip(canal,29.5,0xb3a58e,13.79,{draw:quad});
  strip(canal,26.5,0x32616a,13.84,{draw:quad});
  // Follow both arms of the Yuen Wo Road loop back to the existing
  // junction. The public pavement follows the inside of the west bend.
  road([[-492.2,4811.3],[-473.9,4811.6],[-434.1,4846.9],[-427.8,4852.4],[-398.6,4877.6],
    [-392.4,4882.8],[-389.1,4886.5],[-386.8,4890.6],[-385.5,4894.9],[-385.5,4899.5],
    [-386.8,4903.4],[-389.2,4906.8],[-429.8,4951.7],[-432.6,4956.3],[-434.1,4962.1],
    [-434,4981],[-435.2,4987.7],[-437.2,4993.3],[-443.6,5005.5],[-458.4,5024],
    [-474.7,5040.4],[-486.6,5049],[-496.1,5054.8],[-515.2,5062.2],[-525.1,5065.1]],7);
  road([[-492.2,4811.3],[-512.5,4834.8],[-550.3,4876.5],[-553.5,4880.8],[-555.3,4886.5],
    [-554.6,4891.2],[-552.1,4895.9],[-549,4899.9],[-515.5,4929.1],[-490.5,4951.1],
    [-452.9,4984.9],[-450.5,4987.9],[-449.1,4991.1],[-448.4,4995],[-448.8,4998.6],
    [-450,5002.2],[-454.5,5008.1],[-463.7,5019.3],[-479.9,5035.1],[-490.6,5043.1],[-504.2,5049.6]],7);
  path([[-461.9,4954.3],[-466.6,4961.4],[-468.9,4962.2],[-471.3,4961.6],[-506.8,4930.3],
    [-546,4896.2],[-548.3,4892.1],[-548.9,4887.4],[-548.2,4882.8],[-546,4879.4],
    [-491.7,4818.5],[-489,4816.4],[-485.9,4815.2],[-482.4,4814.7],[-476.1,4816.6],
    [-437.8,4850.9],[-399.6,4883.4]]);
  path([[-437.8,4850.9],[-430.1,4842.6]]);
  // The rowing-centre crossing is one level deck, with the red track
  // on its upstream half. Only the two outside edges carry parapets.
  const bridge=strip([[-367.2,4885.8,14.83],[-362.5,4880.5,14.94],[-347,4863.2,14.94],
    [-342.2,4857.9,14.82]],6.16,cream,null,{lip:1.2});
  railing(bridge,'bridge');
  strip([[-368.35,4884.77,14.85],[-363.65,4879.47,14.96],[-348.15,4862.17,14.96],
    [-343.35,4856.87,14.84],[-338.5,4853.1,14.66]],3.08,cycle,null,{draw:quad,dash:true});
  // Keep each bank's red coping on the water side. Stop short of the
  // crossings to leave an unobstructed turn onto the bridge.
  const west=path([[-471.1,4796.1],[-468.2,4798.6,14.15],[-401.4,4857.2,13.97],[-390.3,4867,13.97],
    [-381.6,4874.7,13.97],[-371.8,4883.4,14.69],[-370.4,4884.7,14.77],[-369.3,4885.6,14.82],
    [-368.1,4886.7,14.82],[-367,4887.6,14.84],[-365.8,4886.3,14.85]]);
  railing(west.slice(1,-5),'bank',[0]);
  path([[-341.5,4859.8,14.84],[-339.4,4857.4,14.72],[-339.4,4856.9,14.69]]);
  // LandsD 150027012. The terrain rises by about 33 cm here, with
  // the remainder of the climb on the approach to Yuen Wo Road.
  const link=steps([-391.3,4867.9,14.08],[-392.1,4868.9,14.41],2,2.3,.9);
  strip([[-390.3,4867,13.97],[-391.3,4867.9,14.08]],2.3,cream,null,{lip:1.5,last:link.first});
  const head=[-393.6,4870.3,14.65];
  strip([[-392.1,4868.9,14.41],head],2.3,cream,null,{lip:1.5,first:link.last});
  // The top of the steps is a T. The higher shaded path (150026990)
  // runs beside the lower roadside pavement, then turns round the bend
  // (150027410) and crosses to the rowing centre (150027443–445 and 150026746).
  path([[-460.7,4814.8,14.16],[-447.7,4822.5,14.23],[-427.8,4840.1,14.31],
    [-407.8,4857.7,14.47],head,[-384.4,4882,14.76],[-380.7,4889.4,14.77],
    [-380.1,4895.7,14.78],[-380.8,4899.3,14.71],[-378.9,4899.9,14.67],
    [-375.4,4901.1,14.68],[-373.4,4901.6,14.69],[-371.4,4894.6,14.76],[-367,4887.6,14.84]]);

  // The institute entrance span is 13.5 m across. Its 7.5 m carriageway
  // and both 3 m footways share the same section at each end of the span.
  road([[-473.9,4811.6],[-475.5,4808.4],[-477.6,4798.5],[-475.5,4792.2],
    [-473.57,4790.81],[-450.62,4765.31],[-448.6,4762.7],[-446.9,4760.6]],7.5);
  for (const [a,p,q,b] of [
    [[-471.1,4796.1],[-469.74,4794.26],[-446.79,4768.76],[-444.2,4766.3]],
    [[-478.9,4788.9],[-477.46,4787.36],[-454.51,4761.86],[-452.3,4759.1]],
  ]) {
    const walk=strip([p,q],3,cream,14.16,{lip:1.1});
    railing(walk,'bridge');
    strip([a,p],3,cream,14.16,{lip:1.1,last:walk[0]});
    strip([q,b],3,cream,14.16,{lip:1.1,first:walk[1]});
  }
  const east=path([[-452.3,4759.1],[-448.6,4762.7],[-444.2,4766.3],[-438.7,4767.5,14],[-434.2,4771.6,13.86],
    [-428.2,4776.9,13.83],[-410.3,4792.9,13.88],[-392.3,4808.8,13.83],[-374.4,4824.8,13.87],
    [-350.5,4846,13.81],[-344.7,4851.2,14.51],[-341.3,4854.4,14.69]]);
  railing(east.slice(3,-1),'bank',[1]);
  path([[-478.9,4788.9],[-487.8,4798.9],[-471.9,4801.4],[-471.9,4798.3],[-471.1,4796.1]]);
  path([[-471.9,4801.4],[-471.2,4804.6],[-468.4,4808.6],[-460.7,4814.8],
    [-430.1,4842.6],[-387.4,4879.3,14.73]]);
  road([[-446.9,4760.6],[-441.4,4758.2],[-419.4,4734.7],[-411.9,4721.7]],3.8);
  road([[-446.9,4760.6],[-445.2,4757],[-437.9,4748.3],[-433.8,4739],[-424.5,4729.6],[-411.9,4721.7]],3.8);
  road([[-411.9,4721.7],[-389.6,4728.4],[-384.6,4731.7],[-380.9,4739.5],[-378.8,4784.4],
    [-375.6,4790.7],[-369.3,4793.2],[-300.2,4788.6],[-296.1,4785.2],[-295.1,4780.5],[-297.9,4728.1]]);
  // The mapped path follows a narrow strip inside the eastern fence.
  // Ease it around the larger modelled fence and the training stables.
  path([[-295.1,4780.5],[-280.3,4788.1],[-261.9,4785.5],[-238.3,4763.5],[-164.4,4682],
    [-137,4650.6],[-102,4610.4],[-93.7,4593.9],[-94.2,4588.4],[-98,4572],[-104,4428.6],
    [-113.7,4417.4],[-129.2,4399.1]]);
  // Rowing Centre (962840308). The recessed court faces the boathouse
  // drive. The rectangular sports hall immediately behind it is visible
  // between the pool complex and driveway in the aerial.
  const wing=(x,z,w,d,h)=>{
    box(x,13.5+h/2,z,w,h,d,-.066,0xe4ded2);
    box(x,13.5+h,z,w+.8,.65,d+.8,-.066,0xf1eee1);
    for (let y=16.2;y<13.5+h-1;y+=3.5) box(x,y,z,w+.2,1.75,d+.2,-.066,0x61848e);
  };
  wing(-331.7,4808.7,62.7,33,11.4);
  wing(-333.5,4757.7,73,36,18.1);
  box(-331.7,25.28,4808.7,35,.27,15,-.066,0x526263);
  box(-329.6,32.03,4757.7,44,.4,20,-.066,0xafb2b0);
  for (let j=-2;j<=2;j++) box(-331+j*9,32.52,4757-j*.6,2,.6,15,-.066,0xe5e5db);
  // Landscaping at the gate, island and entrance forecourt.
  for(const [x,z,r] of [[-416,4750,5],[-401,4748,5],[-405,4763,6],[-426,4746,2],
    [-402,4700,6],[-397,4712,5],[-382,4705,5],[-377,4720,4],[-390,4776,5],
    [-429,4771,4],[-368,4840,4],[-323,4846,3],[-354,4832,3]]) {
    const y=13.8;
    box(x,y+1.65,z,.52,3.6,.52,0,0x795139);
    cell(x,z).groves.push([x,y+2.2+r*.7,z,r,r*.75,r,x,0x4a7546]);
  }
  for (let i=0;i<4;i++) lamp(-433.7+i*25,13.53,4777+i*22.2,-.87);
}

// Inside the horse track, keep to the park service loop and paved paths.
// The western path meets the head of the subway in penfold-tunnel.js.
function penfold({strip,box,cell}) {
  strip([[334.8,3709.3],[355.1,3703.7],[374,3701.9],[393.6,3703.3],[408.4,3706.7],[423.5,3714.4],
    [435.9,3723.9],[446.3,3737.1],[452.9,3750.8],[456.5,3766.3],[458.3,3798.5],[454.6,3821.8],
    [444.2,3851.8],[423.8,3880.6],[397.3,3911.5],[167.3,4172.5],[153.2,4183.1],[133.8,4192.3],
    [116.7,4196],[95.3,4196],[78.7,4193.3],[58.5,4185],[38.5,4169.8],[26.8,4152],[18.6,4136.4],
    [13.9,4109.9],[14.9,4090.9],[17.7,4078.9],[21.7,4069.3]],5,0x8d8677,14.11);
  // Walks at both ends of the lawn meet the trackside lane.
  strip([[49.46,4063.07],[47.59,4065.5],[43,4064.9],[21.7,4069.3]],3.3,0xe0cbab,14.09);
  strip([[355,3721],[345.3,3714.4],[334.8,3709.3]],3,0xe0cbab,14.09);
  for(const [x,z,a] of [[87,4176,-.1],[123,4176,-.04],[216,4081,-.76],[257,4048,-.7],
    [275,3962,2.2],[155,4016,2.1],[169,4091,-1.2],[329,3969,-.85],[90,4132,.4]]) {
    const s=Math.sin(a),c=Math.cos(a);
    box(x,14.42,z,2.3,.12,.55,a,0x9b7153);
    box(x-.26*s,14.66,z+.26*c,2.3,.42,.11,a,0x9b7153);
    for(const k of [-.88,.88]) box(x+k*c,14.16,z+k*s,.13,.52,.45,a,steel);
  }
  for (const [x,z] of [[177,4126],[162,4136],[201,4083],[231,4020],[277,4003],
    [300,3950],[327,3922],[339,3884],[388,3824],[425,3741],[132,4152],[48,4123]]) {
    box(x,15.44,z,.44,3.15,.44,0,0x674730);
    cell(x,z).groves.push([x,19,z,4,3.1,4.1,x,0x386742]);
  }
}
