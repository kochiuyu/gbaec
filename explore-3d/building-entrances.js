// CUHK directory IDs, independent of the non-unique map codes. Directions
// apply in either direction. See ENTRANCES.md for the supporting evidence.
const entrances = {
  'New Asia Water Tower': 'Follow the upper path from the amphitheatre and climb the steps to the tower',
  'New Asia Amphitheatre': 'The stage is below the library courtyard. The stairs on either side lead up to the courtyard',
  'Pavilion of Harmony': 'From New Asia Circle, follow the brick path beside Xuesi Hall to the glass canopy',
  'station-b': 'University Station Exit B, on the interchange side',
  1: 'North colonnade facing the University Administration Building',
  3: 'North forecourt on the University Mall side',
  4: 'North frontage beside the University Administration Building',
  5: 'Main entrance on the University Mall side',
  6: 'West canopy on the driveway beside the library podium',
  7: 'South approach from the curved drive. Check the East Wing access level',
  8: 'Museum entrance in the Chinese Studies complex',
  10: 'Use the north entrance of the Art Museum East Wing from University Mall. Ask inside for directions to Lo Kwee Seong Pavilion',
  11: 'Recessed south frontage facing University Mall',
  12: 'Steps on the Y.C. Liang Hall side',
  13: 'South entrance facing University Mall',
  14: 'Western foyer entrance on Central Avenue, with steps and a side ramp',
  15: 'South Block frontage',
  16: 'West side of the East Block',
  17: 'South courtyard facing the Science Centre. Check the lift level',
  18: 'Approximate east-side approach to the teaching annex. Check access to BMS-LT',
  19: 'Steps to the west canopy of Lady Ho Tung Hall',
  20: 'South approach to the recessed entrance below the screen',
  21: 'Steps on the north side of the service compound. Check staff access',
  22: 'From the Clinic Road turning circle, use the covered entrance to the University Health Centre',
  23: 'West approach by the garden path. For check-in select Chiang’s Building',
  24: 'West frontage off the shared postgraduate hall drive',
  25: 'South frontage at the covered entrance off the shared drive',
  26: 'Roadside approach to International House 5 from the northwest. Check hostel access',
  27: 'Northwest approach from the International House drive. Check hostel access',
  29: 'Southwest turnout below Village Path. Take the steps to the covered side of the lodge and check resident access',
  30: 'South forecourt beside Kwok Sports Building. CUHK warns that wheelchair access does not extend to the sports field',
  31: 'South entrance under the canopy beside the courts',
  32: 'West approach beside Fung King Hey Building',
  33: 'North frontage by the parking bays. Check the lift level',
  34: '5/F at Engineering Bridge. Continue through the corridor to Mong Engineering',
  35: 'North gate on the parking side. Check with security before entering',
  36: 'North entrance from the service lane',
  37: 'West side by the hillside lane. Check access',
  38: 'North canopy facing the car park',
  39: 'Take the west approach from New Asia Circle to the 7/F lift',
  40: 'West entrance at the engineering footbridge',
  41: 'Southwest approach beside the bend in the drive. Check residential access',
  42: 'Foot of the north entrance steps facing the Science Centre',
  43: 'Approximate outdoor meeting point on Sweetheart Path north of the radome. For an institute visit select the Fok Ying Tung office building',
  44: 'North entrance beside Lee Hysan Concert Hall',
  45: 'Approximate meeting point at the east steps. CUHK places the concert hall on LG of Esther Lee Building',
  46: 'South end of the covered passage',
  47: 'Meeting point in the covered lane below Li Koon Chun Hall. Enter via Sino Building on 3/F',
  48: 'Glass entrance facing Chung Chi Road',
  49: 'Climb the east courtyard steps from Chung Chi Road',
  50: 'Northeast approach off the drive. For UG/F classrooms use the listed neighbouring lobbies',
  51: 'Climb the east courtyard steps from Chung Chi Road',
  52: 'From Chapel Road, use the covered south entrance on the uphill side of Chung Chi College Chapel',
  53: 'Steps on the southeast side of the Theology Building',
  54: 'West approach along the path from the college side. Check access to the indoor court',
  55: 'Steps on the Pond Crescent side',
  56: 'Main entrance to Orchid Lodge',
  57: 'West side by the drive. Look for the covered entrance',
  58: 'South entrance to the library',
  59: 'Roadside steps on the south side of Chung Chi Tang',
  60: 'Roadside frontage beside the pedestrian crossing',
  61: 'Southeast frontage on the same road as Fong Yun Wah Hall',
  62: 'South drive of Staff Quarters A. Meet the resident outside',
  63: 'Drive on the south side of Staff Quarters B. Meet the resident outside',
  64: 'Northwest steps at Staff Quarters C. Confirm resident access',
  67: 'East approach from the hostel lane',
  68: 'South frontage at the bend in the hostel path',
  69: 'South entrance under the red awning',
  70: 'South frontage facing the hostel path',
  71: 'Recessed entrance on the south side',
  72: 'North path junction facing Staff Quarters S, east of Lee Shu Pui Hall. Meet the resident outside',
  76: 'Approximate meeting point outside the works site. Demolition of Staff Quarters E finished in November 2024. Stay clear of the gate',
  77: 'Station Exit A approach. Turn left on leaving the station',
  78: 'Steps on the southwest side of Wen Lin Tang. Confirm hostel access',
  79: 'North frontage off Progress Road',
  80: 'High block · south canopy facing the lawn',
  81: 'Low block entrance',
  82: 'South steps facing the amphitheatre car park',
  83: 'Steps and ramp on the north side of the courtyard',
  84: 'From New Asia College bus stop, climb the broad steps and cross the courtyard. The ramp is left of the doors',
  85: 'From the clock tower, cross the terrace and climb the two flights beside the round stair tower',
  86: 'West entrance facing the New Asia courtyard',
  87: 'Cross New Asia Circle and follow the bridge to Friendship Lodge. Check access with the host',
  88: 'South frontage beside the hostel drive',
  89: 'Forecourt on the Cheng Ming Link turning circle',
  90: 'Southeast approach from Cheng Ming Link',
  91: 'Steps on the south side',
  92: 'West side under the library overhang',
  93: 'Steps on the lecture theatre side',
  94: 'North entrance facing the United College courtyard',
  95: 'West of the two south-side entrances',
  96: 'Southwest canopy facing the lawn. Check the ground floor door',
  97: 'Roadside steps facing southwest. Check with the resident before entering',
  98: 'Entrance on the west wing',
  99: 'Approximate west approach into the recess off Residence Road. From the campus shuttle walk north along the bend. From the downhill minibus walk south. Confirm the floor at the lift',
  100: 'High block on the Kuo Mou Hall entrance court',
  101: 'Low block on the Kuo Mou Hall entrance court',
  102: 'Northeast approach across the entrance plaza',
  103: 'Steps on the south side above the Shaw roundabout',
  104: 'Steps from Residence Lane 1',
  105: 'West terrace steps at Yat Sen Hall, the high block of Student Hostel II. Check resident access',
  106: 'North approach to the low block. Confirm which block has access to the main entrance',
  107: 'East side of Block 1 from Residence Lane 2, beside the long staircase. Check resident access',
  108: 'Northeast side of Block 2 from Residence Lane 2. Check resident access',
  109: 'Approach from the circular drive. Check the rear entrance on arrival',
  110: 'East drive approach to Postgraduate Hall 4. Ask at the G/F counter',
  111: 'South approach to Hall 5. For check-in use the counter at Hall 4',
  112: 'South approach to Hall 6. For check-in use the counter at Hall 4',
  113: 'High View Road. The driveway is private',
  116: 'Southeast approach to International House 6 on Residence Lane 1. Check resident access',
  117: 'Approximate roadside point opposite Residence 3. Construction is visible at the former tower site. Confirm the address with the resident',
  118: 'South approach beside the residential drive. Meet the resident outside',
  119: 'West wing by the bend in the residential drive. Meet the resident outside',
  120: 'South side facing the shared drive. Confirm the block and resident access',
  121: 'Southeast side facing the shared drive. Confirm the block and resident access',
  122: 'East approach at the parking side of the tower. Meet the resident outside',
  123: 'Southeast side facing the residential drive. Meet the resident outside',
  124: 'Residence Lane 4 at the bend northeast of Residence 16. Meet the resident here or select the shared parking approach. Check access to the court',
  125: 'Residence Lane 4 north of Residence 17. Meet the resident here or select the shared parking approach. Confirm access beyond the lane',
  126: 'South frontage facing the car park. Look for the entrance canopy and check visitor access',
  127: 'West side facing the turning circle on Biotechnology Avenue. Check visitor access',
  128: 'South forecourt at the end of the waterfront drive. Check laboratory access',
  129: 'South entrance under the waterfront canopy',
  130: 'Southwest side by the service lane. Check research access',
  131: 'Northeast approach to the greenhouse at the car park. Check research access',
  133: 'Approximate meeting point on the east side of the track, beside the modelled annex. Confirm field access and the room location',
  135: 'Glass lobby doors under the covered walkway from University Station',
  136: 'Upper drop-off entrance via the hotel ramp',
  138: 'South row facing the track. Confirm the hut number before entering',
  139: 'North entrance on the Lee Shau Kee Building side',
  140: 'North entrance of the west wing',
  141: 'North entrance of the east wing',
  142: 'Approximate approach from Campus Circuit East. Look for the glass doors marked 物業管理處 below the tennis courts',
  145: 'Main entrance on the southeast side',
  147: 'North frontage beside the steps from the bend. Check the entrance level',
  149: 'Approximate outdoor meeting point at the waterfront path junction southwest of the radome. Stay outside the equipment compound',
  151: 'Northwest steps to the Institute of Space and Earth Information Science. Confirm access with the institute',
  152: 'South frontage on the access road. Check laboratory access',
  153: 'West wing entrance on the Pond Crescent side',
  154: 'South entrance beside the YIA link',
  155: 'Main steps under the southwest overhang on Station Road',
  156: 'South side of the Greenberg Building, across the court from the hostel',
  157: 'North frontage of the high block, facing the college court',
  158: 'North side of Ho Tim Hall, off the college drive',
  159: 'West frontage of Lee Quo Wei Hall beside the college drive',
  160: 'Northwest side of International House 3 on the hostel drive. Check access',
  161: 'East end of the roundabout footbridge',
  162: 'East side of the entrance court at C.W. Chu College',
  163: 'West side of the entrance court at C.W. Chu College',
  167: 'East Wing approach from Residence Lane 1',
  168: 'South approach facing Residence Lane 1. Check the activity centre level',
  171: 'University Library main entrance on University Mall. Continue inside to the extension',
  172: 'From the central piazza, face the central block and follow the right wing. Check access',
  173: 'North end of Hall 2 by the court. For check-in use Hall 3',
  174: 'West frontage facing the drive. Check in at the G/F counter for Halls 2 and 3',
  177: 'Station-side approach to the medical centre',
  178: 'Southeast landing at the high block of Chung Chi Student Development Complex. Check the floor for the theatre or fitness centre',
  179: 'Northwest bridge landing. From the Ground view start, turn around and walk to the lift for the upper bridge or entrance steps',
  180: 'West frontage from New Asia Stairs. Check hostel access',
  'Feng Yu Building': 'Central block facing the C.W. Chu College piazza. Check the floor on arrival',
  'Morningside College Dining Hall': 'Steps from the college court. Check the dining schedule for private communal dinners',
  'Charles Kuen Kao Building': 'North steps from the upper road at Science Centre. Confirm the room and lift level',
  'Ma Lin Building': 'South frontage of Science Centre beside the drive. Confirm the room and lift level',
  'Science Centre Lecture Hall': 'Approximate meeting point on the upper road. Check the theatre number before entering',
  'Choi Kai Yau Residence': 'North Block main entrance facing the United College campus. Take the steps from the library side to the glazed doors and check in at the lobby',
  'Mona Shaw Hall': 'Steps from the south lane to the glazed frontage west of the covered passage. Confirm hostel or canteen access on arrival',
  'Centralized General Research Laboratory Complex (Block 2)': 'Approximate north approach opposite the biomedical sciences building. Confirm laboratory access before visiting',
  'University Fitness Room': 'University Sports Centre south forecourt beside Kwok Sports Building. Enter through the G/F main entrance. For the Fitness Room Annex ask for the new wing',
  'Li Koon Chun Hall': 'Approximate meeting point at the covered passage. Check the level of the hall entrance',
  'Si Yuan Amenities Centre': 'Approximate path beside the college court. Check which level serves the centre',
  'Dangerous Goods Stores': 'Approximate outdoor meeting point on the road northeast of the stores. Restricted compound. Arrange access with authorised staff before visiting',
};

