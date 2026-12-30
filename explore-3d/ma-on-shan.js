/** Opposite bank of Tolo Harbour. All geometry below uses survey metres.
 * The coast and town share a single transform, including the terrain grid.
 * See tools/bake_ma_on_shan.py for the three source building layers.
 */
import { apartmentMap, addCentreGardens, centreTowers, towerRoof, centreShopfront, at as centreAt, local as centreLocal } from './ma-on-shan-centre.js';
import { civicShore, civicTown, civicSquare, squareRoutes } from './ma-on-shan-civic.js';
import { swimmingComplex, poolTown, poolShore, poolWalks, enclosure } from './ma-on-shan-pool.js';
import { approachClear, streetClear, streetDetails, taiShuiHang, flyoverStreets, wuKaiShaBypass, surfaceStreet } from './ma-on-shan-streets.js';
import { beachPath, wuKaiShaBay } from './ma-on-shan-bay.js';
import { addWoodland, canopyTexture, treeInstances } from './ma-on-shan-woodland.js';
import { additionalCores, inlandTones, shoreTones, liftHouse, villageRoof, podiumGardens, lakeClubhouses } from './ma-on-shan-estates.js';
import { stadiumClear, grandstand, sportsGround, sportCourt } from './ma-on-shan-sports.js';
import { recreationCourts, recreationGround, neighbourhoodGardens, parkTrees, clearPark } from './ma-on-shan-recreation.js';
import { marineSquare } from './marine-square.js';
import { maOnShanPark, gardenClear } from './ma-on-shan-park.js';
import { stationStreet, streetEnds, cityOpening } from './sai-sha.js';
import { onChunStreet, streetAxes, parkSidewalks } from './on-chun.js';
import * as THREE from 'three';
import { stops, tracks, rise } from './tuen-ma-line.js';
import { addStationWalks, stations } from './station-walks.js';
import survey from './data/ma-on-shan.json' with { type: 'json' };
import inland from './data/ma-on-shan-town.json' with { type: 'json' };
import links from './data/ma-on-shan-bridges.json' with { type: 'json' };

const LEVEL = 4;
const sand = 0xd9ceb0;
const path = 0xe2d8c3;

// One repeating bay per storey. Mipmaps blend the windows at campus
// distances without drawing thousands of individual balcony rails.
export function windows() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fcfaf5';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#728b9d';
  ctx.fillRect(7, 9, 50, 38);
  ctx.fillStyle = '#536879';
  ctx.fillRect(7, 9, 50, 6);
  ctx.fillStyle = '#d8e3e5';
  ctx.fillRect(30, 9, 4, 38);
  ctx.fillRect(7, 39, 50, 3);
  ctx.fillStyle = '#b9b8b0';
  ctx.fillRect(0, 57, 64, 5);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Batch by finish. Ring vertices stay in survey order so even the small
// re-entrant corners of the cruciform housing blocks have their own normals.
export function batch(parent, name, map = null) {
  const positions = [], colors = [], uv = [], indices = [];
  const color = new THREE.Color();
  let lastTint;
  // The optional third coordinate lifts a pitched ring's rim. Both
  // faces and the fascia use the same elevation at a shared corner.
  function vertex([x, z, rise = 0], y, tint, u = 0, v = 0) {
    positions.push(x, y + rise, z);
    // A panel's four corners share the same sRGB-to-linear conversion.
    if (lastTint !== tint) {
      color.setHex(tint);
      lastTint = tint;
    }
    colors.push(color.r, color.g, color.b);
    if (map) uv.push(u, v);
  }
  const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function face(ring, y, tint, holes = [], gridAngle) {
    const base = positions.length / 3;
    const outline = loop => loop.map(([x, z]) => new THREE.Vector2(x, z));
    const add = p => {
      if (gridAngle == null) return vertex(p, y, tint);
      const u=Math.cos(gridAngle)/.6, v=Math.sin(gridAngle)/.6;
      vertex(p,y,tint,p[0]*u+p[1]*v,p[1]*u-p[0]*v);
    };
    for (const p of ring) add(p);
    for (const hole of holes) for (const p of hole) add(p);
    // Roads, paths and rail spans are mostly convex quadrilaterals.
    // Emit the exact diagonal and winding of Three's triangulator for
    // both orientations, including tilted spans with different heights.
    if (ring.length===4 && !holes.length) {
      const [a,b,c,d]=ring;
      const p=turn(a,b,c), q=turn(b,c,d), r=turn(c,d,a), s=turn(d,a,b);
      if (p>0 && q>0 && r>0 && s>0) {
        indices.push(base+2,base,base+3,base,base+2,base+1);
        return;
      }
      if (p<0 && q<0 && r<0 && s<0) {
        indices.push(base+1,base+3,base,base+3,base+1,base+2);
        return;
      }
    }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outline(ring), holes.map(outline))) {
      indices.push(base + a, base + c, base + b);
    }
  }
  function panel(a, b, low, high, finish, width = 0, floors = 0) {
    const j = positions.length / 3;
    vertex(a, low, finish);
    vertex(b, low, finish, width);
    vertex(b, high, finish, width, floors);
    vertex(a, high, finish, 0, floors);
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  function sides(ring, low, high, tint, palette) {
    const floors = Math.max(1, Math.round((high - low) / 3.1));
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const width = Math.max(1, Math.round(length / 3.7));
      const solid = palette && length < 2.6;
      const finish = !palette ? tint : solid ? palette[1] : length < 5 ? palette[2] : tint;
      panel(a, b, low, high, finish, solid ? 0 : width, floors);
    }
  }
  function finish(unlit = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    if (map) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const Material = unlit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    const mesh = new THREE.Mesh(g, new Material({ vertexColors: true, map, side: THREE.DoubleSide }));
    // Match the light campus facades even when the western faces are
    // backlit by the morning sun. Keep the normal daylight shading.
    mesh.material.toneMapped = false;
    if (!unlit) mesh.material.color.multiplyScalar(map ? 2.9 : 1.6);
    mesh.name = name;
    mesh.userData.noCast = true;
    parent.add(mesh);
  }
  function slope(a, b, peak, low, high, tint) {
    const j = positions.length / 3;
    vertex(a, low, tint);
    vertex(peak, high, tint);
    vertex(b, low, tint);
    indices.push(j, j+1, j+2);
  }
  // Arbitrary 3D sections, including vertical and folded surfaces
  // that cannot be triangulated as horizontal map footprints.
  function quad(a,b,c,d,tint) {
    const j=positions.length/3;
    for (const v of [a,b,c,d]) vertex([v.x,v.z],v.y,tint);
    indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  return { face, sides, slope, panel, quad, finish };
}

// Share one neutral window grid across all non-specialist blocks.
// Individual buildings supply the wall tint and service bay accents.
function estateWindows() {
  const map=apartmentMap(windows,[null,0xfdfbf7,0xe4e4df,0x38505e,0xc1c7c6]);
  map.repeat.set(1/3,1/4);
  return map;
}

// Survey rings often have narrow returns between banks of windows.
// Keep those returns solid and carry the estate accent up the corner bays.
function* addEstates(town, deck, project, scale, grid) {
  const walls = batch(town, 'ma-on-shan-facades', grid);
  const apartments=centreTowers(town,deck,survey.blocks,batch,windows);
  const towers = new Map();
  const labels = [];
  for (const estate of survey.estates) {
    for (const [id, e, s, radius] of estate.towers) {
      towers.set(id, { estate, e, s, radius });
    }
    const [id, e, s] = estate.towers[0];
    const [x, z] = project(e, s);
    const y = (LEVEL + survey.blocks[id][0] + 6) * scale;
    labels.push({ text: estate.name, pos: [x, y, z], tier: estate.tier, roof: id });
  }

  const finishes = [0xecd5bd, 0xf5e8d7, 0xdbe7e9, 0xf3dcc7, 0xf7f2e8, 0xd3e0d9];
  function addBlock([height, ring], id) {
    if (id===61) return grandstand(deck,ring,LEVEL+height,rectangle);
    if (id===246 || id===poolShore || civicShore.has(id)) return;
    const [e, s] = ring[0];
    const tower = towers.get(id);
    const palette = tower?.estate.palette ?? shoreTones.get(id);
    const tint = palette?.[0] ?? finishes[(Math.floor(s / 218) + Math.floor(e / 245)) % finishes.length];
    const roof = LEVEL + height;
    const parapet = roof - (height > 40 ? 2.6 : 1.2);
    const shopping=[194,22,220,215].includes(id);
    const base=tower && apartments.tower(tower.estate.name,ring,parapet,survey.stationTowers[id]?.[0]);
    if (shopping) {
      centreShopfront(deck,id,ring,parapet,upper-.04,soffit,cityOpening);
      galleryWalls(deck,links.cuts['shore-'+id]??[[...ring,ring[0]]],id===22?0xc5afa5:pearl);
    } else if (!stationBlocks.has(id)) {
      facade(walls,deck,'shore-'+id,ring,base??parapet,tint,palette);
    }
    if (!base) deck.sides(ring, parapet, roof, shopping ? pearl : tint);
    deck.face(ring, roof, height > 40 ? 0xdad9d2 : 0xbabdbb);
    if (tower) {
      // A narrow paved apron at the base keeps towers from meeting raw
      // grass. Shared podiums naturally conceal it below their roofs.
      const apron = ring.map(([x,z]) => [x + (x - tower.e)*.28, z + (z - tower.s)*.28]);
      deck.face(apron, LEVEL + .12, 0xbebbb0);
    }
    if (!tower) {
      const core=additionalCores[id];
      if(core) liftHouse(deck,rectangle,ring,...core,roof,2.6,palette ?? [tint,0xc8c8bf]);
      return;
    }

    if(base) {
      towerRoof(deck,rectangle,id,tower.estate.name,tower.e,tower.s,roof,ring);
      return;
    }

    // Local roof details sit inside the largest inscribed circle. The
    // cylindrical screens distinguish Sausalito along the southern bend.
    if (tower.estate.name !== 'Sausalito') {
      liftHouse(deck,rectangle,ring,tower.e,tower.s,tower.radius,roof,4,palette);
      return;
    }
    const core = oval(tower.e, tower.s, tower.radius, tower.radius,0,14);
    deck.sides(core, roof, roof + 3.2, 0x647276);
    deck.sides(core, roof + 3.2, roof + 4, tint);
    deck.face(core, roof + 4, 0xe5e3dc);
  }
  for (const [id,block] of survey.blocks.entries()) {
    if (id && id%48===0) yield;
    addBlock(block,id);
  }
  walls.finish();
  // Block 1 was supplied by the inland survey. It shares the same
  // podium, floor grid and rooftop equipment as the other three blocks.
  const [h,r,e,z]=inland.blocks[272], y=LEVEL+h;
  apartments.tower('The Tolo Place',r,y-2.6,survey.stationTowers['town-272'][0]);
  deck.face(r,y,0xdad9d2);
  towerRoof(deck,rectangle,'town-272','The Tolo Place',e,z,y,r);
  apartments.finish();
  return labels;
}

const heights = survey.heights.map(row => row.slice());
for (const [i,j,h] of inland.ridge) heights[j][i] = h;

// Match the NW-SE triangle split of the rendered massif when orbiting
// from the town to the slopes. A zero sample lies beneath the level shelf.
export function ridgeHeight(x,z) {
  const u = (x-survey.origin[0])/survey.step, v = (z-survey.origin[1])/survey.step;
  const i = Math.floor(u), j = Math.floor(v), a = heights[j], b = heights[j+1];
  if (!a || !b || i < 0 || i+1 >= a.length) return 0;
  const f = u-i, g = v-j;
  return (1-Math.max(f,g))*(a[i] || -3) + Math.min(f,g)*(b[i+1] || -3)
    + Math.abs(f-g)*((f>g ? a[i+1] : b[i]) || -3);
}

