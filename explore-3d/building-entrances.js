// CUHK directory IDs, independent of the non-unique map codes. Directions
// apply in either direction. See ENTRANCES.md for the supporting evidence.
const entrances = {
  5: 'Main entrance on the University Mall side',
  8: 'Museum entrance in the Chinese Studies complex',
  12: 'Steps on the Y.C. Liang Hall side',
  13: 'South entrance facing University Mall',
  14: 'Foyer steps facing University Mall',
  15: 'South Block frontage',
  16: 'West side of the East Block',
  34: 'North end of the building at Engineering Bridge',
  39: 'Steps to the west porch',
  40: 'West entrance at the engineering footbridge',
  44: 'North entrance beside Lee Hysan Concert Hall',
  48: 'Southwest entrance by the covered steps',
  49: 'Southwest entrance under the canopy',
  52: 'Uphill entrance on the Chapel Road side',
  55: 'Steps on the Pond Crescent side',
  56: 'Main entrance to Orchid Lodge',
  58: 'South entrance to the library',
  77: 'Station Exit A approach. Turn left on leaving the station',
  81: 'Low block entrance',
  82: 'Steps on the bus stop side',
  83: 'Steps facing the New Asia courtyard',
  84: 'Ground floor entrance facing the courtyard',
  85: 'South steps from the New Asia road',
  89: 'Forecourt on the Cheng Ming Link turning circle',
  92: 'West side under the library overhang',
  95: 'West of the two south-side entrances',
  98: 'Entrance on the west wing',
  104: 'Steps from Residence Lane 1',
  113: 'High View Road. The driveway is private',
  135: 'Glass lobby doors under the covered walkway from University Station',
  136: 'North drop-off entrance',
  139: 'North entrance on the Lee Shau Kee Building side',
  140: 'North entrance of the west wing',
  141: 'North entrance of the east wing',
  145: 'Main entrance on the southeast side',
  153: 'West wing entrance on the Pond Crescent side',
  154: 'South entrance beside the YIA link',
  161: 'East end of the roundabout footbridge',
  177: 'Station-side approach to the medical centre',
  179: 'Footbridge landing on the northwest side',
};

// Historical entrance references. A floor or shared lobby in a CUHK
// schedule does not establish a door coordinate or present-day access.
const main = 'G/F main entrance';
const guides = {
  central: {
    1: main,
    7: 'LG/F side entrance by the Chinese Studies car park',
    12: 'G/F rear entrance opposite Y.C. Liang Hall',
    14: 'Main entrance at the foyer',
    15: 'South Block, LG/F',
    16: 'East Block, LG/F',
    17: 'LG/F lift lobby',
    18: 'Path to BMS-LT from the Basic Medical Sciences Building',
    25: main,
    32: 'LG/F or 3/F',
    33: 'LG1/F car park lift lobby, or near the lifts on G/F and R/F',
    34: 'G/F entrance via the car park',
    36: 'G/F rear entrance',
    37: 'LG/F entrance',
    38: main,
    39: main,
    104: 'Side entrance',
    107: main,
    108: main,
    110: main,
  },
  lower: {
    30: main,
    46: 'G/F and LG/F main entrances',
    47: 'G/F or 1/F. Access from 3/F of Sino Building',
    48: 'LG/F or G/F',
    49: 'LG/F car park lift lobby or 1/F',
    50: 'For UG/F classrooms enter Wong Foo Yuan or Sino Building on LG/F',
    51: 'LG/F car park lift lobby or 1/F',
    54: 'G/F entrance',
    55: 'Basement main entrance on Pond Crescent',
    59: 'G/F or 1/F',
    79: main,
    80: main,
    109: 'G/F rear entrance',
    156: 'G/F main entrance and lift lobby',
    157: 'G/F lift lobby',
    158: 'G/F or 1/F',
    159: 'G/F or 1/F',
    163: 'G/F main entrance of the college',
  },
  upper: {
    85: main,
    86: main,
    88: 'G/F side entrance',
    89: '4/F main entrance',
    90: main,
    91: main,
    93: 'G/F entrance near the lecture theatres',
    94: main,
    96: 'G/F side entrance',
    99: 'G/F or 10/F',
    100: 'Kuo Mou Hall, G/F main entrance',
    101: 'Kuo Mou Hall, G/F main entrance',
    102: '1/F main entrance at the Multi-Purpose Learning Centre',
    106: 'Student Hostel II, 6/F main entrance',
    165: 'Hostel access for both wings via East Block, UG/F',
    167: 'Hostel access for both wings via East Block, UG/F',
  },
};

export function entranceGuide(id) {
  if (!id.startsWith('place-')) return null;
  const key = id.slice(6);
  for (const [area, entries] of Object.entries(guides)) {
    if (!Object.hasOwn(entries, key)) continue;
    return {
      text: entries[key],
      year: area === 'lower' ? 2018 : 2014,
      url: 'https://wacc.osa.cuhk.edu.hk/accessibility-accessible-entrance-' + area + '/',
    };
  }
  return null;
}

const outdoor = new Set([
  '134', 'New Asia Amphitheatre', 'Pavilion of Harmony', 'Lions Pavilion',
  'New Asia College Clock Tower', 'New Asia Water Tower', 'United College Water Tower',
  'University Swimming Pool', 'Sir Philip Haddon-Cave Sports Field',
]);

// Photos are opened only on request. Some directory records have no image,
// use a smaller file or refer to another record's photo.
const photos = new Set([
  1, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 23, 24, 25, 26, 27, 29, 30,
  31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53,
  54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 67, 68, 69, 70, 71, 72, 76, 77, 78, 79, 80, 81,
  82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 100, 101, 102, 103, 104,
  105, 106, 109, 110, 111, 112, 113, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127,
  128, 129, 130, 131, 134, 135, 136, 138, 139, 140, 141, 147, 151, 152, 153, 154, 155, 156, 157,
  158, 159, 160, 161, 162, 163, 169, 170, 171, 172, 173, 174,
]);

export function entranceNote(id) {
  if (!id.startsWith('place-')) return null;
  const key = id.slice(6);
  if (outdoor.has(key)) return 'Approximate approach to the grounds';
  const guide = entranceGuide(id);
  const approach = entrances[key];
  if (!guide) return approach || 'Approximate approach. Check the entrance on arrival';
  return (approach || 'Approximate approach') + '. CUHK (' + guide.year + ') lists ' + guide.text;
}

export function buildingPhoto(id) {
  const key = Number(id.slice(6));
  if (!photos.has(key)) return null;
  const size = [152, 173, 174].includes(key) ? '' : 'large/';
  const image = key === 160 ? 28 : key;
  return 'https://www.cuhk.edu.hk/english/images/campus/photos/' + size + 'buildings/' + image + '.jpg';
}