// Historical entrance references. A floor or shared lobby in a CUHK
// schedule does not establish a door coordinate or present-day access.
const main = 'G/F main entrance';
const guides = {
  central: {
    1: main,
    5: main,
    7: 'LG/F side entrance by the Chinese Studies car park',
    12: 'G/F rear entrance opposite Y.C. Liang Hall',
    13: main,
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
    40: 'G/F or 9/F',
    139: 'G/F lift lobby or via 2/F or 3/F of Lee Shau Kee Building',
    104: 'Side entrance',
    107: main,
    108: main,
    110: main,
  },
  lower: {
    24: 'G/F entrance',
    30: main,
    46: 'G/F and LG/F main entrances',
    47: 'G/F or 1/F. Access from 3/F of Sino Building',
    48: 'LG/F or G/F',
    49: 'LG/F car park lift lobby or 1/F',
    50: 'For UG/F classrooms enter Wong Foo Yuan or Sino Building on LG/F',
    51: 'LG/F car park lift lobby or 1/F',
    52: 'Left rear entrance near the Divinity School',
    54: 'G/F entrance',
    55: 'Basement main entrance on Pond Crescent',
    59: 'G/F or 1/F',
    79: main,
    80: main,
    81: main,
    109: 'G/F rear entrance',
    135: 'Level 1 main door',
    145: 'G/F main entrance or 4/F',
    153: main,
    154: '1/F or 5/F',
    156: 'G/F main entrance and lift lobby',
    157: 'G/F lift lobby',
    158: 'G/F or 1/F',
    159: 'G/F or 1/F',
    163: 'G/F main entrance of the college',
  },
  upper: {
    82: 'G/F back entrance',
    83: '2/F main entrance near Ch’ien Mu Library',
    84: 'G/F main entrance or LG/F lift',
    85: main,
    86: main,
    88: 'G/F side entrance',
    89: '4/F main entrance',
    90: main,
    91: main,
    92: main,
    93: 'G/F entrance near the lecture theatres',
    94: main,
    95: main,
    96: 'G/F side entrance',
    98: 'G/F entrance',
    99: 'G/F or 10/F',
    100: 'Kuo Mou Hall, G/F main entrance',
    101: 'Kuo Mou Hall, G/F main entrance',
    102: '1/F main entrance at the Multi-Purpose Learning Centre',
    106: 'Student Hostel II, 6/F main entrance',
    165: 'Hostel access for both wings via East Block, UG/F',
    167: 'Hostel access for both wings via East Block, UG/F',
    169: 'G/F main entrance of Lee Woo Sing College',
    170: 'G/F main entrance of Lee Woo Sing College',
  },
};

