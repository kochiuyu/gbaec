// The two research buildings between the railway and Chak Cheung Street.
// Preserve the outer survey for clearance even where the roof steps down.
import {
  SCALE, box, harbourSite, surveyWing, buildHillsideHall, roofFrame,
  extrudeLocalRing, seatSurveyMass, addSurveySkirt,
} from './survey-building.js';

const RESEARCH = harbourSite('shanghai-fraternity-association-research-services-centre',
  'shanghai-fraternity-association-research-services-centre', [160, 341]);
const STATION = harbourSite('physical-geography-experimental-station',
  'physical-geography-experimental-station', [91]);
export const LAB_SITES = [RESEARCH, STATION];

// The large aggregate footprint in survey 244184 has a narrow return
// alongside the tracks. Its lower roofs and the southeast frame are
// estimated from the Lands aerial and the CUHK building 130 photograph.
function researchCentre(THREE, mats, getGroundY) {
  const root = new THREE.Group();
  root.name = RESEARCH.id;
  const main = surveyWing(RESEARCH, 'laboratory', RESEARCH.h,
    [2,3,4,5,6,7,8,9,10,11,12,13,17,18,19,20,21,22]);
  const frame = surveyWing(RESEARCH, 'south-frame', 3.5, [13,14,15,16,17]);
  const service = surveyWing(RESEARCH, 'service', 5.4, [22,23,24,25,26,27,28,29,30,31,32,33,0,1,2]);
  const white = mats.whiteSoft;
  const wall = mats.concreteLite;
  const screen = new THREE.MeshStandardMaterial({ color: 0xaeb8ab });

  const tower = buildHillsideHall(THREE, mats, getGroundY, { ...main, baseM: 14.6 }, wall, (face, span, h, i) => {
    const edge = main.corners[i];
    const front = edge === 11;
    const pitch = h/6;
    const bays = Math.max(1, Math.round(span/2.63));
    const step = (span-.27)/bays;
    for (let j = 0; j <= bays; j++) {
      const x = (j-bays/2)*step;
      const start = front && Math.abs(x+2.35) < 1.25 ? pitch : 0;
      box(THREE, face, .22, h-start, .36, white, x, (h+start)/2, .17);
    }
    for (let f = 0; f < 6; f++) {
      const y = f*pitch;
      box(THREE, face, span, .16, .37, white, 0, y+pitch-.08, .17);
      for (let j = 0; j < bays; j++) {
        const x = step*(j-(bays-1)/2);
        if (front && !f && Math.abs(x+2.35) < 1.5) continue;
        const width = Math.min(1.42, step-.35);
        box(THREE, face, width, .99, .1, mats.glassDeep, x, y+pitch*.56, .07, false);
        box(THREE, face, .074, 1, .08, white, x, y+pitch*.56, .14, false);
      }
    }
    if (!front) return;
    box(THREE, face, 2.26, 1.84, .09, mats.glassDark, -2.35, .92, .055);
    box(THREE, face, 3.05, .16, .89, white, -2.35, 1.94, .43);
    // Open concrete stair frame at the corner, clear of the entrance.
    for (const x of [-6.33,-4.91]) {
      box(THREE, face, .18, h+.76, .19, white, x, (h+.76)/2, 1.04);
      for (let f = 1; f <= 6; f++) box(THREE, face, .18, .16, 1.09, white, x, f*pitch, .53);
    }
    for (let f = 1; f <= 6; f++) box(THREE, face, 1.62, .17, .2, white, -5.62, f*pitch, 1.04);
    box(THREE, face, 1.62, .15, .2, white, -5.62, h+.73, 1.04);
  });
  // The two low roofs adjoin the tower only at its base. Dress the
  // exposed storeys above those seams without placing windows inside.
  for (const edge of [13, 22]) {
    const index = main.corners.indexOf(edge);
    const [x, z] = main.roofSurvey[index];
    const [u, v] = main.roofSurvey[(index + 1) % main.corners.length];
    const face = roofFrame(THREE, tower, main, (x+u)/2, (z+v)/2, index);
    const span = Math.hypot(u-x, v-z)*SCALE;
    const count = Math.round(span/2.8);
    const pitch = main.h*SCALE/6;
    for (let j = 0; j < count; j++) {
      const offset = span*((j+.5)/count-.5);
      for (let level = 2; level < 6; level++) {
        const y = (level-5.5)*pitch;
        box(THREE, face, 1.48, 1.06, .08, white, offset, y, .045);
        box(THREE, face, 1.29, .89, .09, mats.archGlass, offset, y, .1, false);
        box(THREE, face, .07, .96, .12, white, offset, y, .15, false);
      }
    }
    box(THREE, face, span, .22, .14, mats.coping, 0, .1, -.07, false);
  }
  const plant = roofFrame(THREE, tower, main, 816, 2131, main.corners.indexOf(11));
  for (const offset of [-2.2,0,2.2]) {
    box(THREE, plant, 1.87, .73, 1.42, mats.stonePale, offset, .37, 0);
    box(THREE, plant, 1.45, .07, 1.05, mats.metal, offset, .76, 0);
  }
  root.add(tower);

  root.add(buildHillsideHall(THREE, mats, getGroundY, { ...frame, baseM: 14.6 }, white, (face, span, h) => {
    box(THREE, face, span-.28, h-.53, .06, screen, 0, h/2, .04, false);
    for (let j = 1; j < 6; j++) box(THREE, face, span-.27, .04, .08, white, 0, .22+j*(h-.44)/6, .08, false);
    const n = Math.ceil(span/2.5);
    for (let j = 0; j <= n; j++) {
      box(THREE, face, .17, 5.7, .2, white, (span-.17)*(j/n-.5), 2.85, .08);
    }
    box(THREE, face, span, .21, .22, white, 0, 5.69, .09);
  }));
  root.add(buildHillsideHall(THREE, mats, getGroundY, { ...service, baseM: 13.3 }, mats.stonePale, (face, span, h) => {
    if (span < 4) return;
    box(THREE, face, span-.41, .67, .09, mats.glassDark, 0, h-.79, .05);
    box(THREE, face, span, .13, .28, white, 0, h-.35, .13);
  }));
  return root;
}

