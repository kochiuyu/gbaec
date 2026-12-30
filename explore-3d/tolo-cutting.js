// Tai Po Kau. The 12 m hillside grid includes the bank beside the railway
// as far west as the lakeshore. Cut it back on the two open approaches,
// leaving the actual hill over the paired bores (OSM 208047841/843).
import { rectangle } from './ma-on-shan.js';

export function cutting(grid) {
  return grid.map((row,j)=>row.map((h,i)=>{
    const x=i*12-1594, z=j*12-424;
    if (!h || (x>-1318 && x<-1018)) return h;
    const centre=x<-1521 ? -257+.35*(x+1521)
      : x<-1310 ? -225+.162*(x+1324) : -186+.074*(x+1020);
    // Include the interpolation footprint on each shoulder. Values are
    // decimetres above the 4.05 m grid. Ballast sits at 5.3 m.
    const beyond=Math.max(0,Math.abs(z-centre)-20);
    return Math.min(h,Math.round(4+5*beyond));
  }));
}

// The animated railway uses a compact track pair. Centre the two arched
// openings on its actual rails at each end of the forested ridge.
export function tunnelPortals(deck,{height,slab,beam}) {
  const stone=0xafa99b, cap=0xe2d6be, lining=0x514f49;
  for(const [x,z,yaw] of [[-1325,-225.15,.148],[-1010,-185.2,Math.PI+.087]]) {
    const c=Math.cos(yaw), s=Math.sin(yaw);
    const at=(d,v)=>[x+d*c-v*s,z+d*s+v*c];
    const vertex=(d,v,y)=>{const [x,z]=at(d,v);return {x,y,z};};
    const point=([e,b],y)=>[e,y,b];
    const box=(d,v,l,w,low,top,tint)=>slab(deck,rectangle(...at(d,v),l,w,yaw),low,top,tint);
    for(const side of [-1,1]) {
      box(7,side*6.46,14,2.82,3.9,14.42,stone);
      const a=at(0,side*6),b=at(-13,side*11.2);
      deck.panel(a,b,4,7.3,stone);
      deck.slope(a,b,a,7.3,13.65,stone);
      beam(point(a,13.67),point(b,7.33),.38,cap);
      const centre=side*2.63;
      for(let i=0;i<14;i++) {
        const edge=k=>{
          const angle=Math.PI*k/14;
          return [centre+2.42*Math.cos(angle),10.43+2.42*Math.sin(angle)];
        };
        const [v,y]=edge(i), [w,h]=edge(i+1);
        deck.quad(vertex(0,v,y),vertex(0,w,h),vertex(0,w,14.42),vertex(0,v,14.42),stone);
        deck.quad(vertex(0,v,y),vertex(0,w,h),vertex(14,w,h),vertex(14,v,y),lining);
        beam(point(at(-.05,v),y),point(at(-.05,w),h),.21,cap);
      }
    }
    box(7,0,14,.42,4,14.42,stone);
    box(7,0,14,15.9,14.42,14.8,cap);
    box(8,0,11.9,15.8,14.8,15.1,0x638049);
  }

  // Houses visible in the clearing above the tunnel (808678216–18).
  // Skirts follow the hill below the individual flat, pale roof plates.
  const houses=[
    [[-1184.7,-268.4],[-1184.7,-263],[-1187.7,-263],[-1187.7,-257.6],
      [-1182.3,-257.6],[-1182.2,-248.4],[-1185.5,-248.4],[-1185.5,-239.5],[-1172.5,-239.6],[-1172.6,-268.4]],
    [[-1201.3,-269.6],[-1201.6,-257.4],[-1190.7,-257.2],[-1190.4,-269.4]],
    [[-1201.7,-254.9],[-1202.2,-239.2],[-1196.7,-239.1],[-1196.2,-254.7]],
  ];
  for(const ring of houses) {
    const levels=ring.map(p=>height(...p)), y=Math.max(...levels);
    deck.sides(ring,Math.min(...levels)-2,y,0x928771);
    slab(deck,ring,y,y+3.67,0xdad7cb,0xe8ddc4);
    deck.sides(ring,y+3.67,y+4,0xf9f6e9);
    for(let i=0;i<ring.length;i++) {
      const [a,b]=ring[i],[u,v]=ring[(i+1)%ring.length];
      const n=Math.floor(Math.hypot(u-a,v-b)/3.1);
      const at=t=>[a+((u-a)*t-(v-b)*.014)/n,b+((v-b)*t+(u-a)*.014)/n];
      for(let j=0;j<n;j++) deck.panel(at(j+.23),at(j+.77),y+1.12,y+2.59,0x5f747d);
    }
  }
}
