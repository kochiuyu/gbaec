// Smaller Chung Chi blocks alongside the teaching buildings. Each record
// supplies both the render footprint and the rings used to clear roads.
import { SCALE, box, buildHillsideHall, harbourSite } from './survey-building.js';

const FONG_YUN = { ...harbourSite('fong-yun-wah-hall', 'fong-yun-wah-hall', [182, 703]), baseM: 15.4 };
const FONG_SHU = { ...harbourSite('fong-shu-chuen-building', 'fong-shu-chuen-building', [161, 699]), baseM: 13.7 };
const PORT = { ...harbourSite('innoport', 'innoport', [118, 733]), baseM: 25 };
const CLUB = { ...harbourSite('staff-club', 'staff-club', [183, 184, 284]), baseM: 27.7 };
const YUNG = { ...harbourSite('president-chi-tung-yung-memorial-building', 'president-chi-tung-yung-memorial-building', [128, 674]), baseM: 53.7 };
const QUARTERS = [
  { ...harbourSite('staff-quarters-a', 'staff-quarters-a', [199, 679]), baseM: 46.1, doorX: -4.12, sill: -.31 },
  { ...harbourSite('chung-chi-staff-quarters-b', 'chung-chi-staff-quarters-b', [195, 680]), baseM: 44.5, doorX: -4.59, sill: -1.16 },
  { ...harbourSite('chung-chi-staff-quarters-c', 'chung-chi-staff-quarters-c', [113, 683]), baseM: 45.7, doorX: .23, sill: -.08 },
];

export const CHUNG_CHI_NEIGHBOURS = [FONG_YUN, FONG_SHU, PORT, CLUB, YUNG, ...QUARTERS];

// The approaches end just outside the walls. Keep frames shallow at
// eye height and put the projecting hoods above a pedestrian's head.
function door(THREE, face, mats, x, sill, width, trim) {
  box(THREE, face, width, 1.82, .06, mats.glassDark, x, sill+.91, .035);
  for (const side of [-1, 0, 1]) {
    box(THREE, face, .075, 1.84, .08, mats.tileWhite, x+side*width/2, sill+.92, .08);
  }
  box(THREE, face, width+.52, .13, .94, trim, x, sill+1.94, .43);
}

function buildFongHalls(THREE, mats, getGroundY) {
  // CUHK building photos 60 and 61. A horizontal rose fascia over
  // clerestories at the hall, deep vertical sunshades at the classroom wing.
  const rose = new THREE.MeshStandardMaterial({ color: 0xc38883 });
  const hall = buildHillsideHall(THREE, mats, getGroundY, FONG_YUN, mats.tileWhite, (face, span, h, i) => {
    box(THREE, face, span, .69, .25, rose, 0, h-.34, .11);
    const count = Math.ceil(span / 1.7);
    const step = (span-.17)/count;
    for (let j = 0; j < count; j++) {
      const x = (j-(count-1)/2)*step;
      if (i === 0 && Math.abs(x+.38) < 1.25) continue;
      box(THREE, face, step-.12, .54, .06, mats.glassDark, x, h-1.12, .04, false);
      box(THREE, face, step, .08, .18, mats.cream, x, h-1.44, .08);
    }
    if (i === 0) door(THREE, face, mats, -.38, -.04, 1.87, rose);
  });
  const block = buildHillsideHall(THREE, mats, getGroundY, FONG_SHU, mats.tileWhite, (face, span, h, i) => {
    if (span < 4.5) return;
    const count = Math.max(1, Math.round(span / 2.18));
    const step = (span-.32)/count;
    const pitch = (h-.94)/3;
    for (let j = 0; j < count; j++) {
      const x = (j-(count-1)/2)*step;
      if (i === 4 && Math.abs(x+5.39) < 1.5) continue;
      for (const side of [-1,1]) {
        box(THREE, face, .13, h-1.05, .39, rose, x+side*.59, (h+.67)/2, .18);
      }
      for (let f = 0; f < 3; f++) {
        const y = .91 + (f+.5)*pitch;
        box(THREE, face, 1.02, .97, .08, mats.glassDark, x, y, .05, false);
        box(THREE, face, 1.22, .12, .38, rose, x, y+.55, .18);
        box(THREE, face, .44, .33, .26, mats.metal, x+.26, y-.41, .13, false);
      }
    }
    box(THREE, face, span, .14, .18, mats.concrete, 0, .83, .1);
    if (i === 4) door(THREE, face, mats, -5.39, -.19, 1.88, rose);
  });
  return [hall, block];
}