// Only quote levels identified in the guide. It doesn't geolocate doors.
const tactile = {
  32: 'UG/F entrance to the lift lobby',
  89: 'G/F rear entrance to the lift lobby',
  99: '10/F entrance to the lift concourse',
  165: 'Main entrance to both UG/F lift lobbies',
  167: 'Main entrance to both UG/F lift lobbies',
  169: 'Main entrance to the G/F lift lobbies of both blocks',
  170: 'Main entrance to the G/F lift lobbies of both blocks',
};

export function tactileGuide(id) {
  const key = id.slice(6);
  if (!Object.hasOwn(tactile, key)) return null;
  return { text: tactile[key], url: 'https://wacc.osa.cuhk.edu.hk/accessibility-tactile-path_new/' };
}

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
  '134', 'Lions Pavilion',
  'New Asia College Clock Tower', 'United College Water Tower',
  'University Swimming Pool', 'Sir Philip Haddon-Cave Sports Field',
]);

// Photos are opened only on request. Some directory records have no image,
// use a smaller file or refer to another record's photo.
const photos = new Set([
  1, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 29, 30,
  31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53,
  54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 67, 68, 69, 70, 71, 72, 78, 79, 80, 81,
  82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 100, 101, 102, 103, 104,
  105, 106, 109, 110, 111, 112, 113, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127,
  128, 129, 130, 131, 134, 135, 136, 138, 139, 140, 141, 147, 151, 152, 153, 154, 155, 156, 157,
  158, 159, 161, 162, 163, 169, 170, 171, 172, 173, 174,
]);

