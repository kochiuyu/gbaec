// Tai Po Kau. The 12 m hillside grid includes the bank beside the railway
// as far west as the lakeshore. Cut it back on the two open approaches,
// leaving the actual hill over the paired bores (OSM 208047841/843).
import { rectangle } from './ma-on-shan.js';

export function cutting(grid) {
  return grid.map((row,j)=>row.map((h,i)=>{
    const x=i*12-1594, z=j*12-424;
    // Retain the lower building bench west of Girassol. 12 m cells
    // otherwise interpolate the upper garden into the lower storey.
    if (x>=-1210 && x<=-1186 && z>=-280 && z<=-232)
      return Math.min(h,654);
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

  // CEDD 7NE11A resolves the pair of lower terraces and the higher
  // white ridges. Use the LandsD base and top levels here, independent
  // of the coarser ground grid under the downhill side of each wall.
  function house(ring,base,roof,floors,paint) {
    const toe=Math.min(base,...ring.map(p=>height(...p)))-1.5;
    deck.sides(ring,toe,base,0x978d77);
    slab(deck,ring,base,roof,paint,0xe9dec6);
    const floor=(roof-base)/floors;
    for(let i=0;i<ring.length;i++) {
      const [a,b]=ring[i],[u,v]=ring[(i+1)%ring.length];
      const n=Math.floor(Math.hypot(u-a,v-b)/2.85);
      if(!n) continue;
      const at=t=>[a+((u-a)*t-(v-b)*.015)/n,b+((v-b)*t+(u-a)*.015)/n];
      for(let level=0;level<floors;level++) {
        const sill=base+floor*(level+.27);
        for(let j=0;j<n;j++) {
          deck.panel(at(j+.21),at(j+.79),sill,sill+.49*floor,0x556d72);
          deck.panel(at(j+.17),at(j+.83),sill-.12,sill,0xfff9e5);
        }
      }
    }
  }
  // Casa Orquidia (241299) and Casa Pequena (164584). The visible
  // roof plates follow ways 808678217–218 beyond the wall survey.
  for(const [ring,base,top] of [
    [[[-1201.3,-269.6],[-1201.6,-257.4],[-1190.7,-257.2],[-1190.4,-269.4]],69.6,77.2],
    [[[-1201.7,-254.9],[-1202.2,-239.2],[-1196.7,-239.1],[-1196.2,-254.7]],69.7,76.3],
  ]) {
    house(ring,base,top-.36,2,0xb2a190);
    deck.sides(ring,top-.36,top,0xf6efde);
    for(let i=0;i<4;i++) {
      const [x,z]=ring[i],[u,v]=ring[(i+1)%4];
      beam([x,top-.07,z],[u,top-.07,v],.14,0xe7dbcc);
    }
  }
  // Girassol Barretto (164585). Projected eaves traced on the z20
  // aerial, including the transverse southern wing and west return.
  const footprint=[[-1181.5,-265.9],[-1181.7,-262.4],[-1187.1,-262.6],
    [-1187.3,-256.7],[-1182,-256.5],[-1182.4,-249.3],[-1186.1,-249.4],
    [-1186.4,-242],[-1172.3,-241.5],[-1172,-249],[-1174.8,-249.1],[-1174.2,-265.6]];
  house(footprint,74.8,78.26,1,0xe2dfd2);
  const pt=([x,z],y)=>({x,y,z});
  const a=[-1178,-265.76],b=[-1178.8,-245.4],c=[-1186.25,-245.7],d=[-1172.14,-245.2];
  const side=(p,q,r,s,tint)=>deck.quad(pt(p,78.26),pt(q,78.26),pt(r,80.6),pt(s,80.6),tint);
  side(footprint[0],footprint[5],b,a,0xfff9ed);
  side(footprint[10],footprint[11],a,b,0xd1d3d6);
  side(footprint[7],footprint[8],d,c,0xfffbf4);
  side(footprint[9],footprint[6],c,d,0xdfdfe1);
  for (const [i,p] of [[11,a],[6,c],[8,d]])
    deck.slope(footprint[i],footprint[(i+1)%footprint.length],p,78.26,80.6,0xf6f1df);
  for(let i=1;i<=4;i++)
    deck.slope(footprint[i],footprint[i===4?1:i+1],[-1184.5,-259.5],78.26,80.35,
      i%2?0xe6e0d8:0xfff9ec);
}
