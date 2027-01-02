// Smaller Chung Chi blocks alongside the teaching buildings. Each record
// supplies both the render footprint and the rings used to clear roads.
import { SCALE, box, surveyToScene, roofFrame, buildHillsideHall, harbourSite, extrudeLocalRing } from './survey-building.js';
import { stationDrop } from './station-datum.js';

// CEDD 7NE22A. The low rose fascia fronts the 13.7 mPD roof. The
// white block behind it rises to 15 mPD at the north end of the hall.
const FONG_YUN = { ...harbourSite('fong-yun-wah-hall', 'fong-yun-wah-hall', [182, 703]), baseM: 10.1, h: 3.6 };
const FONG_SHU = { ...harbourSite('fong-shu-chuen-building', 'fong-shu-chuen-building', [161, 699]), baseM: 9.2 };
const PORT = { ...harbourSite('innoport', 'innoport', [118, 733]), baseM: 5.5 };
const PORT_WEST = 9.3;
const CLUB = { ...harbourSite('staff-club', 'staff-club', [183, 184, 284]), baseM: 27.7 };
const YUNG = { ...harbourSite('president-chi-tung-yung-memorial-building', 'president-chi-tung-yung-memorial-building', [128, 674]), baseM: 53.7 };
const QUARTERS = [
  { ...harbourSite('staff-quarters-a', 'staff-quarters-a', [199, 679]), baseM: 46.1, doorX: -4.12, sill: -.31 },
  { ...harbourSite('chung-chi-staff-quarters-b', 'chung-chi-staff-quarters-b', [195, 680]), baseM: 44.5, doorX: -4.59, sill: -1.16 },
  { ...harbourSite('chung-chi-staff-quarters-c', 'chung-chi-staff-quarters-c', [113, 683]), baseM: 45.7, doorX: .23, sill: -.08 },
];

export const CHUNG_CHI_NEIGHBOURS = [FONG_YUN, FONG_SHU, PORT, CLUB, YUNG, ...QUARTERS];

// The two lake entrances sit back under their surveyed roofs. The
// original face index and local x axis are unchanged above the recess.
// Width, recess, foot projection and levels are survey metres. x is
// the existing trim offset in scene units along a clockwise face.
export function insetStair(site, { edge, x, width, recess, ceiling }) {
  const ring = site.roofSurvey.slice();
  const [a,b] = ring[edge], [u,v] = ring[(edge+1)%ring.length];
  const length = Math.hypot(u-a,v-b);
  const dx = (u-a)/length, dz = (v-b)/length;
  const point = (side,back) => {
    const along = length/2 + x/SCALE + side*width/2;
    return [a+along*dx+back*dz, b+along*dz-back*dx];
  };
  ring.splice(edge+1,0,point(-1,0),point(-1,recess),point(1,recess),point(1,0));
  return { ...site, footingSurvey: ring, setback: { bottom: 0, top: ceiling*SCALE, ring } };
}

