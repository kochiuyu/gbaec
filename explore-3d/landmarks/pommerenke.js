import { SCALE, addMesh, box, buildHillsideHall, harbourSite, surveyToScene } from './survey-building.js';

export const POM = {
  ...harbourSite('pommerenke-student-centre', 'pommerenke-student-centre', [119, 364], [429, 2011]),
  baseM: 11.15, h: 20.05,
};
// Axes of the two staircases. x increases to the right looking in from
// the plaza, u towards the plaza. Keep both recesses out of the walk mask.
function pomPoint(x, u) {
  return [429 + (u + x) * Math.SQRT1_2, 2000 + (u - x) * Math.SQRT1_2];
}
export const POM_WINGS = [
  {
    id: 'pommerenke-middle', name: 'Pommerenke middle wing', buildingIds: [120],
    roofSurvey: [[444, 1986], [429, 2000], POM.roofSurvey[0], pomPoint(15.3, 32.6),
      pomPoint(15.3, 14), pomPoint(20.5, 14)],
    baseM: 11.15, h: 15.75,
  },
  {
    id: 'pommerenke-east', name: 'Pommerenke east wing', buildingIds: [121],
    roofSurvey: [pomPoint(15.3, 32.6), POM.roofSurvey[0], [447, 2028], [451, 2031],
      pomPoint(.38, 39.5), pomPoint(.38, 33.2), pomPoint(3.82, 33.2),
      pomPoint(3.82, 40.7), [471, 2021], [468, 2018]],
    baseM: 11.15, h: 7.95,
  },
  {
    id: 'pommerenke-north', name: 'Pommerenke north wing', buildingIds: [122],
    roofSurvey: [[461, 1999], [473, 1987], [458, 1972], [444, 1986], [456, 1998], [458, 1996]],
    baseM: 15.15, h: 12.15,
  },
];

// Keep the interpolated 1.25 m terrain mesh just clear of the doors.
// The forecourt meets the two angled facades at different depths.
export function cutPommerenke(e,s,level) {
  if (e<445 || e>474 || s<2014 || s>2036) return level;
  const x = (e-s+1571)*Math.SQRT1_2;
  const u = (e+s-2429)*Math.SQRT1_2;
  const offset = u-.335*x;
  const gap = Math.max(0, -7.3-x, x-15.4, 32.4-u, offset-41.5);
  return Math.min(level, 11.04+gap*1.35);
}

// The OSA photograph of the plaza shows two different frontages. The
// glazed wall and the ochre-panelled room flank a separate, covered stair.
function pommerenkeFront(THREE, face, mats, amber, glazing, span, right) {
  const sill = 3.12 * SCALE;
  const top = 7.95 * SCALE;
  const width = span - .23;
  const bays = right ? 6 : 7;
  const pane = width / bays;
  const white = mats.tileWhite;
  box(THREE, face, width, sill, .06, mats.glassDark, 0, sill/2, .035, false);
  for (let i = 0; i <= bays; i++) {
    const x = pane*(i-bays/2);
    box(THREE, face, .065, sill, .13, mats.metal, x, sill/2, .08, false);
    if (i > 0 && i < bays && !right) {
      box(THREE, face, .024, .33, .04, white, x-.07, .64, .17, false);
    }
  }
  box(THREE, face, width, top-sill, .09, glazing, 0, (sill+top)/2, .07, false);
  if (right) {
    for (let i = 0; i < bays; i++) {
      const height = i % 3 === 0 ? top-sill : .98;
      box(THREE, face, pane, height, .08, amber, pane*(i+.5-bays/2), sill+height/2, .17, false);
    }
  }
  for (let i = 1; i < bays; i++) {
    const accent = right && i !== 2 && i !== 5;
    box(THREE, face, accent ? .09 : .035, top-sill, accent ? .29 : .1,
      accent ? white : mats.metal, pane*(i-bays/2), (sill+top)/2, accent ? .25 : .12, false);
  }
  for (const sign of [-1,1]) {
    box(THREE, face, .14, top, .34, white, sign*width/2, top/2, .16);
  }
  for (let i = 1; i <= 4; i++) {
    box(THREE, face, width, .045, .27, mats.metal, 0, sill + i*(top-sill)/5, .27, false);
  }
  for (const y of [sill,top-.08]) box(THREE, face, span, .18, .45, white, 0, y, .2);
}

