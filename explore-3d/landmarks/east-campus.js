/** East Campus laboratories and the adjoining teaching block. */
import { SCALE, harbourSite, buildHillsideHall, roofFrame, box, seatSurveyMass, addSurveySkirt } from './survey-building.js';

const ACADEMIC_TWO = harbourSite('academic-building-no-2', 'academic-building-no-2', [158, 322]);
const BIOTECHNOLOGY = harbourSite('biotechnology', 'biotechnology', [75, 367, 370]);
// The low return beyond the glazed end is the eastern part of campus 75.
// Trim its shared wall to survey 55827. Ignore the offset 367 / 370 pair.
const BIOTECH_ANNEX = {
  id: 'biotechnology-annex', name: 'Biotechnology lower wing', h: 7.8, buildingIds: [75],
  roofSurvey: [
    [951, 1415], [949, 1409], [954, 1408], [952, 1391], [938, 1395],
    [938, 1393], [941, 1392], [941, 1389], [937, 1390], [936, 1387], [933, 1386],
    [933, 1387], [933.8, 1387], [940 - 1 / 21, 1418 - 5 / 21],
  ],
};

// Individual wings match OSM 198965332–4. Campus 393 is the
// composite envelope around the southern pair, including their yard.
const BRIDGE_WINGS = [
  {
    id: 'bridge-south', name: 'Biotechnology Avenue south wing',
    buildingIds: [246, 393], h: 15.9, floors: 4,
    roofSurvey: [[969, 1647], [977, 1646], [979, 1661], [970, 1662]],
  },
  {
    id: 'bridge-middle', name: 'Biotechnology Avenue middle wing',
    buildingIds: [247], h: 15.9, floors: 4,
    roofSurvey: [[969, 1615], [970, 1624], [956, 1626], [956, 1616]],
  },
  {
    id: 'bridge-north', name: 'Biotechnology Avenue north wing',
    buildingIds: [248], h: 8.3, floors: 2,
    roofSurvey: [[976, 1592], [969, 1602], [954, 1591], [961, 1581]],
  },];

// OSM 230172683 is one continuous roof. The smaller campus records
// occupy the same bays. Keep the separate lower wing at the west end.
const CIRCUIT_STORES = [
  {
    id: 'campus-stores', name: 'Dangerous Goods Stores', h: 12,
    buildingIds: [27, 28, 29, 34, 39, 40, 41, 42, 45, 46, 48, 49, 365],
    roofSurvey: [
      [527, 1237], [532, 1232], [536, 1238], [540, 1249], [541, 1261], [544, 1269],
      [551, 1271], [561, 1271], [570, 1274], [580, 1281], [593, 1284], [605, 1287],
      [612, 1292], [608, 1299], [604, 1296], [593, 1292], [583, 1290], [579, 1288],
      [570, 1282], [563, 1281], [552, 1280], [543, 1277], [537, 1271], [535, 1268],
      [532, 1259], [531, 1250], [530, 1243],
    ],
  },
  {
    id: 'stores-west', name: 'Stores west wing', h: 8, buildingIds: [221],
    roofSurvey: [
      [534, 1226], [535, 1223], [528, 1216], [526, 1217], [528, 1223], [525, 1226],
      [521, 1225], [520, 1227], [527, 1235], [531, 1233], [532, 1232], [532.25, 1232.375], [537, 1230],
    ],
  },
];

const MARINE_LAB = harbourSite('simon-f-s-li-marine-science-laboratory',
  'simon-f-s-li-marine-science-laboratory', [249, 368]);

// This is the surveyed low roof inside the Water Sports Centre site.
const WATER_SPORTS = harbourSite('water-sports-centre', 'water-sports-centre', []);

// Campus 18 and 739 represent the same low service roof (OSM
// 135906001) inside the Research Services Centre turning lane.
const RESEARCH_ANNEX = {
  id: 'research-annex', name: 'Research service building', h: 5.3, buildingIds: [18, 739],
  roofSurvey: [[788, 2151], [799, 2161], [807, 2154], [796, 2143]],
};

// CUHK E13 is the waterfront receiver, separate from H40 on the hill.
// OSM way 744825499, checked against the Lands Department aerial layer.
const WATERFRONT_RECEIVER = {
  id: 'waterfront-receiver', name: 'Satellite Receiving Station (Phase 3)', h: 3.6, buildingIds: [],
  roofSurvey: [
    [1030.04, 1737.06], [1027.89, 1736.57], [1025.70, 1736.84], [1023.95, 1737.68],
    [1022.38, 1739.23], [1021.49, 1741.05], [1021.22, 1743.23], [1021.82, 1745.57],
    [1023.09, 1747.36], [1025.18, 1748.73], [1027.33, 1749.20], [1030.28, 1748.59],
    [1032.08, 1747.33], [1033.69, 1744.57], [1033.90, 1742.39], [1033.23, 1740.02],
    [1031.91, 1738.26],
  ],
};