function ridge(project, scale) {
  const { step, origin } = survey;
  const positions = [], indices = [], uv = [];
  const cols = heights[0].length;
  heights.forEach((row, j) => row.forEach((h, i) => {
    // The first row below the deck closes the foot of the hills.
    const [x, z] = project(origin[0] + step * i, origin[1] + step * j);
    positions.push(x, (h || -3) * scale, z);
    uv.push((origin[0]+step*i)/.6,(origin[1]+step*j)/.6);
    if (!i || !j) return;
    const n = j * cols + i;
    indices.push(n - cols - 1, n - 1, n, n - cols - 1, n, n - cols);
  }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Offset a polyline by its local normal. The seawall turns almost 90°
// at the pools, so a constant easting offset would fold the path over.
export function offset(line, metres) {
  return line.map(([e, s], i) => {
    const prev = line[Math.max(i - 1, 0)], next = line[Math.min(i + 1, line.length - 1)];
    const a = Math.atan2(s - prev[1], e - prev[0]);
    const b = Math.atan2(next[1] - s, next[0] - e);
    if (!i || i === line.length - 1) {
      const angle = i ? a : b;
      return [e + metres * Math.sin(angle), s - metres * Math.cos(angle)];
    }
    // Intersect the two offsets, even when the adjoining spans differ
    // greatly in length. Bound the miter at tight garden path turns.
    const k = metres / Math.max(.5, 1 + Math.cos(a - b));
    return [e + (Math.sin(a) + Math.sin(b))*k, s - (Math.cos(a) + Math.cos(b))*k];
  });
}

export function oval(x, z, rx, rz, yaw = 0, count = 40) {
  return Array.from({ length: count }, (_, i) => {
    const a = i * 2 * Math.PI / count;
    const u = Math.cos(a) * rx, v = Math.sin(a) * rz;
    return [x + u * Math.cos(yaw) - v * Math.sin(yaw), z + u * Math.sin(yaw) + v * Math.cos(yaw)];
  });
}

// Aerial references in HK1980 survey metres. Set podium gardens on the
// roof of the supporting block. Ground-level courtyards share the land datum.
const GARDENS = [
  // centre, radii, bearing, podium height, water colour
  [2044, 1707, 27, 12, .32, 0, 0x5bafbf],  // Vista Paradiso
  [1971, 2201, 8, 18, .28, 23, 0x52abc0], // Oceanaire
  [1937, 2325, 11, 24, .29, 14.7, 0x55bfd3], // Ocean View
  [1919, 2440, 7, 10, .28, 22.3, 0x69c4d1], // La Costa
];

function addGardens(deck) {
  for (const [x, z, rx, rz, yaw, height, water] of GARDENS) {
    const y = LEVEL + height;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const point = (u, v) => [x + u*c - v*s, z + u*s + v*c];
    const rim = pad => Array.from({ length: 40 }, (_, i) => {
      const a = Math.PI * i / 20;
      // The two freeform family pools have joined lobes. The smaller
      // decks have a straighter lap section and rounded ends.
      const bulge = rx > rz ? 1 - .14 * Math.cos(4*a) : 1 + .09 * Math.cos(2*a);
      return point((rx + pad) * Math.cos(a), (rz + pad) * Math.sin(a) * bulge);
    });
    deck.face(oval(x, z, rx + 5, rz + 5, yaw), y + .25, 0xd9c8ae);
    deck.face(rim(1), y + .48, 0xf5f2e4);
    deck.face(rim(0), y + .65, water);
    for (const sign of [-1, 1]) {
      const [u, v] = point(sign * (rx + 2.5), 0);
      const bed = oval(u, v, 1.35, rz * .43, yaw, 12);
      deck.sides(bed, y + .25, y + 1.4, 0x476938);
      deck.face(bed, y + 1.4, 0x739643);
    }
  }
}

// Centre lines in the same HK1980 survey metres as the building rings.
// Traced against Lands Department WGS84 imagery and basemap (zoom 18),
// with park and promenade finishes from ground photos. Scenic only.
// Access roads around the municipal buildings, Ning Tai Road and estates.
// The two sides of Hang Fai Street diverge at the garden. The
// western arc of the Sai Sha Road roundabout stays outside the
// central cycleway, below the elevated rail alignment.
const ACCESS = [
  [[2204,1853],[2160,1841],[2108,1824],[2073,1815],[2053,1820],[2039,1838],[2029,1868],[2009,1954],[1986,2019],[1968,2050],[1955,2078]],
  [[1959,2089.7],[1986.2,2106.7],[2030.4,2125.1],[2059.9,2129.3],[2089.6,2128.3],[2092.3,2126.8]],
  [[1952.3,2113.1],[1971.2,2115],[2023.4,2136.4],[2053.9,2155.5],[2070.1,2173.2]],
  [[2064.3,2213],[2064.4,2200.2],[2060.9,2184.3],[2052.8,2167.6],[2023.4,2136.4]],
  [[1916,2097],[1904,2132],[1880,2182],[1866,2234],[1846,2318],[1829,2388],[1811,2461],[1799,2518],[1786.5,2580],[1782,2597],[1762,2659],[1740,2745],[1720,2801],[1698,2851],[1667,2912],[1632,2968],[1604,3010],[1563,3069],[1535,3107],[1530,3122],[1538,3137],[1566,3158]],
  [[1998,1986],[2030,1985],[2111,2014],[2126,2009],[2166,1928],[2204,1853]],
  [[2015,1619],[2228,1733],[2250,1721]],
  [[1866,2234],[1946,2256],[1972,2268],[1976,2289],[1946,2386],[1930,2405],[1899,2401],[1829,2388]],
  [[1806,2484],[1814.8,2485],[1919,2513.9],[1940.1,2525.8],[1968.5,2552.2],[1973.7,2555.1]],
  [[1974.5,2567],[1975,2587],[1981,2620],[1975,2678],[1962,2741],[1940,2804]],
  [[1775,2613],[1904,2664],[1912,2677],[1908,2716],[1859,2828],[1844,2845],[1825,2846],[1720,2801]],
  [[1912,2677],[1941.9,2593.2],[1958,2575.4],[1974.5,2567]],
  [[1844,2845],[1875,2820],[1914,2806],[1940,2804]],
];

// Ma On Shan Park and smaller gardens towards Tai Shui Hang.
const PATHS = [
  [[2803,878],[2780,893],[2770,918]],
  [[2823,884],[2838,853],[2876,843],[2882,845]],
  [[2240,1086],[2246,1113],[2250,1132],[2265,1144],[2293,1139],[2311,1145],[2321,1184],[2340,1197],[2371,1185],[2389,1201],[2393,1231],[2412,1247],[2448,1235],[2461,1253]],
  [[2240,1086],[2391,1183],[2450,1214],[2461,1253],[2477,1265]],
  [[2284,1117],[2298,1145],[2310,1193]],
  [[1918,1964],[1947,1969],[1972,1981],[1974,2002],[1956,2031],[1937,2049],[1919,2058],[1902,2061]],
  [[1902,2050],[1925,2010],[1952,2003],[1960,2017],[1956,2032]],
  [[1956,2032],[1929,2031],[1925,2010],[1936,1980],[1952,1983],[1956,1996],[1952,2003]],
  [[1928,1941],[1947,1945],[1963,1958],[1973,1954],[1983,1966],[1977,1976],[1958,1963],[1945,1968]],
  [[2015,1577],[2041,1593],[2061,1614],[2093,1626],[2111,1621],[2124,1632],[2146,1632],[2165,1609],[2197,1592],[2260,1619]],
  [[2006,1614],[2111,1659],[2156,1687],[2220,1730]],
  [[2114,1624],[2129,1669]],
  [[1902,2061],[1900,2059]],
  [[1983,1966],[2003,1983]],
  [[2220,1730],[2228,1733]],
];

// Independent cycle alignment behind the waterfront pedestrian strip.
const CYCLE = [
  [2994,903], [2886,846], [2788,798], [2763,783], [2750,781],
  [2458,827], [2449,831], [2383,901], [2342,947], [2308,991],
  [2272,1040], [2251,1071], [2244,1084], [2236,1101], [2204,1164],
  [2152,1250], [2111,1328], [2082,1396], [2055,1467], [2028,1543],
  [2007,1611], [1986,1703], [1955,1829], [1935.5,1913], [1918.5,1986],
  [1901.5,2059], [1893.5,2093], [1888.8,2112], [1880.4,2137], [1868.5,2185],
  [1860.5,2224], [1857.4,2234],
  [1836,2318], [1817.5,2388], [1800.5,2461], [1789.1,2518], [1777.9,2580], [1775.6,2590],
  [1753.8,2659], [1729,2745], [1709,2801], [1687,2851], [1657,2912],
  [1622,2968], [1594,3010], [1553,3069], [1525,3107], [1520,3124],
  [1527,3141], [1548,3158],
];

// Zoom 19 Lands Department imagery and basemap, in survey metres.
// Bends in shaded stretches are interpolated between visible sections.
const JOG = [
  [2216.4,1120], [2204.9,1145], [2184.6,1180], [2146.5,1240], [2122.0,1289],
  [2099.8,1338], [2088.1,1366], [2057.1,1436], [2036.1,1494], [2020.1,1540],
  [2006.0,1587], [1983.7,1675], [1974.8,1710], [1952.7,1810], [1941.1,1855],
  [1932.7,1885], [1920.1,1922], [1913.8,1945], [1898.7,2010], [1889.2,2050],
  [1881.5,2071], [1874.8,2100], [1863.9,2146], [1856.3,2182],
  [1848.6,2220], [1838.5,2256], [1834.2,2290], [1813.8,2380], [1794.6,2461],
  [1781.2,2518], [1770.4,2560], [1756.4,2618], [1744.9,2660],
];

// Lands Department zoom 20 basemap and orthophotos. Centre, roof
// extents and bearing in survey metres. For a half canopy the centre
// is the footprint centroid and the compass direction names the tip.
// Locations follow the LCSD layout and roof types use the photos at
// https://www.lcsd.gov.hk/en/parks/mospd/fac.html (02, 06, 07, 08).
// Last fields are roof centre above paving (m) and rise per metre
// towards the sea. Fit to exposed CEDD 2020 LiDAR cells inside these
// outlines, relative to adjacent hardscape. See promenade-survey.md.
const SHELTERS = [
  [2195.06,1151.60,20.10,5.65,1.965,'lens',4.05,0.22],
  [2088.43,1352.18,10.46,4.94,1.930,'north',3.25,0.22],
  [1978.05,1675.00,6,6,1.804,'square',3.60],
  [1947.68,1805.27,19.70,6.42,1.779,'lens',4.00,0.22],
  [1908.18,1994.05,4.96,2.93,1.798,'pergola',2.90],
  [1884.93,2088.75,19.70,6.44,1.799,'core',4.40],
  [1881.82,2112.30,6,6,1.771,'square',3.60],
  [1869.15,2145.50,6,6,1.798,'square',3.15],
  [1860.37,2185.63,10.38,5.03,1.537,'north',3.30,0.22],
  [1854.01,2224.27,6,6,1.827,'square',3.20],
  [1842.95,2257.12,10.26,5.08,1.935,'south',3.20,0.23],
  [1770.80,2584.58,10.29,5.08,1.748,'north',3.20,0.18],
];

// Short connections between the park gates and seafront pavement.
// The track surface continues across the junction without lane paint.
const GATES = [
  [[2651,801],[2649,791]], [[2724,790],[2722,780]], [[2785,798],[2790,790]],
  [[2882,845],[2885,840]], [[2245,1089],[2234,1082]], [[2018,1578],[2001,1573]],
  [[2006,1614],[1991,1610]], [[1928,1941],[1911,1937]], [[1923,1965],[1906,1961]],
  [[1902,2061],[1886,2057]],
];
const cycleRed = 0x995d50;

// Walk the line at fixed metre intervals. Carry spacing through bends
// so dashes and street furniture never bunch up at survey vertices.
function along(line, spacing, visit) {
  let d = spacing / 2;
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1];
    const dx = line[i][0] - x, dz = line[i][1] - z;
    const length = Math.hypot(dx, dz);
    for (; d < length; d += spacing) {
      visit(x + dx*d/length, z + dz*d/length, Math.atan2(dz, dx));
    }
    d -= length;
  }
}

function nearLine(x, z, line, radius) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i-1], dx = line[i][0] - a, dz = line[i][1] - b;
    const t = THREE.MathUtils.clamp(((x-a)*dx + (z-b)*dz) / (dx*dx + dz*dz), 0, 1);
    if ((x-a-t*dx)**2 + (z-b-t*dz)**2 < radius**2) return true;
  }
  return false;
}

