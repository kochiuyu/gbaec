// Star Lookout, Yuen Shin Park. The 7-NW-10A terrain mesh gives the drum
// and its 4.3 m relief. The access stair follows LandsD route 160006298.
// Arch profiles, triangular inlays and the closed gate are modelled from
// https://commons.wikimedia.org/wiki/File:HK_Yuen_Shin_Park_Look_Out_Area.jpg
const plaza = 13.82, landing = plaza + 3.13, crest = plaza + 4.3;
const ivory = 0xf1e7db, stone = 0xd4c8bb, trim = 0xfff8e8, iron = 0x393637;
const rad = Math.PI / 180;
const sector = 45, offset = -5, opening = 16;
const drum = (r,a) => [-2911.26 + r*Math.cos(a*rad), -1683.84 + r*Math.sin(a*rad)];
const stair = (r,a) => [-2909.72 + r*Math.cos(a*rad), -1680.05 + r*Math.sin(a*rad)];
const inner = 4.24, outer = 6.24, start = 62, end = 212;
const angle = (x,z) => (Math.atan2(z,x)/rad + 360) % 360;

// Only the piers and the fenced stair are solid. In particular the interior
// below the observation deck is open through the ground-floor arches.
export function lookoutWall(x,z) {
  const dx=x+2909.72, dz=z+1680.05;
  if (Math.abs(dx)>6.5 || Math.abs(dz)>6.5) return false;
  const r=Math.hypot(dx,dz), a=angle(dx,dz);
  if (r>=inner-.1 && r<=outer+.1 && a>=start-1 && a<=end+1) return true;
  const u=x+2911.26, v=z+1683.84, d=Math.hypot(u,v), b=angle(u,v);
  // The top landing joins the outer stringer to the west side of the drum.
  if (a>end && a<232 && r<=outer+.1 && d>=2.35 && b>=143 && b<=205) return true;
  if (d<2.23 || d>2.67) return false;
  const bay=Math.round((b-offset)/sector);
  return bay===4 || Math.abs(b-offset-bay*sector)>opening-2;
}

export function starLookout(deck,beam) {
  const point = ([x,z],y) => ({x,y,z});
  const rail = ([x,z],y,[u,v],h,w) => beam([x,y,z],[u,h,v],w,trim);
  function inlay(p,q) {
    deck.slope(p,q,[(p[0]+q[0])/2,(p[1]+q[1])/2],plaza+.015,plaza+.6,iron);
  }
  const rim=Array.from({length:48},(_,i)=>drum(2.61,i*7.5));
  deck.face(rim,landing-.2,stone);
  deck.face(rim,landing,ivory);
  deck.sides(rim,landing-.2,landing,stone);
  // Each arch has a curved reveal and two separate faces, so the underside
  // and the floor inside the tower remain visible from either direction.
  for (let i=0;i<8;i++) {
    const mid=offset+i*sector;
    const a=mid+opening, b=mid+sector-opening;
    const pier=[drum(2.58,a),drum(2.58,b),drum(2.31,b),drum(2.31,a)];
    deck.sides(pier,plaza-.04,landing-.18,ivory);
    inlay(drum(2.59,a+2),drum(2.59,b-2));
    for (let j=0;j<8;j++) {
      const arc = k => mid-opening*Math.cos(k*Math.PI/8);
      const height = k => i===4 ? plaza : plaza+1.66+.67*Math.sin(k*Math.PI/8);
      const p=arc(j), q=arc(j+1), h=height(j), l=height(j+1);
      for (const r of [2.31,2.58]) {
        const u=drum(r,p),v=drum(r,q);
        deck.quad(point(u,h),point(v,l),point(v,landing-.18),point(u,landing-.18),ivory);
      }
      if (i!==4) deck.quad(point(drum(2.31,p),h),point(drum(2.31,q),l),
        point(drum(2.58,q),l),point(drum(2.58,p),h),stone);
    }
  }
  // Small flush amber inset above the south arch.
  deck.panel(drum(2.59,81),drum(2.59,89),plaza+2.48,plaza+2.84,0x8e806f);
  deck.panel(drum(2.6,82.5),drum(2.6,87.5),plaza+2.55,plaza+2.77,0xe3b741);
  // Leave an opening in the circular parapet for the upper landing.
  const arc=Array.from({length:41},(_,i)=>205+i*(360+143-205)/40);
  const parapet=[...arc.map(a=>drum(2.58,a)),...arc.reverse().map(a=>drum(2.37,a))];
  deck.sides(parapet,landing,crest,ivory);
  deck.face(parapet,crest,trim);

  const count=20, rise=(landing-plaza)/count;
  for (let i=0;i<count;i++) {
    const a=start+(end-start)*i/count, b=a+(end-start)/count;
    const y=plaza+i*rise, h=y+rise;
    const left=stair(inner,a),right=stair(outer,a);
    deck.panel(left,right,y,h,stone);
    deck.face([left,right,stair(outer,b),stair(inner,b)],h,0xb6afa5);
    for (const [r,edge] of [[inner,inner+.15],[outer,outer-.15]]) {
      const p=stair(r,a),q=stair(r,b);
      const k=y+.66, l=h+.66;
      deck.quad(point(p,plaza),point(q,plaza),point(q,l),point(p,k),ivory);
      deck.quad(point(stair(edge,a),h),point(stair(edge,b),h),
        point(stair(edge,b),l),point(stair(edge,a),k),stone);
      deck.face([[...p,k],[...q,l],[...stair(edge,b),l],[...stair(edge,a),k]],0,trim);
      if (!i) deck.panel(p,stair(edge,a),plaza,k,ivory);
      const r0=(edge+r)/2;
      rail(stair(r0,a),k+1.03,stair(r0,b),l+1.03,.044);
      const bars=r===inner ? 3 : 4;
      for (let j=0;j<bars;j++) {
        const post=stair(r0,a+(b-a)*j/bars),base=k+rise*j/bars;
        rail(post,base,post,base+1.14,j===0 ? .044 : .023);
      }
      if (i===count-1) rail(stair(r0,b),l,stair(r0,b),l+1.14,.044);
    }
    inlay(stair(outer+.015,a+1.5),stair(outer+.015,b-1.5));
  }
  const join=[stair(outer,end),stair(outer,222),drum(2.58,205)];
  deck.face([stair(inner,end),...join,drum(2.58,143)],landing-.015,ivory);
  for (let i=1;i<join.length;i++) deck.panel(join[i-1],join[i],plaza,landing,ivory);
  const guard=[...join,drum(2.37,205),stair(outer-.18,222),stair(outer-.18,end)];
  deck.sides(guard,landing-.02,crest,ivory);
  deck.face(guard,crest,trim);
  // The stair can be seen through its gate, but is not a public through path.
  const gate = t => stair(inner+.05+t*(outer-inner-.1),start);
  for (let i=0;i<=12;i++) rail(gate(i/12),plaza,gate(i/12),plaza+1.86,i%6===0 ? .062 : .03);
  for (const h of [.16,1.65]) rail(gate(0),plaza+h,gate(1),plaza+h,.05);
}
