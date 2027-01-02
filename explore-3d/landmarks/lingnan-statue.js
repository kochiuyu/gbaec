// The two stone characters south of the basketball courts.
// Modelled using Wpcpey's photo as a visual reference (CC BY 3.0,
// https://creativecommons.org/licenses/by/3.0/).
// https://commons.wikimedia.org/wiki/File:Chung_Chi_Signature_201602.jpg
// CEDD 2020 surface minus terrain, sheet 7NE22C. The two isolated peaks
// are 2.50 m above the grass at (507.85, 2348.17) and (510.35, 2347.67).
import { SCALE, surveyToScene } from './survey-building.js';

const east = 509.1, south = 2347.92;
const yaw = Math.atan2(.5,2.5);
const width = 5.3, depth = 1, unit = width / 1000;
const plinth = .27, footing = .30;
const c = Math.cos(yaw), s = Math.sin(yaw);
export const LINGNAN_SIGNATURE = {
  r: [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => [
    east + (u*width*c + v*depth*s)/2, south + (v*depth*c - u*width*s)/2,
  ]),
};

// Front elevation of 崇 and 基 in a 1000-unit sketch. Preserve the
// openings between strokes and the two recessed joints in the left
// character. Thickness and the edges hidden behind the cuts are estimates.
const chong = [
  [181,53],[195,31],[221,37],[222,77],[254,72],[262,39],[281,23],
  [306,28],[307,65],[337,88],[337,49],[350,23],[373,27],[381,46],
  [381,151],[362,169],[305,169],[307,185],[416,188],[430,273],[422,301],
  [400,296],[379,233],[362,226],[184,226],[189,279],[165,298],[140,291],
  [150,183],[263,185],[257,173],[201,173],[179,158],
];
const shi = [
  [194,297],[208,284],[362,284],[380,292],[377,308],[345,322],[398,399],
  [405,423],[399,438],[367,438],[327,357],[322,321],[309,321],[314,413],
  [301,438],[267,438],[256,414],[261,325],[240,321],[249,333],[220,424],
  [207,438],[179,438],[170,419],[218,322],[191,313],
];
const ji = [
  [605,65],[665,64],[666,26],[678,18],[698,20],[703,64],[805,63],
  [807,33],[822,21],[841,24],[847,68],[881,70],[894,91],[883,107],
  [842,107],[837,212],[829,227],[901,227],[906,248],[882,261],[852,259],
  [925,417],[928,438],[889,438],[811,267],[783,265],[784,303],[820,309],
  [823,341],[781,344],[786,390],[848,401],[854,435],[674,435],[676,395],
  [730,386],[734,343],[696,340],[689,326],[699,302],[741,300],[737,264],
  [705,260],[674,368],[626,438],[587,438],[642,331],[665,265],[633,264],
  [606,253],[605,230],[679,229],[670,211],[669,102],[614,103],[597,87],
];

// Light and dark grains across the carved faces. Use local metre UVs
// from the extrusion, with mipmaps for the view across Station Road.
function stoneGrain(THREE) {
  const size=128, pixels=new Uint8Array(4*size*size);
  let seed=54;
  for (let i=0;i<pixels.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const tone=seed>>>24;
    const grain=tone<18 ? 105+tone*3 : 161+Math.round(tone*.36);
    pixels.set([grain,grain,grain,255],i);
  }
  const map=new THREE.DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function addLingnanStatue(THREE, group, getTerrainY) {
  const [x,z] = surveyToScene(east,south);
  const site = new THREE.Group();
  site.name = 'chung-chi-signature';
  site.position.set(x,getTerrainY(x,z),z);
  site.scale.setScalar(SCALE);
  site.rotation.y = yaw;
  group.add(site);

  function add(geometry, material, y, z) {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.position.set(0,y,z);
    mesh.castShadow = mesh.receiveShadow = true;
    site.add(mesh);
    return mesh;
  }
  const map=stoneGrain(THREE);
  const granite = new THREE.MeshStandardMaterial({color:0x73736e,roughness:.94,map});
  add(new THREE.BoxGeometry(width,plinth+footing,depth),granite,(plinth-footing)/2,0);

  // Soften the chisel turns without rasterising the characters on a sign.
  function outline(points) {
    const path = new THREE.Shape();
    const p = points.map(([u,v]) => new THREE.Vector2((u-521)*unit,(438-v)*unit));
    for (let i=0;i<p.length;i++) {
      const a=p[i], prev=p[(i+p.length-1)%p.length], next=p[(i+1)%p.length];
      const radius=Math.min(.07,.38*a.distanceTo(prev),.38*a.distanceTo(next));
      const inset=b=>b.clone().sub(a).setLength(radius).add(a);
      const start=inset(prev), end=inset(next);
      if (i===0) path.moveTo(start.x,start.y);
      else path.lineTo(start.x,start.y);
      path.quadraticCurveTo(a.x,a.y,end.x,end.y);
    }
    path.closePath();
    return path;
  }
  const stone = new THREE.MeshStandardMaterial({color:0xbebdb2,roughness:.9,map});
  function carve(edge, holes=[]) {
    const shape=outline(edge);
    shape.holes=holes.map(outline);
    const geometry=new THREE.ExtrudeGeometry(shape,{
      depth:.245,curveSegments:2,bevelThickness:.012,bevelSize:.008,bevelSegments:1,
    });
    add(geometry,stone,plinth,-.1225);
  }
  carve(chong,[[[246,118],[280,88],[314,119],[311,127],[253,128]]]);
  carve([[205,252],[221,238],[356,236],[371,251],[363,270],[220,273]]);
  carve(shi);
  const joint = new THREE.MeshStandardMaterial({color:0x756e65,roughness:.98});
  for (const v of [232,277]) {
    const tie = add(new THREE.BoxGeometry(.59,.10,.13),joint,plinth+(438-v)*unit,-.042);
    tie.position.x = -1.24;
  }
  carve(ji,[
    [[739,106],[768,106],[758,131],[745,128]],
    [[705,131],[717,130],[735,151],[716,171],[703,171]],
    [[778,149],[793,135],[806,137],[806,166],[780,164]],
    [[734,189],[755,177],[778,195],[773,207],[734,208]],
  ]);
}