export function rectangle(x, z, length, width, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => [
    x + (u*length*c - v*width*s)/2, z + (v*width*c + u*length*s)/2,
  ]);
}

// Model the two-way tracks separately. The running lane moves inland
// at the northern shelters and passes seaward of the southern ones.
function markTrack(deck, line, lane, pitch, height, cycling) {
  const paint = 0xfff8de;
  const crossing = (x,z,r) => GATES.some(line => nearLine(x,z,line,r));
  along(line, pitch, (x,z,yaw) => {
    if (crossing(x,z,3)) return;
    deck.face(rectangle(x,z,pitch*.42,.17,yaw), LEVEL+height, paint);
  });
  // Left-hand traffic. Keep each pair on the local tangent so the
  // arrows stay inside the paint even at the park bend.
  along(line, cycling ? 105 : 76, (x,z,yaw) => {
    if (crossing(x,z,6)) return;
    for (const dir of [-1,1]) {
      const c = Math.cos(yaw)*dir, s = Math.sin(yaw)*dir;
      const point = (u,v) => [x+u*c+(lane+v)*s,z+u*s-(lane+v)*c];
      deck.face([[1,0],[.16,.34],[.16,.11],[-1,.11],[-1,-.11],[.16,-.11],[.16,-.34]]
        .map(([u,v]) => point(u,v)), LEVEL+height, paint);
      if (!cycling) continue;
      // Pavement bicycle stencil, including open wheels and frame.
      for (const u of [-3.55,-2.2]) {
        const [a,b] = point(u,0);
        deck.face(oval(a,b,.36,.36,0,10), LEVEL+height, paint);
        deck.face(oval(a,b,.22,.22,0,10), LEVEL+height+.015, cycleRed);
      }
      for (const [a,b] of [
        [[-3.55,0],[-3.12,.42]], [[-3.12,.42],[-2.82,-.16]],
        [[-2.82,-.16],[-3.55,0]], [[-2.82,-.16],[-2.38,.4]],
        [[-3.12,.42],[-2.38,.4]], [[-2.2,0],[-2.42,.54]],
      ]) {
        const [e,f] = point(...a), [g,h] = point(...b);
        deck.face(rectangle((e+g)/2,(f+h)/2,Math.hypot(g-e,h-f),.1,Math.atan2(h-f,g-e)),
          LEVEL+height+.035,paint);
      }
    }
  });
}

function nearShelter(x,z,pad) {
  return SHELTERS.some(([a,b,length,width,yaw,form]) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const u = (x-a)*c+(z-b)*s, v = (x-a)*s-(z-b)*c;
    if (form === 'core') return Math.abs(u)<15.4+pad && v>-5.3-pad && v<3.3+pad;
    if (form === 'pergola') return u>-2.5-pad && u<17+pad && Math.abs(v-.95)<3.1+pad;
    return Math.abs(u)<length*.6+pad && Math.abs(v)<width/2+pad;
  });
}

// Local u follows the promenade and v points inland. Reuse the street
// furniture instances for beams and seats, and batch the non-box roofs.
function addShelters(roofs, frame, bench, trees) {
  const trim = 0xeeeae1, steel = 0x46535b, tile = 0xccc8b9;
  for (const [x,z,length,width,yaw,form,height,pitch=0] of SHELTERS) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const point = (u,v) => [x+u*c+v*s,z+u*s-v*c];
    const box = frame(x,z,yaw);
    const slab = (ring,low,high,edge,top) => {
      roofs.sides(ring,LEVEL+low,LEVEL+high,edge);
      roofs.face(ring,LEVEL+high,top);
      roofs.face(ring,LEVEL+low,edge);
    };
    // All vertical dimensions below use the paving as the local datum.
    const floor = .28, top = floor+height;
    function pier(u,v,top,size) {
      const cap = top-.44;
      box(u,v,(floor+cap)/2,size,size,cap-floor,tile);
      box(u,v,cap+.22,size*.58,size*.58,.44,steel);
      // Recessed horizontal joints of the pale tiled supports.
      for (let h=floor+.31;h<cap;h+=.31) box(u,v,h,size+.01,size+.01,.018,0x958f82);
    }
    if (form === 'core') {
      // LandsD 3D-BIT00, sheet 7-NE-23A, B40998307790106011.
      // Base 5.4 mPD, parapet 9.8 mPD. The canopy heights are estimates.
      const wall = [[-9.74,3.18],[9.83,3.18],[9.83,-3.2],[2.84,-3.2],
        [2.84,-1.62],[-1.76,-1.62],[-1.76,-3.2],[-9.74,-3.2]].map(([u,v]) => point(u,v));
      roofs.sides(wall,LEVEL+floor,LEVEL+top-.24,tile);
      slab(wall,top-.24,top,steel,0xaba99d);
      for (const side of [-1,1]) {
        box(.54+side*1.06,-1.66,1.49,1.55,.09,2.38,steel);
        for (let i=0;i<5;i++) box(side*5.9,-3.2,2.8+.12*i,4.8,.14,.075,steel);
      }
      // The overhanging frames shade the end walls. A light trim
      // below the charcoal parapet returns above the outdoor basins.
      for (const [u,v] of [[-11,-2.9],[11.1,-3.3]]) {
        const end = u<0 ? -9.74 : 9.83;
        const wing = rectangle(...point(u,v),8.4,4,yaw);
        slab(wing,4.86,4.96,steel,0xb2c4ce);
        for (const d of [-2.9,2.9]) {
          const column = oval(...point(u+d,v-1.18),.105,.105,0,10);
          roofs.sides(column,LEVEL+floor,LEVEL+4.86,steel);
        }
        for (let i=-3;i<=3;i++) box(u+i*1.38,v,4.91,.13,4,.24,steel);
        for (const d of [-1.94,1.94]) box(u,v+d,4.91,8.4,.12,.24,steel);
        box(end,0,top-.32,1.12,6.44,.17,trim);
        box(end+Math.sign(u)*.32,-1.76,1.12,.67,2.48,.21,steel);
        for (const d of [-.8,0,.8]) box(end,-1.76+d,2.84,.18,.18,.18,steel);
      }
    } else if (form === 'square') {
      // Low roof and exposed beams from LCSD's elderly fitness corner.
      // Keep the centre open, with a pair of seats on the sheltered side.
      const ring = rectangle(x,z,length,width,yaw);
      slab(ring,top-.17,top,steel,0xbdbfb9);
      for (const u of [-2.37,2.37]) {
        for (const v of [-2.37,2.37]) pier(u,v,top-.17,.62);
        box(u,0,top-.31,.24,5.78,.28,steel);
        box(0,u,top-.42,5.78,.24,.24,steel);
      }
      for (const u of [-1.02,1.02]) bench(box,u,1.49);
    } else if (form === 'pergola') {
      // Bougainvillea Garden. Two tiled portals, dark open trellis,
      // planting down the middle and a seat and bin on the inland side.
      for (const u of [-2.1,2.1]) {
        for (const v of [-1.18,1.18]) pier(u,v,top-.28,.4);
        box(u,0,top-.27,.22,width,.21,steel);
      }
      for (let i=-5;i<=5;i++) box(0,i*.28,top-.09,length,.09,.18,0x303c55);
      // The mapped end beds wrap around the two square beds. Keep
      // the seat and blue bin against the inland edge, clear of the gaps.
      function bed(u,v,l,w) {
        box(u,v,.45,l,w,.32,trim);
        box(u,v,.61,l-.1,w-.1,.08,0x565b31);
      }
      for (const [u,v,end] of [[5.3,1.2,-1],[8.7,1,0],[11.8,.9,0],[15.1,.8,1]]) {
        if (end) {
          bed(u+end*.61,v,.78,3.1);
          for (const d of [-1.16,1.16]) bed(u-end*.39,v+d,1.22,.78);
        } else bed(u,v,1.55,1.55);
        for (const j of [-1,0,1]) {
          const a = u+(end ? end*.61 : j*.42);
          const b = v+(end ? j*.99 : j*.25);
          trees.push([...point(a,b),.47,.39,0x637c3b],
            [...point(a,b),.95,.16,0xb04374],
            [...point(a+.13,b-.1),1.05,.13,0xe68cb0]);
        }
      }
      for (const edge of [-1,1]) box(9.5,.95+edge*2.16,.30,15,.13,.015,0x857c75);
      bench(box,10.1,3.53,.29);
      box(8.43,3.52,.76,.58,.55,.94,0x919da2);
      box(8.43,3.52,1.26,.63,.6,.13,0x347aa1);
    } else {
      // LCSD's pavilion photograph shows a dark curved upper roof,
      // a lower overhang, pale round columns and seats along the front.
      // Clip the transverse ribs to the mapped double or single taper.
      const full = form === 'lens';
      const sections = full ? 16 : 9;
      const left = [], right = [];
      // Both surveys show a trough about a metre inland of the
      // centreline. Split the sheet and ribs there so triangulation
      // cannot bridge the dip between the two raised edges.
      const fold = 1, backPitch = full ? .26 : .20;
      const rise = v => -pitch*Math.min(v,fold)+backPitch*Math.max(0,v-fold);
      function rib(u,half,depth,size) {
        function segment(a,b,slope) {
          const v = (a+b)/2;
          box(u,v,top+rise(v)-depth,size,(b-a)*Math.hypot(1,slope),.2,steel,Math.atan(slope));
        }
        segment(-half,Math.min(half,fold),-pitch);
        if (half>fold) segment(fold,half,backPitch);
      }
      for (let i=0;i<=sections;i++) {
        const t = i/sections;
        const u = length*(full ? t-.5 : (t-.59)*(form === 'south' ? -1 : 1));
        const radius = full ? 2*t-1 : 1-1.4*t;
        const span = width*(1-radius*radius);
        left.push([u,span/2]);
        if (span>.01) {
          right.push([u,-span/2]);
          rib(u,span/2,.28,.12);
        }
      }
      const outline = left.concat(right.reverse());
      const front = [], back = [];
      const rim = (u,v) => [...point(u,v),rise(v)];
      for (let i=0;i<outline.length;i++) {
        const [u,v] = outline[i], [a,b] = outline[(i+1)%outline.length];
        if (v<=fold) front.push(rim(u,v));
        if (v>=fold) back.push(rim(u,v));
        if ((v-fold)*(b-fold)<0) {
          const cut = rim(u+(a-u)*(fold-v)/(b-v),fold);
          front.push(cut);
          back.push(cut);
        }
      }
      for (const panel of [front,back]) {
        slab(panel,top-.19,top,steel,full ? 0xb6bbc0 : 0x87959d);
      }
      const bays = full ? 4 : 2;
      const step = length*.57/bays;
      for (let i=0;i<=bays;i++) {
        const u = (i-bays/2)*step;
        const shaft = oval(...point(u,.52),.26,.26,0,12);
        roofs.sides(shaft,LEVEL+floor,LEVEL+top-.26-.52*pitch,tile);
        rib(u,width*.25,.39,.24);
        if (i<bays) {
          const mid = u+step/2;
          box(mid,-.42,top-.76,step,2.32,.21,steel);
          box(mid,-.42,top-.64,step,2.33,.055,trim);
          box(mid,-.78,top-.90,.26,.26,.09,0xffedbf);
          bench(box,mid,-1.28);
        }
      }
      box(0,.52,top-.48-.52*pitch,length*.61,.22,.2,steel);
    }
  }
}

