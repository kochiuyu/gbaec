/** Cameras, label pins and starting points in survey metres. Open water and
 * island views share an explicitly named mainland start for Ground view. */
import { surveyToScene } from './campus.js';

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
  view('park-terrace','Viewing Terrace',[-1662,-1821,42],[-1753,-1914,6],14,405,[-1754,-1907]),
  view('tolo-corner','Tolo Corner',[-1075,-1643,52],[-1211,-1771,5],15,960,[-1220,-1767]),
  view('tai-po-innopark','Tai Po INNOPARK',[-1160,-1495,311],[-1855,-2340,15],71,1680,null,51),
  view('centre-island','Centre Island',[1420,44,213],[1792,-449,6],55,2120,null,49),
  view('yim-tin-tsai','Yim Tin Tsai',[470,-1120,462],[1004,-1807,52],140,2600,null,52),
  view('ma-shi-chau','Ma Shi Chau',[1360,-1115,430],[2440,-2040,54],135,2700,null,52),
];
