// CUHK campus photograph 37 and LandsD 3D-BIT B389483121201063A0.
// Model with absolute levels in mPD. The two road entrances are on
// different wings. The west lane reaches the lower service storey.
import { SCALE, box, buildHillsideHall, roofFrame, surveyWing } from './survey-building.js';

export function buildLeung(THREE, mats, getGroundY, site, teachingSign) {
  const baseM = 110.9;
  const wall = mats.tileWhite;
  const render = new THREE.MeshStandardMaterial({ color: 0x848d93 });
  const shade = new THREE.MeshStandardMaterial({ color: 0x899f9e });
  const faceBox = (face, material, width, height, depth, x, y, z, cast = false) =>
    box(THREE, face, width*SCALE, height*SCALE, depth*SCALE, material,
      x*SCALE, (y-baseM)*SCALE, z*SCALE, cast);

  function entrance(face, x, level, width, projection, main = false, north = false) {
    const panel = (mat, w, h, d, u, v, offset) =>
      faceBox(face, mat, w, h, d, x+u, level+v, offset);
    // Dark reveal, glazed pairs with sidelights and a transom.
    panel(mats.slate, width, 2.35, .08, 0, 1.175, .075);
    panel(mats.glassDark, width-.18, 2.24, .04, 0, 1.16, .14);
    for (const u of [-width/2, width/2])
      panel(wall, .25, 2.35, .4, u, 1.175, .2);
    for (const u of [-.92, 0, .92])
      panel(mats.metal, .053, 2.08, .05, u, 1.04, .18);
    panel(mats.metal, width-.15, .055, .05, 0, 2.06, .18);
    for (const u of [-.11,.11]) panel(mats.metal, .035, .55, .055, u, 1.05, .23);
    const awning = main ? 10.2 : north ? 4 : width+.64;
    const depth = main || north ? .86 : .33;
    if (north) {
      panel(mats.slate, width, 1.07, .12, 0, 2.86, .06);
      for (const u of [-width/2, width/2]) panel(wall, .25, 1.05, .4, u, 2.87, .2);
    }
    faceBox(face, wall, awning, depth, projection, x, level+(north ? 3.37 : 2.32)+depth/2, projection/2, true);
    if (main) teachingSign(THREE, face, site.name, '梁銶琚樓', 4.55*SCALE,
      x*SCALE, (level+2.75-baseM)*SCALE, (projection+.02)*SCALE, .74*SCALE, false);
  }

  function facade(face, span, edge, low) {
    const front = edge === 23;
    const slope = edge === 24;
    const west = edge === 8;
    const width = span/SCALE;
    const cap = low ? 124.13 : 132.59;
    const draw = (mat, ...args) => faceBox(face, mat, ...args);
    const parapet = low ? .48 : 1.21;
    draw(wall, width, parapet-.4, .245, 0, cap+.2+parapet/2, -.1225);
    if (low) {
      if (edge === 17 || edge === 19) {
        for (let n=0; n<3; n++) {
          draw(mats.glassDeep, width-.95, 1.75, .09, 0, 114.6+3.25*n, .055);
          draw(wall, width, .2, .42, 0, 115.52+3.25*n, .2);
        }
      }
      return;
    }
    // The western circulation core has alternating narrow stair lights.
    if (edge === 0 || edge === 1 || edge === 3) {
      for (let j=0; j<6; j++)
        draw(mats.glassDark, 1.15, .85, .11, (j%2-.5)*1.7, 115+3.04*j, .065);
      return;
    }
    const darkBase = front || slope || west || edge === 10;
    if (darkBase) draw(render, width, 12.2, .04, 0, 117, .015);
    // Broad pale piers interrupt the punched sunshades on the three
    // upper storeys. The two lower bands step up with the eastern road.
    const bays = slope ? 8 : front ? 4 : Math.max(1, Math.round(width/5));
    const pitch = width/bays;
    const door = front ? -.5 : slope ? (1665.5-1654.2)*Math.hypot(37,14)/37 :
      west ? 1690.65-1687.5 : null;
    const level = front ? 116.4 : slope ? 119.6 : 112.34;
    for (let b=0; b<bays; b++) {
      const x = (b+.5-bays/2)*pitch;
      const w = pitch-.53;
      const blank = slope && b === 1;
      if (blank || (edge === 10 && b === 0)) {
        draw(wall, pitch*.66, 23.8, .53, x, 123.1, .24, true);
        if (!blank) for (let j=0; j<10; j++)
          draw(mats.glassDark, .79, .72, .08, x+(j%2-.5)*1.8, 114.8+1.76*j, .53);
        continue;
      }
      if (b) {
        const u = x-pitch/2;
        const start = door !== null && Math.abs(u-door) < (front ? 3.4 : 1.75)
          ? level+(slope ? 4.23 : 3.18) : baseM;
        draw(wall, .34, cap-start, .32, u, (cap+start)/2, .15, true);
      }
      for (let j=0; j<7; j++) {
        const y = 112.87 + 2.99*j;
        const upper = j >= 4;
        if ((front && j === 0) || (slope && j < (b>=4 ? 2 : 1))) continue;
        if (door !== null && Math.abs(x-door) < pitch/2+(front ? 3.15 : 1.53) &&
            y < level+3.95 && y > level-1.95) continue;
        draw(mats.glassDeep, w, 1.33, .085, x, y, .085);
        draw(wall, w+.15, .095, .25, x, y-.70, .12);
        for (let k=1; k<4; k++) draw(mats.metal, .068, 1.33, .06, x+w*(k/4-.5), y, .15);
        if (upper) {
          draw(shade, pitch-.12, .65, .65, x, y+1.01, .305, true);
          // A dark slot broken by short, closely spaced concrete webs.
          draw(mats.glassDark, w, .44, .05, x, y+1.01, .636);
          for (let k=1; k<7; k++)
            draw(shade, .105, .46, .07, x+w*(k/7-.5), y+1.01, .66);
        } else {
          draw(mats.slate, w, .35, .09, x, y+.91, .09);
          draw(mats.tileGrey, .62, .39, .38, x-w*.28, y+.92, .2);
          draw(mats.metal, w+.2, .08, .36, x, y+.71, .18);
        }
      }
    }
    if (front) entrance(face, door, level, 6.05, 1.9, true);
    if (slope) entrance(face, door, level, 2.8, 1.21, false, true);
    if (west) entrance(face, door, level, 2.08, .67);
  }

  // Split at the two existing survey returns, retaining all 25 corners
  // of the footprint. The south annex sits eight metres below the roof.
  const group = new THREE.Group();
  group.name = site.id;
  function wing(name, level, corners, low) {
    const part = surveyWing(site, name, level-baseM, corners);
    part.baseM = baseM;
    const block = buildHillsideHall(THREE, mats, getGroundY, part, wall,
      (face, span, h, i) => facade(face, span, corners[i], low));
    group.add(block);
    return { block, part, level };
  }
  const main = wing('main', 132.59, [0,1,2,3,4,5,6,7,8,9,10,11,23,24], false);
  const annex = wing('annex', 124.13, [11,12,13,14,15,16,17,18,19,20,21,22,23], true);
  function plant({ block, part, level }, east, south, edge, length, width, top, panels = false) {
    const frame = roofFrame(THREE, block, part, east, south, edge);
    const h = top-level;
    const roofBox = (w, y, d, mat, x, cy, z) =>
      box(THREE, frame, w*SCALE, y*SCALE, d*SCALE, mat, x*SCALE, cy*SCALE, z*SCALE);
    roofBox(length, h, width, panels ? mats.slate : wall, 0, h/2, 0);
    if (panels) {
      const n = Math.ceil(Math.max(width,length)/2);
      for (let i=0; i<=n; i++)
        if (width > length) roofBox(length, .048, .054, mats.metal, 0, h+.024, width*(i/n-.5));
        else roofBox(.054, .048, width, mats.metal, length*(i/n-.5), h+.024, 0);
    } else {
      roofBox(length+.15, .13, width+.15, mats.coping, 0, h-.065, 0);
    }
  }
  // 13 is the angled side of the main roof, 12 its straight section.
  plant(main, -167.45,1649.9,13, 4,4.8,135.76);
  plant(main, -166.8,1673.3,13, 9.4,4.3,137.37);
  plant(main, -176.25,1695.1,12, 5.8,6.8,135.74);
  plant(main, -161.8,1658.4,13, 15,3.6,133.8,true);
  plant(main, -168.9,1663.7,13, 21.5,2.4,133.8,true);
  plant(main, -171.1,1685.1,12, 8,1.9,133.8,true);
  for (const e of [-177.2,-174.2,-171.2])
    plant(annex, e,1712.9,6, 2.3,9.5,124.61,true);
  return group;
}