// One instanced mesh for metalwork, slats and planter edges.
function addFurniture(town, front, trees, deck) {
  const parts = [];
  const metal = 0x232931, wood = 0x985947, stone = 0xd6d2bf;
  function frame(x,z,yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return (u,v,y,length,width,height,color,tilt=0) => {
      parts.push([x+u*c+v*s,z+u*s-v*c,y,yaw,length,width,height,color,tilt]);
    };
  }
  // Timber slats with dark loop arms, including the centre divider
  // visible in the garden and boardwalk photographs.
  function bench(box, centre, v, floor=.28) {
    const seat = floor+.425;
    for (const side of [-1,1]) {
      const u = centre+side*.83;
      for (const d of [-.18,.18]) box(u,v+d,floor+.21,.065,.07,.42,metal,-d);
      box(u,v,floor+.37,.07,.49,.06,metal);
      box(u,v+.274,seat+.25,.07,.065,.56,metal,-.18);
    }
    for (const d of [-.18,0,.18]) box(centre,v+d,seat,1.94,.16,.073,wood);
    for (let i=0;i<4;i++) box(centre,v+.198+i*.02,seat+.122+i*.107,1.94,.065,.092,wood,-.18);
    for (const d of [-.93,0,.93]) {
      for (let i=0;i<6;i++) {
        const a = (i+.5)*Math.PI/6;
        box(centre+d,v+.226*Math.cos(a),seat+.061+.226*Math.sin(a),
          .047,.14,.044,metal,a-Math.PI/2);
      }
    }
  }
  addShelters(deck,frame,bench,trees);
  const clear = (x,z,pad) => !nearShelter(x,z,pad) &&
    !nearLine(x,z,CYCLE,2.75+pad) && !nearLine(x,z,JOG,1.6+pad) &&
    !GATES.some(line => nearLine(x,z,line,pad+1.8)) &&
    !PATHS.some(line => nearLine(x,z,line,pad+1.8));
  const boardwalk = front.slice(0,3);
  // Slim grey arms over the boardwalk, twin heads along the blue lane.
  along(offset(front,7.4),16,(x,z,yaw) => {
    if (!clear(x,z,.32)) return;
    const box = frame(x,z,yaw);
    const twin = z>1100 && z<2660 && !nearLine(x,z,JOG,3.3);
    const pole = twin || nearLine(x,z,boardwalk,8) ? 0xa7b1b3 : metal;
    box(0,0,2.38,.13,.13,4.25,pole);
    box(0,0,.58,.23,.23,.65,metal);
    for (const sign of twin ? [-1,1] : [-1]) {
      box(0,.57*sign,4.59,.11,1.2,.11,pole,sign*.31);
      const head = oval(x+1.23*sign*Math.sin(yaw),z-1.23*sign*Math.cos(yaw),.24,.31,yaw,10);
      deck.sides(head,LEVEL+4.66,LEVEL+4.86,metal);
      deck.face(head,LEVEL+4.86,metal);
      deck.face(head,LEVEL+4.66,0xfff4d9);
    }
  });
  along(offset(front,6.55),48,(x,z,yaw) => {
    if (!clear(x,z,1.45)) return;
    const ground = nearLine(x,z,boardwalk,8) ? .38 : .26;
    bench(frame(x,z,yaw),0,0,ground);
  });
  // Interrupted beds leave room for the transverse park connections.
  // Keep the trunks out of the lanes, with the foliage above eye level.
  for (const [setback,start,end] of [
    [10,1115,1890], [18.7,1115,1950], [13.6,1910,2090],
    [12.6,2090,2370], [12.7,2460,2660],
  ]) {
    along(offset(front,setback),10,(x,z,yaw) => {
      if (z<start || z>end || !clear(x,z,1.26) || nearLine(x,z,CYCLE,4.1) ||
          !nearLine(x,z,CYCLE,15) || ACCESS.some(line => nearLine(x,z,line,7))) return;
      const c = Math.cos(yaw), s = Math.sin(yaw);
      if (![-3,3].every(u => clear(x+u*c,z+u*s,1.16))) return;
      const box = frame(x,z,yaw);
      box(0,0,.26,7.8,1.82,.52,stone);
      box(0,0,.65,7.5,1.58,.44,0x688d3d);
      box(0,0,2.36,.23,.23,3.2,0x73543d);
      for (const u of [-2.8,2.8]) box(u,0,.91,1.64,1.2,.23,0x99ad46);
      const narrow = nearLine(x,z,CYCLE,4.9) || nearLine(x,z,JOG,4.4);
      trees.push([x,z,2.35,narrow ? 1.78 : 2.35+.32*Math.sin(z)]);
      trees.push([x+2.5*c,z+2.5*s,.72,.68],[x-2.5*c,z-2.5*s,.72,.62]);
    });
  }
  // Crowns flanking the shelters in the orthophotos. Trunk positions
  // are approximate, including the pair behind the two glazed wings.
  for (const [x,z,r] of [
    [2202.3,1139.4,2.8], [1944.8,1818.8,3.1], [1890,2075.7,3.3],
    [1883.7,2102.7,3.2], [1880.4,2119.2,2.7], [1867.6,2152.3,2.3],
    [1841.6,2266.4,2.6], [1772.4,2575.6,3.1],
  ]) {
    frame(x,z,0)(0,0,2.1,.31,.31,4.2,0x725644);
    trees.push([x,z,2.65,r]);
  }
  const fixtures = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshLambertMaterial({toneMapped:false}), parts.length);
  const incline = new THREE.Matrix4();
  const matrix = new THREE.Matrix4(), size = new THREE.Vector3(), tint = new THREE.Color();
  parts.forEach(([x,z,y,yaw,l,w,h,color,tilt],i) => {
    matrix.makeRotationY(-yaw);
    if (tilt) matrix.multiply(incline.makeRotationX(tilt));
    matrix.scale(size.set(l,h,w)).setPosition(x,LEVEL+y,z);
    fixtures.setMatrixAt(i,matrix);
    fixtures.setColorAt(i,tint.setHex(color));
  });
  fixtures.name = 'ma-on-shan-promenade-furniture';
  fixtures.material.color.multiplyScalar(1.7);
  fixtures.userData.noCast = true;
  town.add(fixtures);
}

function addPromenade(deck, front, strip) {
  // Paved forecourts under the canopies. A narrow boardwalk runs
  // beside Marine Plaza where the promenade turns towards the pier.
  for (const [x,z,l,w,yaw,form] of SHELTERS) {
    // Paving runs under the open ends of the long building.
    const apron = form === 'core' ? 32 : l+2;
    deck.face(rectangle(x,z,apron,w+2,yaw), LEVEL+.28, sand);
    if (form === 'core' || form === 'pergola') {
      const u = form === 'core' ? 0 : 9.5, v = form === 'core' ? -4 : .95;
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const terrace = rectangle(x+u*c+v*s,z+u*s-v*c,form === 'core' ? 32 : 15,
        form === 'core' ? 4 : 6.2,yaw);
      deck.face(terrace, LEVEL+.29, form === 'core' ? path : 0xd0b5a6);
    }
    // Short aprons join the inland rest bays to the seaward walk.
    if (z>1900) {
      const length = z<2140 ? 10 : 6;
      const a = x - length/2*Math.sin(yaw), b = z + length/2*Math.cos(yaw);
      deck.face(rectangle(a,b,2.8,length,yaw), LEVEL+.25,path);
    }
  }
  for (const line of GATES) strip(line,-1.65,1.65,.34,path);
  strip(front, 0, 2.2, .22, 0x948e85);
  strip(front, 2.2, 8, .26, 0xdabfa6);
  strip(front, 3, 3.55, .35, 0x9b8677);
  strip(front, 6.8, 7.25, .35, 0x9b8677);
  const boardwalk = front.slice(0,3);
  strip(boardwalk,2.35,7.95,.38,0x938577);
  along(offset(boardwalk,5.1),2.5,(x,z,yaw) => {
    deck.face(rectangle(x,z,.095,5.4,yaw),LEVEL+.44,0x746756);
  });
  // Low concrete base with a continuous silver handrail.
  for (const [a,b,low,high,color] of [
    [1.6,2.4,0,.64,0xbfbab1],
    ...[.77,.93,1.09,1.25].map(h => [1.96,2.04,h,h+.045,0xc3cacc]),
    [1.9,2.1,1.4,1.49,0xe0e3e1],
  ]) {
    const ring = [...offset(front, a), ...offset(front, b).reverse()];
    deck.sides(ring, LEVEL + low, LEVEL + high, color);
    deck.face(ring, LEVEL + high, color);
  }
  along(offset(front, 2), 5, (x,z,yaw) => {
    deck.sides(rectangle(x,z,.16,.23,yaw), LEVEL + .63, LEVEL + 1.4, 0xd3d4ce);
  });

  // The blue two-way running lane is on the southern promenade.
  // The cycle track follows its own line inland, including the pinch
  // points by the pools and the road south of the roundabout.
  strip(JOG, -2.05, 2.05, .3, sand);
  strip(JOG, -1.6, 1.6, .37, 0x326695);
  markTrack(deck, JOG, .8, 4, .49, false);
  strip(CYCLE, -2.75, 2.75, .32, 0xccc5b2);
  strip(CYCLE, -2.05, 2.05, .46, cycleRed);
  markTrack(deck, CYCLE, 1, 6, .57, true);
}

// Marine Plaza, the circular plaza and central lawn of Ma On Shan Park.
// The blue ship masts and the pale paving are visible from the harbour.
function addParks(deck, strip) {
  const disc = (x,z,rx,rz,h,c,angle=0) => deck.face(oval(x,z,rx,rz,angle), LEVEL+h, c);
  marineSquare({deck,oval,rectangle,offset,walks:townWalks});
  disc(1940,2008,23,34,.21,0x96bb69,.45);
  for (const line of PATHS) {
    // Ease garden bends while preserving the exact ends at junctions.
    const walk = [line[0]];
    for (let i = 1; i < line.length-1; i++) {
      const [x,z] = line[i];
      const [a,b] = line[i-1], [c,d] = line[i+1];
      walk.push([.8*x+.2*a,.8*z+.2*b],[.9*x+.05*(a+c),.9*z+.05*(b+d)],
        [.8*x+.2*c,.8*z+.2*d]);
    }
    walk.push(line.at(-1));
    strip(walk,-1.8,1.8,.33,path);
  }
  maOnShanPark({deck,oval,rectangle,ribbon,walks:townWalks});
  // Sitting-out terraces and shelters in the tree belt.
  for (const [x,z] of [[1971,1960],[2370,1188]]) {
    disc(x,z,7,7,.4,0xd8bda3);
    for (const [a,b] of oval(x,z,3.4,3.4,0,6)) {
      deck.sides(oval(a,b,.23,.23,0,5), LEVEL+.4, LEVEL+4, 0xe9dccc);
    }
    const eaves = oval(x,z,5.4,5.4,0,6);
    for (let j=0;j<6;j++) {
      const a = eaves[j], b = eaves[(j+1)%6];
      deck.slope(a,b,[x,z],LEVEL+3.8,LEVEL+5.9,0xb86240);
    }
  }
}

function addStreets(deck, strip) {
  const asphalt = 0x50555b;
  const [x,z] = [1937,2092];
  // The island is planted. Three approaches meet the outer carriageway.
  for (const [radius,h,color] of [[29,.31,path],[27,.46,asphalt],[17,.62,path],[16,.72,0x76984c]]) {
    deck.face(oval(x,z,radius,radius), LEVEL+h, color);
  }
  const streets = [...ACCESS, survey.spine];
  onChunStreet({deck,ribbon,along,rectangle,oval});
  for (const line of ACCESS) {
    strip(line,-4.5,4.5,.3,0xcebfab);
    strip(line,-3.35,3.35,.44,asphalt);
    along(line,10,(e,s,yaw) => {
      if (Math.hypot(x-e,z-s)<32 || streets.some(other => other !== line && nearLine(e,s,other,8))) return;
      deck.face(rectangle(e,s,4,.26,yaw), LEVEL+.61, 0xede9de);
    });
  }
  const westernArc=[[2076.6,2189.1],[2070.1,2173.2],[2069.8,2164.4],
    [2070.2,2155.9],[2072.9,2147.7],[2077.1,2140.2],[2089.6,2128.3],[2092.3,2126.8]];
  strip(westernArc,-5.25,5.25,.24,0xbeb9aa);
  strip(westernArc,-4,4,.458,0x4a515a);
  // Give the three entries a small flare at the island edge.
  for (const [a,b] of [[1958,2073],[1962,2092],[1912,2108]]) {
    deck.face(oval(a,b,6,6), LEVEL+.43, asphalt);
  }
}