function waterfrontReceiver(THREE, mats, getGroundY, level) {
  const base = buildHillsideHall(THREE, mats, getGroundY, WATERFRONT_RECEIVER, mats.whiteConcrete,
    (face, span, h, i) => {
      box(THREE, face, span, 0.16, 0.1, mats.silver, 0, h - 0.24, 0.04);
      if (i === 6) box(THREE, face, 0.85, 1.42, 0.08, mats.glassDeep, 0, 0.73, 0.05);
    }, level);
  const dome = roofFrame(THREE, base, WATERFRONT_RECEIVER, 1027.55, 1742.9, 0);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(3.12, 36, 24), mats.white);
  shell.position.y = 1.72;
  shell.castShadow = true;
  dome.add(shell);
  return base;
}

export const EAST_CAMPUS_SITES = [
  WATERFRONT_RECEIVER,
  RESEARCH_ANNEX,
  ACADEMIC_TWO, BIOTECHNOLOGY, BIOTECH_ANNEX, MARINE_LAB, WATER_SPORTS, ...BRIDGE_WINGS, ...CIRCUIT_STORES,
];

function academicBuilding(THREE, mats, getGroundY, level) {
  const site = ACADEMIC_TWO;
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.whiteConcrete, (face, span, h, i) => {
    const pitch = h / site.floors;
    const bays = Math.max(1, Math.round(span / 1.65));
    const stair = i === 4 || i === 5;
    for (let j = 0; j < site.floors; j++) {
      const y = (j + 0.5) * pitch;
      if (stair) {
        box(THREE, face, span * 0.58, 0.43, 0.085, mats.glassDeep, 0, y + 0.26, 0.055, false);
      } else {
        for (let k = 0; k < bays; k++) {
          const x = span * ((k + 0.5) / bays - 0.5);
          box(THREE, face, 1.02, 1.24, 0.09, mats.glassDeep, x, y, 0.06, false);
          box(THREE, face, 1.08, 0.1, 0.17, mats.limestoneLite, x, y - 0.62, 0.07);
        }
        box(THREE, face, span, 0.21, 0.29, mats.cream, 0, y + 0.81, 0.13);
      }
    }
  }, level);
  const plant = roofFrame(THREE, hall, site, 947, 1366, site.front);
  box(THREE, plant, 3.7, 1.28, 2.55, mats.whiteConcrete, 0, 0.64, 0);
  box(THREE, plant, 3.85, 0.13, 2.73, mats.silver, 0, 1.32, 0);
  return hall;
}

function biotechnology(THREE, mats, getGroundY, level) {
  const site = BIOTECHNOLOGY;
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.cream, (face, span, h, i) => {
    // The CUHK Newsletter of October 1991 shows a broad recessed grid
    // above the harbour-side base. The eastern wing shares this wall.
    if (i === 25) {
      const base = BIOTECH_ANNEX.h * SCALE;
      const gridH = h - base - 0.61;
      const width = span - 1.2;
      box(THREE, face, width, gridH, 0.13, mats.glassBlue, 0, base + gridH / 2, 0.07);
      for (let j = 0; j <= 16; j++) {
        box(THREE, face, 0.1, gridH, 0.19, mats.silver, width * (j / 16 - 0.5), base + gridH / 2, 0.15);
      }
      for (let j = 0; j <= 6; j++) {
        box(THREE, face, width, 0.11, 0.23, mats.silver, 0, base + j * gridH / 6, 0.16);
      }
      for (const sign of [-1, 1]) {
        box(THREE, face, 0.62, gridH + 1.15, 0.61, mats.whiteConcrete,
          sign * (width / 2 + 0.31), base + gridH / 2 + 0.52, 0.24);
      }
      return;
    }
    const pitch = h / site.floors;
    const count = Math.max(1, Math.round(span / 1.43));
    for (let j = 0; j < site.floors; j++) {
      const y = (j + 0.52) * pitch;
      box(THREE, face, span - 0.35, 1.35, 0.1, mats.glassDeep, 0, y, 0.06, false);
      box(THREE, face, span, 0.18, 0.24, mats.whiteConcrete, 0, y + 0.81, 0.1);
      for (let k = 1; k < count; k++) {
        box(THREE, face, 0.13, 1.44, 0.17, mats.silver, span * (k / count - 0.5), y, 0.11, false);
      }
    }
  }, level);
  const plant = roofFrame(THREE, hall, site, 905, 1407, 20);
  box(THREE, plant, 6.4, 1.53, 3.5, mats.whiteConcrete, 0, 0.76, 0);
  for (let j = -1; j <= 1; j++) {
    box(THREE, plant, 1.56, 0.47, 0.14, mats.glassDeep, j * 1.9, 0.8, 1.77);
  }
  return hall;
}