// Selectable outdoor endpoints, not through-routes. "manual" keeps
// secondary, restricted or neighbouring lobbies out of automatic choices.
// A shared approach uses the host's existing graph key, not a new path.
const options = new Map();
function doors(id, primary, ...alternates) {
  const key = 'place-' + id;
  options.set(key, [{ key, label: primary }, ...alternates.map(([target, label, note, manual = false]) =>
    ({ key: 'place-' + target, label, note, manual }))]);
}
doors(3, 'North · University Mall',
  ['3-south', 'South · facing Benjamin Franklin', 'South colonnade facing Benjamin Franklin Centre. Check access', true]);
doors(4, 'Cho Yiu Hall · north',
  [3, 'Administration forecourt', 'University Administration forecourt. Check the hall entrance with reception', true]);
doors(5, 'University Mall · main',
  ['5-side', 'North of main doors', 'Secondary doorway north of the main entrance. Check access', true]);
doors(7, 'South · curved drive',
  [8, 'West · museum side', 'Museum entrance on the west of the Chinese Studies complex. Check the door for your destination', true]);
doors(8, 'Museum approach',
  [7, 'Chinese Studies car park side', 'Approximate approach on the Institute of Chinese Studies side. Check the LG/F East Wing entrance by the car park', true]);
options.set('place-10', [
  { key: 'place-141', label: 'University Mall · Art Museum East Wing', note: entrances[10] },
  { key: 'place-8', label: 'Institute of Chinese Studies · Art Museum', manual: true,
    note: 'Museum entrance at the Institute of Chinese Studies. Ask about access to the pavilion' },
]);
doors(12, 'Y.C. Liang Hall steps',
  ['12-mall', 'University Mall side', 'South frontage facing University Mall']);
doors(17, 'South · Science Centre',
  ['17-north', 'North · upper road', 'Approximate north approach from the upper road. Check the entrance level before using the steps', true]);
// CUHK directs BMS-LT visitors through the main BMS building.
shared(18, 17, 'Via Basic Medical Sciences',
  'South courtyard at Basic Medical Sciences. Follow the CUHK (2014) path to BMS-LT from the LG/F lift lobby', 'East · annex side');
doors(23, 'Yali · garden side',
  [25, 'Check-in · Chiang’s Building', 'Check in at the Guest House front desk on M/F of Chiang’s Building, Clinic Road', true]);
// These alternatives are meeting places for the same complex. They
// require an explicit choice and never create indoor through-routes.
doors(43, 'North · outdoor path',
  [151, 'Institute · office building', 'Northwest steps at the Fok Ying Tung building. Contact the institute before visiting the receiving station', true]);
doors(32, 'West · Fung King Hey side',
  ['32-east', 'East · podium steps', 'East podium steps on the Tin Ka Ping side. Check the entrance level']);
doors(33, 'North · parking bays',
  ['33-roof', 'R/F · University Mall bridge', 'Roof garden landing from the University Mall footbridge. Check the lift level'],
  ['33-exit-d', 'Southeast · Exit D', 'LG1/F Exit D on the east wall, toward Engineering Bridge and the Science Centre steps']);
doors(34, 'North · Engineering Bridge',
  ['34-east', 'East · Mong footbridge', 'East footbridge landing facing Mong Engineering']);
doors(38, 'North · car park',
  ['38-south', 'South canopy', 'South canopy facing the lower drive']);
doors(39, 'West approach · 7/F',
  ['39-south', 'Central Avenue · G/F', 'G/F entrance on Central Avenue beside the twin yellow cylinders'],
  ['39-north', 'New Asia Circle · 7/F', '7/F north entrance facing New Asia Circle, under the curved canopy']);
doors(40, 'West · Ho Sin-Hang bridge',
  ['40-north', 'North bridge landing', 'North end of the engineering footbridge']);