// Inland districts use the same survey transform and level as the seafront.
// Generate the Ground view surface from the very same corners as the paving.
export const townWalks = [];
function ribbon(deck, line, from, to, height, color, walk = false) {
  const a = offset(line, from), b = offset(line, to);
  for (let i = 1; i < line.length; i++) {
    const span = [a[i-1], b[i-1], b[i], a[i]];
    if (deck) deck.face(span, LEVEL + height, color);
    if (walk) townWalks.push(span.map(([x,z]) => [x,z,LEVEL + height]));
  }
}

function* addDistricts(town,grid) {
  const deck = batch(town, 'ma-on-shan-town');
  const square = batch(town,'ma-on-shan-civic');
  civicSquare({deck:square,rectangle,oval},survey.blocks,inland.blocks);
  square.finish();
  for (const line of squareRoutes) ribbon(deck,line,-1.15,1.15,.44,path,true);
  const facades = batch(town, 'ma-on-shan-town-facades', grid);
  const palettes = [
    [0xf4e3c9,0xbc8976,0x597582], [0xd3e5da,0x88aaa2,0x365979],
    [0xf4d8bc,0xba765c,0x507884], [0xf4eddf,0xabbdbd,0x43667c],
  ];
  for (const [id,[h,ring,e,s,r]] of inland.blocks.entries()) {
    if (id && id%140===0) yield;
    if (civicTown.has(id) || poolTown.has(id) || lakeClubhouses.includes(id) || id===272) continue;
    const [x,z] = ring[0];
    const palette = inlandTones.get(id) ?? palettes[(Math.floor(x/240)+Math.floor(z/220))%palettes.length];
    // Double Cove Place rises from an 8 mPD site above the road.
    const roof = id===320 ? 16.1 : LEVEL+h;
    facade(facades,deck,'town-'+id,ring,roof-.8,palette[0],palette);
    // Replace only the footprint of each low entrance lobby with
    // the higher cover of the Sunshine City bridge.
    const trimmed=links.podiumTops[id];
    if(!trimmed) deck.sides(ring, roof-.8, roof, h > 42 ? palette[1] : 0xe4ded4);
    deck.face(trimmed ?? ring, roof, h > 42 ? 0xd1d9da : h < 11 ? 0xaaa9a0 : 0xb9beba);
    if (r) liftHouse(deck,rectangle,ring,e,s,r,roof,3,palette);
    else if (h>=7 && h<=11 && ring.length===4) villageRoof(deck,ring,roof,id);
  }
  yield;
  facades.finish();
  for (const [school,ring] of inland.parks) {
    deck.face(ring, LEVEL + (school ? .09 : .05), school ? 0xc9bbaa : 0x84a657);
  }
  yield;
  const stadium = batch(town,'ma-on-shan-sports-ground');
  sportsGround({deck:stadium,rectangle,ribbon});
  // Group smaller courts by neighbourhood so orbiting one station
  // does not submit every school and recreation ground in the town.
  const fields = ['south','central','north'].map(area=>batch(town,'ma-on-shan-local-'+area));
  const district=z=>fields[z>2200 ? 0 : z>1180 ? 1 : 2];
  streetDetails(district,rectangle);
  wuKaiShaBypass({deck:fields[2],offset,rectangle,nearLine},inland);
  taiShuiHang({deck:fields[0],offset,along,rectangle,ribbon,nearLine},inland);
  yield;
  for (const [id,[sport,ring]] of inland.courts.entries()) {
    sportCourt(id===10 ? stadium : district(ring[0][1]),ring,sport,id===10 ? 4.35 : 4.15,recreationCourts.get(id));
  }
  yield;
  recreationGround({deck:fields[1],rectangle,oval,offset});
  neighbourhoodGardens({deck:fields[1],rectangle,oval},sportCourt);
  podiumGardens(fields[2],inland.blocks,sportCourt);
  stadium.finish();
  fields.forEach(field=>field.finish());
  // Reject distant streets before checking each segment against every dash.
  const streets = inland.streets.map(([width, line]) => {
    const xs = line.map(p => p[0]), zs = line.map(p => p[1]), r = width + 2;
    return { line, r, left: Math.min(...xs)-r, right: Math.max(...xs)+r,
      top: Math.min(...zs)-r, bottom: Math.max(...zs)+r };
  });
  yield;
  stationStreet({deck,rectangle,oval,ribbon});
  for (const [index,[w,source]] of inland.streets.entries()) for(const line of streetEnds(index,surfaceStreet(index,source))) {
    if (flyoverStreets.has(index) || index===377) continue; // Hang Fai is in ACCESS.
    ribbon(deck,line,-w-1.25,w+1.25,.24,0xbeb9aa);
    ribbon(deck,line,-w,w,.32,0x4a515a);
    if (w < 3) continue;
    along(line,11,(e,s,yaw) => {
      if (streets.some(b => b.line !== source && e >= b.left && e <= b.right &&
          s >= b.top && s <= b.bottom && nearLine(e, s, b.line, b.r))) return;
      deck.face(rectangle(e,s,4,.23,yaw), LEVEL+.41,0xf6edcf);
    });
  }
  yield;
  for (const [i,line] of inland.walks.entries()) {
    // The two On Luk crossings are now continuous walk surfaces with
    // separate stripes. Keep the southern sidewalk behind the curb.
    if (i===665 || i===668) continue;
    if (i===818) continue; // Rebuilt on the On Shing Street embankment.
    if (i===702) {
      ribbon(deck,[...line.slice(0,-1),centreAt([-203.4,79.21])],-1.2,1.2,.44,path,true);
      continue;
    }
    // The last segment at Heng On is a ramp down to the subway.
    const end=line.at(-1);
    const ramp=end[0]===2230.5 && end[1]===1929.8;
    ribbon(deck,ramp ? line.slice(0,-1) : line,-1.2,1.2,.44,path,true);
  }
  for (const line of links.landings) ribbon(deck,line,-1.2,1.2,.44,path,true);
  for (const line of inland.cycles) {
    ribbon(deck,line,-1.85,1.85,.5,cycleRed,true);
    along(line,7,(x,z,yaw) => deck.face(rectangle(x,z,2.4,.17,yaw),LEVEL+.57,0xffedd7));
  }
  yield;
  addBridges(town,deck);
  podiums(deck);
  yield;
  addTuenMaLine(deck);
  deck.finish();
}

// Existing surveyed station outlines carry the three western roofs. Leave
// the street level open under the platform decks and the ends open for trains.
const stationBlocks = new Set([106,116,190]);
// Matte ceramic tiles on the concourse floors and passage walls. Use a
// continuous UV grid across the joins between triangulated floor pieces.
function stationTiles(town) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#bebcba';
  ctx.fillRect(0,0,64,64);
  ctx.fillStyle='#ffffff';
  ctx.fillRect(1,1,62,62);
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  return batch(town,'ma-on-shan-station-tiles',map);
}

// Survey metres. Leave enough clearance for the map's 1.62 scene-unit
// camera (2.95 survey metres). All portals join the same subway level.
const street = LEVEL+.44, subway = .38, ceiling = LEVEL-.06;
const upper = LEVEL+6.5;
const soffit = upper+3.85;
const pearl = 0xe7e4d8, steel = 0x5d747c;

function subwayEntrance(deck, lights, [kind,a,b]) {
  const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const point=(t,v,h)=>[a[0]+t*(b[0]-a[0])-v*Math.sin(yaw),
    a[1]+t*(b[1]-a[1])+v*Math.cos(yaw),h];
  const at=t=>street+(subway-street)*t;
  const across=(t,h)=>[point(t,-1.8,h),point(t,1.8,h)];
  const ramp=kind==='ramp';
  const steps=ramp ? 1 : 26;
  for (let j=0;j<steps;j++) {
    const u=j/steps, v=(j+1)/steps;
    const edge=across(v,ramp ? at(v) : at(u));
    deck.face([...across(u,at(u)),...edge.slice().reverse()],0,0xcac1b3);
    if (!ramp) {
      deck.panel(...edge,at(v)-at(u)-.02,0,0x817e70);
      deck.panel(...edge,-.05,.01,0xe8ba55);
    }
  }
  townWalks.push([point(0,-1.48,street),point(0,1.48,street),
    point(1,1.48,subway),point(1,-1.48,subway)]);
  for (const sign of [-1,1]) {
    const edge=t=>point(t,sign*1.8,0);
    deck.panel(edge(0),edge(1),subway-.05,street+.91,0xbdb5a4);
    deck.panel(edge(0),edge(1),street+.91,street+1,steel);
    const rail=t=>point(t,sign*1.71,at(t));
    deck.panel(rail(0),rail(1),.89,.99,steel);
    const n=Math.ceil(len/4);
    for (let j=0;j<=n;j++) {
      const [x,z]=edge(j/n);
      deck.sides(rectangle(x,z,.15,.15,yaw),street+.95,street+3.7,steel);
    }
  }
  // Enclose the retaining wall over the tunnel mouth. The arch sits
  // above the street and never dips through the stair headroom.
  deck.panel(...across(1,0),ceiling,street+3.7,0xc7c3b9);
  for (let j=0;j<8;j++) {
    deck.panel(...across(.999,0),street+.3+j*.38,street+.42+j*.38,steel);
  }
  lights.panel(...across(.998,0),ceiling+.12,ceiling+.24,0xfffee4);
  const arc=v=>[0,1].map(t=>point(t,v,street+3.65+.66*(1-(v/2)**2)));
  for (let j=0;j<8;j++) {
    const [p,q]=arc(j*.5-2), [r,t]=arc(j*.5-1.5);
    deck.face([p,q,t,r],0,j===3 || j===4 ? 0x99bab9 : pearl);
    deck.panel(q,t,-.11,0,pearl);
  }
  along([a,b],4,(x,z)=>lights.face(rectangle(x,z,2.6,.24,yaw),street+3.56,0xffffef));
}

// The paid passage meets the hall at its open side.
function concourse(deck,lights,[a,b,width,side],floor,top) {
  const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const box=(u,v,l,w,lo,hi,tint)=>{
    const x=a[0]+u*Math.cos(yaw)-side*v*Math.sin(yaw);
    const z=a[1]+u*Math.sin(yaw)+side*v*Math.cos(yaw);
    const r=rectangle(x,z,l,w,yaw);
    deck.sides(r,floor+lo,floor+hi,tint);
    deck.face(r,floor+hi,tint);
  };
  const height=top-floor;
  const brick=0xab6954, metal=0x9aa6ab;
  // At Wu Kai Sha the Lake Silver gallery meets this hall side-on.
  // Keep the full width of the transverse passage clear on both sides.
  const run=len-(b[0]>4000 ? 2.65 : 0);
  box(run/2,.18-width,run,.38,0,height,brick);
  box(run/2,.4-width,run,.12,.18,2.65,0xaabec3);
  for (let u=.65;u<run-.25;u+=3.4) {
    box(u,.48-width,.48,.56,0,height,brick);
    box(u,.48-width,.55,.63,0,.31,metal);
  }
  for (let i=-1;i<=1;i++) {
    const u=len/2+1.3*i;
    box(u,1.1-width,1.21,1.24,0,2.14,metal);
    box(u,1.74-width,1,.09,.83,1.87,0x364754);
    box(u,1.81-width,.61,.08,1.21,1.7,0x89bcc7);
    box(u,1.81-width,.83,.11,.88,.98,0xd6b06b);
  }
  for (const v of [-1.1,1.1]) {
    for (const d of [-.28,0,.28]) box(len/2,v+d,len,.17,height-.22,height-.14,0x929da2);
  }
  for (let u=1;u<len;u+=2) {
    box(u,0,.17,width*2,height-.32,height-.06,steel);
    for (const v of [-2,2]) {
      const [x,z]=offset([a,b],v)[0];
      lights.face(rectangle(x+u*Math.cos(yaw),z+u*Math.sin(yaw),2,.22,yaw),top-.36,0xfffbed);
    }
  }
  // Dark ribbed tactile paving branches from the passage to the gates.
  for (const v of [-.12,0,.12]) {
    box(len/2,v,len,.09,.02,.035,0x4c5154);
  }
}

