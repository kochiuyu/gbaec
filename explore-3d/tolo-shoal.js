// Tai Po Kau outlet by Tolo Harbour Garden, Zone 3. The light patches
// inside tidal flat 822207252 are submerged in the Lands Department
// aerial (19/428441/228593). Keep the harbour surface and its waves.
const sand = {r:.16, g:.256, b:.182};
const tidal = {r:.036, g:.139, b:.15};
const patch = (a,b) => Math.exp(-a*a-b*b);
export function tintToloShoal(x,z,tint) {
  // The shared water grid uses scene coordinates. Reject all but the
  // few rows over the fan before converting to survey metres.
  if (x < -1620 || x > -950 || z < -1830 || z > -1440) return;
  const e=x/.55+636, s=(z-50)/.55+2529;
  // The wooded outlet has a muted green cast. Blend it back into
  // the blue harbour gradually, retaining the waves and the tide.
  tint.lerp(tidal,.82*patch((e+1694)/242,(s+517)/137));
  const shallows=.66*patch((e+1720)/27,(s+562)/26)
    + .46*patch((e+1683)/25,(s+592)/33)
    + .17*patch((e+1749)/16,(s+538)/20)
    + .15*patch((e+1662)/16,(s+521)/17);
  tint.lerp(sand,shallows);
}

// Paired edges along the narrow detached breakwater (253335374).
// Keep both ends in open water, including the channel on its south.
const reef=[
  [-1836.2,-552.6,-1835.6,-556.2],
  [-1834.9,-550.6,-1833.2,-555.2],
  [-1831.8,-548.3,-1829.3,-553.6],
  [-1797,-533.4,-1792.6,-538.4],
  [-1785.2,-528.5,-1786.3,-534.7],
  [-1782.6,-529.8,-1782.6,-531.2]
];

// Landward edge, modelled seawall and low-water toe of the sloping
// armour. Keep the existing crest around the garden and the opening
// below the footbridge. Outer courses follow 1518438186.
const bank=[
  [-1867.5,-532.8,-1870,-554.6,-1867.6,-558.4],
  [-1856,-526.9,-1857.5,-548,-1855.4,-551.9],
  [-1823.4,-510.7,-1818.1,-527.2,-1816.2,-531.3],
  [-1781.4,-493.6,-1791.2,-516.5,-1790.2,-521],
  [-1725.3,-480.5,-1742.1,-497.1,-1741.1,-501.5],
  [-1717.3,-489.4,-1729.5,-498.3,-1730.9,-502.6],
  [-1707.7,-493.3,-1709.2,-506.6,-1709.6,-511.1],
  [-1695.1,-492.2,-1694,-504.1,-1692.2,-508.2],
  [-1682.6,-482.6,-1679.9,-492.3,-1676,-494.6],
  [-1679.5,-473.1,-1675.7,-471.2,-1671,-471.1],
  [-1679.3,-467.3,-1674.8,-466.9,-1670.1,-466.6]
];

const granite=[0xada18c,0xbfb6a5,0xe4d9c9,0xc8b9a8,0xdacbc0,0xc2af99,0xede2d3];
const wet=[0x7e7162,0x988c77,0x938c83,0x69645b];
const mix=(a,b,t)=>a+(b-a)*t;

// Shared corners between stones keep the water from showing through
// the slopes. Individual stones, their colour and crest heights are
// estimates based on the oblique July 2017 photograph of the highway.
function armour(deck,sections,columns,at) {
  let seed=117;
  const noise=()=> (seed=seed*16807%2147483647)/2147483647;
  let last;
  for (let i=1;i<sections.length;i++) {
    const a=sections[i-1], b=sections[i];
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2.3);
    for (let j=last?1:0;j<=n;j++) {
      const row=a.map((v,k)=>mix(v,b[k],j/n));
      const vertices=[];
      for (let k=0;k<=columns;k++) {
        const shift=.38*noise()-.19;
        const v=at(row,k,shift);
        v[2]+=.23*noise();
        vertices.push(v);
      }
      if (last) for (let k=1;k<=columns;k++) {
        const face=[last[k-1],last[k],vertices[k],vertices[k-1]];
        const u=.22+.56*noise(), v=.22+.56*noise();
        const peak=face[0].map((x,h)=>mix(mix(x,face[1][h],u),mix(face[3][h],face[2][h],u),v));
        peak[2]+=.22+.63*noise();
        const colours=peak[2]<.63 ? wet : granite;
        const colour=colours[Math.floor(noise()*colours.length)];
        for (let f=0;f<4;f++) deck.slope(face[f],face[(f+1)%4],peak,0,0,colour);
      }
      if (!last || (i===sections.length-1 && j===n)) {
        for (let k=1;k<=columns;k++) deck.panel(vertices[k-1],vertices[k],-6,0,wet[k%wet.length]);
      }
      last=vertices;
    }
  }
}

export function toloShoal(deck) {
  const profile=[-1.53,.09,.72,.72,.09,-1.53];
  armour(deck,reef,5,([x,z,e,s],k,shift)=>{
    const t=k===0 || k===5 ? k/5 : (k+shift)/5;
    return [mix(x,e,t),mix(z,s,t),profile[k]];
  });
  // Six courses meet the surveyed land, two drop into the water.
  armour(deck,bank,8,([x,z,e,s,u,v],k,shift)=>{
    const t=k===0 || k===6 || k===8 ? k : k+shift;
    return k<=6
      ? [mix(x,e,t/6),mix(z,s,t/6),k===0 ? 3.75 : 4.03]
      : [mix(e,u,(t-6)/2),mix(s,v,(t-6)/2),k===7 ? 1.27 : -1.53];
  });
}
