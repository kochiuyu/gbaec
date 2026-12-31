// University Library west stair. Dimensions in metres, coordinates in the
// local east / south / mPD frame. See data/campus-detail.md for the two
// photographic fits and the limits of the Lands Department surface model.
const gripHeight = .90, copingHeight = 1.14, inset = .09;
export const cheekWidth = .23;
const diameter = .045;
const mounts = [55.09,56.12,57.13,57.78,58.52,59.33,60.13,60.90];
const metal = 0xbbc4c9;

// Carry a common tubular section through the bends. Emit into the same
// colour batch as the masonry so no individual brackets need draw calls.
export function railTube(THREE, face, line, radius, colour) {
  const points = line.map(p => new THREE.Vector3(...p));
  const directions = points.slice(1).map((p,i) => p.clone().sub(points[i]).normalize());
  let previous, radial = new THREE.Vector3(0,0,1);
  if (Math.abs(directions[0].z) > .9) radial.set(0,1,0);
  for (const [i,centre] of points.entries()) {
    const before = directions[Math.max(0,i-1)];
    const after = directions[Math.min(i,directions.length-1)];
    const axis = before.clone().add(after).normalize();
    radial.addScaledVector(axis,-axis.dot(radial)).normalize();
    const across = axis.clone().cross(radial);
    const ring = Array.from({length:8},(_,k) => {
      const angle = k*Math.PI/4;
      return centre.clone().addScaledVector(radial,radius*Math.cos(angle))
        .addScaledVector(across,radius*Math.sin(angle)).toArray();
    });
    for (let k=0; k<8; k++) {
      const j=(k+1)%8;
      if (previous) face(colour,previous[k],previous[j],ring[j],ring[k]);
      if (!i || i===points.length-1) face(colour,centre.toArray(),ring[k],ring[j]);
    }
    previous = ring;
  }
}

export function addLibraryRails(THREE, face, barriers, noses, north, south, lower, rise) {
  // Project the line through nosings 8 and 14 back to landing height.
  // The rail levels out sooner than the leading edge of the eighth tread.
  const first = noses[0], last = noses[13];
  const second = noses[7] - (last-noses[7])/6;
  const back = last+.33;
  const profile = [[first,1],[noses[6],7],[second,7],[last,14],[back,14]];
  const at = (e,h) => {
    const i = profile.findIndex(([x]) => x>=e);
    if (i<=0) return lower + (i===0 ? 1 : 14)*rise + h;
    const [x,j]=profile[i-1], [y,k]=profile[i];
    return lower + (j+(e-x)/(y-x)*(k-j))*rise + h;
  };

  function parapet(s,sign,width) {
    const outer=s+sign*width;
    for (let i=1; i<profile.length; i++) {
      const a=profile[i-1][0], b=profile[i][0];
      const ha=at(a,copingHeight), hb=at(b,copingHeight);
      face(0xf7f5ed,[a,s,ha],[b,s,hb],[b,outer,hb],[a,outer,ha]);
      for (const side of [s,outer]) {
        face(0xeaeae5,[a,side,ha],[a,side,ha-1.7],[b,side,hb-1.7],[b,side,hb]);
      }
    }
    for (const e of [first,profile.at(-1)[0]]) {
      const h=at(e,copingHeight);
      face(0xe6e5de,[e,s,h],[e,outer,h],[e,outer,h-1.7],[e,s,h-1.7]);
    }
  }

  // The south photographs show another cheek behind the main one.
  // It is plain masonry. No second set of grips is visible there.
  parapet(1779.15,1,.30);
  barriers.push([[first,1779.15],[back,1779.15],[back,1779.45],[first,1779.45]]);

  for (const [s,sign] of [[north,-1],[south,1]]) {
    parapet(s,sign,cheekWidth);
    const z=s-sign*inset;
    const start=at(first,gripHeight);
    const end=at(last,gripHeight);
    // Wrap around the front and terminate inside the masonry at both
    // ends. The upper bend stays short of the back face of the wall.
    const grip = [
      [first+.01,s+sign*.19,start-.145],
      [first-.04,s+sign*.19,start-.145],
      [first-.075,s+sign*.155,start-.145],
      [first-.075,z+sign*.045,start-.145],
      [first-.075,z,start-.105],
      [first-.075,z,start-.045],
      ...profile.slice(0,-1).map(([e]) => [e,z,at(e,gripHeight)]),
      [last+.15,z,end],
      [last+.19,z+sign*.04,end],
      [last+.19,s+sign*.015,end],
    ];
    railTube(THREE,face,grip,diameter/2,metal);
    // Fit the eight north mounts to the photographed nosings. The last
    // south mount is obscured, so it shares the north mount's position.
    for (const e of mounts) {
      const h=at(e,gripHeight);
      railTube(THREE,face,[[e,s+sign*.01,h-.078],[e,z+sign*.022,h-.078],
        [e,z,h-.053],[e,z,h]],.012,0x929fa5);
      railTube(THREE,face,[[e,s,h-.078],[e,s-sign*.015,h-.078]],.036,metal);
    }
    // Include the low return and grip, leaving the full apron open.
    const a=first-.1, b=back, inside=z-sign*diameter/2, outside=s+sign*cheekWidth;
    barriers.push([[a,inside],[b,inside],[b,outside],[a,outside]]);
  }
}