function addSubways(tiles,deck,lights) {
  const {lower}=links;
  for (const entry of lower.approaches) subwayEntrance(deck,lights,entry);
  for (const ring of lower.floors) {
    tiles.face(ring,subway,0xd7d2c8,[],ring[0][0]>2000 ? .34 : .51);
    lights.face(ring,ceiling,0x667075);
  }
  for (const line of lower.walls) {
    for (let i=1;i<line.length;i++) {
      const a=line[i-1], b=line[i];
      const heng=a[0]>2000;
      deck.panel(a,b,subway-.1,subway+.22,steel);
      const cols=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/.46));
      tiles.panel(a,b,subway+.22,ceiling,heng ? 0xe2c998 : 0xe8e7df,cols,11);
      deck.panel(a,b,subway+1.04,subway+1.13,steel);
      deck.panel(a,b,ceiling-.28,ceiling,heng ? 0xb16a50 : 0xadbdbf);
    }
  }
  for (const line of lower.routes) {
    ribbon(null,line,-1.48,1.48,subway-LEVEL,path,true);
    ribbon(deck,line,-.16,.16,subway-LEVEL+.014,0x555c60);
    along(line,3,(x,z,yaw)=>{
      deck.face(rectangle(x,z,.1,3.9,yaw),ceiling-.13,steel);
      lights.face(rectangle(x,z,2.84,.29,yaw),ceiling-.18,0xfffff5);
      for (const side of [-1,1]) {
        const u=x+side*1.24*Math.sin(yaw), v=z-side*1.24*Math.cos(yaw);
        lights.face(rectangle(u,v,2.97,.34,yaw),ceiling-.15,0x909699);
        lights.face(rectangle(u,v,2.96,.11,yaw),ceiling-.16,0x525c63);
      }
    });
  }
  for (const hall of links.halls.slice(2)) concourse(deck,lights,hall,subway,ceiling);

  // Exit C at Heng On is a separate level approach beneath the viaduct.
  const c=links.exitC;
  ribbon(deck,c,-2.5,2.5,.44,path);
  ribbon(null,c,-1.5,1.5,.44,path,true);
  for (const v of [-2.45,2.45]) {
    const [p,q]=offset(c,v);
    deck.panel(p,q,street,street+.82,0xa7b8a1);
    deck.panel(p,q,street+.82,street+1.13,0x698950);
  }
  ribbon(deck,c,-2.6,2.6,4.5,pearl);
  along(c,4,(x,z,yaw)=>lights.face(rectangle(x,z,3.5,.32,yaw),street+3.99,0xfffbed));
}

// Clip just the storey crossed by the galleries. The same opening may
// pass through both a podium and the footprint of a tower above it.
function galleryWalls(deck,cuts,cladding,head=soffit) {
  for (const line of cuts) {
    for (let i=1; i<line.length; i++) {
      const a=line[i-1], b=line[i];
      deck.panel(a,b,upper-.04,upper+.88,cladding);
      deck.panel(a,b,upper+.88,head-.43,0x456270);
      deck.panel(a,b,head-.43,head,pearl);
    }
  }
}

function facade(walls,deck,key,ring,top,tint,palette) {
  const cuts = links.cuts[key];
  if (!cuts) return walls.sides(ring, LEVEL, top, tint, palette);
  const podium = ['town-320','town-358'].includes(key);
  const cladding = key==='town-358' ? 0xb99b78 : pearl;
  walls.sides(ring,LEVEL,upper-.45,podium ? cladding : tint,palette);
  deck.sides(ring,upper-.45,upper-.04,cladding);
  galleryWalls(deck,cuts,cladding,Math.min(top+.8,soffit));
  if (top>soffit) {
    deck.sides(ring,soffit,soffit+.48,pearl);
    walls.sides(ring,soffit+.48,top,tint,palette);
  }
}

function stair(deck, line) {
  const a=offset(line,-1.55), b=offset(line,1.55);
  const length=line.slice(1).map(([x,z],i)=>Math.hypot(x-line[i][0],z-line[i][1]));
  const total=length.reduce((sum,n)=>sum+n);
  let low=LEVEL+.44;
  length.forEach((len,i)=>{
    const high=low+(upper-LEVEL-.44)*len/total;
    const point=(edge,t,h)=>edge[i].map((v,k)=>v+(edge[i+1][k]-v)*t).concat(h);
    // A smooth collision plane follows the tread nosings. Short spans
    // avoid large height changes at the turn between flights.
    const steps=Math.ceil((high-low)/.17);
    const at=t=>low+(high-low)*t;
    for (let k=0;k<steps;k++) {
      const u=k/steps, v=(k+1)/steps;
      const p=point(a,u,at(v)), q=point(b,u,at(v));
      deck.face([p,q,point(b,v,at(v)),point(a,v,at(v))],0,k%2 ? 0xb5ae9e : 0xd4cfc1);
      deck.panel(p,q,at(u)-at(v)-.04,0,0x988d7e);
    }
    for (const edge of [a,b]) {
      const p=point(edge,0,low), q=point(edge,1,high);
      deck.panel(p,q,-.3,.25,pearl);
      deck.panel(p,q,.25,1.05,0x8aa0a4);
      deck.panel(p,q,1.05,1.16,steel);
    }
    const left=offset(line,-1.26), right=offset(line,1.26);
    townWalks.push([point(left,0,low),point(right,0,low),point(right,1,high),point(left,1,high)]);
    low=high;
  });
}

// Covered approaches to the On Chun Street crossing. Use a level landing
// across the hairpin so neither the deck nor the camera banks at the turn.
function parkApproaches(deck,lighting) {
  const low=LEVEL+.44, mid=(low+upper)/2;
  const levels=[low,mid,mid,mid,mid,upper];
  const roof=soffit-upper;
  function covered(line,heights,ramp) {
    const edge=w=>offset(line,w).map((p,i)=>[...p,heights[i]]);
    const l=edge(-1.55), r=edge(1.55), left=edge(-1.26), right=edge(1.26);
    for (let i=1;i<line.length;i++) {
      const span=[l[i-1],r[i-1],r[i],l[i]];
      if (ramp) {
        townWalks.push([left[i-1],right[i-1],right[i],left[i]]);
        deck.face(span,0,path);
        deck.face(span,-.24,pearl);
      }
      deck.face(span,roof+.16,0x9aaeb2);
      lighting.face(span,roof,0xebeee7);
      const len=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);
      const n=Math.ceil(len/4.6);
      const pt=(p,q,u)=>p.map((x,j)=>x+(q[j]-x)*u);
      for (const rail of [l,r]) {
        const p=rail[i-1], q=rail[i];
        if (ramp) {
          deck.panel(p,q,-.24,.24,pearl);
          deck.panel(p,q,.24,1,0x87a2a7);
          deck.panel(p,q,1,1.12,steel);
        }
        deck.panel(p,q,roof-.18,roof+.17,steel);
        for (let k=0;k<n;k++) {
          const [e,s,h]=pt(p,q,(k+.5)/n);
          deck.sides(rectangle(e,s,.13,.13,0),h,h+roof,steel);
        }
      }
      if (ramp && len>10) {
        for (let j=1;j<4;j++) {
          const [e,s,h]=pt([...line[i-1],heights[i-1]],[...line[i],heights[i]],j/4);
          deck.sides(oval(e,s,.38,.38,0,10),LEVEL,h-.21,pearl);
        }
      }
    }
  }
  covered(links.parkRamp,levels,true);
  covered(links.stairs[2],[low,upper],false);
  for(const lift of [links.parkLift,...links.gardenLifts]) parkLift(deck,lighting,lift);
}

// The upper and lower routes meet the same cabin. Align both open
// thresholds with the spur, as in the Ground view arrival poses.
function parkLift(deck,lighting,[entry,centre]) {
  const low=street;
  const u=entry[0]-centre[0], v=entry[1]-centre[1], distance=Math.hypot(u,v);
  const at=(x,z)=>[centre[0]+(x*u-z*v)/distance,centre[1]+(x*v+z*u)/distance];
  const cabin=[at(1.42,-1.43),at(-1.26,-1.43),at(-1.26,1.43),at(1.42,1.43)];
  for(let i=1;i<cabin.length;i++) {
    const p=cabin[i-1], q=cabin[i];
    deck.panel(p,q,LEVEL,soffit,0x47636c);
    for (const h of [low,upper]) {
      deck.panel(p,q,h,h+.86,0xb3bbba);
      deck.panel(p,q,h+.86,h+.95,pearl);
      deck.panel(p,q,h+2.46,h+2.7,steel);
    }
  }
  for (const sign of [-1,1]) {
    deck.panel(at(1.42,sign*1.43),at(1.42,sign*.94),LEVEL,soffit,steel);
  }
  deck.panel(cabin[0],cabin[3],low+2.46,upper,0xbac2bf);
  deck.panel(cabin[0],cabin[3],upper+2.46,soffit,0xbac2bf);
  for (const h of [low,upper]) {
    deck.face(cabin,h+.02,0x879497);
    lighting.face(cabin,h+2.46,0xfff8e3);
  }
}

// Segment each concourse wall at the shop bays. Keep the colour breaks
// on the wall plane so that even a narrow return cannot block a doorway.
function displayWindow(deck,a,b,h,i) {
  const glass=[0x54707a,0x385360,0x50686a,0x604f46][i%4];
  const at=t=>a.map((x,j)=>x+(b[j]-x)*t);
  const post=at(.062), mullion=at(.53);
  deck.panel(a,post,h,h+3.65,pearl);
  deck.panel(post,b,h,h+.24,0x5b554a);
  deck.panel(post,mullion,h+.24,h+2.72,glass);
  deck.panel(mullion,at(.55),h+.24,h+2.72,steel);
  deck.panel(at(.55),b,h+.24,h+2.72,0x72909b);
  deck.panel(post,b,h+2.72,h+2.81,pearl);
  deck.panel(post,b,h+2.81,h+3.46,i%3 ? 0x9c795b : 0x945445);
  deck.panel(post,b,h+3.46,h+3.65,0xf5d6a6);
}

// The oval opening coincides with the gridded skylight on the podium.
// A smaller opening leaves a continuous upper gallery behind the rails.
function plazaHall(deck,lighting) {
  const {floor,voidRing}=links.atrium;
  const at=(x,z)=>centreAt([x-5,z-51]).slice(0,2);
  const center=at(0,0), yaw=-.301;
  const ring=k=>voidRing.map(([x,z])=>[center[0]+k*(x-center[0]),center[1]+k*(z-center[1])]);
  const walk=oval(...center,20.94,10.25,yaw,64);
  for (let i=0;i<32;i++) {
    const points=[walk[i],walk[i+1],walk[63-i],walk[(64-i)%64]];
    townWalks.push(points.map(([e,z])=>[e,z,upper]));
  }
  for (const h of [soffit,soffit+5.6]) {
    deck.face(floor,h+.15,0xd0b495,[voidRing]);
    deck.sides(voidRing,h-.22,h+.43,pearl);
    deck.sides(voidRing,h+.43,h+1.18,0xb79a78);
    deck.sides(voidRing,h+1.18,h+1.28,0x694b41);
    for (let i=0;i<floor.length;i++) {
      displayWindow(deck,floor[i],floor[(i+1)%floor.length],h+.15,i);
    }
    deck.sides(floor,h+3.8,h+5.72,0xc6ae8d);
    for (const [i,p] of voidRing.entries()) {
      const q=voidRing[(i+1)%voidRing.length];
      lighting.panel(p,q,h-.25,h-.18,0xffecc9);
      if (i%4===0) deck.sides(rectangle(...p,.37,.37,yaw),h+1.24,h+5.6,pearl);
    }
  }
  // Fan ribs beneath the glazed ceiling, above the second balcony.
  lighting.face(voidRing,soffit+11.12,0x92c1d5);
  for (const p of voidRing) deck.panel(p,center,soffit+10.94,soffit+11.09,steel);
  for (const k of [.3,.6,.9]) deck.sides(ring(k),soffit+10.87,soffit+11,steel);
  // Dark rotated tile insets and a narrow contrasting border.
  for (let i=-5;i<=5;i++) for (let j=-2;j<=2;j++) {
    if (Math.hypot(i/5.3,j/2.56)>1) continue;
    for (const [w,h,color] of [[2.63,.031,0x413733],[1.91,.038,0xdabcd0],[1.44,.042,0xf4e6cc]]) {
      deck.face(rectangle(...at(3.35*i,3.35*j),w,w,yaw+Math.PI/4),upper+h,color);
    }
  }
}