function pommerenkeStair(THREE, group, mats, guard) {
  const floor = 11.15, level = 15.10;
  const x = 2.1, foot = 40.5, head = 34.95;
  const width = 3.24, centre = (foot+head)/2;
  const white = mats.tileWhite;
  function block(w,h,d,material,cx,y,u) {
    return box(THREE, group, w,h,d,material,cx,y,u,false);
  }
  // The short LandsD 150007620 approach ends inside the open entrance.
  // Fit the treads to the level interval. The count is an estimate.
  const count = 23;
  const run = (foot-head)/count, rise = (level-floor)/count;
  for (let i=0; i<count; i++) {
    const top = floor + (i+1)*rise;
    const tread = block(width, .42, run+.002, mats.slate, x, top-.21, foot-(i+.5)*run);
    tread.userData.walkDeck = 'steps';
    block(width-.14,.026,.039,mats.metal,x,top+.001,foot-(i+.11)*run);
  }
  const landing = block(width,.35,1.77,mats.concrete,x,level-.175,34.065);
  landing.userData.walkDeck = 'steps';
  const canopy = block(3.46,.32,6.6,white,x,18.94,36.45);
  canopy.castShadow = true;
  for (const side of [-1,1]) {
    const cx = x + side*(width/2-.08);
    const length = Math.hypot(foot-head,level-floor);
    const inclined = (w,h,y,material) => {
      const rail = block(w,h,length,material,cx,y,centre);
      rail.rotation.x = Math.atan2(level-floor,foot-head);
    };
    inclined(.15,.5,(floor+level)/2-.1,white);
    inclined(.055,.87,(floor+level)/2+.61,guard);
    inclined(.065,.06,(floor+level)/2+1.07,mats.metal);
    for (let i=0; i<=4; i++) {
      block(.045,1.11,.045,mats.metal,cx,floor+.54+(level-floor)*i/4,foot-(foot-head)*i/4);
    }
  }
  // Recess the doors beyond the landing so their frames do not cross a tread.
  block(3.25,3.32,.09,mats.glassDark,x,level+1.66,33.26);
  for (const dx of [-1.32,0,1.32]) block(.075,3.4,.1,mats.metal,x+dx,level+1.7,33.33);
  block(3.28,.075,.1,mats.metal,x,level+2.5,33.33);
  for (const dx of [-.13,.13]) block(.04,.66,.085,white,x+dx,level+1,33.41);
}

// The Chung Chi College handbook locates the labyrinth on 4/F. The
// aerial fixes the circle and roof access, not every turn of the paving.
function pommerenkeGarden(THREE, group, mats, guard) {
  const turf = new THREE.MeshStandardMaterial({color:0x57766b});
  const path = new THREE.MeshStandardMaterial({color:0xa9b5a4});
  const top = 26.90;
  function slab(x,u,w,d,material) {
    const mesh = box(THREE,group,w,.16,d,material,x,top-.064,u,false);
    mesh.userData.walkDeck = 'bridge';
    mesh.userData.recessed = true;
    return mesh;
  }
  const terrace = slab(7.85,20.55,14.9,23.65,turf);
  terrace.name = 'pommerenke-labyrinth';
  slab(17.85,14.99,5.1,2.02,mats.concrete);
  for (let i=0; i<8; i++) {
    const radius = 1.14+i*.73;
    const gap = .68/radius;
    const start = (i%2 ? 1 : -1)*Math.PI/2 + gap/2;
    const ring = new THREE.RingGeometry(radius-.145, radius+.145, 60, 1, start, 2*Math.PI-gap);
    const strip = addMesh(group,new THREE.Mesh(ring,path),false);
    strip.position.set(8.03,top+.037,23.6);
    strip.rotation.x = -Math.PI/2;
  }
  function rail(x,u,w,d) {
    box(THREE,group,w,1.07,d,guard,x,top+.54,u,false);
    box(THREE,group,w,.06,d,mats.metal,x,top+1.10,u,false);
    const n = Math.ceil(Math.max(w,d)/2.1);
    for (let i=0; i<=n; i++) {
      box(THREE,group,.06,1.07,.06,mats.metal,x+w*(i/n-.5),top+.54,u+d*(i/n-.5),false);
    }
  }
  rail(7.8,32.38,14.82,.075);
  rail(15.21,24.18,.075,16.4);
  // The narrow crosswise roof light and its west service room.
  box(THREE,group,15.9,4.06,2.35,mats.tileWhite,12.15,28.93,6.55);
  box(THREE,group,15.55,2.7,.07,mats.glassDeep,12.15,29.1,7.77);
  for (let j=-5; j<=5; j++) box(THREE,group,.09,2.7,.12,mats.metal,12.15+j*1.36,29.1,7.83,false);
  box(THREE,group,4.1,3.99,8.4,mats.coping,2.29,28.895,9.82);
}

