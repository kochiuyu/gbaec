export function handrailTube(face,steel,defaultWidth=.048) {
  // Six-sided steel tube. Keep the joins in the existing static batch,
  // clear of the walking surface, even on the curved handrail ends.
  return function tube(a,b,diameter=defaultWidth) {
    const [x,y,z]=b.map((v,i)=>v-a[i]);
    const d=Math.hypot(x,y), len=Math.hypot(x,y,z);
    const u=d ? [-y/d,x/d,0] : [1,0,0];
    const v=d ? [-x*z/d/len,-y*z/d/len,d/len] : [0,1,0];
    const ring=(q,t)=>q.map((c,i)=>c+diameter*.5*(u[i]*Math.cos(t)+v[i]*Math.sin(t)));
    let l=ring(a,0),r=ring(b,0);
    for(let i=1;i<=6;i++) {
      const t=i*Math.PI/3, left=ring(a,t), right=ring(b,t);
      face(null,steel,l,r,right,left);
      l=left;r=right;
    }
  };
}