// Over On Luk and On Shing streets. The uncovered western arm
// descends along the curved embankment shown in the station map.
function gardenBridge(deck) {
  const path=links.gardenRamp, concrete=0xc2bfb8, iron=0x485256;
  const cover=links.gardenCover;
  deck.face(cover,soffit+.13,0xd0c8bf);
  deck.sides(cover,soffit+.13,soffit+.44,0x8a7d82);
  deck.face(cover,soffit+.44,0xbba7a6);
  const d=[0];
  for(let i=1;i<path.length;i++) {
    d.push(d[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  }
  const side=w=>offset(path,w).map(([x,z],i)=>[x,z,street+(upper-street)*d[i]/d.at(-1)]);
  const a=side(-1.55),b=side(1.55),l=side(-1.26),r=side(1.26);
  const outside=[offset(path,-3.05),offset(path,3.05)];
  for(let i=1;i<path.length;i++) {
    townWalks.push([l[i-1],r[i-1],r[i],l[i]]);
    const span=[a[i-1],b[i-1],b[i],a[i]];
    deck.face(span,0,0xcfc7b9);
    deck.face(span,-.43,concrete);
    for(const [j,edge] of [a,b].entries()) {
      const p=edge[i-1], q=edge[i];
      deck.panel(p,q,-.43,.22,concrete);
      for(const dy of [.47,.76,1.07]) deck.panel(p,q,dy,dy+.08,iron);
      const n=Math.ceil((d[i]-d[i-1])/2.6);
      for(let k=0;k<n;k++) {
        const t=k/n, h=p[2]+t*(q[2]-p[2]);
        deck.sides(rectangle(p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),.1,.1,0),h+.21,h+1.15,iron);
      }
      if(i<path.length-1) {
        const verge=outside[j];
        deck.face([p,q,[...verge[i],LEVEL+.49],[...verge[i-1],LEVEL+.49]],-.41,0x739655);
      }
    }
  }
  const last=path.length-2;
  deck.panel(a[last],b[last],LEVEL+.04-a[last][2],-.43,concrete);
  // Keep the crossheads above the roads and the columns clear of
  // the paths below, including the ramp access from the garden.
  for(const [x,z,yaw,verge] of [
    [2816.2,1263.2,1.31],[2821.1,1281.6,1.31],
    [2827.64,1305.73,1.32,true],[2831.4,1320.3,1.32],
    [2835.7,1337,1.31],[2840.4,1354.1,1.31],[2845.6,1373.4,1.31],
  ]) {
    const post=verge ? rectangle(x-1.25*Math.sin(yaw),z+1.25*Math.cos(yaw),.84,.8,yaw)
      : rectangle(x,z,.87,1.48,yaw);
    deck.sides(post,LEVEL,upper-.82,concrete);
    const head=rectangle(x,z,1.03,3.68,yaw);
    deck.face(head,upper-.82,concrete);
    deck.sides(head,upper-.82,upper-.47,concrete);
  }
  for(const t of [.26,.72]) {
    const [x,z,h]=a[last].map((v,k)=>v*(1-t)+a[last+1][k]*t);
    const [u,v]=b[last].map((p,k)=>p*(1-t)+b[last+1][k]*t);
    deck.sides(rectangle((x+u)/2,(z+v)/2,.86,1.27,-.21),LEVEL,h-.35,concrete);
  }
  // Clock facing the garden at the junction of the ramp and bridge.
  const c=Math.cos(1.31), s=Math.sin(1.31);
  const at=(u,v,h=0)=>[2835.7+c*u-s*v,1337+s*u+c*v,soffit+h];
  for(const side of [-1,1]) {
    const p=at(-3,side*2.3),q=at(3,side*2.3);
    deck.panel(p,q,.22,2.27,0xd0cdc4);
    deck.slope(at(-3,side*2.3,2.27),at(3,side*2.3,2.27),at(0,side*2.3,4.27),0,0,0xd0cdc4);
    deck.panel(at(side*3,-2.3),at(side*3,2.3),.22,2.27,concrete);
    deck.face([at(side*3.16,-2.46,2.19),at(side*3.16,2.46,2.19),
      at(0,2.46,4.32),at(0,-2.46,4.32)],0,0x85828a);
  }
  const dial=(angle,r,y=2.35)=>at(r*Math.sin(angle),y,2.13+r*Math.cos(angle));
  const hand=(angle,a,b,w)=>{
    const p=(r,d)=>{
      const [x,z,y]=at(r*Math.sin(angle)+d*Math.cos(angle),2.39,
        2.13+r*Math.cos(angle)-d*Math.sin(angle));
      return {x,y,z};
    };
    deck.quad(p(a,-w),p(b,-w),p(b,w),p(a,w),0x2c3033);
  };
  for(let i=0;i<24;i++) {
    const angle=i*Math.PI/12;
    deck.slope(dial(angle,.98),dial(angle+Math.PI/12,.98),dial(0,0),0,0,0xefeae0);
    if(i%2===0) hand(angle,.77,.95,.045);
  }
  hand(-1.17,-.06,.52,.065);
  hand(1.06,0,.75,.041);
}

const onShing=(x,z)=>z>1259 && x>2810 && x<2864;

function addBridges(town,deck) {
  const lighting=batch(town,'ma-on-shan-bridge-lighting');
  const tiles=stationTiles(town);
  for (const [outer,holes] of links.slabs) {
    tiles.face(outer,upper,0xd9d4c8,holes,outer[0][0]>3500 ? -.227 : -.301);
    deck.face(outer,upper-.48,0xb3aca3,holes);
    const ceiling=outer[0][0]<3500 ? [...holes,links.atrium.voidRing] : holes;
    lighting.face(outer,soffit,0xc9c6bd,ceiling);
    deck.face(outer,soffit+.24,0x9aadae,ceiling);
  }
  // The outside boundary of the union excludes every branch and stair.
  // Never run a rail across another span or across an entrance.
  for (const indoor of [true,false]) {
    for (const line of indoor ? links.gallery : links.rail) {
      for (let i=1;i<line.length;i++) {
        const a=line[i-1], b=line[i];
        const [u,v]=centreLocal(a);
        // The three enclosed bridges over Sai Sha Road have white
        // cladding, vertical jambs and a horizontal viewing strip.
        const [e,s]=centreLocal(b);
        const glazed=!indoor && Math.max(Math.abs(u),Math.abs(e))<77 &&
          Math.max(Math.abs(v),Math.abs(s))<34 && Math.abs(s-v)>14;
        const garden=!indoor && onShing(...a);
        if(garden) {
          deck.panel(a,b,upper-.48,upper+.27,0xc8c4bf);
          for(const h of [.49,.79,1.1]) deck.panel(a,b,upper+h,upper+h+.08,0x485256);
        } else if(glazed) {
          deck.panel(a,b,upper-.48,upper+.91,pearl);
          deck.panel(a,b,upper+.91,upper+1.02,steel);
          deck.panel(a,b,soffit-.86,soffit-.23,pearl);
          const l=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.ceil(l/2.6);
          const along=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n];
          for(let k=0;k<n;k++) deck.panel(along(k),along(k+.06),upper+1.02,soffit-.86,pearl);
          deck.panel(a,b,upper+2.34,upper+2.4,pearl);
        } else if (indoor && Math.abs(u+5)<38 && v< -33 && v> -110) {
          const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3.8);
          const at=t=>a.map((x,j)=>x+(b[j]-x)*t/count);
          for(let k=0;k<count;k++) displayWindow(deck,at(k),at(k+1),upper,k+i);
          deck.panel(a,b,upper-.48,upper,pearl);
        } else {
          deck.panel(a,b,upper-.48,upper+.26,pearl);
          deck.panel(a,b,upper+.26,upper+1.08,indoor ? 0xd4c4ac : 0x92afba);
          deck.panel(a,b,upper+1.08,upper+1.18,steel);
          if (indoor) deck.panel(a,b,upper+1.18,soffit,0xf3eddf);
        }
        deck.panel(a,b,soffit-.23,soffit+.24,garden ? 0xb0a7aa : indoor ? pearl : steel);
        // Rose-coloured side screens and diagonal steel braces at Exit A1.
        if (!indoor && a[0]>4000 && a[1]<640) {
          deck.panel(a,b,upper+1.18,soffit-.23,0xd2a7a3);
          const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/5);
          const at=j=>[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,j%2 ? soffit-.4 : upper+1.2];
          for (let j=1;j<=n;j++) deck.panel(at(j-1),at(j),-.12,.12,steel);
        }
      }
      along(line,indoor ? 3 : 4.5,(x,z,yaw)=>{
        if(!indoor && onShing(x,z)) deck.sides(rectangle(x,z,.37,.37,yaw),upper,soffit,pearl);
        else deck.sides(rectangle(x,z,.14,.19,yaw),upper,soffit,indoor ? 0xb8a792 : steel);
      });
    }
  }
  for (const line of [...inland.bridges,...links.links]) {
    ribbon(null,line,-1.5,1.5,6.5,path,true);
    if (line[0][0]<3500) {
      ribbon(deck,line,-.16,.16,6.515,0x5c5c59);
    } else {
      for (const sign of [-1,1]) ribbon(deck,line,sign*1.31-.06,sign*1.31+.06,6.52,0x796954);
    }
    along(line,6,(x,z,yaw)=>{
      const [u,v]=centreLocal([x,z]);
      if (Math.hypot((u+5)/21,(v+51)/12)<1) return;
      if (x>4000 && z<636) {
        deck.face(rectangle(x,z,1,1,yaw+Math.PI/4),upper+.025,0xfff9e8);
        for (const v of [-1.3,1.3]) {
          deck.face(rectangle(x-v*Math.sin(yaw),z+v*Math.cos(yaw),.9,.18,yaw),upper+.03,pearl);
        }
      }
      lighting.face(rectangle(x,z,5.9,1.35,yaw),soffit-.025,0x99a6aa);
      lighting.face(rectangle(x,z,5.7,1.2,yaw),soffit-.06,0xf6fafb);
      deck.face(rectangle(x,z,.12,3.92,yaw),soffit-.1,steel);
      if(!onShing(x,z)) deck.face(rectangle(x,z,3.8,1.46,yaw),soffit+.3,0x799aa5);
    });
  }
  for (const hall of links.halls.slice(0,2)) concourse(deck,lighting,hall,upper,soffit);
  addSubways(tiles,deck,lighting);
  addStationWalks(deck,tiles,lighting);
  parkApproaches(deck,lighting);
  gardenBridge(deck);
  plazaHall(deck,lighting);
  tiles.finish(true);
  lighting.finish(true);
  for (const line of links.stairs) stair(deck,line);
}

// Skylight and pool terraces visible from the elevated station cameras.
function podiums(deck) {
  const x=4039, z=747, y=34.7, yaw=-.22;
  deck.face(oval(x,z,27,13,yaw),y+.12,0xeadcc0);
  deck.face(oval(x,z,24,10,yaw),y+.19,0x4fa4b2);
  for (const sign of [-1,1]) {
    const e=x+sign*19*Math.cos(yaw), s=z+sign*19*Math.sin(yaw);
    deck.face(oval(e,s,8,8),y+.21,0x4fa4b2);
    const bed=oval(e-sign*3,s+sign*11,6.7,2.2,yaw,14);
    deck.sides(bed,y,y+.78,0x80725d);
    deck.face(bed,y+.78,0x72924c);
  }
  const court=rectangle(4091,740,21,15,yaw);
  deck.face(court,y+.15,0xb58165);
  ribbon(deck,[...court,court[0]],-.22,.22,30.97,pearl);
}