doors(46, 'South end of passage',
  ['46-north', 'North end of passage', 'North end of the covered passage']);
doors(48, 'Chung Chi Road · main entrance',
  ['48-west', 'Upper lane · ramp', 'Ramp on the upper lane beside the short steps. Check access', true]);
doors(49, 'East · courtyard steps',
  ['49-west', 'West · service lane', 'Meeting point by the service doors. Use the east courtyard for the main entrance', true]);
doors(51, 'East · courtyard steps',
  ['51-north', 'North · Chapel Road', 'North car park approach from Chapel Road. Check access to the lift lobby', true]);
doors(50, 'Northeast · driveway',
  ['50-west', 'West · covered lane', 'West canopy by the lane under Li Koon Chun Hall. For UG/F classrooms enter Wong Foo Yuan or Sino Building on LG/F', true],
  [49, 'Via Wong Foo Yuan', 'Wong Foo Yuan approach. For UG/F classrooms continue via its LG/F lobby', true],
  [51, 'Via Sino Building', 'Sino Building approach. For UG/F classrooms continue via its LG/F lobby', true]);
doors(55, 'Pond Crescent steps',
  ['55-north', 'Chung Chi Road side', 'Secondary doorway on the Chung Chi Road side. Check access', true]);
doors(81, 'Low block · south',
  ['81-west', 'Low block · west', 'West approach to the low block']);
doors(83, 'South · courtyard',
  ['83-west', 'Northwest · New Asia Circle', 'From New Asia Circle, use the lower door beside the west staircase. Check access', true],
  ['83-east', 'North · parking bays', 'Use the lower entrance beside the parking bays on New Asia Circle. Check access', true]);
doors(85, 'North · main stairs',
  ['85-west', 'West · lower entrance', 'Follow the path from the parking bays under the footbridge to the lower door', true],
  ['85-south', 'South · New Asia Circle', 'Climb the hillside steps from New Asia Circle to the south door', true]);
doors(86, 'West · main footbridge',
  ['86-north', 'West · north footbridge', 'Narrow footbridge near the Pavilion of Harmony. Check hostel access', true]);
doors(89, 'Cheng Ming Link',
  ['89-west', 'West · hillside stairs', 'Stairs from the Pavilion of Harmony to the west entrance. Check hostel access', true]);
doors(95, 'West doorway',
  ['95-east', 'East doorway', 'East of the two south-side entrances']);
// CUHK places the reception counters for these hall groups in PGH 4
// and JCPGH 3. A counter is a check-in option, never a shortcut indoors.
for (const id of [111, 112]) {
  doors(id, 'Hall ' + (id - 106) + ' approach',
    [110, 'Reception · PGH 4', 'East drive at Postgraduate Hall 4. Check in at its G/F counter for halls 4–6', true]);
}
doors(173, 'Hall 2 · north',
  [174, 'Reception · JCPGH 3', 'Approximate west approach to Jockey Club Postgraduate Hall 3. Check in at its G/F counter for halls 2 and 3', true]);
// These are outdoor choices. Do not equate the shuttle and paid
// minibus stops with the G/F and 10/F entrances in the CUHK guide.
doors(99, 'West · recessed court',
  ['99-south', 'West · uphill bend', 'Approximate landing on the west wall near the campus shuttle bend. Check the floor before entering', true],
  ['99-shuttle', 'Campus shuttle · south bend', 'Meet at the campus shuttle stop by the bend. The hostel is east of the stop', true],
  ['99-minibus', 'Paid minibus · north end', 'Meet at the downhill paid minibus stop by the north end of the hostel. The west court is farther south', true]);
doors(76, 'Station side · approximate',
  ['76-piazza', 'Station piazza · shuttle stop', 'Meet at the university shuttle stop on the station piazza, away from the works gate', true]);
const residenceParking = ['res-16-17', 'Shared parking approach',
  'Residence Lane 4 beside the shared visitor car park for Residences 16 and 17. Arrange to meet the resident at the lane', true];
doors(124, 'Residence 16 · lane bend', residenceParking);
doors(125, 'Residence 17 · north lane', residenceParking);
doors(133, 'Track · beside annex',
  ['field-verge', 'Track · CUHK map pin', 'Approximate point on the east track path nearest the CUHK directory pin. Confirm the room with the organiser', true]);
doors(142, 'East side · by courts',
  ['142-east', 'Campus Circuit East stop', 'Meet at the Campus Circuit East bus stop. Look for the office below the tennis courts', true]);
doors('Choi Kai Yau Residence', 'North Block · main entrance',
  ['choi-court', 'College path · before steps', 'Meet on the college path at the head of the steps to the North Block, on the library side', true]);
doors('Mona Shaw Hall', 'South · glazed frontage',
  ['mona-passage', 'South · covered passage', 'Steps to the covered opening east of the glazed frontage. Confirm access with Shaw College', true]);
doors('University Fitness Room', 'Sports Centre · G/F',
  ['huts-east', 'Trackside huts · meeting only', 'Outdoor meeting point on the north side of the track. For the fitness rooms select the Sports Centre', true]);
// The Shaw footbridge is an optional continuation for residents.
// Never route through the blocks as a public shortcut.
doors(105, 'Yat Sen · high block',
  [106, 'Via the low block', 'Low block approach. Ask about access to the residents’ footbridge to Yat Sen Hall', true]);