// The experimental station has a glazed A-frame facing the car park
// and a solid service block at the southwest end (CUHK photograph 131).
function experimentalStation(THREE, mats, getGroundY) {
  const site = STATION;
  const hall = seatSurveyMass(THREE, getGroundY, site.roofSurvey, 1);
  hall.name = site.id;
  const { local, ground } = hall.userData;
  hall.position.y = (16.3-12)*SCALE;
  addSurveySkirt(THREE, hall, mats, local, { ...ground, maxY: hall.position.y }, 1);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x88b6b2, roughness: .27, metalness: .18, side: THREE.DoubleSide,
  });
  const metal = mats.silverLite;
  const h = site.h*SCALE;
  const v = (pt,y) => new THREE.Vector3(pt[0],y,pt[1]);
  const mix = (a,b,t) => a.map((x,i)=>x+(b[i]-x)*t);
  const end = mix(local[9],local[0],.27);
  const store = [local[7],local[8],local[9],end];
  hall.add(extrudeLocalRing(THREE, store, h-.43, mats.whiteSoft));
  const cap = extrudeLocalRing(THREE, store, .14, mats.metal);
  cap.position.y = h-.44;
  hall.add(cap);

  function rail(a,b,width=.09) {
    const beam = box(THREE, hall, width, width, a.distanceTo(b), metal, 0, 0, 0);
    beam.position.lerpVectors(a,b,.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), b.clone().sub(a).normalize());
  }
  function panel(points) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(p=>p.toArray()), 3));
    geometry.setIndex(points.length === 3 ? [0,1,2] : [0,1,2,0,2,3]);
    geometry.computeVertexNormals();
    const pane = new THREE.Mesh(geometry, glass);
    pane.castShadow = pane.receiveShadow = true;
    hall.add(pane);
  }
  const start = v(mix(local[7],end,.5),h);
  const apex = v(mix(local[1],local[0],.5),h);
  rail(start,apex,.14);
  const a = v(local[0],.19), b = v(local[1],.19);
  panel([a,b,apex]);
  for (const [rear,front] of [[v(end,.19),a],[v(local[7],.19),b]]) {
    panel([rear,front,apex,start]);
    for (let j = 0; j <= 7; j++) {
      rail(rear.clone().lerp(front,j/7), start.clone().lerp(apex,j/7), j===7 ? .16 : .09);
    }
    for (const t of [0,.33,.67]) rail(rear.clone().lerp(start,t),front.clone().lerp(apex,t));
  }
  const entrance = roofFrame(THREE, hall, site, 800.5,2176,0);
  entrance.position.y = 0;
  box(THREE, entrance, 1.54, 1.85, .07, mats.glassDark, 0, .94, .055);
  for (const x of [-.79,0,.79]) box(THREE, entrance, .08, 1.89, .09, metal, x, .95, .1);
  box(THREE, entrance, 1.68, .11, .14, metal, 0, 1.92, .09);
  return hall;
}

export function addResearchBuildings(THREE, root, mats, getGroundY) {
  root.add(researchCentre(THREE, mats, getGroundY));
  root.add(experimentalStation(THREE, mats, getGroundY));
}
