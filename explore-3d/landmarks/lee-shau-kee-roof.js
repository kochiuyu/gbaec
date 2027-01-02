// LandsD 7-NE-22A-1, B390523113501063A0. Survey metres and absolute mPD.
// The high walls hide a sunken plant area when seen from the boulevard.
// The two circular fans and the pipe runs follow the overhead photograph.
// Grilles, pipe diameters and the balcony recess are approximate.
export function addLeeRoof(mats, panel, drum) {
  const { whiteConcrete: white, coping, silver, greyShaft, slate, charcoal, glassDeep } = mats;
  function block(material, west, east, north, south, bottom, top) {
    return panel(material, (west+east)/2, (north+south)/2, (bottom+top)/2,
      east-west, south-north, top-bottom, true);
  }
  function rim(material, w,e,n,s, bottom,top, width) {
    for (const x of [w,e-width]) block(material,x,x+width,n,s,bottom,top);
    for (const z of [n,s-width]) block(material,w+width,e-width,z,z+width,bottom,top);
  }

  // Low service rooms either side of the shaft and the parapet behind
  // the setback on the northern five teaching floors.
  block(mats.trim,-66.47,-58.9,1728.87,1749.92,140.94,146.33);
  rim(coping,-66.47,-58.9,1728.87,1749.92,146.33,146.53,.24);
  block(silver,-60.26,-58.9,1726.3,1728.87,140.94,144.41);
  block(white,-52.12,-46.78,1739.48,1750.88,140.94,141.89);
  block(white,-46.82,-46.51,1702.91,1722.33,139.97,141.84);
  block(white,-66.45,-46.82,1702.91,1703.39,140.94,141.84);
  block(white,-66.45,-66.13,1703.39,1728.87,140.94,141.84);
  block(white,-46.78,-43.59,1722.31,1722.77,140.94,141.84);

  // The southern cantilever shades a glazed corner. Leave the space
  // beneath its dark soffit open down to the lower roof.
  block(slate,-58.91,-52.15,1760.81,1765.92,135.52,135.67);
  block(white,-58.91,-52.15,1760.81,1765.92,135.67,136.20);
  block(white,-58.91,-52.15,1760.81,1764.45,136.20,140.94);
  block(white,-58.91,-58.45,1764.45,1765.92,136.20,139.75);
  block(glassDeep,-58.45,-52.14,1764.45,1764.52,136.20,139.75);
  block(mats.tealGlass,-58.45,-52.15,1765.78,1765.85,136.20,137.21);
  block(silver,-58.46,-52.13,1765.76,1765.89,137.21,137.27);
  for (let i=0;i<=5;i++)
    panel(silver,-58.42+1.245*i,1765.83,136.71,.045,.09,1.02);
  block(white,-58.91,-52.15,1764.45,1765.92,139.75,140.94);
  block(slate,-52.15,-52.09,1761.25,1764.45,138.52,139.75);
  for (let i=0;i<10;i++) panel(greyShaft,-52.06,1762.85,138.57+.125*i,.08,3.2,.043);

  // Closed north roof, exposed floor, two full-height cheeks and the
  // deep return at the balcony end. No cap across the equipment.
  block(white,-58.91,-52.14,1722.33,1738.82,140.94,150.35);
  block(greyShaft,-58.30,-52.78,1738.82,1763.29,140.94,145.63);
  block(white,-58.91,-58.30,1738.82,1763.29,140.94,150.35);
  block(white,-52.78,-52.14,1738.82,1763.29,140.94,150.35);
  block(white,-58.91,-52.14,1763.29,1765.92,140.94,150.35);
  for (const s of [1730,1744]) {
    panel(greyShaft,-52.11,s,144.7,.13,7.4,2.58);
    for (let i=0;i<6;i++) panel(silver,-52.02,s,143.66+i*.4,.13,7.46,.1);
  }

  function cooler(w,e,n,s,deck,top) {
    const x=(w+e)/2,z=(n+s)/2;
    block(mats.trim,w,e,n,s,145.63,deck);
    block(slate,w-.02,w,n+.17,s-.17,146.08,deck-.16);
    for(let i=0;i<9;i++) panel(silver,w-.04,z,146.17+i*.32,.1,s-n-.34,.085);
    drum(silver,x,z,deck,top,1.31);
    drum(charcoal,x,z,top,top+.012,1.14);
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      const blade=panel(greyShaft,x+.56*Math.cos(a),z+.56*Math.sin(a),top+.03,.94,.24,.025);
      blade.rotation.y=.32-a;
    }
    drum(mats.trim,x,z,top+.01,top+.067,.235);
    for(let i=-2;i<=2;i++) panel(silver,x,z+i*.4,top+.077,2*Math.sqrt(1.15**2-(i*.4)**2),.033,.028);
  }
  cooler(-55.86,-52.79,1743.95,1748.35,149.23,150.26);
  cooler(-56.04,-52.79,1751.05,1755.35,149.33,150.15);
  block(silver,-57.79,-53.40,1760.01,1763.29,145.63,149.56);
  rim(coping,-57.79,-53.40,1760.01,1763.29,149.56,150.24,.14);
  for (const x of [-57.74,-57.32]) {
    panel(silver,x,1749.5,146.22,.2,21,.21);
    for (const s of [1746,1753]) panel(silver,(x-55.8)/2,s+(x+57.74),146.22,-55.8-x,.2,.21);
  }

  // Dark arrays in the LandsD vertical imagery (zoom 20, 856930–31,
  // 457252–53). Leave the sunken plant room and its service lane open.
  function array(w,e,n,s,base) {
    const cols=Math.round((e-w)/1.9), rows=Math.round((s-n)/1.14);
    panel(slate,(e+w)/2,(s+n)/2,base+.09,e-w,s-n,.18);
    for (let i=0;i<=cols;i++)
      panel(silver,w+(e-w)*i/cols,(s+n)/2,base+.185,.044,s-n,.02);
    for (let j=0;j<=rows;j++)
      panel(greyShaft,(w+e)/2,n+(s-n)*j/rows,base+.188,e-w,.045,.02);
  }
  array(-65.3,-47.5,1704.6,1719.9,140.94);
  array(-65.3,-60.5,1720.1,1727.5,140.94);
  array(-58,-56.75,1724.3,1729.3,150.35);
  array(-56.45,-53.1,1724,1736.5,150.35);
  array(-65.5,-63,1730.8,1747,146.33);
  array(-62.8,-61.5,1732,1742,146.33);
  array(-51.1,-44.9,1723.6,1738,140.94);
  array(-51.6,-47.5,1741,1749.8,141.89);
  array(-51.6,-45.6,1752,1759,140.94);
  array(-75,-60,1751,1757,140.94);
}