// The DSM distinguishes the 19.1 mPD entrance, 27.3 m coping around
// the garden, two 31 m wings and a narrow 41.3 m tower over the west wing.
export function addPommerenke(THREE, hub, mats, getGroundY) {
  const amber = new THREE.MeshStandardMaterial({color:0xc78e5e});
  const glazing = new THREE.MeshStandardMaterial({color:0x4d7170, roughness:.28});
  for (const site of [POM, ...POM_WINGS]) {
    const east = site.id === 'pommerenke-east';
    const north = site.id === 'pommerenke-north';
    const middle = site.id === 'pommerenke-middle';
    const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.tileWhite,
      (face, span, h, i) => {
        if (east && (i === 3 || i === 7)) {
          pommerenkeFront(THREE,face,mats,amber,glazing,span,i === 7);
          return;
        }
        if (east && (i === 4 || i === 6)) {
          box(THREE,face,span-.1,1.58,.06,mats.glassDeep,0,3.08,.04,false);
          return;
        }
        // Keep the passage walls plain beside the open stairs. Concentrate
        // the long screens along the exposed faces of the wings.
        if (east || (site === POM && i === 0) || (middle && i !== 0 && i !== 2 && i !== 3)
          || (north && i > 2)) return;
        const levels = middle || north ? 3 : 5;
        const pitch = h/levels;
        const bays = Math.max(2,Math.round(span/1.65));
        for (let floor=middle && i === 2 ? 2 : 0; floor<levels; floor++) {
          const y = floor*pitch;
          box(THREE,face,span-.19,pitch*.72,.09,glazing,0,y+pitch*.51,.05,false);
          box(THREE,face,span,.13,.33,mats.tileWhite,0,y+pitch*.91,.13);
          for (let j=0; j<bays; j++) {
            const x = span*((j+.5)/bays-.5);
            const solid = (j === 0 || j === bays-1 || (j%5 === 0 && bays > 6));
            box(THREE,face,solid ? span/bays-.13 : .043,pitch*.73,.14,
              solid ? amber : mats.metal,x,y+pitch*.51,.12,false);
          }
        }
        for (let j=0; j<=bays; j++) {
          box(THREE,face,.089,h,.27,mats.tileWhite,(span-.1)*(j/bays-.5),h/2,.145);
        }
      });
    hub.add(hall);
  }
  // Local metre coordinates have the same origin as pomPoint, with y in mPD.
  const detail = new THREE.Group();
  const [px,pz] = surveyToScene(429,2000);
  detail.name = 'pommerenke-terraces';
  detail.position.set(px,-12*SCALE,pz);
  detail.rotation.y = Math.PI/4;
  detail.scale.setScalar(SCALE);
  hub.add(detail);
  const guard = new THREE.MeshStandardMaterial({color:0x96c5bf, transparent:true, opacity:.43, depthWrite:false});
  pommerenkeStair(THREE,detail,mats,guard);
  pommerenkeGarden(THREE,detail,mats,guard);

  // The high section is only the last nine metres of the west return.
  box(THREE,detail,6.04,4.92,7.55,mats.tileWhite,-3.34,33.66,20.52);
  box(THREE,detail,6.04,10.1,8.98,mats.tileWhite,-3.47,36.25,28.30);
  box(THREE,detail,5.79,.13,8.74,mats.roof,-3.47,41.31,28.30,false);
  box(THREE,detail,1.39,7.54,.17,mats.glassDeep,-1.95,36.76,32.81,false);
  for (let j=0; j<3; j++) {
    box(THREE,detail,.12,1.72,7.87,glazing,-.417,32.75+j*3.19,28.3,false);
  }
  const solar = new THREE.MeshStandardMaterial({color:0x354762});
  box(THREE,detail,19.43,3.86,16.8,mats.tileWhite,30.4,29.23,9.19);
  box(THREE,detail,19.15,.15,16.53,mats.roof,30.4,31.15,9.19);
  box(THREE,detail,16.36,2.22,.16,glazing,31.6,29.08,17.66,false);
  for (let i=0; i<=8; i++) {
    box(THREE,detail,.14,3.8,.32,mats.tileWhite,23.4+i*2.05,29.2,17.75,false);
  }
  for (const [x,u,w] of [[33.42,5.21,5],[31.03,12.57,7]]) {
    for (let i=0; i<w; i++) {
      for (let j=0; j<3; j++) {
        box(THREE,detail,2.14,.14,1.56,solar,x+(i-(w-1)/2)*2.21,31.4,u+(j-1)*1.63,false);
      }
    }
  }
  box(THREE,detail,4.73,1.14,6.45,mats.coping,25.32,31.78,5.67);
}