doors(106, 'Low block · north',
  [105, 'Via Yat Sen Hall', 'High block approach at Yat Sen Hall. Ask about the residents’ footbridge to the low block and the 6/F entrance', true]);
for (const [id, label] of [[107, 'Block 1 · east'], [108, 'Block 2 · northeast']]) {
  doors(id, label, ['ih-fork', 'Residence Lane 2 · junction',
    'Shared meeting point by the Residence Lane 2 stairs. Follow the drive for your block', true]);
}
doors(129, 'South · covered bays',
  ['129-drive', 'Access drive', 'Approximate approach at the Water Sports Centre drive. Check entry at the gate', true]);
doors(136, 'Upper level · hotel drop-off',
  ['136-station', 'Station level · lower entrance',
    'Lower forecourt under the hotel, beside Cheng Yu Tung Building. Door position is approximate', true]);
doors(139, 'North entrance',
  [32, 'Via Lee Shau Kee', 'Lee Shau Kee west approach. Continue indoors via 2/F or 3/F', true]);
doors(145, 'Southeast · main',
  ['145-west', 'Adjacent west approach', 'Approach just west of the main entrance. Check access', true]);
doors(155, 'Main entrance · steps',
  ['155-uphill', 'Uphill · glass doors', 'Glass doors farther up Station Road. Check access before visiting', true]);
doors(154, 'South · YIA link',
  ['154-north', 'North end', 'North end of the building. Check the entrance level']);
// A shared arrival is an outdoor meeting point. Never join the two
// buildings through an inferred internal corridor.
for (const [id, label] of [[156, 'Greenberg · south'], [157, 'High block · north'],
  ['Morningside College Dining Hall', 'Dining hall approach']]) {
  doors(id, label, ['morningside-drive', 'College approach',
    'Approximate approach at the Morningside drive. Check access before entering the court', true]);
}
for (const [id, label] of [[158, 'Ho Tim · north'], [159, 'Lee Quo Wei · west']]) {
  doors(id, label, ['shho-drive', 'S.H. Ho · shared drive',
    'Shared entrance drive for Ho Tim and Lee Quo Wei halls. Check which level to use', true]);
}
for (const [id, label] of [[162, 'Ina Ho · east court'], [163, 'Hostel · west court'],
  [172, 'Marina Tse Chu approach'], ['Feng Yu Building', 'Feng Yu approach']]) {
  doors(id, label, ['cw-drive', 'College forecourt',
    'Approach to the C.W. Chu College forecourt from the north. Check in before entering', true]);
}

// Use the documented common entrance by default. The wing-side stop
// remains selectable without claiming there is another public lobby.
function shared(id, host, label, note, wing) {
  const key = 'place-' + id;
  options.set(key, [
    { key: 'place-' + host, label, note },
    { key, label: wing, manual: true },
  ]);
}
// The CUHK facilities directory lists these venues inside the host
// buildings. The venue pin can be far from the entrance to its host.
shared(45, 44, 'Esther Lee · north entrance',
  'North entrance of Esther Lee Building. Follow directions inside to Lee Hysan Concert Hall on LG', 'East steps · meeting point');
shared(47, 51, 'Sino Building · east',
  'Enter Sino Building and continue indoors via 3/F to Li Wai Chun Building', 'Covered lane · meeting point');
options.get('place-47').push({
  key: 'place-47-bank', label: 'South · bank steps', manual: true,
  note: 'Steps to the bank entrance. For teaching rooms, use Sino Building and continue via 3/F',
});
shared('Li Koon Chun Hall', 51, 'Sino Building · east',
  'East steps at Sino Building. Ask inside for Li Koon Chun Hall', 'Covered passage · meeting point');
shared('Si Yuan Amenities Centre', 93, 'T.C. Cheng · lecture theatre side',
  'T.C. Cheng Building entrance by the lecture theatres. Continue inside to Si Yuan Amenities Centre on LG', 'College court · meeting point');

// The lecture hall is enclosed by both Science Centre wings. End at a
// frontage, leaving the level and room-specific connection to the visitor.
const kao = 'Charles Kuen Kao Building';
const maLin = 'Ma Lin Building';
const lecture = 'Science Centre Lecture Hall';
const northScience = [kao, 'North · Charles Kuen Kao', entrances[kao], true];
const southScience = [maLin, 'South · Ma Lin', entrances[maLin], true];
doors(15, 'South Block · west end', northScience, southScience);
doors(kao, 'North · upper road', southScience);
doors(maLin, 'South · drive', northScience);
options.set('place-' + lecture, [
  { key: 'place-' + kao, label: northScience[1],
    note: 'North steps at Charles Kuen Kao Building. Check your lecture theatre number and floor inside Science Centre' },
  { key: 'place-' + maLin, label: southScience[1], manual: true,
    note: 'South approach at Ma Lin Building. Check your lecture theatre number and floor inside Science Centre' },
  { key: 'place-' + lecture, label: 'Upper road · meeting point', manual: true },
]);
shared(37, '37-east', 'East · entrance steps',
  'Use the gap at the north end of the guardrail. Turn left along the raised walk, then right up the entrance steps', 'West · hillside lane');