export function entranceFlight(THREE, face, site, entry, material) {
  const { x, width, recess, foot, low, high, risers } = entry;
  const run = .28 * SCALE;
  const rise = (high-low)*SCALE/risers;
  const top = (high-site.baseM)*SCALE;
  const edge = foot*SCALE;
  const landing = edge-risers*run;
  function deck(y,z,depth) {
    const block = box(THREE,face,width*SCALE,y+1,depth,material,x,(y-1)/2,z,false);
    block.userData.walkDeck = 'steps';
    block.userData.recessed = true;
  }
  for (let i=0; i<risers; i++) deck(top-(risers-i-1)*rise,edge-(i+.5)*run,run);
  deck(top,(landing-recess*SCALE)/2,landing+recess*SCALE);
  const portal = new THREE.Group();
  portal.position.set(x,top,-recess*SCALE);
  face.add(portal);
  return portal;
}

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
    box(THREE, face, span, .46, .25, rose, 0, h-.22, .11);
    const count = Math.ceil(span / 1.7);
    const step = (span-.17)/count;
    for (let j = 0; j < count; j++) {
      const x = (j-(count-1)/2)*step;
      if (i === 0 && Math.abs(x+.38) < 1.25) continue;
      box(THREE, face, step-.12, .37, .06, mats.glassDark, x, h-.71, .04, false);
      box(THREE, face, step, .08, .18, mats.cream, x, h-.93, .08);
    }
    if (i === 0) {
      box(THREE, face, 1.35, 1.48, .07, mats.glassDark, -.38, .74, .04);
      box(THREE, face, .042, 1.48, .04, mats.tileWhite, -.38, .74, .09);
    }
  });
  const ring = hall.userData.local;
  const back = ring[4].map((v,i) => (v+ring[5][i])/2);
  const raised = extrudeLocalRing(THREE,[...ring.slice(1,5),back],1.3*SCALE,mats.tileWhite);
  raised.position.y = FONG_YUN.h*SCALE;
  hall.add(raised);
  // The lower flight and two wall rails are visible in CUHK photo 61.
  // The upper landing is screened by the opposite balustrade. The
  // landing height and grip dimensions are estimates.
  const entry = { edge: 4, x: -5.39, width: 2.5, recess: 2.7, ceiling: 3.8,
    foot: .35, low: 9.33, high: 10.29, risers: 6 };
  const site = insetStair(FONG_SHU,entry);
  const block = buildHillsideHall(THREE, mats, getGroundY, site, mats.tileWhite, (face, span, h, i) => {
    if (span < 4.5) return;
    const count = Math.max(1, Math.round(span / 2.18));
    const step = (span-.32)/count;
    const pitch = (h-.94)/3;
    for (let j = 0; j < count; j++) {
      const x = (j-(count-1)/2)*step;
      if (i === entry.edge && Math.abs(x-entry.x) < 1.5) continue;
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
    if (i !== entry.edge) {
      box(THREE, face, span, .14, .18, mats.concrete, 0, .83, .1);
      return;
    }
    const portal = entranceFlight(THREE,face,site,entry,mats.stone);
    box(THREE, portal, 1.22, 1.36, .06, mats.glassDark, 0, .68, .035);
    box(THREE, portal, .042, 1.36, .04, mats.tileWhite, 0, .68, .08);
    box(THREE, face, 2.1, .27, 1.06, rose, entry.x, entry.ceiling*SCALE+.13, .49);
    const run = (entry.risers-1)*.28, rise = (entry.high-entry.low)*(entry.risers-1)/entry.risers;
    const grip = entry.high-site.baseM+.90;
    for (const side of [-1,1]) {
      const x = entry.x + side*(entry.width/2-.09)*SCALE;
      const rail = box(THREE,face,.025,.025,Math.hypot(run,rise)*SCALE,mats.metal,x,
        (grip-rise/2)*SCALE,(entry.foot-run/2)*SCALE);
      rail.rotation.x = Math.atan2(rise,run);
      for (const t of [0,.7]) box(THREE,face,.062,.021,.021,mats.metal,x+side*.026,
        (grip-rise*t)*SCALE,(entry.foot-run+run*t)*SCALE);
    }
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

// CUHK campus photos 62–64. A and B have projecting balconies with
// open steel rails. C has a deeper stack of galleries on the downhill
// elevation, while its approach reaches the opposite stair bay.
function buildQuarters(THREE, mats, getGroundY, site) {
  const wall = new THREE.MeshStandardMaterial({ color: 0xefe4ca });
  const steel = new THREE.MeshStandardMaterial({ color: 0x344045 });
  const tall = site.floors === 3;
  return buildHillsideHall(THREE, mats, getGroundY, site, wall, (face, span, h, i) => {
    const front = i === site.front;
    const entry = i === 6;
    const pitch = h/site.floors;
    const panel = (w, height, d, mat, x, y, z, cast = false) =>
      box(THREE, face, w, height, d, mat, x, y, z, cast);
    const bay = tall ? 4.4 : 2.22;
    const width = tall ? 5.74 : 3.7;
    const depth = tall ? 1.47 : 1.18;
    panel(span, .16, .26, mats.stone, 0, h-.04, .085);
    panel(span, .075, .28, mats.cream, 0, h-.15, .1);
    if (span < 3.4) return;

    function windowBay(x, y, w, height, panes) {
      panel(w, height, .06, mats.glassDark, x, y, .04);
      panel(w+.12, .075, .19, mats.tileWhite, x, y-height/2, .08);
      panel(w, .04, .06, mats.metal, x, y+height*.23, .085);
      for (let j = 1; j < panes; j++) {
        panel(.045, height, .055, mats.cream, x + w*(j/panes-.5), y, .09);
      }
    }

    if (front) {
      panel(width+.38, .14, depth+.15, mats.cream, bay, h-.1, depth/2, true);
      for (let f = 0; f < site.floors; f++) {
        const y = f*pitch;
        windowBay(bay, y+pitch*.5, width-.32, pitch*.76, tall ? 7 : 5);
        if (!f) continue;
        panel(width, .16, depth, mats.cream, bay, y, depth/2, true);
        if (!tall) {
          for (let j = -2; j <= 2; j++) panel(.045, .59, .045, steel, bay+j*width/4, y+.36, depth);
          for (const dy of [.26,.45,.65]) {
            panel(width, .04, .04, steel, bay, y+dy, depth);
            for (const side of [-1,1]) panel(.04, .04, depth, steel, bay+side*width/2, y+dy, depth/2);
          }
        } else {
          panel(width, .49, .12, wall, bay, y+.31, depth-.06);
          panel(width, .055, .16, mats.stone, bay, y+.58, depth-.06);
        }
      }
      if (tall) {
        // Continue the recessed plinth and gallery returns to the same
        // hillside footing as the main wall, including the low corner.
        const hall = face.parent;
        const drop = Math.max(.85, hall.position.y - hall.userData.ground.minY + .7);
        panel(width, drop, depth-.1, mats.stone, bay, -drop/2, depth/2);
        panel(width, .14, depth, wall, bay, .07, depth/2);
        for (const side of [-1,1]) {
          panel(.16, h+drop, depth, wall, bay+side*width/2, (h-drop)/2, depth/2, true);
        }
      }
    }

    // The short gables have narrow lights. Keep the low approach and
    // the openings below the balcony free of projecting air conditioners.
    const count = Math.max(1, Math.floor(span/2.45));
    const step = (span-.32)/count;
    for (let f = 0; f < site.floors; f++) {
      const y = pitch*(f+.55);
      if (f) panel(span, .07, .11, mats.cream, 0, pitch*f, .06);
      for (let j = 0; j < count; j++) {
        const x = step*(j-(count-1)/2);
        if (front && Math.abs(x-bay) < width/2+.87) continue;
        if (entry && !f && Math.abs(x-site.doorX) < 1.63) continue;
        const wide = span > 7 && !tall;
        const w = wide ? 1.52 : .94;
        const mid = y + (entry && !f ? site.sill : 0);
        windowBay(x, mid, w, wide ? 1.26 : 1.03, wide ? 3 : 2);
        if (span > 7 && (j+f)%2 === 0) {
          panel(.46, .3, .29, mats.metal, x+.24, mid-.56, .14);
          panel(.34, .19, .035, mats.slate, x+.24, mid-.56, .29);
        }
      }
    }
    if (front || entry) {
      for (const side of [-1,1]) panel(.07, h-.16, .09, mats.cream, side*(span/2-.17), h/2, .09);
    }
    if (entry) door(THREE, face, mats, site.doorX, site.sill-.04, 1.6, mats.cream);
  });
}

// CUHK photo 77 and the InnoPort booklet cover show six window rows
// above the street reception. Only five levels are advertised for hire.
// The six residential bays flank a blind central panel. Use one grid
// along the nearly straight station elevation across survey edges 8,9,0.
function innoPortFront(THREE, hall, mats, panels, pitch) {
  const front = new THREE.Group();
  const [a,b] = [hall.userData.local[8], hall.userData.local[1]];
  const width = Math.hypot(b[0]-a[0], b[1]-a[1])/SCALE;
  front.position.set((a[0]+b[0])/2, 0, (a[1]+b[1])/2);
  front.rotation.y = Math.atan2(a[1]-b[1], b[0]-a[0]);
  front.scale.setScalar(SCALE);
  hall.add(front);
  const panel = (...args) => box(THREE, front, ...args);
  const bay = (width-2.0)/7;
  const h = PORT.h;
  const sill = PORT_WEST-PORT.baseM;
  for (let i=-3; i<=3; i++) {
    const x=i*bay, balcony=Math.abs(i)===1;
    panel(.23,h,.32,mats.tileWhite,x-bay/2,h/2,.09);
    if (i===3) panel(.23,h,.32,mats.tileWhite,x+bay/2,h/2,.09);
    const entry = i===-1;
    const w = entry ? 3.0 : 2.48;
    panel(w,entry ? 2.73 : 1.94,.19,mats.glassDark,x,entry ? 1.4 : 1.72,.04,false);
    panel(.08,entry ? 2.68 : 1.9,.07,mats.mullion,x,entry ? 1.4 : 1.72,.17,false);
    panel(w,.09,.16,mats.mullion,x,2.32,.17,false);
    if (balcony || i===0) panel(bay-.23,sill,.09,mats.stoneRubble,x,sill/2,.01);
    for (let j=0; j<6; j++) {
      const y=sill+j*pitch;
      const w=balcony ? bay-.58 : 2.68;
      panel(bay-.23,pitch-.29,.16,panels,x,y+pitch/2,.01,false);
      if (i===0) {
        panel(1.06,2.05,.13,mats.glassDeep,x+1.39,y+1.21,.16,false);
        panel(bay-1.29,pitch-.88,.25,mats.warm,x-.48,y+pitch*.59,.18);
        continue;
      }
      panel(w,balcony ? 2.3 : 1.45,.14,mats.glassDeep,x,y+(balcony?1.28:1.65),.17,false);
      panel(.08,balcony ? 2.3 : 1.45,.06,mats.tileWhite,x,y+(balcony?1.28:1.65),.27,false);
      panel(w,.07,.06,mats.tileWhite,x,y+2.02,.27,false);
      const unit=x+(balcony ? -1.43 : 1.63);
      panel(.74,.5,.56,mats.tileWhite,unit,y+2.04,.48);
      panel(.56,.33,.05,mats.slate,unit,y+2.04,.78,false);
      if (!balcony) continue;
      // Projecting galleries have a pale soffit and glazed returns.
      panel(w+.18,.18,1.68,mats.tileWhite,x,y,.82);
      panel(w,.89,.055,mats.glassLite,x,y+.55,1.6,false);
      panel(w+.1,.064,.072,mats.slate,x,y+1.05,1.6,false);
      for (const dir of [-1,1]) {
        const end=x+dir*w/2;
        panel(.055,.89,1.39,mats.glassLite,end,y+.55,.89,false);
        panel(.064,.064,1.42,mats.slate,end,y+1.05,.89,false);
        panel(.065,1,.065,mats.slate,end,y+.57,1.6,false);
      }
    }
  }
  for (let i=0; i<=6; i++) {
    panel(width,.25,.44,mats.tileWhite,0,sill+i*pitch-.11,.16);
  }

  // Keep the pedestrian approach to reception open between the planters.
  const shrub = new THREE.DodecahedronGeometry(1);
  for (const x of [-11.1, .4, 10.2]) {
    panel(4.84,.63,1.02,mats.slate,x,.13,1.02);
    for (let i=-3;i<=3;i++) {
      const plant = new THREE.Mesh(shrub,i%2 ? mats.leaf : mats.leafDark);
      plant.scale.set(.56,.34,.47);
      plant.position.set(x+i*.64,.58,1.02);
      front.add(plant);
    }
    if (x===.4) continue;
    panel(.13,3.8,.13,mats.bark,x,2.28,1.1);
    for (const dir of [-1,1]) {
      const crown = new THREE.Mesh(shrub,dir===1 ? mats.leaf : mats.leafDark);
      crown.position.set(x+dir*.46,4.05+dir*.55,1.18);
      crown.scale.set(1.11,1.54,.93);
      crown.castShadow=true;
      front.add(crown);
    }
  }

  panel(3.3,.55,.42,mats.slate,-bay,3.04,.21);
  panel(1.48,1.28,.38,mats.maroon,4.62,.46,1.13);
  panel(.07,2.61,.07,mats.slate,4.62,1.29,1.04);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(1.23,.38,8),mats.maroon);
  shade.position.set(4.62,2.44,1.21);
  shade.castShadow=true;
  front.add(shade);
  if (typeof document==='undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width=384;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle='#782139';
  ctx.fillRect(0,0,384,256);
  ctx.textAlign='center';
  ctx.fillStyle='#fff8f1';
  ctx.font='bold 72px sans-serif';
  ctx.fillText('INNOPORT',192,110,355);
  ctx.font='bold 57px serif';
  ctx.fillText('CUHK',192,198);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.48,.99),new THREE.MeshStandardMaterial({map}));
  sign.position.set(4.62,.59,1.33);
  front.add(sign);
}

function buildInnoPort(THREE, mats, getGroundY) {
  // LandsD 3D-BIT 7NE22C B39633304230106010, 5.50 to 26.70 mPD.
  // Like the lower-campus group, keep the level slabs in survey heights.
  const panels = new THREE.MeshStandardMaterial({color:0xb9a9a6});
  const sill = PORT_WEST-PORT.baseM, pitch=(PORT.h-sill)/6;
  const hall=buildHillsideHall(THREE, mats, (x,z)=>getGroundY(x,z)-stationDrop(x,z), PORT, mats.warm, (face, span, h, i) => {
    if (i===0 || i===8 || i===9) return;
    const end=i===1 || i===7;
    if (end) {
      const sign=i===7 ? 1 : -1;
      box(THREE,face,span*.36,h,.09,mats.stoneRubble,sign*span*.26,h/2,.045);
    }
    const bays=end || i===4 ? 1 : 4;
    const w=span/bays;
    for (let f=0;f<6;f++) {
      const y=(sill+f*pitch)*SCALE;
      if (!end) box(THREE,face,span,.13,.18,mats.tileWhite,0,y-.05,.08);
      for (let j=0;j<bays;j++) {
        const x=end ? (i===7 ? -.21 : .21)*span : (j-(bays-1)/2)*w;
        if (i===2 && f===0 && Math.abs(x-.87)<1.62) continue;
        const width=end ? 1.24 : w-.42;
        box(THREE,face,width,.91,.07,mats.glassDeep,x,y+.88,.04,false);
        box(THREE,face,.04,.91,.06,mats.tileWhite,x,y+.88,.09,false);
        box(THREE,face,width,.32,.09,panels,x,y+.26,.05,false);
      }
    }
    if (i===2) door(THREE,face,mats,.87,sill*SCALE,1.96,mats.maroon);
  });
  hall.userData.surveyed=true;
  innoPortFront(THREE,hall,mats,panels,pitch);
  // The 7NE22C surface model shows a single transverse stair core.
  const core=roofFrame(THREE,hall,PORT,520.9,2446.6,7);
  core.scale.setScalar(SCALE);
  box(THREE,core,7.6,4.3,3.4,mats.cream,0,2.15,0);
  box(THREE,core,7.86,.2,3.66,mats.roof,0,4.4,0);
  return hall;
}

// The walk index is populated before placeStationLayers lowers these
// treads, so store them in the same local datum as the approach.
function innoPortApproaches(THREE, group, mats) {
  function slab(parent,e,s,h,angle,w,d,depth,kind) {
    const [x,z]=surveyToScene(e,s);
    const top=(h-12)*SCALE+stationDrop(x,z);
    const piece=box(THREE,parent,w*SCALE,depth*SCALE,d*SCALE,mats.step,x,top-depth*SCALE/2,z);
    piece.rotation.y=angle;
    piece.userData.walkDeck=kind;
  }

  // The public map pin stops 60 cm short of the uphill door.
  const [a,b]=PORT.roofSurvey.slice(2,4);
  const west=Math.atan2(a[1]-b[1],b[0]-a[0]);
  slab(group,514.19,2440.97,PORT_WEST,west,3.94,.78,.6,'path');

  // Follow the east facade from the south stair to the reception and
  // bridge the planting strip to the gap between the parked vehicles.
  const [east,south]=PORT.roofSurvey[8], [northEast,northSouth]=PORT.roofSurvey[1];
  const angle=Math.atan2(south-northSouth,northEast-east);
  const c=Math.cos(angle), t=Math.sin(angle);
  function pave(l,r,inner,outer) {
    const x=(l+r)/2, z=(inner+outer)/2;
    slab(group,east+x*c+z*t,south-x*t+z*c,PORT.baseM,angle,r-l,outer-inner,.52,'path');
  }
  const end=Math.hypot(south-northSouth,northEast-east);
  // Short panels keep the transitions through the station datum level.
  for (let i=0;i<16;i++) pave(end*i/16,end*(i+1)/16,-.09,3.38);
  pave(-2.12,0,0,3.38);
  pave(12.4,14.46,3.38,6.26);


  // Photo 77 shows the stair tight to the south gable. Split the 3.8 m
  // difference into two estimated flights. The gable hides the upper run.
  const stairs=new THREE.Group();
  stairs.name='innoport-south-steps';
  group.add(stairs);
  const [[e,s],[u,v]]=PORT.roofSurvey.slice(7,9);
  const length=Math.hypot(u-e,v-s);
  const dx=(e-u)/length, dz=(s-v)/length;
  const landing=(length-6.6)/3;
  const rise=(PORT_WEST-PORT.baseM)/22;
  function deck(start,w,h) {
    const d=start+w/2;
    slab(stairs,u+dx*d+dz*1.11,v+dz*d-dx*1.11,h,Math.atan2(dz,-dx),
      w,1.7,h-PORT.baseM+.52,'steps');
  }
  for (let f=0;f<=2;f++) {
    const start=f*(landing+3.3);
    const base=PORT.baseM+f*11*rise;
    deck(start,landing,base);
    if (f<2) for (let i=0;i<11;i++) deck(start+landing+i*.3,.3,base+(i+1)*rise);
  }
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
  innoPortApproaches(THREE, group, mats);
  group.add(buildMemorial(THREE, mats, getGroundY));
  for (const site of QUARTERS) group.add(buildQuarters(THREE, mats, getGroundY, site));
}