function lowerWing(THREE, mats, getGroundY, level) {
  return buildHillsideHall(THREE, mats, getGroundY, BIOTECH_ANNEX, mats.whiteConcrete, (face, span, h, i) => {
    if (i >= 10 && i <= 12) return;
    const bays = Math.max(1, Math.round(span / 1.75));
    box(THREE, face, span - 0.3, h - 0.84, 0.12, mats.glassDeep, 0, h / 2, 0.07);
    for (let j = 0; j <= bays; j++) {
      box(THREE, face, 0.22, h, 0.25, mats.limestoneLite, (span - 0.22) * (j / bays - 0.5), h / 2, 0.11);
    }
    box(THREE, face, span, 0.32, 0.44, mats.whiteConcrete, 0, h - 0.2, 0.21);
  }, level);
}

function marineLaboratory(THREE, mats, getGroundY, level) {
  const site = MARINE_LAB;
  const hall = buildHillsideHall(THREE, mats, getGroundY, site, mats.whiteConcrete, (face, span, h, i) => {
    const pitch = h / site.floors;
    // The entrance faces the road. The pale screen wraps an inset bay,
    // with a shallow canopy above the doors and a separate strip of slots.
    if (i === 1 || i === 21) {
      box(THREE, face, span, h, 0.08, mats.stone, 0, h / 2, 0.04);
      for (let j = 0; j < site.floors; j++) {
        const y = pitch * (j + 0.48);
        const width = i === 21 ? span * 0.61 : span * 0.54;
        box(THREE, face, width, pitch - 0.48, 0.1, mats.glassDeep, -0.19, y, 0.1, false);
        for (const sign of [-1, 1]) {
          box(THREE, face, 0.07, pitch - 0.48, 0.1, mats.silver, -0.19 + sign * width / 6, y, 0.16);
        }
        box(THREE, face, span, 0.065, 0.16, mats.limestoneLite, 0, y + 0.86, 0.14);
        box(THREE, face, 0.23, 0.29, 0.1, mats.glassDeep, span * 0.38, y, 0.09);
      }
      if (i === 21) {
        box(THREE, face, span, 0.23, 1.14, mats.cream, 0, pitch + 0.08, 0.57);
        box(THREE, face, span, 0.07, 1.18, mats.silver, 0, pitch + 0.22, 0.58);
        for (const sign of [-1, 1]) {
          box(THREE, face, 0.25, pitch, 0.25, mats.limestone, sign * (span / 2 - 0.27), pitch / 2, 0.94);
        }
      }
      return;
    }
    // Sea-facing bands turn the north-east corner into the long side.
    const glass = i === 12 || i === 13;
    const bays = Math.ceil(span / 1.22);
    for (let j = 0; j < site.floors; j++) {
      const y = pitch * (j + 0.51);
      const windowH = glass && j < 3 ? 1.19 : 0.66;
      box(THREE, face, span - 0.28, windowH, 0.09, mats.glassDeep, 0, y, 0.055, false);
      for (let k = 1; k < bays; k++) {
        box(THREE, face, 0.055, windowH, 0.12, mats.silver, span * (k / bays - 0.5), y, 0.09);
      }
      box(THREE, face, span, 0.16, 0.32, mats.whiteConcrete, 0, y + windowH / 2 + 0.08, 0.14);
    }
    if (glass) {
      box(THREE, face, 0.28, h, 0.29, mats.whiteConcrete, -span * 0.23, h / 2, 0.14);
    }
  }, level);
  const core = roofFrame(THREE, hall, site, 1013, 1430, site.front);
  box(THREE, core, 3.2, 0.94, 2.6, mats.whiteConcrete, 0, 0.47, 0);
  box(THREE, core, 3.36, 0.12, 2.76, mats.roof, 0, 0.98, 0);
  return hall;
}

// The reclaimed ground falls about five scene units below the access
// drive. Continue its raised edge across the entrance, under the canopy.
// The western edge follows the outside of the drive coping.
export const WATER_LANDING = [
  [1013, 1838.5], [1028, 1838.5], [1028, 1849.5], [1025, 1851.5],
  [1008, 1851.5], [1006.51, 1850.553], [1006.864, 1849.378],
  [1007.271, 1848.205], [1007.732, 1847], [1008.237, 1845.767],
];
const LANDING_Y = 0.31;

function waterSportsLanding(THREE, mats, getGroundY) {
  // The common skirt cap finishes 0.14 above its reference plane.
  const pad = seatSurveyMass(THREE, getGroundY, WATER_LANDING, 1, LANDING_Y - 0.14);
  pad.name = 'water-sports-landing';
  const { local, ground } = pad.userData;
  addSurveySkirt(THREE, pad, mats, local, ground, 1);
  return pad;
}

