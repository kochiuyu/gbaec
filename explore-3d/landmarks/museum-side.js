// LandsD basemap at zoom 20, west branch below Lo Kwee Seong Pavilion and
// stair along Lady Shaw Building. East, south, mPD, cumulative risers.
// CEDD 7-NE-22A shows the east landings particularly well. The west
// ground scan predates construction. Counts and widths are estimates.
const west = [
  [166.1,1831.33,88.22,0],[167.74,1829.91,88.22,0],
  [170.25,1828.11,89.37,7],[171.32,1827.34,89.37,7],
  [174.16,1825.28,90.68,15],[176.36,1825.28,90.68,15],
];
const east = [
  [214.22,1836.45,84.56,0],[214.98,1833.57,84.56,0],
  [214.98,1830.03,86.36,11],[214.98,1827.5,86.36,11],
  [214.98,1826.56,86.84,14],[214.98,1822.82,86.84,14],
  [214.98,1821.52,87.5,18],[214.58,1818.73,87.5,18],
  [214.24,1817.02,88.36,23],[213.78,1814.32,88.36,23],
  [213.78,1811.54,89.72,31],[213.78,1799.38,89.72,31],
  [213.78,1797.7,90.6,36],[213.78,1795.88,90.6,36],
  [213.78,1794.02,91.53,42],[213.78,1792.22,91.53,42],
  [210.43,1792.22,91.53,42],
];

// Fit the 2 m ground triangles below the nosings, including the long
// level landing beside the sawtooth wall. Leave the lane grade alone.
export function museumSideBank(e,s,h,section) {
  const line = e>=162 && e<=181 && s>=1821 && s<=1835 ? west
    : e>=211 && e<=219 && s>=1788 && s<=1836 ? east : null;
  if (!line) return h;
  const {level,d}=section(line,e,s);
  return h + Math.min(0,level-.46-h)*Math.max(0,Math.min(1,(4.2-d)/1.55));
}

export function addMuseumSideSteps({flights,guard,tube,shift,between,length}) {
  // No pedestrian graph ID for either path. The west landing stops at
  // the gallery's lower corner, well below the entrance on the Mall.
  for (const profile of [west,east]) {
    const width=i=>profile===west ? 1.55 : i===0 ? 1.72 : i<=6 ? 2.78 : 1.9;
    // Darker granite and a slim edge stripe show in the avenue photo.
    const granite={riser:0x777570,tread:0xb4aea4,landing:0xad9d90,side:0x98938c};
    const edges=flights(profile,null,width,granite);
    for (const side of [0,1]) {
      const grip=edges.map(([a,b],i)=>between(a,b,side ? 1-.075/width(i) : .075/width(i)));
      // Return the grips just past the first step. The sidewalk crosses
      // the bottom landing and must stay open in both directions.
      grip[0]=between(grip[1],grip[0],.35/length(grip[1],grip[0]));
      const ivory=0xe3e1dc, steel=0x82898e;
      tube(grip.map(p=>shift(p,.99)),.031,steel);
      for (let i=1;i<grip.length;i++) {
        const a=grip[i-1],b=grip[i];
        const span=length(a,b), panels=Math.ceil(span/1.55);
        guard(a,b);
        for (let j=i===1 ? 0 : 1;j<=panels;j++) {
          const p=between(a,b,j/panels);
          tube([shift(p,-.11),shift(p,.99)],.035,ivory);
        }
        // CUHK ArtMuseum_newwing_05 shows pale open bars on the
        // bottom flight, with close infill along the level sections.
        if (profile===east && side===0 && i<=10 && profile[i-1][3]===profile[i][3]) {
          const n=Math.ceil(span/.18);
          for (let j=1;j<n;j++) {
            const p=between(a,b,j/n);
            tube([shift(p,.1),shift(p,.92)],.014,ivory);
          }
          for (const h of [.1,.92]) tube([shift(a,h),shift(b,h)],.02,ivory);
        } else {
          for (const h of profile===east && i<=10 ? [.24,.48,.72] : [.49]) {
            tube([shift(a,h),shift(b,h)],.021,ivory);
          }
        }
      }
    }
  }
}
