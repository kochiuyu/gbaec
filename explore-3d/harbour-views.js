/** Cameras, label pins and starting points in survey metres. Open water and
 * island views share an explicitly named mainland start for Ground view. */
import { surveyToScene } from './campus.js';
import data from './data/tolo-harbour.json' with { type: 'json' };

const promenade = [-2670,-1567.6];
const tower = [-2480,-1624];
const pak = [-554,-186];

function xyz([east,south,h]) {
  const [x,z] = surveyToScene(east,south);
  return [x,h*.55,z];
}

function view(id,title,eye,focus,lift,range,start,fov=46) {
  return {
    id, title, help:title, kicker:'Scenic', scene:'route', t:.7, campus:true, scenic:true,
    orbit:{pos:xyz(eye),look:xyz(focus),fov},
    harbour:{anchor:xyz([focus[0],focus[1],lift]), range, start:start || promenade,
      walkName:start ? title : 'Tai Po Waterfront Park'},
  };
}

export const harbourViews = [
  view('tolo-harbour','Tolo Harbour',[1150,1320,1620],[-760,-1320,0],14,3200,null,56),
  view('tai-po','Tai Po Waterfront Park',[-2240,-1130,412],[-2480,-1740,9],37,3000,promenade,51),
  view('pak-shek-kok','Pak Shek Kok Promenade',[155,95,205],[-520,-140,5],17,2000,pak,48),
  view('tai-po-market','Tai Po Market Station',[-3270,-1220,144],[-3490,-1045,11],29,780,null,50),
  view('lam-tsuen','Lam Tsuen River',[-2470,-1305,159],[-2831,-1557,5],18,1000,[-2836,-1517]),
  view('lookout-tower','Spiral Lookout Tower',[-2421,-1609,38],[-2514,-1661,17],40,570,tower,40),
  view('water-feature','Central Water Feature',[-2532,-1693,36],[-2594,-1738,13],25,245,[-2584,-1725]),
  view('park-theatre','Amphitheatre',[-2590,-1798,37],[-2649,-1794,15],27,345,[-2626,-1785]),
  view('model-boat','Model Boat Pool',[-2598,-1888,48],[-2646,-1914,7],18,220,[-2640,-1898]),
  view('bowling-greens','Bowling Greens',[-2636,-1833,82],[-2710,-1913,6],17,335,[-2682,-1892]),
  view('fitness-trail','Jogging Track / Fitness Trail',[-2633,-1628,112],[-2769,-1772,5],16,407,[-2773,-1780],50),
  view('tai-po-promenade','Tai Po Waterfront Promenade',[-2000,-1848,52],[-2098,-1933,4],12,477,[-2124,-1933],49),
  view('formal-garden','Formal Garden',[-1814,-1881,58],[-1835,-2010,5],15,420,[-1835,-2057],49),
  view('park-terrace','Viewing Terrace',[-1662,-1821,42],[-1753,-1914,6],14,405,[-1764,-1917]),
  view('tolo-corner','Tolo Corner',[-1164,-1726,31],[-1209,-1776,5],15,960,[-1200.06,-1765.35]),
  view('tai-po-innopark','Tai Po INNOPARK',[-1160,-1495,311],[-1855,-2340,15],71,1680,null,51),
  view('centre-island','Centre Island',[1420,44,213],[1792,-449,6],55,2120,null,49),
  view('yim-tin-tsai','Yim Tin Tsai',[470,-1120,462],[1004,-1807,52],140,2600,null,52),
  view('ma-shi-chau','Ma Shi Chau',[1360,-1115,430],[2440,-2040,54],135,2700,null,52),
];

// Frame both the road and the estate, but pin the name to the bend.
const yauKing = view('yau-king-lane','Yau King Lane',[-340,874,125],[-422,751,4],6,560,[-440,771],47);
yauKing.harbour.anchor = xyz([...data.approaches[0].at(-2),6]);