shared(165, 167, 'East Wing · both hostels',
  'East Wing approach for the shared UG/F hostel entrance. Check access', 'West Wing approach');
for (const [id, wing] of [[169, 'Dorothy and Ti-Hua Koo'], [170, 'North Block']]) {
  shared(id, 'lee-lobby', 'College main lobby',
    'Lee Woo Sing entrance court. Continue to the Anita Leung Fung Yee Lobby on G/F for both blocks', wing + ' approach');
}
options.set('place-171', [
  { key: 'place-5', label: 'University Library · main', note: entrances[171] },
  { key: 'place-5-side', label: 'Library · north of main doors', manual: true,
    note: 'Side entrance at University Library. Check opening hours and card access for the extension' },
]);

export function entranceChoices(id) {
  return options.get(id) || [{ key: id }];
}

export function entranceNote(id, access = id) {
  if (!id.startsWith('place-')) return null;
  const key = id.slice(6);
  if (outdoor.has(key)) return 'Approximate approach to the grounds';
  if (access !== id) {
    const choice = options.get(id)?.find(c => c.key === access);
    if (choice) return choice.note;
  }
  const guide = entranceGuide(id);
  const approach = entrances[key];
  if (!guide) return approach || 'Approximate approach. Check the entrance on arrival';
  const reference = tactileGuide(id);
  const extra = reference ? '. CUHK (2021) also lists ' + reference.text : '';
  return (approach || 'Approximate approach') + '. CUHK (' + guide.year + ') lists ' + guide.text + extra;
}

// Link to CUHK on demand, without fetching gallery assets during startup.
export function guideForArrival(id, access, language) {
  // Both wings lead to the same theatre directory, even when the user
  // explicitly chooses a different entrance.
  if (id === 'place-' + lecture) return arrivalGuide(id, language);
  return arrivalGuide(access, language) || arrivalGuide(id, language);
}

export function arrivalGuide(access, language = 'en') {
  const en = language === 'en';
  const locale = en ? 'en' : language === 'zh-Hans' ? 'sc' : 'tc';
  if (access === 'place-22') return 'https://www.umso.cuhk.edu.hk/location-of-umso/';
  if (access === 'place-10' || access === 'place-141') {
    return `https://www.artmuseum.cuhk.edu.hk/${en ? 'en' : 'zh'}/visit/direction/`;
  }
  if (access === 'place-43' || access === 'place-151') return 'https://www.iseis.cuhk.edu.hk/en/contact.html';
  if (access === 'place-45') return 'https://www.ccc.cuhk.edu.hk/en/content.php?wid=869';
  if (access === 'place-78') return 'https://www.ccc.cuhk.edu.hk/en/content.php?wid=1479';
  if (access === 'place-87') return 'https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/buildings-and-facilities/';
  if (access === 'place-131') return 'https://www.grm.cuhk.edu.hk/en/about/faci/';
  if (access === 'place-142') return 'https://emo.cuhk.edu.hk/emo-frontdesk/';
  if (access === 'place-Lions Pavilion' && locale === 'sc') {
    return 'https://www.cpr.cuhk.edu.hk/sc/press/i%c2%b7care-floral-festival-flowers-to-be-grown/';
  }
  if (access === 'place-Lions Pavilion') return 'https://www.ccc.cuhk.edu.hk/attachment/publication/1789746182IsfJa.pdf#page=8';
  if (access === 'place-76') {
    return locale === 'sc' ? 'https://translate.itsc.cuhk.edu.hk/uniTS/www.ccc.cuhk.edu.hk/sc/content.php?wid=2239'
      : `https://www.ccc.cuhk.edu.hk/${locale}/content.php?wid=2239`;
  }
  if (access === 'place-179') return 'https://www.ccc.cuhk.edu.hk/en/content.php?wid=1283';
  if (access === 'place-34') return 'https://www.cse.cuhk.edu.hk/about/visiting-us/';
  if (access === 'place-178') return 'https://www.ccc.cuhk.edu.hk/en/content.php?wid=1287';
  if (access === 'place-Mona Shaw Hall') return `https://www.shaw.cuhk.edu.hk/${en ? 'en' : 'zh'}/content/introduction`;
  if (access === 'place-mona-passage') return 'https://www.cdo.cuhk.edu.hk/portfolio/student-hostel-at-shaw-college/';
  if (access === 'place-Choi Kai Yau Residence' || access === 'place-choi-court') return `https://www.cpr.cuhk.edu.hk/${locale}/press/newly-completed-cuhk-choi-kai-yau-residence-wins-hkia-medal-of-the-year-cuhk-honoured-for-the-second-consecutive-year-as-hillside-design-harmonises-with-nature/`;
  if (access === 'place-University Fitness Room') return 'https://www.peu.cuhk.edu.hk/en/facilities/fitness-room/';
  if (access === 'place-99-minibus') return 'https://transport.cuhk.edu.hk/wp-content/uploads/documents/PSLB.pdf';
  if (access === 'place-99-shuttle') return 'https://transport.cuhk.edu.hk/wp-content/uploads/documents/Shuttle.pdf';
  if (access === 'place-133' || access === 'place-field-verge') return 'https://www.peu.cuhk.edu.hk/en/facilities/outdoor-sports-facilities/sir-philip-haddon-cave-sports-field/';
  if (access === 'place-149') return 'https://www.iseis.cuhk.edu.hk/en/facilities.html';
  if (access === 'place-Dangerous Goods Stores') return 'https://www.cdo.cuhk.edu.hk/portfolio/construction-of-new-dg-stores-for-compressed-gases-on-campus/';
  if (access === 'place-Centralized General Research Laboratory Complex (Block 2)') return `https://www.cpr.cuhk.edu.hk/${locale}/press/cuhk-hosts-aoe-symposium-on-plant-vacuole-biology-and-biotechnology-and-unveils-hong-kongs-first-minflux-microscope-combining-advanced-imaging-and-plant-biology-to-drive-sustainable-agricultu/`;
  if (access === 'place-' + kao || access === 'place-' + maLin) return `https://www.sci.cuhk.edu.hk/${en ? '' : language.toLowerCase() + '/'}faculty/contact-us/`;
  if (access === 'place-' + lecture) {
    return `https://www.avsu.cuhk.edu.hk/${en ? 'en' : 'zh-hant'}/classroom_service/middle_level_rooms/3/`;
  }
  if (access === 'place-23' || access === 'place-25') return 'https://www.cuhk.edu.hk/ugh/Guest-house/policy.html';
  if (access === 'place-105' || access === 'place-106') return 'https://www.shaw.cuhk.edu.hk/en/node/427';
  if (['place-26', 'place-27', 'place-107', 'place-108', 'place-ih-fork', 'place-116', 'place-160'].includes(access)) {
    return `https://lces.osa.cuhk.edu.hk/${en ? '' : locale + '/'}cultural-hubs/international-house/`;
  }
  if (access === 'place-172' || access === 'place-Feng Yu Building') {
    return `https://cwchu.cuhk.edu.hk/${en ? '' : locale + '/'}about-cw-chu-college/college-premises/`;
  }
  if (access === 'place-Morningside College Dining Hall') return 'https://www.morningside.cuhk.edu.hk/student-life/dining';
  if (access === 'place-lee-lobby') return 'https://www.ws.cuhk.edu.hk/campus-introduction/';
  if (access === 'place-110') return 'https://www.pgh.cuhk.edu.hk/hostels-and-facilities/jcpgh-4-6/';
  if (access === 'place-174') return 'https://www.pgh.cuhk.edu.hk/hostels-and-facilities/jcpgh-2-3/';
  return null;
}

