// Survey metres along each running line, ordered from Tai Shui Hang to Wu Kai Sha.
// The OSM tracks are split at the crossover south of Heng On. Keep that spur
// in the scenery, but never change tracks under a moving carriage.
import * as THREE from 'three';
import inland from './data/ma-on-shan-town.json' with { type: 'json' };
import { stations, pitch, cars, centre } from './station-walks.js';

export const stops = stations.slice().sort((a,b)=>a.gate[0]-b.gate[0]);
export const rise = x => 4.4*THREE.MathUtils.smoothstep(x,2270,2540);
export const carLength = pitch*4;
export const trackOffset = 6.34;
export const forward = r => Math.sign(Math.cos(r.yaw));

function runningLine(raw,side) {
  const curve = new THREE.CatmullRomCurve3(raw.map(([x,z])=>new THREE.Vector3(x,0,z)));
  curve.arcLengthDivisions=2000;
  const points=curve.getSpacedPoints(Math.ceil(curve.getLength()/5)).map(({x,z})=>{
    // Sparse survey chords leave a variable boarding gap. Ease onto a
    // straight track alongside each platform, including its two portals.
    for (const r of stops) {
      const [u,v]=r.local([x,z]);
      const d=Math.abs(u-centre(r));
      if (d>190 || Math.abs(v)>70) continue;
      const k=THREE.MathUtils.smoothstep(d,105,190);
      return r.at(u,THREE.MathUtils.lerp(forward(r)*side*trackOffset,v,k));
    }
    return [x,z];
  });
  const distance=[0];
  for (let i=1;i<points.length;i++) {
    const [x,z]=points[i], [a,b]=points[i-1];
    distance.push(distance[i-1]+Math.hypot(x-a,z-b));
  }
  const marks=stops.map(r=>{
    const [x,z]=r.at(centre(r),forward(r)*side*trackOffset);
    const i=points.findIndex(([e])=>e>=x);
    return distance[i]-Math.hypot(x-points[i][0],z-points[i][1]);
  });
  function sample(d) {
    let a=0,b=distance.length-1;
    while (b-a>1) {
      const m=(a+b)>>1;
      if (distance[m]<d) a=m;
      else b=m;
    }
    const t=(d-distance[a])/(distance[b]-distance[a]);
    const x=THREE.MathUtils.lerp(points[a][0],points[b][0],t);
    return new THREE.Vector3(x,14.75+rise(x),THREE.MathUtils.lerp(points[a][1],points[b][1],t));
  }
  return {side,points,marks,sample};
}

const [southWest,southEast,crossover,northEast,northWest] = inland.tracks;
export const lines=[
  runningLine([...northWest,...southWest.slice(1)].reverse(),-1),
  runningLine([...southEast,...northEast.slice(1)],1),
];
export const tracks=[...lines.map(l=>l.points),crossover];
