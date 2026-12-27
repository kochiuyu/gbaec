// CUHK directory IDs, independent of the non-unique map codes. Directions
// apply in either direction. See ENTRANCES.md for the supporting evidence.
const entrances = {
  5: 'Main entrance on the University Mall side',
  8: 'Museum entrance in the Chinese Studies complex',
  13: 'South entrance facing University Mall',
  40: 'West entrance at the engineering footbridge',
  44: 'North entrance beside Lee Hysan Concert Hall',
  52: 'Uphill entrance on the Chapel Road side',
  56: 'Main entrance to Orchid Lodge',
  58: 'South entrance to the library',
  77: 'Station Exit A approach. Turn left on leaving the station',
  81: 'Low block entrance',
  82: 'Steps on the bus stop side',
  83: 'Steps facing the New Asia courtyard',
  84: 'Ground floor entrance facing the courtyard',
  92: 'West side under the library overhang',
  95: 'West of the two south-side entrances',
  98: 'Entrance on the west wing',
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
  return entrances[id.slice(6)] || 'Approximate approach. Check the entrance on arrival';
}

export function buildingPhoto(id) {
  const key = Number(id.slice(6));
  if (!photos.has(key)) return null;
  const size = [152, 173, 174].includes(key) ? '' : 'large/';
  const image = key === 160 ? 28 : key;
  return 'https://www.cuhk.edu.hk/english/images/campus/photos/' + size + 'buildings/' + image + '.jpg';
}