// Start on the actual public deck or an outdoor approach. Camera and
// walking locations are independent so labels can sit over the landmark.
export const districtViews = [
  yauKing,
  view('lake-egret','Lake Egret',[-1320,-398,211],[-1536,-173,5],10,640,[-1614,-67.27,4],50),
  view('tolo-harbour-garden','Tolo Harbour Garden (Zone 3)',[-1568,-636,123],[-1702,-487,4],8,408,[-1718,-483.38,3],46),
  view('tolo-pond','Tolo Pond',[-660,-510,190],[-908,-284,4],9,555,[-900,-439,6],49),
  view('pak-shek-kok-east','Pak Shek Kok Waterfront',[600,190,325],[238,500,13],30,1050,[331.2,502.6],48),
  view('twin-bridges','Twin Bridges',[1055,3400,207],[953,3588,12],27,1230,[873.7,3519.7,5],53),
  view('penfold-tunnel','Penfold Park Access Tunnel',[-74,4029,68],[-25,3983,13],19,390,[-16.46,3971.42,2,15.16],47),
  view('penfold-park','Penfold Park',[411,4378,305],[129,4180,12],49,1280,[129,4180,12],50),
  view('hong-kong-sports-institute','Hong Kong Sports Institute',[-88,4964,236],[-303,4750,16],54,1100,[-271.1,4786.8,7],50),
  view('tai-po-centre-bridge','Tai Po Centre Footbridge',[-3478,-1615,100],[-3600,-1720,7],20,537,[-3600,-1760,3,10.3],45),
  view('lam-tsuen-bridge','Lam Tsuen River Footbridge',[-4143,-1754,83],[-4081,-1665,6],19,536,[-4085.5,-1679,4],42),
  // Aim up the left lane from the flat apron, before the steps narrow.
  view('yuen-shin-park','Yuen Shin Park',[-2991,-1736,68],[-2910,-1680,10],21,385,[-2959.7,-1695.63,2],47),
  view('yuen-shin-road','Yuen Shin Road Bridge',[-2731,-1558,85],[-2827,-1552,6],14,472,[-2827.3,-1552,2],52),
  view('shan-tong-bridge','Shan Tong Road Footbridge',[-3428,-894,79],[-3512,-807,6],22,438,[-3520.94,-824.44,3],46),
  view('tai-po-sports-ground','Tai Po Sports Ground',[-4151,-2077,195],[-4346,-2224,9],34,901,[-4342.5,-2315.75,6],50),
];

// The reference point chooses a representative block within the estate.
// Use its surveyed roof core for the actual pin, not the estate centroid
// (often a courtyard, river bank or shopping centre).
function estate(id, title, east, south, dx, dz, range) {
  const blocks = data.blocks.filter(block => block[3]?.[0] === id);
  const distance = ([,,,profile]) => Math.hypot(profile[3]-east, profile[4]-south);
  const [,,,profile] = blocks.reduce((a,b) => distance(a) < distance(b) ? a : b);
  const [,,top,x,z] = profile;
  const height = Math.hypot(dx,dz)*.43;
  const wp = view(id,title,[x+dx,z+dz,top+height],[x,z,top*.62],top+3,range,null,48);
  wp.harbour.estate = true;
  return wp;
}

export const taiPoEstates = [
  estate('chung-nga', 'Chung Nga Court', -3495, -2710, 150, 112, 390),
  estate('elegance', 'Elegance Garden', -3760, -1004, 131, 147, 365),
  estate('fortune-plaza', 'Fortune Plaza', -3750, -1928, 83, 159, 350),
  estate('fu-heng', 'Fu Heng Estate', -3445, -2410, 234, 211, 740),
  estate('fu-shin', 'Fu Shin Estate', -2990, -1970, 256, 147, 830),
  estate('fu-tip', 'Fu Tip Estate', -2890, -3100, 189, 278, 810),
  estate('jade-plaza', 'Jade Plaza', -3740, -1980, 75, -143, 354),
  estate('kwong-fuk', 'Kwong Fuk Estate', -3140, -1540, 257, -152, 820),
  estate('ming-nga', 'Ming Nga Court', -3008, -1840, 111, 141, 568),
  estate('plover-cove', 'Plover Cove Garden', -3680, -1548, 132, -144, 453),
  estate('sun-hing', 'Sun Hing Garden', -3196, -2040, 170, 66, 390),
  estate('tai-po-centre', 'Tai Po Centre', -3515, -1830, 157, 274, 800),
  estate('tai-po-plaza', 'Tai Po Plaza', -3504, -1963, 158, 133, 405),
  estate('tai-yuen', 'Tai Yuen Estate', -3543, -2260, 80, 234, 620),
  estate('paragon', 'The Paragon', -3167, -849, 88, -89, 346),
  estate('ting-nga', 'Ting Nga Court', -3868, -2190, 90, 104, 320),
  estate('uptown-plaza', 'Uptown Plaza', -3620, -924, 107, -180, 550),
  estate('wan-tau-tong', 'Wan Tau Tong Estate', -3680, -835, 121, 128, 470),
  estate('wang-fuk', 'Wang Fuk Court (2024)', -2950, -1244, 173, 107, 485),
  estate('yat-nga', 'Yat Nga Court', -3778, -889, 110, 147, 350),
  estate('yee-nga', 'Yee Nga Court', -3144, -2163, 171, -108, 412),
];