function buildStaffClub(THREE, mats, getGroundY) {
  return buildHillsideHall(THREE, mats, getGroundY, CLUB, mats.cream, (face, span, h, i) => {
    if (span < 3.5) return;
    const entry = i === 8;
    const count = Math.round(span/1.61);
    const step = (span-.23)/count;
    for (let j = 0; j < count; j++) {
      const x = (j-(count-1)/2)*step;
      for (let f = 0; f < 2; f++) {
        if (!f && entry && Math.abs(x+1.13) < 1.65) continue;
        box(THREE, face, step-.16, 1.8, .09, mats.glassDeep, x, h*(f+.54)/2, .055, false);
      }
    }
    box(THREE, face, span, .22, .25, mats.tileWhite, 0, h/2, .12);
    if (!entry) return;
    const x = -1.13;
    door(THREE, face, mats, x, .56, 2.5, mats.concrete);
    // The entrance photograph shows translucent panels and a steel
    // pergola on the west terrace.
    for (const side of [-1,1]) {
      box(THREE, face, .16, 3.12, .16, mats.metal, x+side*2.5, 1.55, 1.52);
    }
    box(THREE, face, 5.53, .09, 1.74, mats.glassDeep, x, 3.21, .87, false);
    for (let j = -2; j <= 2; j++) {
      box(THREE, face, .12, .16, 1.86, mats.metal, x+j*1.25, 3.26, .91);
    }
    box(THREE, face, 5.66, .18, .16, mats.metal, x, 3.17, 1.55);
  });
}

function buildQuarters(THREE, mats, getGroundY, site) {
  const wall = new THREE.MeshStandardMaterial({ color: 0xe7d7b8 });
  return buildHillsideHall(THREE, mats, getGroundY, site, wall, (face, span, h, i) => {
    if (span < 3.4) return;
    const long = span > 7;
    const count = Math.max(1, Math.floor(span/2.45));
    const step = (span-.32)/count;
    const pitch = h/site.floors;
    box(THREE, face, span, .24, .27, mats.stone, 0, h-.08, .1);
    for (let f = 0; f < site.floors; f++) {
      const y = pitch * (f+.56);
      if (f > 0) box(THREE, face, span, .086, .13, mats.cream, 0, pitch*f, .07);
      for (let j = 0; j < count; j++) {
        const x = step*(j-(count-1)/2);
        if (i === 6 && !f && Math.abs(x-site.doorX) < 1.63) continue;
        const w = long ? 1.39 : .69;
        box(THREE, face, w, .95, .06, mats.glassDark, x, y, .04, false);
        box(THREE, face, w+.13, .09, .23, mats.cream, x, y+.49, .1);
        box(THREE, face, .06, .96, .07, mats.cream, x, y, .09, false);
        if (long) box(THREE, face, .42, .3, .28, mats.metal, x+.48, y-.38, .15, false);
      }
    }
    if (i !== 6) return;
    door(THREE, face, mats, site.doorX, site.sill-.04, 1.6, mats.cream);
    if (site.floors === 2) {
      const x = 2.22;
      box(THREE, face, 3.66, .17, 1.24, mats.cream, x, pitch, .6);
      box(THREE, face, 3.66, .56, .09, mats.cream, x, pitch+.31, 1.17);
      for (const side of [-1,1]) box(THREE, face, .09, .56, 1.18, mats.cream, x+side*1.78, pitch+.31, .59);
    }
  });
}

