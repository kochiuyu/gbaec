// LandsD basemap at zoom 20, west branch below Lo Kwee Seong Pavilion and
// stair along Lady Shaw Building. East, south, mPD, cumulative risers.
// CEDD 7-NE-22A shows the east landings particularly well. The west
// ground scan predates construction. Counts and widths are estimates.
const west = [
  [166.1,1831.33,88.22,0],[167.74,1829.91,88.22,0],
  [170.25,1828.11,89.37,7],[171.32,1827.34,89.37,7],
  [174.16,1825.28,90.68,15],[176.36,1825.28,90.68,15],
];
// The fourth flight shows six successive edges in the LandsD
// 7-NE-22A-8 texture (south ~1817.35 to 1818.80 at ~0.29 m pitch).
// The final pair of short runs is less distinct beside the façade.
const east = [
  [214.22,1836.45,84.56,0],[214.90,1833.35,84.65,0],
  [214.90,1830.15,86.36,11],[214.90,1827.45,86.36,11],
  [214.90,1826.53,86.84,14],[214.04,1823.03,86.84,14],
  [214.04,1821.76,87.47,18],[214.04,1818.91,87.47,18],
  [214.04,1817.10,88.36,24],[213.78,1814.36,88.36,24],
  [213.78,1811.78,89.71,32],[213.78,1799.56,89.80,32],
  [213.78,1797.83,90.62,37],[213.78,1796.03,90.62,37],
  [213.78,1794.20,91.51,43],[213.78,1792.22,91.51,43],
  [210.43,1792.22,91.51,43],
];

// Fit the 2 m ground triangles below the nosings, including the long
// gently graded walk beside the sawtooth wall. Leave the lane grade alone.
export function museumSideBank(e,s,h,section) {
  const line = e>=162 && e<=181 && s>=1821 && s<=1835 ? west
    : e>=211 && e<=219 && s>=1788 && s<=1836 ? east : null;
  if (!line) return h;
  const {level,d}=section(line,e,s);
  // The strip under the building edge stays below the flight.
  if (Math.abs(e-216)<1 && s>=1818 && s<=1826) h=Math.min(h,86.39);
  return h + Math.min(0,level-.46-h)*Math.max(0,Math.min(1,(4.2-d)/1.55));
}

export function addMuseumSideSteps({flights,guard,tube,shift,between,length,face,draw,skirt}) {
  const ivory=0xe3e1dc, steel=0x82898e;
  // No pedestrian graph ID for either path. The west landing stops at
  // the gallery's lower corner, well below the entrance on the Mall.
  for (const profile of [west,east]) {
    const width=i=>profile===west ? 1.55 : i===0 ? 1.72 : i<=4 ? 3.72 : i<=8 ? 2 : 1.9;
    // Darker granite and a slim edge stripe show in the avenue photo.
    const granite={riser:0x777570,tread:0xb4aea4,landing:0xad9d90,side:0x98938c};
    const edges=flights(profile,null,width,granite);
    if (profile===east) {
      // The level landing forks. Keep the lower strip at the façade
      // while the narrower stair climbs beside it. No entrance implied.
      const a=edges[4][1], b=edges[5][1], c=[216.8,b[1],86.84];
      const d=[216.8,1819,86.89], e=[215.04,1819,86.89];
      const f=[216.45,1818.47,86.9], g=[215.04,1818.47,86.9];
      draw('steps',granite.landing,a,c,b);
      draw('steps',granite.landing,b,c,d,e);
      draw('steps',granite.landing,e,d,f,g);
      for (const [u,v] of [[a,c],[c,d],[d,f],[f,g]]) skirt(u,v,granite.side);
    }
    for (const side of [0,1]) {
      const grip=edges.map(([a,b],i)=>between(a,b,side ? 1-.075/width(i) : .075/width(i)));
      // Return the grips just past the first step. The sidewalk crosses
      // the bottom landing and must stay open in both directions.
      grip[0]=between(grip[1],grip[0],.35/length(grip[1],grip[0]));
      if (profile===east) {
        for (let i=1;i<grip.length;i++) {
          if (side===1 && i===5) continue; // opening to lower strip
          const run=profile[i][3]-profile[i-1][3];
          const start=i===1 || (side===1 && i===6);
          addShawRail(grip[i-1],grip[i],run,start);
        }
        continue;
      }
      tube(grip.map(p=>shift(p,.99)),.031,steel);
      for (let i=1;i<grip.length;i++) {
        const a=grip[i-1],b=grip[i];
        const span=length(a,b), panels=Math.ceil(span/1.55);
        guard(a,b);
        for (let j=i===1 ? 0 : 1;j<=panels;j++) {
          const p=between(a,b,j/panels);
          tube([shift(p,-.11),shift(p,.99)],.035,ivory);
        }
        tube([shift(a,.49),shift(b,.49)],.021,ivory);
      }
    }
  }

  // Nine visible bends in CUHK's ArtMuseum_newwing_05 fit a top edge
  // near 1.10 m. The stair panels have six parallel bars. Level panels
  // have opposing diagonals between the same upper and lower bars.
  function addShawRail(a,b,run,start) {
    const span=length(a,b), panels=run ? Math.ceil(run/4) : Math.ceil(span/1.85);
    const across=[(a[1]-b[1])/span,(b[0]-a[0])/span];
    function ring(t,h,w,d) {
      const [x,z,y]=shift(between(a,b,t),h);
      return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>
        [x+(across[0]*u*w-across[1]*v*d)/2,z+(across[1]*u*w+across[0]*v*d)/2,y]);
    }
    function member(t,h,u,k,w,d) {
      const l=ring(t,h,w,d),r=ring(u,k,w,d);
      for (let j=0;j<4;j++) {
        const n=(j+1)%4;
        face(ivory,l[j],l[n],r[n],r[j]);
      }
    }
    function bar(h,w,d) {
      const l=ring(0,h,w,0), r=ring(1,h,w,0);
      const p=[l[0],l[2],r[2],r[0]];
      face(ivory,...p);
      const q=p.map(v=>shift(v,-d));
      for (let j=0;j<4;j++) face(ivory,p[j],q[j],q[(j+1)%4],p[(j+1)%4]);
      face(ivory,...q);
    }
    guard(a,b);
    bar(1.10,.072,.056);
    for (let j=start ? 0 : 1;j<=panels;j++) {
      member(j/panels,-.1,j/panels,1.07,.063,.061);
    }
    bar(.24,.03,.034);
    bar(.96,.026,.025);
    if (run || span<.5) {
      for (let j=1;j<5;j++) bar(.24+.144*j,.025,.023);
      return;
    }
    // Clip the diagonal bars to each bay. Keep the triangular infill
    // at the two ends instead of shearing the whole panel sideways.
    const n=Math.max(3,Math.round(span/panels/.228));
    const lean=1.05*panels/span;
    for (let j=0;j<panels;j++) {
      const along=t=>(j+(j%2 ? 1-t : t))/panels;
      for (let k=-Math.floor(lean*n);k<n;k++) {
        const u=(k+.5)/n;
        const low=Math.max(0,-u/lean), high=Math.min(1,(1-u)/lean);
        if (high>low) member(along(u+lean*low),.223+.724*low,
          along(u+lean*high),.223+.724*high,.021,.026);
      }
    }
  }
}