// Keep the cameras on the rail corridor or above the adjacent roofs.
// Walking starts are exterior paths, independent of the elevated label pins.
export const maOnShanViews = [
  view('ma-on-shan-town','Ma On Shan',[1520,540,1240],[2750,1620,50],172,1620,[2717,1143.8],54),
  view('tai-shui-hang-station','Tai Shui Hang Station',[2010,3100,160],[1885,2947,16],35,815,[1863.2,3082.95,2,4.44],51),
  view('heng-on-station','Heng On Station',[2140,2175,155],[2188,1959,17],30,785,[2223.1,1954.14,2,4.44],50),
  view('ma-on-shan-station','Ma On Shan Station',[3038,1093,179],[2792,1151,21],38,1060,[2785.4,1145.1,2,10.5],53),
  view('wu-kai-sha-station','Wu Kai Sha Station',[3942,514,157],[4054,668,22],36,980,[4047.4,652,2,10.5],52),
  view('ma-on-shan-bridges','Ma On Shan Plaza footbridges',[2942,1087,150],[2781,1126,16],25,295,[2781.9,1130.2,4,10.5],53),
  view('ma-on-shan-library','Ma On Shan Public Library',[2540,936,142],[2657.7,1008.4,12],25,345,[2641.77,1034.71,2,4.44],30),
  view('ma-on-shan-park','Ma On Shan Park',[2637,778,169],[2745,930,5],13,456,[2763.74,1000.5,2,4.44],45),
  view('marine-square','Marine Square',[2697,812,173],[2755,810,5],12,140,[2753.5,844.7,0,4.44],22),
  view('ma-on-shan-maze','Ma On Shan Park Maze',[2704,847,172],[2751.6,874.1,5],9,125,[2736.95,887.38,1,4.92],22),
  view('ma-on-shan-pool','Ma On Shan Swimming Pool',[2677,790,131],[2580,925,10],24,385,[2589.24,959.8,2,4.44],43),
  view('ma-on-shan-sports-centre','Ma On Shan Sports Centre',[2700,935,135],[2579.7,1016.9,13],31,405,[2623.68,1009.33,2,4.44],37),
  view('wu-kai-sha-bridge','Double Cove footbridge',[3906,568,165],[4037,607,14],25,288,[4034.2,594.9,4,10.5],51),
  view('chevalier-garden','Chevalier Garden',[1710,3308,221],[2030,3478,38],73,735,[2031.3,3451.7]),
  view('yan-on-estate','Yan On Estate',[1880,2470,207],[2189,2285,72],120,575,[2148.3,2369.4]),
  view('yiu-on-estate','Yiu On Estate',[2410,1520,240],[2638,1806,60],110,720,[2685.8,1796.2]),
  view('kam-ying-court','Kam Ying Court',[3012,1575,209],[3268,1421,60],113,610,[3223,1437]),
  view('saddle-ridge-garden','Saddle Ridge Garden',[3640,897,213],[3603,1217,65],110,659,[3577.4,1196.4]),
  view('lee-on-estate','Lee On Estate',[3630,850,215],[3847,1017,67],115,620,[3816.6,1045.2]),
  view('monte-vista','Monte Vista',[4176,1108,194],[3986,925,52],97,520,[3957.1,841.4]),
  view('lake-silver','Lake Silver',[4250,508,257],[4050,706,84],145,646,[4018.6,643.3]),
  view('double-cove','Double Cove',[3530,379,272],[3887,482,70],126,855,[3857.2,539.5]),
];