function addTuenMaLine(deck) {
  const concrete = 0xb9b6a9, silver = 0xd7dede;
  // The north arm of Wu Kai Sha and its linear gallery to Lake Silver
  // sit below the island platform. Keep their entire walking storey open.
  const concourse = [
    [4145.1,660.9],[4139.6,655.1],[4166,649],[4163.3,637.3],[4124.9,646.1],
    [4115,641.7],[4058.3,654.8],[4053.9,637.1],[4044.3,639.1],[4030.7,642.5],
    [4035,660.2],[3977.3,673.5],[3971,680.5],[3946.3,685.4],[3947.7,695.6],
    [3961.3,693.1],[3953.8,704.6],[3965.4,701.6],[4054.3,682],[4095.3,672.2],
  ];
  deck.sides(concourse,upper-1,upper-.06,concrete);
  deck.face(concourse,upper-.06,concrete);
  deck.sides(concourse,soffit+.32,soffit+.61,silver);
  deck.face(concourse,soffit+.61,0xe1e7e3);
  for (const [x,z] of [[4035,645],[4051,641]]) {
    deck.sides(rectangle(x,z,1.2,1.2,-.227),LEVEL,upper-1,concrete);
  }

  // Ease the tracks up between Heng On and Ma On Shan. Sample the same
  // grade on all four rails and keep the supports out of bridge openings.
  for (const line of tracks) {
    const bed = [...offset(line,-2.22), ...offset(line,2.22).reverse()];
    deck.sides(bed.map(([x,z])=>[x,z,rise(x)]),LEVEL+8,LEVEL+9.6,concrete);
    const track = (u,v,y,tint) => {
      const a=offset(line,u), b=offset(line,v);
      for (let i=1;i<line.length;i++) {
        deck.face([a[i-1],b[i-1],b[i],a[i]].map(([x,z])=>[x,z,rise(x)]),LEVEL+y,tint);
      }
    };
    track(-2.22,2.22,9.6,0x666865);
    for (const rail of [-.72,.72]) track(rail-.12,rail+.12,9.74,silver);
    along(line,35,(x,z,yaw) => {
      if (nearLine(x,z,links.exitC,4)
          || stations.some(r=>nearLine(x,z,[r.gate,r.lift],5))
          || nearLine(x,z,[links.exitC[1],stations.find(r=>r.id==='heng-on-station').lift],4)) return;
      if ([...inland.bridges,...links.links,...links.stairs].some(r=>nearLine(x,z,r,4.8))) return;
      const cap=LEVEL+7+rise(x);
      deck.sides(rectangle(x,z,2,1.5,yaw),LEVEL,cap+.1,concrete);
      deck.sides(rectangle(x,z,3,4.35,yaw),cap,cap+1.1,concrete);
    });
  }

  // Narrow ribbed canopies, deep concrete edge beams, brick ventilation
  // panels and open platform bays. Wu Kai Sha has a broad blue roof inset.
  for (const [i,[x,length,width,yaw,roof,accent]] of [
    [1885,241,20,-1.121,25,0x8f6656], [2188,211,20,-1.232,17,0xa06c59],
    [2792,215,20,-.301,25,0x80658a], [4054,193,24,-.227,23,0x9c654f],
  ].entries()) {
    const half=length/2;
    // Centre the portals on the island, allowing for the surveyed
    // offset between roof and track axes at Tai Shui Hang.
    const r=stops[i];
    const at=(u,v)=>r.at((r.start+r.end)/2+u,v);
    const rect=(u,v,l,w)=>rectangle(...at(u,v),l,w,yaw);
    const base=LEVEL+8+rise(x), top=LEVEL+roof;
    const floor=rect(0,0,length,width);
    deck.sides(floor,base-1.6,base,concrete);
    deck.face(floor,base,concrete);
    const cover=rect(0,0,length+2,width+2);
    deck.sides(cover,top-1.2,top,silver);
    deck.face(cover,top+.08,0xf4f3eb);
    const point=(u,v)=>[...at(u,v),top+.12+1.45*Math.cos(v*Math.PI/width)];
    for (let i=0;i<10;i++) {
      const a=width*(i/10-.5), b=a+width/10;
      const tint=x>4000 && i>=3 && i<7 ? 0x56949e : i===4 || i===5 ? 0xd1e0e2 : 0xf3f4f2;
      deck.face([point(-half,a),point(half,a),point(half,b),point(-half,b)],0,tint);
      for (let u=6-half;u<half;u+=12) {
        deck.face([point(u,a),point(u+.23,a),point(u+.23,b),point(u,b)],.09,0x9aa7a9);
      }
    }
    for (const sign of [-1,1]) {
      const v=sign*width/2;
      const outer=rect(0,v,length,.78);
      deck.sides(outer,base,base+2.3,accent);
      deck.sides(outer,base+2.3,base+3.15,pearl);
      deck.sides(rect(0,v*.91,length,.18),base+3.15,base+4.4,0x69929a);
      for (let u=5-half;u<half;u+=10) {
        deck.sides(rect(u,v,.75,1.1),base,top-1.2,silver);
        deck.sides(rect(u,v*.94,1,1),base+3.15,top-1.2,accent);
        for (let j=0;j<3;j++) {
          deck.sides(rect(u,v+sign*.4,8,.14),base+.6+j*.47,base+.71+j*.47,steel);
        }
      }
      // The end service rooms stop above the platform ceiling where
      // the full-length island runs underneath (notably Wu Kai Sha).
      const core=rect(sign*(half-9),0,12,8.8);
      deck.sides(core,Math.max(base,r.platform+4.48),top+2,pearl);
      deck.face(core,top+2,0xb4b8b9);
      for (let i=0;i<5;i++) {
        deck.sides(rect(sign*(half-9),0,12,8.9),top-1.2+i*.49,top-1+i*.49,steel);
      }
    }
  }
}

function* addWaterfront(deck, shore) {
  const land = [...shore, [920, 3800], [6700, 4800], [6700, 235], [4620,235], ...inland.inlet];
  deck.face(land, LEVEL, 0x668659, links.lower.holes);
  deck.sides(land, -3, LEVEL, 0x968c7c);
  const strip = (line, from, to, height, color) =>
    deck.face([...offset(line, from), ...offset(line, to).reverse()], LEVEL + height, color);
  const front = shore.slice(shore.findIndex(([e]) => e === 2994));
  addPromenade(deck, front, strip);
  townWalks.length = 0;
  ribbon(null,front,2.4,7.8,.35,path,true);
  ribbon(null,JOG,-1.6,1.6,.37,path,true);
  ribbon(null,CYCLE,-2.05,2.05,.46,path,true);
  addStreets(deck, strip);
  yield;
  addParks(deck, strip);
  strip(shore.slice(6,15),0,15,.22,sand);

  yield;
  wuKaiShaBay({deck,oval,rectangle,offset,ribbon},shore);
  swimmingComplex({deck,oval,rectangle},survey.blocks,inland.blocks);
  for(const line of poolWalks) ribbon(deck,line,-1.62,1.62,.44,path,true);
  addGardens(deck);

  return front;
}

function* addTrees(town, front, deck, woodland) {
  const pruned = new Set(inland.prune);
  const trees = survey.trees.filter(([x,z],i) => !pruned.has(i) && !GARDENS.some(([e,s,rx,rz,yaw,h]) => {
    if (h) return false;
    const u = (x-e)*Math.cos(yaw) + (z-s)*Math.sin(yaw);
    const v = (z-s)*Math.cos(yaw) - (x-e)*Math.sin(yaw);
    return Math.hypot(u/(rx+10),v/(rz+10)) < 1;
  }));
  for (const [e, s, rx, rz] of [
    [1937,2092,11,11],[1946,1997,26,42],[1925,2037,22,19],
    [2266,1128,18,17],[2337,1179,30,22],[2400,1211,35,18],
    [2650,844,34,46],[2699,811,33,21],[2776,894,25,18],
    [2798,957,18,25],[2688,972,20,20],
    [2690,845,39,33],[2823,856,41,23],[2720,931,49,30],[2477,884,14,41],
    [2636,839,24,15],[2808,919,33,22],[2668,963,22,26],[2445,871,17,22],
    [2047,1748,22,11],[2120,1758,26,14],[1993,2020,15,44],
  ]) {
    for (let i = 1; i <= 42; i++) {
      const r = Math.sqrt(i / 42);
      trees.push([e + rx * r * Math.cos(i * 2.4), s + rz * r * Math.sin(i * 2.4)]);
    }
  }
  // Clear every planting source, including generated groves, from
  // paths, the roundabout carriageway, lawn and plaza.
  const clear = ([x,z]) => {
    if(!gardenClear(x,z,nearLine)) return false;
    if(x>2451 && x<2671 && z>806 && z<975) {
      let inside=false;
      for(let i=0,j=enclosure.length-1;i<enclosure.length;j=i++) {
        const [a,b]=enclosure[i], [c,d]=enclosure[j];
        if((b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b)) inside=!inside;
      }
      if(inside || Math.hypot(x-2598.5,z-943.7)<22 || nearLine(x,z,enclosure,5)) return false;
    }
    const r = Math.hypot(x-1937,z-2092);
    return !(r > 12 && r < 33) && Math.hypot(x-2747,z-940)>40 &&
      Math.hypot(x-2752,z-873)>26 && !nearLine(x,z,CYCLE,8.2) &&
      !nearLine(x,z,JOG,6) && !nearShelter(x,z,5) &&
      !GATES.some(line => nearLine(x,z,line,5)) &&
      !PATHS.some(line => nearLine(x,z,line,5)) &&
      !ACCESS.some(line => nearLine(x,z,line,9));
  };
  const approaches=[beachPath,...links.lower.approaches.map(([,a,b])=>[a,b]),...links.landings,links.exitC,links.parkRamp,links.gardenRamp,...links.links,...squareRoutes,...poolWalks];
  const onStationStreet = (x,z) => {
    const [u,v]=centreLocal([x,z]);
    return Math.abs(u)<153 && Math.abs(v)<33.5;
  };
  const awayFromEntries = ([x,z]) => approachClear(x,z,nearLine) && streetClear(x,z) && stadiumClear(x,z) && clearPark(x,z) && !onStationStreet(x,z) && !approaches.some(r=>nearLine(x,z,r,6))
    && Math.hypot((x-2755)/34,(z-810)/31)>1
    && !streetAxes.some(r=>nearLine(x,z,r,7.4)) && !parkSidewalks.some(r=>nearLine(x,z,r,5))
    && !links.stairs.some(r=>nearLine(x,z,r,6)) && !inland.bridges.some(r=>nearLine(x,z,r,6));
  const planted = trees.filter(p=>clear(p) && awayFromEntries(p));
  yield;
  addFurniture(town, front, planted, deck);
  yield;
  const gardens=batch(town,'ma-on-shan-centre-gardens');
  addCentreGardens({deck:gardens,rectangle,oval,offset,trees:planted},survey.blocks);
  gardens.finish();
  yield;
  // Lift the crowns above the pavement at pedestrian scale.
  const streetTrees = inland.trees.filter(p=>awayFromEntries(p) && gardenClear(...p.slice(0,2),nearLine));
  treeInstances(town,planted.concat(woodland),streetTrees.concat(parkTrees.filter(p=>p[0]<2760 || p[1]>1390 || awayFromEntries(p))));
}

export function* maOnShanSteps(parent, coast, project, scale, hillMaterial) {
  const shore = [...coast.oppositeShore, ...coast.southShore.filter(([e, s]) => e >= 1440 && s > 2560)];
  const town = new THREE.Group();
  town.name = 'ma-on-shan-waterfront';
  // The district meshes already batch each material across all blocks.
  town.userData.noBatch = true;
  const deck = batch(town, 'ma-on-shan-shore');
  yield;
  const front = yield* addWaterfront(deck, shore);
  yield;
  const grid=estateWindows();
  parent.userData.estates = yield* addEstates(town, deck, project, scale, grid);
  yield;
  yield* addDistricts(town,grid);
  yield;
  hillMaterial.map=canopyTexture();
  const woodland=addWoodland(town,batch,hillMaterial.map,ridgeHeight);
  yield;
  yield* addTrees(town, front, deck, woodland);
  yield;
  deck.finish();
  // The atmospheric shader uses scene-space distances for ridge haze.
  const hill = new THREE.Mesh(ridge(project, scale), hillMaterial);
  hill.name = 'ma-on-shan-massif';
  hill.userData.noCast = true;
  parent.add(hill);
  const [x, z] = project(0, 0);
  town.position.set(x, 0, z);
  town.scale.setScalar(scale);
  parent.add(town);
  return [...inland.inlet, ...shore].map(([e, s]) => project(e, s));
}
