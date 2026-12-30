// Survey metres. These paths use the same road buffer and instance batches
// as the Sha Tin relief. Only the finished walking strips go into paving().
// See SHA-TIN.md for source ways, model levels and access limitations.
const cream=0xe1d7c7, stone=0xc8bfae, stripe=0xf4f0e1, steel=0x557175;
const asphalt=0x515960, cycle=0xb46253;
const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

export function shaTinWalks({quad,paving,cell,bankLevel}) {
  function box(x,y,z,l,h,w,a,c) {
    cell(x,z).solids.push([x,y,z,l,h,w,a,c]);
  }
  // A shared normal at each bend keeps the rendered joints and the walk
  // triangles closed. The third coordinate of a sample is the deck level.
  function strip(line,width,color,grade,{draw=paving,rail=false,dash=false,lip=0,mixed=false}={}) {
    const ring=line.map(([x,z,y],i)=>{
      const a=line[Math.max(0,i-1)],b=line[Math.min(i+1,line.length-1)];
      const k=width/(2*dist(a,b)), dx=k*(a[1]-b[1]), dz=k*(b[0]-a[0]);
      const h=y ?? (typeof grade==='function'?grade(z):grade);
      return [[x-dx,h,z-dz],[x+dx,h,z+dz]];
    });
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
        if (mixed) quad(tick(0,1.03),tick(0,1.16),tick(1,1.03),tick(1,1.16),stripe);
        const centre=mixed ? -.58 : 0;
        for (;next<length;next+=8) {
          const from=next/length,to=Math.min(1,(next+2.8)/length);
          quad(tick(from,centre-.083),tick(from,centre+.083),tick(to,centre-.083),tick(to,centre+.083),stripe);
        }
        next-=length;
      }
      for (const side of [0,1]) {
        const up=(p,h)=>[p[0],p[1]+h,p[2]];
        const wall=(lo,hi,tint)=>quad(up(a[side],lo),up(a[side],hi),up(b[side],lo),up(b[side],hi),tint);
        if (lip) wall(-lip,0,stone);
        if (!rail || (mixed && j===ring.length-1)) continue;
        wall(0,.2,0xc5c5ba);
        wall(.53,.59,steel);
        wall(1.05,1.15,steel);
        const n=Math.ceil(length/2.8);
        for(let i=0;i<n;i++) {
          const [x,y,z]=mix(a[side],b[side],i/n);
          box(x,y+.57,z,.11,1.14,.11,0,steel);
        }
      }
    }
  }
  // Short level treads with the same nosing height on screen and underfoot.
  function steps(a,b,n) {
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(let i=0;i<n;i++) {
      const p=mix(a,b,i/n),q=mix(a,b,(i+1)/n);
      q[2]=p[2]+(b[2]-a[2])/(2*n);
      p[2]=q[2];
      strip([p,q],2.9,i%2?stone:cream,0,{lip:1.8});
    }
    for (const k of [-1,1]) {
      const at=(p,y)=>[p[0]-k*1.38*Math.sin(angle),p[2]+y,p[1]+k*1.38*Math.cos(angle)];
      quad(at(a,.94),at(a,1.05),at(b,.94),at(b,1.05),steel);
      for (let j=0;j<=3;j++) {
        const [x,h,z]=at(mix(a,b,j/3),.49);
        box(x,h,z,.095,1.08,.095,angle,steel);
      }
    }
  }
  function lamp(x,y,z,a) {
    box(x,y+2.3,z,.14,4.6,.14,a,steel);
    box(x+.43*Math.cos(a),y+4.54,z+.43*Math.sin(a),1.16,.18,.42,a,stripe);
  }

  // The northern deck is for pedestrians. The red southern deck carries
  // the shared route. The higher west-bank stairs arrive on different
  // landings and the east-bank paths meet at the level of the cycleway.
  function crossing(a,b,width,color) {
    const line=Array.from({length:33},(_,i)=>{
      const p=mix(a,b,i/32);
      p[2]+=2.6*Math.sin(Math.PI*i/32);
      if (i===31) p[2]=b[2]; // Flush landing along the east-bank walk.
      return p;
    });
    strip(line,width,color,null,{rail:true,lip:1.15,mixed:color===cycle});
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(let i=4;i<32;i+=4) {
      const [x,z,h]=line[i];
      box(x,h-1.2,z,3,.68,width*.95,angle,stone);
      box(x,h*.5-1,z,2,h,width*.56,angle,stone);
      lamp(x+width*.48*Math.sin(angle),h,z-width*.48*Math.cos(angle),angle+Math.PI/2);
    }
  }
  crossing([873.7,3519.7,15.35],[1031.7,3656.8,4.44],6.6,stone);
  crossing([862,3534.6,14.5],[1019.6,3675.1,4.44],4.7,cycle);
  strip([[892.4,3474.6,13.94],[862.4,3509.8,15.35]],3.25,cream,null,{lip:2});
  strip([[862.4,3509.8],[867,3513.7],[873.7,3519.7]],4.4,stone,15.35,{lip:2});
  strip([[867,3513.7],[863.6,3517.8]],3,cream,15.35,{lip:2});
  steps([857.1,3524.9,14.5],[863.6,3517.8,15.35],6);
  strip([[854.5,3527.5],[855.4,3526.9],[857.1,3524.9]],3,cream,14.5,{lip:1});
  strip([[858.9,3535.5],[860.8,3533.6]],3,stone,14.5,{lip:1});
  steps([855.4,3539.9,13.94],[858.9,3535.5,14.5],4);
  strip([[853.2,3544.5],[855.4,3539.9]],3,cream,13.94,{lip:.36});

  // West-bank trail. The two alignments diverge near the stables and
  // wrap the Fo Tan nullah at the south end of the sports institute.
  strip([[-341.3,4854.4,14.16],[-339.4,4856.9],[-327.2,4868.9],[-318.7,4869.2],[-314.1,4863.9],
    [111.9,4378.5],[115.5,4373.1],[133.2,4355.5],[137.7,4356.2],[142.9,4352],[587.9,3845.7],
    [796.2,3607.4],[847.8,3550.4],[853.2,3544.5]],3.25,cream,13.94,{lip:.38});
  strip([[-338.5,4853.1],[-308.4,4854.2],[-176.3,4698.5],[116.4,4365.9],[125.5,4358.2],
    [132.7,4352.7],[136,4351.5],[138.4,4351.4],[142.5,4348.5],[144.1,4346.7],[840.7,3554.3],
    [845.3,3548.5],[849.3,3543.5],[851.4,3540.6],[851.8,3539.4],[850.5,3534.6],[848.9,3532.8],
    [836.9,3522],[835.4,3518.7],[835.5,3517.4],[838.1,3513]],3.6,cycle,13.9,{draw:quad,dash:true,lip:.3});
  for(let i=0;i<33;i++) lamp(825-i*30.76,13.73,3564+i*35,.72);

  // Route to Shui Chong Street, separate from the fenced works driveway.
  strip([[862,3534.6,14.5],[860.8,3533.6,14.5],[854.5,3527.5,14.5],[838.1,3513,14.15],
    [812.6,3490.8,14],[810.8,3489.2,14],[571.1,3279.8,14],[562.1,3272.6,14],[560.2,3270.8,14]],
    4.25,cycle,null,{lip:1,dash:true});
  strip([[560.2,3270.8],[558.6,3261.3],[559.6,3257],[565.5,3246.8],[568.6,3241.9],
    [568.5,3239.1],[578.2,3226.6]],2.7,cream,14.1,{lip:.6});
  strip([[560.2,3270.8],[552.7,3274.8]],2.4,cream,14.1,{lip:.6});

  // The western branch crosses both carriageways of Tolo Highway
  // between the works and East Rail. Follow the opposing access ramps.
  strip([[578.2,3226.6],[581.7,3222.7],[583.2,3221.4],[590.1,3214.4],[727.5,3062.5],
    [732.1,3057],[743.3,3042.9],[755.7,3012.6]],4.6,cycle,14.1,{mixed:true,lip:.7});
  strip([[587.8,3231.4,13.97],[581.7,3222.7],[578.1,3216.2],[578.6,3212.5],[580.3,3210.5],[612.2,3177.2]],
    3,cream,14.15,{lip:.7});
  strip([[612.2,3177.2,14.15],[650.9,3140.7,20.95],
    [620.9,3112,20.95],[655.6,3069.3,14.15]],
    3.7,stone,null,{rail:true,lip:.92});
  for(const [e,z] of [[649.2,3141.3],[621.8,3112.3]]) {
    box(e,16.56,z,2.75,7.4,1.3,.76,stone);
    box(e,19.85,z,3.7,.46,2.5,.76,stone);
  }
  strip([[655.6,3069.3],[658.4,3064.9]],2.7,cream,14.15,{lip:.7});
  strip([[658.4,3064.9],[668.1,3046],[675.6,3028.2]],3.1,cycle,14.12,{draw:quad,dash:true,lip:.7});

  // East bank. Carry the promenade into Tai Shui Hang at the shared
  // survey node on the older Ma On Shan paving. Sample every grade break.
  const east=s=>bankLevel(s,1)+.44;
  strip([[703.6,4016.2],[705.6,4013.5],[807.6,3900],[924.6,3770],[933.5,3760.1],
    [972.5,3717.1],[1007.2,3688.3],[1017.9,3675.6],[1020.5,3672.7],[1025,3667.7],
    [1030.3,3661.6],[1032.5,3661.2],[1034.2,3659],[1038,3654.8],[1039.8,3649.2],
    [1057.4,3627.9],[1061.6,3622.8],[1099.5,3580.7],[1196.8,3472],[1332.3,3321.7],
    [1347.6,3304.6],[1433.2,3208.8]],3.3,cream,east,{lip:.3});
  strip([[1031.7,3656.8],[1034.2,3659],[1032.5,3661.2]],4.6,stone,4.44,{lip:.3});
  strip([[1019.6,3675.1],[1017.8,3673.3],[1017.1,3670.7],[1020.1,3670.9],
    [1022.7,3670.4]],2.7,cream,4.44,{lip:.45});
  strip([[706.5,4018.2],[813,3900],[929.4,3770],[974,3720.3],[976.9,3717.6],
    [1009.7,3690.8],[1021.8,3677.2],[1027.9,3670.1],[1033.2,3664],[1032.5,3661.2],
    [1038,3654.8],[1043.2,3652.7],[1070,3617.9],[1100.2,3584],[1215.4,3456.3]],
    3.6,cycle,s=>east(s)-.035,{draw:quad,dash:true,lip:.33});
  for(let i=0;i<10;i++) lamp(1056+i*35.1,4.22,3635-i*39,3.8);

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
  sportsAccess({strip,lamp,box,quad,cell});
  penfold({strip,box,cell});
}

