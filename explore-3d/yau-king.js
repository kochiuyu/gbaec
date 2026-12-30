// Yau King Lane (721592482), between the northern Tolo mesh and the
// first section of the campus road. Widths are in survey metres here.
import { offset } from './ma-on-shan.js';

const mix = (a,b,t) => a+(b-a)*t;
const clamp = t => Math.max(0,Math.min(1,t));

export function yauKingLane(deck, approach, {harbourHeight,indexPath,subdivide}) {
  // Replace the old overlapping end with the exact campus cross-section.
  // Use the outgoing tangent at each join, including both pavement edges.
  const line=subdivide([...approach.slice(0,-1),[-420.8,782.4]],2.4);
  const normals=offset(line,1);
  const rows=line.map(([e,s],i)=>{
    let u=normals[i][0]-e, v=normals[i][1]-s;
    if (!i) {
      const len=Math.hypot(8.8,50.6);
      u=50.6/len; v=-8.8/len;
    }
    if (i===line.length-1) { u=.70964; v=-.70457; }
    // The old district road has a 3.5 m half-width. Flare into the
    // two-sided section between OSM footways 1058569040 and 1058569041.
    const t=clamp((s-614.8)/24);
    const half=mix(3.5,2.7/.55,t), lip=mix(.15,.20,t);
    const kerb=half+.18/.55, edge=kerb+1.28/.55;
    const at=d=>[e+d*u,s+d*v];
    const ground=d=>harbourHeight(...at(d));
    // The upper carriageway descends to the low campus terrace. Round
    // off the crossfall after the tie-in and bed the high side of the
    // cut against the outer pavement without twisting the road surface.
    const left=ground(-half), right=ground(half);
    const crown=Math.max(left,right,ground(0))+.2;
    const y=d=>mix(.2+mix(left,right,clamp((1+d/half)/2)),crown,t);
    const point=(d,rise=0)=>[...at(d),y(d)+rise];
    return {half,lip,kerb,edge,point};
  });
  // Use the same three metres of white, three metres of space as the
  // campus. Measure from the join so resampling a bend cannot move it.
  let remaining=0;
  for (let i=rows.length-1;i>0;i--) {
    const [x,z]=line[i], [u,v]=line[i-1];
    const length=Math.hypot(x-u,z-v);
    const at=(d,t)=>{
      const end=rows[i-1].point(d,.04);
      return rows[i].point(d,.04).map((a,k)=>mix(a,end[k],t));
    };
    const start=Math.floor(remaining/6)*6+3;
    if (start<remaining+length) {
      const a=Math.max(0,(start-remaining)/length);
      const b=Math.min(1,(start+3-remaining)/length);
      deck.face([at(-.155,b),at(.155,b),at(.155,a),at(-.155,a)],0,0xf9f7ed);
    }
    remaining+=length;
  }
  // The path index uses the 0–2 diagonal. Keep the winding consistent
  // with batch.face, even when the two shoulders are at different levels.
  function panel(a,b,c,d,color,walk=false) {
    const ring=[a,b,c,d];
    deck.face(ring,0,color);
    if (walk) indexPath(ring);
  }
  for (let i=1;i<rows.length;i++) {
    const a=rows[i-1], b=rows[i];
    const band=(p,q,color,walk)=>panel(p(a),q(a),q(b),p(b),color,walk);
    const road=d=>r=>r.point(d*r.half);
    const edge=d=>r=>r.point(d*r.edge,r.lip);
    const kerb=d=>r=>r.point(d*r.kerb,r.lip);
    // Match the lit campus finishes in the northern vertex-colour batch.
    const surface=line[i][1]<625 ? 0x424b56 : line[i][1]<636 ? 0x333c46 : 0x28333f;
    band(road(-1),road(1),surface,true);
    for (const side of [-1,1]) {
      const inside=side===1;
      const across=(p,q,color)=>inside ? band(p,q,color,true) : band(q,p,color,true);
      across(road(side),kerb(side),0xcfc6b6);
      across(kerb(side),edge(side),0xc0d0df);
      deck.panel(edge(side)(a),edge(side)(b),-3,0,0xaa9e8d);
      // Carry the double yellows back from the built-up section.
      if (line[i][1]>638) for (const gap of [.22,.34]) {
        const paint=d=>r=>r.point(side*(r.half-d/.55),.037);
        band(paint(gap-.035),paint(gap+.035),0xffd75b);
      }
    }
  }
}
