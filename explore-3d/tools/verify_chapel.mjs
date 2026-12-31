// The upper side landings overlap the lower ones in plan. Check every
// flight starting on its own level, both uphill and downhill.
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { buildChapel } from '../landmarks/chapel.js';
import { chapel, chapelPoint, chapelBank } from '../landmarks/chapel-site.js';
import { SCALE, surveyToScene } from '../landmarks/survey-building.js';
import { createSurfaces } from '../campus-surfaces.js';
import { indexLandings } from '../campus-links.js';
import { createWalkWalls } from '../walk-walls.js';
import graph from '../data/cuhk-walks.json' with { type: 'json' };

const model = buildChapel(THREE);
const scene = (u,v) => surveyToScene(...chapelPoint(u,v));
const level = h => (chapel.lower+h-12)*SCALE;
const terrain = (x,z) => (chapelBank(x/SCALE+636,(z-50)/SCALE+2529,35)-12)*SCALE;
const surfaces = createSurfaces(terrain);
indexLandings(model,surfaces);
const wall = createWalkWalls(THREE,[model],new Set(),terrain);
const close = (a,b) => assert.ok(Math.abs(a-b)<.008, [a,b].join(' vs '));

function check(points,from,to,expected) {
  for (const reverse of [false,true]) {
    const line=reverse ? points.toReversed() : points;
    let y=level(reverse ? to : from), count=0;
    for(let i=1;i<line.length;i++) {
      const [u,v]=line[i-1], [end,w]=line[i];
      const n=Math.ceil(Math.hypot(end-u,w-v)/.065);
      for(let j=0;j<=n;j++) {
        const a=u+(end-u)*j/n, b=v+(w-v)*j/n;
        const [x,z]=scene(a,b);
        const h=surfaces.walk(x,z,y), eye=h+1.62*SCALE;
        const where=JSON.stringify([a,b,(h-level(0))/SCALE]);
        assert(!wall(x,z,h,eye),'wall at '+where);
        assert(surfaces.headroom(x,z,h,eye),'headroom at '+where);
        assert(Math.abs(h-y)<.185*SCALE,'drop at '+where);
        if (Math.abs(h-y)>.12*SCALE) count++;
        y=h;
      }
    }
    close(y,level(reverse ? from : to));
    assert.equal(count,expected);
  }
}
for(const offset of [-.34,0,.34]) {
  check([[35.16,-.75+offset],[18.94,-.75+offset]],-1.264,0,8);
  for(const side of [-1,1]) {
    const a=side*(9.6+offset), b=side*(7.85+offset);
    const turn=[[19,a],[14,a],[14,b],[19,b]];
    check(turn,0,3.8,22);
    check(turn,3.8,7.1,20);
  }
}
const door=graph.nodes[graph.access['place-52']];
const [x,z]=surveyToScene(...door);
close(surfaces.height(x,z),level(7.1));
assert(!wall(x,z,level(7.1),level(8.72)));
assert(wall(...scene(18.4,0),level(0),level(1.62)));
assert(wall(...scene(-11.5,9.7),level(7.2),level(8.82)));
assert.equal(model.getObjectsByProperty('name','chapel-lawn-step').length,8);
const bounds=new THREE.Box3().setFromObject(model);
close(bounds.max.y,level(24.25));
console.log('PASS chapel lawn steps, paired side stairs, gallery, upper entrance and roof');