function buildInnoPort(THREE, mats, getGroundY) {
  // Five levels per innoport.cuhk.edu.hk/space/. The former hostel
  // windows and pale yellow infill remain behind the white gallery frame.
  // Use the west entrance grade, below the uphill corner of the campus DEM.
  const buff = new THREE.MeshStandardMaterial({ color: 0xe8d6ac });
  const lime = new THREE.MeshStandardMaterial({ color: 0x99b868 });
  return buildHillsideHall(THREE, mats, getGroundY, PORT, buff, (face, span, h, i) => {
    const pitch = h/5;
    const entry = i === 2;
    if (i === 7 || i === 1) {
      box(THREE, face, span*.52, h, .09, mats.stoneRubble, -span*.23, h/2, .04);
      for (let f = 0; f < 5; f++) {
        box(THREE, face, 1.44, .91, .08, mats.glassDark, span*.22, (f+.58)*pitch, .05, false);
      }
      return;
    }
    const count = Math.max(2, Math.round(span/2.15));
    const step = (span-.23)/count;
    for (let j = 0; j <= count; j++) {
      const x = step*(j-count/2);
      const y0 = entry ? pitch : 0;
      box(THREE, face, .15, h-y0, .27, mats.tileWhite, x, (h+y0)/2, .13);
    }
    for (let f = 0; f < 5; f++) {
      const y = f*pitch;
      box(THREE, face, span, .16, .32, mats.tileWhite, 0, y+pitch-.1, .15);
      for (let j = 0; j < count; j++) {
        const x = step*(j-(count-1)/2);
        if (!f && entry && Math.abs(x-.87) < 1.7) continue;
        const gallery = f && span > 6 && j === 1;
        box(THREE, face, step-.31, gallery ? 1.62 : 1.04, .08, mats.glassDeep, x, y+pitch*.56, .05, false);
        box(THREE, face, .064, 1.08, .08, mats.tileWhite, x, y+pitch*.56, .12, false);
        if (gallery) {
          box(THREE, face, step, .17, .72, lime, x, y, .36);
          box(THREE, face, step, .44, .09, mats.mullion, x, y+.33, .68);
          box(THREE, face, step, .065, .1, mats.metal, x, y+.63, .68);
        } else if (f) {
          box(THREE, face, .5, .32, .29, mats.metal, x+.38, y+pitch*.36, .14, false);
        }
      }
    }
    if (entry) door(THREE, face, mats, .87, -.12, 2.55, mats.maroon);
  });
}

function buildMemorial(THREE, mats, getGroundY) {
  // The 19.5 m survey height includes the apex of the metal pyramid.
  // Estimate the eaves from photo 147, preserving the four survey corners.
  const rise = 3.45;
  const site = { ...YUNG, h: YUNG.h - rise/SCALE };
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.concrete, (face, span, h, i) => {
    box(THREE, face, span-.32, 2.23, .19, mats.glassDark, 0, h-1.45, .08);
    box(THREE, face, span, .24, .46, mats.tileWhite, 0, h-2.69, .21);
    for (let j = -3; j <= 3; j++) {
      box(THREE, face, .082, 2.3, .11, mats.slate, j*span/8, h-1.45, .2, false);
    }
    for (const side of [-1, 1]) {
      box(THREE, face, .48, h, .44, mats.cream, side*(span/2-.32), h/2, .22);
      box(THREE, face, 2.96, 1.29, .08, mats.glassDeep, side*2.13, 3.18, .04, false);
    }
    if (i === 1) door(THREE, face, mats, -2.23, -.55, 2.2, mats.cream);
  });

  const corners = hall.userData.local;
  const peak = new THREE.Vector3(0, site.h*SCALE+rise, 0);
  const edge = corners.map(([x,z]) => new THREE.Vector3(x*1.06, site.h*SCALE+.1, z*1.06));
  const panels = [];
  const teal = new THREE.MeshStandardMaterial({ color: 0x418685, metalness: .26, roughness: .51, side: THREE.DoubleSide });
  for (const [i,a] of edge.entries()) {
    const b = edge[(i+1)%edge.length];
    panels.push(...a.toArray(), ...b.toArray(), ...peak.toArray());
    const seam = box(THREE, hall, .13, .13, a.distanceTo(peak), mats.metal, 0, 0, 0);
    seam.position.lerpVectors(a, peak, .5);
    seam.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), peak.clone().sub(a).normalize());
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(panels, 3));
  geo.computeVertexNormals();
  const roof = new THREE.Mesh(geo, teal);
  roof.castShadow = roof.receiveShadow = true;
  hall.add(roof);
  return hall;
}

export function addChungChiNeighbours(THREE, group, mats, getGroundY) {
  group.add(...buildFongHalls(THREE, mats, getGroundY));
  group.add(buildStaffClub(THREE, mats, getGroundY));
  group.add(buildInnoPort(THREE, mats, getGroundY));
  group.add(buildMemorial(THREE, mats, getGroundY));
  for (const site of QUARTERS) group.add(buildQuarters(THREE, mats, getGroundY, site));
}