export function buildingPhoto(id) {
  if (id === 'place-10') return 'https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/06/DSC_1704-scaled.jpg';
  if (id === 'place-77') return 'https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/LG-Reception-Innoport.jpg';
  if (id === 'place-152') return 'https://www.cpr.cuhk.edu.hk/wp-content/uploads/Photo-of-Lo-Kwee-Seong-Integrated-Biomedical-Sciences-Building-1024x576.jpg';
  if (id === 'place-160') return 'https://lces.osa.cuhk.edu.hk/wp-content/uploads/7.-IH3-1.jpg';
  if (id === 'place-179') return 'https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/03/Chung-Chi-Student-Development-Complex-20221101-2.jpg';
  if (id === 'place-178') return 'https://www.ccc.cuhk.edu.hk/attachment/upload/files/Current%20Students/Facilities/Amenities%20%26%20Service%20Buildings/CCSDC/LFY-1.jpg';
  if (id === 'place-Choi Kai Yau Residence') return 'https://www.cpr.cuhk.edu.hk/wp-content/uploads/newscentre/pressrelease/06_UC-Choi-Kai-Yau-Residence_XU-Liang-Leon_entrance-night.jpg';
  if (id === 'place-Mona Shaw Hall') return 'https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/05/Mona-Shaw-Hall-scaled.jpg';
  if (id === 'place-University Fitness Room') return 'https://www.cdo.cuhk.edu.hk/wp-content/uploads/2019/07/Extension-of-University-of-Sport-Centre-1.jpg';
  if (id === 'place-Dangerous Goods Stores') return 'https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/06/Item-4-DG-Store-1.jpg';
  if (id === 'place-Si Yuan Amenities Centre') return 'https://www.cuhk.edu.hk/english/images/campus/photos/large/facilities/37.jpg';
  if (id === 'place-105') return 'https://www.shaw.cuhk.edu.hk/sites/default/files/share/images/facilities_hostels/student-hostel-1.jpg';
  if (id === 'place-107' || id === 'place-108' || id === 'place-ih-fork') {
    return 'https://lces.osa.cuhk.edu.hk/wp-content/uploads/12.-IH1-1.jpg';
  }
  if (id === 'place-116') return 'https://lces.osa.cuhk.edu.hk/wp-content/uploads/1.-IH6-1-rotated.jpeg';
  if (id === 'place-lee-lobby') return 'https://www.ws.cuhk.edu.hk/wp-content/uploads/2025/01/College-Main-Entrance-2023-Scaled.jpg';
  const key = Number(id.slice(6));
  if (!photos.has(key)) return null;
  const size = [173, 174].includes(key) ? '' : 'large/';
  const image = key === 160 ? 28 : key;
  return 'https://www.cuhk.edu.hk/english/images/campus/photos/' + size + 'buildings/' + image + '.jpg';
}
