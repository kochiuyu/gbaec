// Wu Kai Sha beach, including the paved footway behind the pier.
// Projected OSM ways 163931607, 256538274, 111103518 and 883812249.
export const beachPath=[
  [3591.7,251.4],[3579.4,338],[3573.2,368.6],[3550.5,425.1],[3514.7,468.1],
  [3490.2,486.2],[3425,508.6],[3404.5,520.3],[3373.1,559.2],[3339.7,583.1],
  [3308.1,611.6],[3290.8,616.5],[3277.8,625.1],[3219.9,675.5],[3157.7,746.8],
  [3032.9,864.7],[3031.3,870.2],[3036.3,900.8],[3032.4,909.6],[3032.7,914.8],[3038.8,932.9],
];

const cream=0xf5f1dd, paving=0xdbcbb7, blue=0x5794ae, metal=0x41565f;
const pebble=[
  [3015,870.7],[3015.6,859],[3179.9,712.8],[3183.7,696.1],[3196.4,681.2],
  [3198.3,660.2],[3205.6,650.5],[3230.8,626.4],[3248.9,611],[3294.5,597.8],
  [3333.2,563.5],[3384.2,498.5],[3456,478],[3485.8,457.7],
];

function publicPier({deck,rectangle,ribbon}) {
  // Longitudinal axis from the seaward landing to the shore.
  const angle=Math.atan2(112.2,110.6), c=Math.cos(angle), s=Math.sin(angle);
  const point=(u,v)=>[3045+c*u-s*v,636.5+s*u+c*v];
  const corner=(u,v,y)=>{
    const [x,z]=point(u,v);
    return {x,z,y};
  };
  function block(u,v,length,width,low,top,tint,lid=tint) {
    const ring=rectangle(...point(u,v),length,width,angle);
    deck.sides(ring,low,top,tint);
    deck.face(ring,top,lid);
  }
  const shore=157.55;
  block(shore/2,0,shore,3.2,3.85,4.43,0x9a8977,paving);
  block(-.5,5.25,5.4,13.7,3.85,4.43,0x9a8977,paving);
  ribbon(null,[point(-.5,0),point(shore,0)],-1.24,1.24,.43,paving,true);
  ribbon(null,[point(-.5,-1),point(-.5,11.65)],-1.65,1.65,.43,paving,true);
  ribbon(deck,[point(shore,0),beachPath[14]],-1.46,1.46,.44,paving,true);

  // Sloped embankment stops where the open piles start. Alternate
  // revetment panels and break the rails at the two water stairs.
  for (const side of [-1,1]) {
    for (let i=0;i<28;i++) {
      const u=35+i*4.3,v=u+4.3;
      deck.quad(corner(u,side*1.57,4),corner(v,side*1.57,4),
        corner(v,side*5.6,-.4),corner(u,side*5.6,-.4),[0x898274,0x978b78,0x998f80][i%3]);
    }
    for(let u=3;u<=35;u+=4) block(u,side*1.25,.55,.57,-2,3.86,metal);
    const rail=(a,b)=>{
      const n=Math.ceil((b-a)/2.4);
      const line=u=>point(u,side*1.48);
      for(const y of [4.68,5.02,5.44]) deck.panel(line(a),line(b),y,y+.08,blue);
      for(let i=0;i<=n;i++) block(a+i*(b-a)/n,side*1.48,.13,.13,4.43,5.54,blue);
    };
    if(side===1) rail(2.2,151);
    else {
      rail(.8,52.1);
      rail(54.2,88.5);
      rail(90.6,151);
      for(const u of [53.15,89.55]) {
        for(let i=0;i<20;i++) {
          const top=4.42-i*.216;
          block(u,-1.77-i*.347,2,.35,top-.26,top,0xaca08c,0xd3c7ae);
        }
        for(const end of [-1,1]) {
          deck.panel(point(u+end,-1.5),[...point(u+end,-8.62),-4.35],5.28,5.40,blue);
        }
      }
    }
  }
  for(const u of [-2.8,1.75]) {
    for(const v of [0,5,10.7]) {
      block(u,v,.68,.68,-2,3.86,metal);
      block(u,v,.2,.2,4.43,8.27,blue);
    }
  }
  // Photos show five shallow waves terminating in a raised, straight
  // transverse cap above the boarding head.
  for(let i=0;i<=5;i++) {
    const u=2+i*6.6;
    for(const side of [-1,1]) block(u,side*1.38,.21,.2,4.43,7.51,metal);
  }
  const height=i=>7.8-.34*Math.cos(i*Math.PI/4);
  for(let i=0;i<40;i++) {
    const u=2+i*.825,v=u+.825,y=height(i),h=height(i+1);
    deck.quad(corner(u,-1.96,y),corner(u,1.96,y),corner(v,1.96,h),corner(v,-1.96,h),cream);
    for(const side of [-1,1]) {
      deck.panel([...point(u,side*1.96),y],[...point(v,side*1.96),h],-.21,.02,cream);
    }
  }
  block(-.53,5.15,6.04,14.66,8.24,8.52,0xdfdcce,cream);
  for(const u of [47,78,118,148]) {
    block(u,1.43,.15,.15,4.43,8.78,metal);
    block(u,1.43,.75,.65,8.78,9,cream);
  }
}

export function wuKaiShaBay(options,shore) {
  const {deck,oval,offset,ribbon}=options;
  const beach=shore.slice(14,31);
  deck.face([...beach,...pebble],4.092,0xc7b39a);
  // Run the shingle down to the waterline beyond the high water mark.
  const toe=offset(beach,-5.8);
  const p=([x,z],y)=>({x,z,y});
  for(let i=1;i<beach.length;i++) {
    deck.quad(p(beach[i-1],4.1),p(beach[i],4.1),p(toe[i],-.34),p(toe[i-1],-.34),0xa8947c);
  }
  for(let i=1;i<pebble.length;i++) {
    const [x,z]=pebble[i-1], [a,b]=pebble[i], n=Math.ceil(Math.hypot(a-x,b-z)/4);
    for(let j=0;j<n;j++) {
      const t=j/n, r=.72+.37*Math.sin(i*7+j);
      const e=x+(a-x)*t, f=z+(b-z)*t;
      if (Math.hypot(e-3148,f-740)<6) continue;
      const ring=oval(e,f,r,r*.7,j,5);
      for(let k=0;k<5;k++) {
        deck.slope(ring[k],ring[(k+1)%5],[e,f],4.04,4.12+r*.61,k%2?0x897d6c:0xa59881);
      }
    }
  }
  ribbon(deck,beachPath,-1.26,1.26,.44,paving,true);
  // The small circular walk beside the end of the promenade.
  const loop=oval(3013.2,907,5.25,5.25,0,15);
  ribbon(deck,[...loop,loop[0]],-1,1,.41,paving,true);
  ribbon(deck,[[2992,894.6],[3009.9,902.8]],-1.22,1.22,.42,paving,true);
  ribbon(deck,[[3032.9,881.9],[3028.2,874],[3027.6,870.3],[3028.1,866.6],[3034.5,856.5],[3029.9,850.9]],
    -.86,.86,.42,paving,true);
  publicPier(options);
}