function waterSportsCentre(THREE, mats, getGroundY, level) {
  const site = WATER_SPORTS;
  const trim = new THREE.MeshStandardMaterial({ color: 0x22746b, roughness: 0.63 });
  return buildHillsideHall(THREE, mats, getGroundY, site, mats.whiteConcrete, (face, span, h, i) => {
    if (i === site.front) {
      // Harbour Dispatch E4 has three open bays under a single teal
      // canopy. Keep the roof plate on the six surveyed corners below it.
      const bay = span / 3;
      box(THREE, face, span + 0.36, 0.18, 2.02, trim, 0, h + 0.1, 0.03);
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * bay;
        box(THREE, face, bay - 0.39, 1.42, 0.09, mats.glassDeep, x, 0.74, 0.06, false);
        box(THREE, face, 0.06, 1.42, 0.11, mats.silver, x, 0.74, 0.13, false);
      }
      for (let k = 0; k <= 3; k++) {
        box(THREE, face, 0.13, h, 0.14, mats.whiteConcrete, (k - 1.5) * bay, h / 2, 0.78);
      }
    } else {
      // CUHK view 129 shows a solid pale enclosure below a narrow band
      // of high vents and a dark teal roof on the driveway side.
      box(THREE, face, span - 0.15, 0.3, 0.08, mats.glassDeep, 0, h - 0.26, 0.05, false);
      box(THREE, face, span, 0.12, 0.22, trim, 0, h - 0.44, 0.09);
      box(THREE, face, span, 0.14, 0.32, trim, 0, h - 0.05, 0.14);
      const bars = Math.ceil(span / 0.47);
      for (let j = 1; j < bars; j++) {
        box(THREE, face, 0.045, 0.31, 0.08, trim, span * (j / bars - 0.5), h - 0.24, 0.12, false);
      }
    }
  }, level);
}

function bridgeWing(THREE, mats, getGroundY, level, site) {
  return buildHillsideHall(THREE, mats, getGroundY, site, mats.cream, (face, span, h) => {
    const bays = Math.max(2, Math.round(span / 1.55));
    const bay = (span - 0.24) / bays;
    for (let j = 0; j < site.floors; j++) {
      const y = (j + 0.5) * h / site.floors;
      for (let i = 0; i < bays; i++) {
        const x = (i - (bays - 1) / 2) * bay;
        box(THREE, face, bay * 0.8, 1.03, 0.09, mats.tealGlass, x, y, 0.055, false);
      }
      box(THREE, face, span - 0.1, 0.13, 0.26, mats.whiteConcrete, 0, y - 0.59, 0.12);
    }
  }, level);
}

function stores(THREE, mats, getGroundY, site) {
  return buildHillsideHall(THREE, mats, getGroundY, site, mats.whiteConcrete, (face, span, h, i) => {
    const bays = Math.ceil(span / 3.1);
    const width = span / bays;
    const loading = site === RESEARCH_ANNEX ? i === 0 : site === CIRCUIT_STORES[0] && i > 1 && i < 12;
    for (let j = 0; j < bays; j++) {
      const x = (j - (bays - 1) / 2) * width;
      box(THREE, face, width * 0.73, 0.59, 0.07, mats.glassDeep, x, h * 0.75, 0.04, false);
      if (loading) {
        box(THREE, face, width * 0.71, 1.99, 0.09, mats.silver, x, 1.02, 0.06);
        box(THREE, face, width * 0.9, 0.11, 0.36, mats.stone, x, 2.16, 0.16);
      }
    }
    box(THREE, face, span, 0.12, 0.14, mats.cream, 0, h * 0.75 - 0.37, 0.06);
  });
}

export function buildEastCampus(THREE, mats, getGroundY) {
  const group = new THREE.Group();
  group.name = 'east-campus';
  // Reclaimed waterfront terrain dips below sea level. Seat the wings
  // on the road terrace and carry their foundations down to the terrain.
  const level = 0.12;
  group.add(stores(THREE, mats, getGroundY, RESEARCH_ANNEX));
  for (const site of CIRCUIT_STORES) group.add(stores(THREE, mats, getGroundY, site));
  for (const site of BRIDGE_WINGS) group.add(bridgeWing(THREE, mats, getGroundY, level, site));
  group.add(academicBuilding(THREE, mats, getGroundY, level));
  group.add(biotechnology(THREE, mats, getGroundY, level));
  group.add(lowerWing(THREE, mats, getGroundY, level));
  group.add(marineLaboratory(THREE, mats, getGroundY, level));
  group.add(waterfrontReceiver(THREE, mats, getGroundY, level));
  group.add(waterSportsLanding(THREE, mats, getGroundY));
  group.add(waterSportsCentre(THREE, mats, getGroundY, LANDING_Y));
  return group;
}