// Yuen Wo Road and both footways across the Fo Tan nullah, around the
// institute gate, then into the drive along the front of the pool.
function sportsAccess({strip,lamp,box,quad,cell}) {
  const road=(line,width=5.8)=>strip(line,width,asphalt,14.1,{lip:.68,dash:width>5});
  const path=line=>strip(line,2.7,cream,14.16,{lip:.75});
  // The canal is represented by a water inset and parallel wall caps
  // on the raised terrain. Stop it behind the river mouth retaining wall.
  const canal=[[-558,4692.6],[-466,4774],[-334.2,4890.7]];
  strip(canal,40,0xb3a58e,13.79,{draw:quad});
  strip(canal,36.6,0x32616a,13.84,{draw:quad});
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
  // Separate cycle crossing towards the sports institute.
  strip([[-367.8,4883.5],[-343.9,4856.5],[-338.5,4853.1]],3.5,cycle,14.03,
    {draw:quad,dash:true,lip:.49});
  road([[-473.9,4811.6],[-475.5,4808.4],[-477.6,4798.5],[-475.5,4792.2],[-448.6,4762.7],[-446.9,4760.6]],6.8);
  for (const [a,b] of [
    [[-471.1,4796.1],[-444.2,4766.3]],
    [[-478.9,4788.9],[-452.3,4759.1]],
  ]) strip([a,b],2.25,cream,14.16,{rail:true,lip:1.1});
  path([[-452.3,4759.1],[-448.6,4762.7],[-444.2,4766.3],[-438.7,4767.5],[-434.2,4771.6],
    [-344.7,4851.2],[-341.3,4854.4]]);
  path([[-478.9,4788.9],[-487.8,4798.9],[-472.7,4801.9],[-471.1,4796.1]]);
  path([[-472.7,4801.9],[-472,4805.6],[-469,4809.4],[-430.1,4842.6],[-387.4,4879.3]]);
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
// A separate entrance is necessary as the public access tunnel runs below
// the track and cannot be reached by walking across the race surface.
function penfold({strip,box,cell}) {
  strip([[334.8,3709.3],[355.1,3703.7],[374,3701.9],[393.6,3703.3],[408.4,3706.7],[423.5,3714.4],
    [435.9,3723.9],[446.3,3737.1],[452.9,3750.8],[456.5,3766.3],[458.3,3798.5],[454.6,3821.8],
    [444.2,3851.8],[423.8,3880.6],[397.3,3911.5],[167.3,4172.5],[153.2,4183.1],[133.8,4192.3],
    [116.7,4196],[95.3,4196],[78.7,4193.3],[58.5,4185],[38.5,4169.8],[26.8,4152],[18.6,4136.4],
    [13.9,4109.9],[14.9,4090.9],[17.7,4078.9],[21.7,4069.3]],5,0x8d8677,14.11);
  // Walks at both ends of the lawn meet the trackside lane.
  strip([[35,4046],[32,4048.9],[21.7,4069.3]],3.3,0xe0cbab,14.09);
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
