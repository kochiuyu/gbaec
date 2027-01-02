#!/usr/bin/env python3
"""Exercise every shuttle tour in desktop and touch Chromium.

Use the same environment as verify_shuttles.py, which independently checks
the vehicle path and wheel positions against the rendered asphalt.
"""
import functools
import http.server
import json
import shutil
import threading

from playwright.sync_api import sync_playwright
from verify_buildings import verify_buildings, verify_directions, verify_parking
from verify_ground_walk import verify_ground_walk
from verify_harbour_walks import verify_harbour_walks
from verify_navigation import verify_navigation
from verify_shuttles import Handler, ROOT, SERVICES


def instrument_station_grade(script):
    # Inspect both edges of each strip before static batching loses its name.
    marker = "const batchStats = [];"
    assert marker in script
    return script.replace(marker, marker + """
      {
        // Read the actual panel corners after datum placement. Compare
        // both ends, since the lookout incline and the verge are graded.
        function panels(name) {
          const obj=lower.getObjectByName(name), pos=obj.geometry.attributes.position;
          const vertex=i=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld);
          const spans=[];
          for (let i=0;i<pos.count;i+=4) {
            const a=vertex(i), b=vertex(i+1), c=vertex(i+2), d=vertex(i+3);
            const [e,s]=sceneToSurvey(a.x,a.z);
            const width=Math.hypot(a.x-b.x,a.z-b.z)/.55;
            const h=(d.y-a.y)/.55;
            if (Math.abs(c.y-b.y-d.y+a.y)>.001) throw Error('Skew mesh '+[name,e,s]);
            spans.push({e,s,width,h});
          }
          return spans;
        }
        const rails=panels('outlook-infill');
        const tip=rails.filter(p=>p.e>530.99 && p.e<542.99);
        if (tip.length!==20 || tip.some(p=>Math.abs(p.width-1.2)>.10) ||
            rails.some(p=>Math.abs(p.h-1.02)>.005)) throw Error('Lookout bay dimensions');
        const posts=lower.getObjectByName('outlook-stone-and-metal');
        // Sample the deck just inside the rail. At the exact rim the
        // triangulated edge can round to the paving underneath.
        for (const [e,s,de,ds] of [[508,2388.856,0,.1],[539,2387.399,0,.1],
          [539,2390.728,0,-.1],[543,2389,-.1,0]]) {
          const [x,z]=surveyToScene(e,s), y=surfaces.height(...surveyToScene(e+de,s+ds));
          const ray=new THREE.Raycaster(new THREE.Vector3(x,y+1,z),new THREE.Vector3(0,-1,0));
          const hit=ray.intersectObject(posts,false)[0];
          if (!hit || Math.abs((hit.point.y-y)/.55-1.1)>.02) throw Error('Lookout rail height '+[e,s]);
        }
        const nets=panels('lingnan-chain-link');
        for (const [e,s,height,width] of [[505.8,2343.06,3.25,6.9],[546.46,2331.18,2.80,2.48],
          [548.66,2326.51,2.04,1.21],[549.19,2325.42,3.50,2.51]]) {
          const panel=nets.find(p=>Math.hypot(p.e-e,p.s-s)<.02 && Math.abs(p.width-width)<.05);
          const low=height===2.80 ? .13 : height===2.04 ? .08 : .045;
          if (!panel || Math.abs(panel.h+low-height)>.01) throw Error('Stadium fence '+[e,s]);
        }
      }
      {
        const {group, centerline} = campusRailway;
        const full = centerline.filter(p => p.z>=-116 && p.z<=64);
        const east = full.filter(p => 2529+(p.z-50)/.55>=2259);
        const d = p => (p.s-full[2].s)/.55;
        if (d(full.at(-1))<325 || d(east[0])>35) throw Error('Missing platform end');
        const check = (name, strips, offset) => {
          const meshes = group.getObjectsByProperty('name',name);
          if (meshes.length!==strips.length) throw Error('Missing '+name);
          for (const [i,mesh] of meshes.entries()) {
            const [line, lateral] = strips[i], pos = mesh.geometry.attributes.position;
            if (pos.count!==2*line.length) throw Error('Incomplete '+name);
            const start = line===centerline ? line.indexOf(full[0]) : 0;
            mesh.updateWorldMatrix(true,false);
            for (let edge=0; edge<2; edge++) {
              const point = new THREE.Vector3();
              const height=Array.isArray(offset) ? offset[edge] : offset;
              let previousY, firstLevel;
              for (let j=start; j<line.length && line[j].z<=64; j++) {
                const p=line[j];
                point.fromBufferAttribute(pos,2*j+edge).applyMatrix4(mesh.matrixWorld);
                const lat=(point.x-p.x)*Math.cos(p.yaw)-(point.z-p.z)*Math.sin(p.yaw);
                if (!(Math.abs(point.y-p.y-height)<.001 && Math.abs(lat-lateral[edge])<.001))
                  throw Error('Misaligned '+[name,i,edge,d(p)]);
                if (j>start && (point.y>previousY+.00001 || previousY-point.y>.0013*(p.s-line[j-1].s)))
                  throw Error('Station grade '+[name,i,edge,d(p)]);
                // Between the two end transitions each strip must fall
                // through C. Check the mesh, including the former flat spot.
                if (j>start && d(line[j-1])>=30 && d(p)<=300) {
                  const fall=(previousY-point.y)/(p.s-line[j-1].s);
                  if (!(fall>.00065 && fall<.00086))
                    throw Error('Covered grade '+[name,i,edge,d(p),fall]);
                  // Compare the first and last 25 m interval centres of
                  // the 100–250 m track check, interpolating on the mesh.
                  const from=d(line[j-1]), to=d(p);
                  const at=s=>previousY+(point.y-previousY)*(s-from)/(to-from);
                  if (from<112.5 && to>=112.5) firstLevel=at(112.5);
                  if (from<237.5 && to>=237.5 &&
                      !(Math.abs((firstLevel-at(237.5))/.55-.093)<.002))
                    throw Error('Covered fall over 125 m '+[name,i,edge]);
                }
                previousY=point.y;
              }
            }
          }
        };
        check('east-rail-head',[-1.87,-1.03,1.03,1.87].map(x=>[centerline,[x-.022,x+.022]]),.262);
        check('university-platform-deck',[[full,[-5.63,-2.87]],[east,[2.87,5.63]]],.44);
        check('university-tactile-edge',[[full,[-3.12,-2.94]],[east,[2.94,3.12]]],.446);
        check('university-canopy-curve',[[full,[-2.83,-4.25]],[east,[2.83,4.25]]],[3.18,3.48]);
        // Model dimensions in the Exit B local metre frame. These are
        // photo fits, not survey values. Check the actual rendered tubes.
        const hall=runtime.route.getObjectByName('university-exit-b');
        // Cast down through both sets of station geometry. A leftover
        // film canopy would hide the landing or cover the shop approach.
        const frontage=[hall,runtime.route.getObjectByName('University Station')];
        const ray=new THREE.Raycaster();
        function roofHit(u,v) {
          const origin=hall.localToWorld(new THREE.Vector3(u,0,v));
          origin.y=4;
          ray.set(origin,new THREE.Vector3(0,-1,0));
          return ray.intersectObjects(frontage,true).find(hit=>hit.point.y>(7.5-12)*.55);
        }
        for (const v of [-32.61,-28,-22,-13,-8,-3,2,9,15]) {
          for (const u of v < -6 ? [1,2,3.5,5] : [3.3,4,5]) {
            if (roofHit(u,v)) throw Error('Covered Exit B pavement '+[u,v]);
          }
        }
        for(const [u,v,name,h] of [[-8,0,'metal-roof',11.876],[-1,8,'metal-roof',12.492],
            [2.54,0,'glass-awning',10.85],[2.54,19,'glass-awning',10.85],
            [1.10,-4,'glass-awning',10.65],[1,-6.29,'glass-awning',10.64],
            [1,20.44,'glass-awning',10.64],[-1,-32.61,'shop-roof',8.95],
            [-8,-32.2,'shop-roof',8.95],[-15,-31.8,'shop-roof',8.95]]) {
          const hit=roofHit(u,v);
          if (hit?.object.name!=='exit-b-'+name || Math.abs(12+hit.point.y/.55-h)>.05)
            throw Error('Exit B roof '+[u,v,name,hit?.object.name,hit?.point.y]);
        }
        // The tube sits beyond the glass, on four ties. Don't widen
        // the pane to match the outermost metal or roof over the aisle.
        for (const v of [-4,0,7,14,19]) {
          const tube=roofHit(3.06,v), lip=roofHit(2.60,v);
          if (tube?.object.name!=='exit-b-awning-tube' || lip?.object.name!=='exit-b-glass-rim' ||
              Math.abs(12+tube.point.y/.55-10.54)>.035 ||
              Math.abs(12+lip.point.y/.55-10.89)>.02 ||
              [2.66,2.91,3.20].some(u=>roofHit(u,v))) throw Error('Exit B awning edge at '+v);
        }
        const joints=hall.getObjectsByProperty('name','exit-b-awning-clevis');
        if(joints.length!==4 || joints.some(({position:p},i)=>
            Math.abs(p.x-2.97)>.02 || Math.abs(p.z-(-6.05+i*8.75))>.02))
          throw Error('Exit B tie spacing');
        // At the four ties the pane and trim stop short of the rod.
        // Check their footprints and verify that the glass resumes on
        // both sides. Test the strips directly, below the suspension.
        const rim=hall.getObjectsByProperty('name','exit-b-glass-rim');
        const glass=hall.getObjectsByProperty('name','exit-b-glass-awning');
        for(const {position:{z}} of joints) {
          for(const dz of [-.12,0,.12]) {
            for(const [u,parts] of [[2.60,rim],[2.54,glass],[2.42,glass]]) {
              const origin=hall.localToWorld(new THREE.Vector3(u,0,z+dz));
              origin.y=4;
              ray.set(origin,new THREE.Vector3(0,-1,0));
              if (Boolean(ray.intersectObjects(parts).length)!==(dz!==0 || u===2.42))
                throw Error('Exit B pane at suspension '+[u,z,dz]);
            }
          }
        }
        const purlins=hall.getObjectsByProperty('name','exit-b-purlin');
        const lamps=hall.getObjectsByProperty('name','exit-b-pendant');
        if (purlins.length!==4 || purlins.some((o,i)=>
            Math.abs(o.position.x-[-1.64,-.33,1.01,2.33][i])>.01) ||
            lamps.length!==9 || lamps.some(({position:p},i)=>
              Math.abs(p.x-(i<6 ? -.33 : 1.01))>.01 ||
              Math.abs(p.z-(-6.05+(2*i+1)*26.25/18))>.01))
          throw Error('Exit B canopy support or pendant positions');
        // The channel and the hanging fittings are offset from the sign.
        // Check the actual undersides on the walkable side of the pier.
        const aisle=landmarkRoot.getObjectByName('bridge-passages');
        function headroom(u,v,name,height) {
          const under=hall.localToWorld(new THREE.Vector3(u,0,v));
          under.y=(5.62-12)*.55;
          ray.set(under,new THREE.Vector3(0,1,0));
          const hit=ray.intersectObjects([...frontage,aisle],true)[0];
          if (hit?.object.name!=='exit-b-portal-'+name || Math.abs(hit.distance/.55-height)>.01)
            throw Error('Exit B passage clearance '+[u,v,hit?.object.name,hit?.distance/.55]);
        }
        for (const u of [.09,-.91,-1.57,-2.60]) {
          for (const v of [-33.12,-32.10]) headroom(u,v,'soffit',2.05);
        }
        for (const u of [-1.12,-1.57,-2.32]) headroom(u,-32.345,'light',2.08);
        headroom(-.91,-32.44,'fitting',2.01);
        // A ray exactly on the sphere's shared pole can pass between
        // triangles. Probe inside four faces and check the pole itself
        // from the transformed vertices.
        for(const du of [-.005,.005]) for(const dv of [-.003,.003])
          headroom(-.80+du,-32.98+dv,'dome',1.94);
        const dome=hall.getObjectByName('exit-b-portal-dome');
        const bottom=new THREE.Box3().setFromObject(dome,true).min.y;
        if (Math.abs(12+bottom/.55-5.62-1.94)>.001) throw Error('Exit B dome minimum');
        // Sightlines from the April 2025 photo (f=1630, horizon=1524).
        // From directly below, a light could pass a height check while
        // hiding the rectangular fitting in the view from the street.
        const camera=hall.localToWorld(new THREE.Vector3(5.64145,0,-32.79067));
        camera.y=(5.62+1.5085-12)*.55;
        for(const [dy,dv,name] of [
          [.103520,.052713,'soffit'], [.086979,.052822,'fitting'],
          [.079050,.060807,'fitting'], [.079071,.065687,'light'],
          [.072900,.054746,'light'], [.070070,-.028505,'dome'],
        ]) {
          ray.set(camera,new THREE.Vector3(-1,dy,dv).transformDirection(hall.matrixWorld));
          const first=ray.intersectObjects([...frontage,aisle],true)[0];
          if (first?.object.name!=='exit-b-portal-'+name)
            throw Error('Exit B fitting obscured '+[dy,dv,name,first?.object.name]);
        }
        // The ceiling light housing must end behind the fascia, even
        // where its axis meets the face of the lintel at a slight angle.
        const aboveSign=hall.localToWorld(new THREE.Vector3(1,0,-32.61));
        aboveSign.y=(5.62-12)*.55+2.30*.73;
        const inward=new THREE.Vector3(-1,0,0).transformDirection(hall.matrixWorld);
        ray.set(aboveSign,inward);
        const face=ray.intersectObjects([hall,aisle],true)[0];
        if (face?.object.name!=='exit-b-portal-soffit')
          throw Error('Exit B light housing in façade');
        const grips=(name,count,diameter=.048)=>{
          const parts=hall.getObjectsByProperty('name','exit-b-'+name);
          if (parts.length!==count) throw Error('Wrong number of '+name);
          return parts.map(({geometry})=>{
            const {path,radius}=geometry.parameters;
            if (Math.abs(radius*2-diameter)>.001) throw Error('Exit B tube diameter');
            return path.getPoints(12);
          });
        };
        for (const line of grips('stair-grip',5)) {
          const y=Math.max(...line.map(p=>p.y));
          const end=line.at(-1);
          const landing=end.z>7 ? .37 : .32;
          const drop=end.z>7 ? .20 : .24;
          if (Math.abs(y-landing-.85)>.005 || Math.abs(y-end.y-drop)>.005)
            throw Error('Exit B stair handrail height or return at '+end.z);
          if (end.z>7) {
            const bases=hall.getObjectsByProperty('name','exit-b-rail-base')
              .filter(p=>Math.abs(p.position.z-end.z)<.01)
              .sort((a,b)=>a.position.x-b.position.x);
            const [low,high]=bases.map(p=>p.position);
            if (bases.length!==2 || Math.abs(high.x-low.x-1.125)>.001 ||
                Math.abs(high.y-low.y-3*.1375)>.001 ||
                Math.abs(end.x-high.x-.15)>.001 ||
                bases.some(p=>Math.abs(p.geometry.parameters.radiusTop-.069)>.001))
              throw Error('Exit B south rail supports or tip at '+end.z);
          }
        }
        const rampRails=grips('ramp-grip',2,.04);
        if (Math.abs(Math.abs(rampRails[0][0].x-rampRails[1][0].x)-1.56)>.005)
          throw Error('B ramp grip spacing');
        for (const line of rampRails) {
          if (line[0].distanceTo(line.at(-1))>.001 ||
              Math.abs(Math.max(...line.map(p=>p.y))-.37-.85)>.005 ||
              Math.abs(Math.min(...line.map(p=>p.y))+.18-.57)>.005 ||
              Math.abs(Math.max(...line.map(p=>p.z))-17.32)>.005 ||
              Math.abs(Math.min(...line.map(p=>p.z))-10.32)>.005)
            throw Error('Open or misplaced ramp rail');
        }
        grips('shop-guard',1);
        grips('portal-grip',2);
        for (const [i,line] of grips('restaurant-outer',3,.038).entries()) {
          const h=[.28,.49,.71][i];
          for (const p of line) {
            const grade=Math.min(1,(-34.353-p.z)/4.434);
            if (Math.abs(p.x)>.01 || Math.abs(p.y-.32-.37*grade-h)>.005)
              throw Error('Restaurant guard misses kerb');
          }
        }
        const [rear]=grips('restaurant-inner',1);
        if (rear.some(p=>Math.abs(p.x+1.56)>.01) || Math.abs(rear[0].y-1.05)>.005 ||
            Math.abs(rear.at(-1).z+39.017)>.01 || Math.abs(rear.at(-1).y-1.22)>.005)
          throw Error('Restaurant grip blocks landing or misses return');
        const lastPost=hall.getObjectsByProperty('name','exit-b-rail-base')
          .find(o=>Math.abs(o.position.x+1.56)<.01 && Math.abs(o.position.z+38.787)<.01);
        if (!lastPost || Math.abs(lastPost.position.z-rear.at(-1).z-.23)>.005)
          throw Error('Exit B post at grade break');
        const slope=hall.getObjectByName('exit-b-restaurant-ramp');
        const seams=hall.getObjectsByProperty('name','exit-b-ramp-joint');
        if (seams.length!==10) throw Error('Missing inclined paving joints');
        for (const [i,seam] of seams.entries()) {
          const run=1.21+i*.28;
          const above=hall.localToWorld(new THREE.Vector3(-.96,0,-34.353-run));
          above.y=0;
          ray.set(above,new THREE.Vector3(0,-1,0));
          const [joint,slab]=ray.intersectObjects([seam,slope]);
          if (joint?.object!==seam || slab?.object!==slope ||
              Math.abs(12+slab.point.y/.55-5.62-.37*run/4.434)>.002 ||
              Math.abs((joint.point.y-slab.point.y)/.55-.003)>.001)
            throw Error('Floating or buried ramp joint '+i);
        }
        // CEDD 2020 edge medians, mPD. The common fit follows P1. P2's
        // exposed strip is lower, without evidence for lowering its rails.
        for (const [distance,p1,p2] of [[12,11.18],[46,11.16,11.01],[77,11.14,10.97],
            [109,11.13,10.94],[137,11.09,10.93],[194,11.06,10.91],[254,11.01,10.88],
            [279,11.01,10.87],[310,null,10.86]]) {
          const nearest=full.reduce((a,b)=>Math.abs(d(a)-distance)<Math.abs(d(b)-distance)?a:b);
          const h=12+(nearest.y+.44)/.55;
          if ((p1 && Math.abs(h-p1)>.05) || (p2 && Math.abs(h-p2)>.20))
            throw Error('Platform edge outside fit '+[distance,h,p1,p2]);
        }
      }
    """)


def instrument(route):
    # Drive the site's real animation clock deterministically between UI actions.
    script = (ROOT / "explore.js").read_text().replace("requestAnimationFrame(tick);", "")
    script = instrument_station_grade(script)
    # An extrusion has four open edges at each end. Every edge between
    # those ends must be shared by two triangles, including the side
    # facing Exit B. Check before static batching discards the indices.
    script = script.replace("runtime.scene.add(campusRailway.group);", """
        runtime.scene.add(campusRailway.group);
        for (const name of ['university-viaduct','east-rail-embankment']) {
          const panels = campusRailway.group.getObjectsByProperty('name',name);
          if (!panels.length) throw Error('Missing ' + name);
          for (const {geometry} of panels) {
            const ids = geometry.index.array, count = geometry.attributes.position.count;
            const edges = new Map();
            for (let i=0; i<ids.length; i+=3) for (let k=0; k<3; k++) {
              const a=ids[i+k], b=ids[i+(k+1)%3];
              const edge=Math.min(a,b)*count + Math.max(a,b);
              edges.set(edge,(edges.get(edge)||0)+1);
            }
            const uses = [...edges.values()];
            if (uses.some(n=>n>2) || uses.filter(n=>n===1).length!==8)
              throw Error('Gap in '+name);
          }
        }
    """)
    # Take the ground and clearance fixtures in survey coordinates, after
    # the station datum correction and before batching removes mesh names.
    script = script.replace("const batchStats = [];", """
        const batchStats = [];
        {
          const paths = campusRoads.getObjectByName('campus-footpaths');
          paths.updateWorldMatrix(true,false);
          window.footpaths = paths.geometry.clone().applyMatrix4(paths.matrixWorld);
          function retain(source, material=source.material) {
            source.updateWorldMatrix(true,false);
            const part = new THREE.Mesh(source.geometry,material);
            part.matrixWorld.copy(source.matrixWorld);
            return part;
          }
          window.highwayFaces = ['highway-skirts','highway-asphalt'].map(name =>
            retain(highwayRoot.getObjectByName(name)));
          const double = new THREE.MeshBasicMaterial({side: THREE.DoubleSide});
          window.medicalDeck = ['medical-podium','medical-podium-wall'].map(name =>
            retain(landmarkRoot.getObjectByName(name),double));
        }
    """)
    script = script.replace("runtime.scene.add(landmarkRoot, harbourRoot);", """
        runtime.scene.add(landmarkRoot, harbourRoot);
        // Check the authored meshes before batching removes their names.
        landmarkRoot.updateMatrixWorld(true);
        // Compare the actual roof outline in world coordinates before
        // static batching. A rotated or mirrored slab can look plausible
        // from the forecourt even when the survey vertices are wrong.
        for (const [name,id] of [['yia-tower-shell','cuhk-yasumoto'],
                                 ['wu-ho-man-yuen-building-roof','cuhk-wu-ho-man-yuen-building'],
                                 ['architecture-roof','cuhk-architecture']]) {
          const slab = lower.getObjectByName(name);
          const site = HARBOUR_EXTERIOR_DATA.buildings.find(b => b.id === id);
          const vertices = slab.geometry.attributes.position;
          const hits = new Set();
          for (let i=0; i<vertices.count; i++) {
            const v = new THREE.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(slab.matrixWorld);
            const [e,s] = sceneToSurvey(v.x,v.z);
            const k = site.roofSurvey.findIndex(([u,t]) => Math.hypot(e-u,s-t)<.01);
            if (k < 0) throw Error(name + ' outside survey at ' + [e,s]);
            hits.add(k);
          }
          if (hits.size !== site.roofSurvey.length) throw Error('Incomplete outline ' + name);
          if (id==='cuhk-architecture') {
            const top = new THREE.Box3().setFromObject(slab,true).max.y;
            if (Math.abs(top-20.57)>.01) throw Error('Architecture roof height');
          }
          if (id==='cuhk-wu-ho-man-yuen-building') {
            const top = new THREE.Box3().setFromObject(slab,true).max.y;
            if (Math.abs(top-37.35)>.01) throw Error('WMY roof displaced from directory height');
          }
        }
        // Test the fitted road mesh, including its turn next to Building 12E.
        const lake = makeBuildingClearance([scienceParkExteriors.centralLake]);
        for (const name of ['campus-roads', 'campus-sidewalks']) {
          const pos = campusRoads.getObjectByName(name).geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const [e,s] = sceneToSurvey(pos.getX(i), pos.getZ(i));
            if (e > 600 && e < 820 && s > 830 && s < 1010 && lake(e,s,3))
              throw Error('Central Lake bank crosses ' + name + ' at ' + [e,s]);
          }
        }
        const parkLabels = sciencePark.userData.labels.filter(l => l.park);
        if (parkLabels.length !== 28) throw Error('Missing Science Park labels');
        for (const label of parkLabels) {
          const site = scienceParkExteriors.sites.find(s => s.id === label.id);
          const roof = sciencePark.getObjectByName(label.id).userData;
          const [x,y,z] = label.pos;
          const point = sceneToSurvey(x,z);
          if (!makeBuildingClearance([site.ring])(...point) || makeBuildingClearance(site.holes)(...point)
              || !(y > roof.groundY + roof.height))
            throw Error('Off-roof label ' + label.id);
        }
        // Inspect the source meshes before batching. Both sides of each
        // elevated deck must reach a wall, and equipment must stay on its roof.
        const parkWings = scienceParkExteriors.sites.filter(s =>
          parkLabels.some(l => l.id === s.id)).map(s => ({
            id: s.id, outer: makeBuildingClearance([s.ring]), court: makeBuildingClearance(s.holes),
          }));
        const parkBanks = new Set();
        let parkSpans = 0;
        sciencePark.traverse(mesh => {
          const bridge = mesh.name === 'park-skybridge-deck';
          if (!bridge && !mesh.name.startsWith('roof-bank-')) return;
          const {width, depth} = mesh.geometry.parameters;
          const ends = [];
          for (const z of [-depth / 2, depth / 2]) {
            const edge = [-width / 2, width / 2].map(x => {
              const p = new THREE.Vector3(x, 0, z).applyMatrix4(mesh.matrixWorld);
              return sceneToSurvey(p.x, p.z);
            });
            const hit = parkWings.find(w => (bridge || mesh.parent.name === w.id) &&
              edge.every(p => w.outer(...p) && !w.court(...p)));
            if (!hit) throw Error('Unseated ' + mesh.name + ' at ' + edge);
            ends.push(hit.id);
          }
          if (bridge) {
            if (ends[0] === ends[1]) throw Error('Skybridge inside one building');
            parkSpans++;
          } else parkBanks.add(mesh.parent.name);
        });
        if (parkSpans < 6 || parkBanks.size !== parkLabels.length) throw Error('Missing Science Park detail');

        // Verify the sports terraces, including both levels at the
        // Estates Management Office. Keep all gates and corners off asphalt.
        for (const name of ['haddon-tennis','university-tennis-court-7','hill-tennis','hill-basketball',
                            'cheung-shue-tan-basketball','lodge-tennis','hyatt-tennis']) {
          const group = lower.getObjectByName(name);
          const deck = group.children.find(obj => obj.userData.walkDeck);
          const { width, height, depth } = deck.geometry.parameters;
          for (const u of [-.5,0,.5]) for (const v of [-.5,0,.5]) {
            const pt = new THREE.Vector3(width*u,height/2,depth*v).applyMatrix4(deck.matrixWorld);
            if (onRoad(...sceneToSurvey(pt.x,pt.z),0)) throw Error('Road overlaps '+name);
            if (pt.y < surfaces.terrain(pt.x,pt.z)) throw Error('Buried '+name);
          }
        }
        const court = surfaces.height(...surveyToScene(710,2080),Infinity,'terrace');
        if (!(Math.abs(court-8.38)<.01)) throw Error('Missing walkable WMY court');
        const drum = lower.getObjectByName('yia-south-atrium');
        const centre = drum.getWorldPosition(new THREE.Vector3());
        const [e,s] = sceneToSurvey(centre.x,centre.z);
        if (e<671 || e>677 || s<2118 || s>2124) throw Error('Atrium outside southern return');
        for (const name of ['yia-yasumoto','yia-wings-and-wu-link','wu-ho-man-yuen-building','architecture','yasumoto-queue']) {
          const point = new THREE.Vector3();
          lower.getObjectByName(name).traverse(obj => {
            if (!obj.isMesh) return;
            const pos = obj.geometry.attributes.position;
            for (let i=0; i<pos.count; i++) {
              point.fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld);
              if (Number.isFinite(surfaces.height(point.x,point.z,Infinity,'campus-roads')))
                throw Error(name + ' road conflict at ' + sceneToSurvey(point.x,point.z));
            }
          });
        }
        for (const name of ['station-piazza-walk','pond-crescent-shelter','yasumoto-queue','area39-entrance']) {
          const roof = landmarkRoot.getObjectByName(name+'-roof').geometry.attributes.position;
          for (let i = 0; i < roof.count; ++i) {
            const x = roof.getX(i), z = roof.getZ(i);
            if (Number.isFinite(surfaces.height(x,z,Infinity,'campus-roads'))
              || roof.getY(i)-surfaces.height(x,z) < 1.86)
              throw Error('Shelter clearance ' + [name,i,x,z]);
          }
        }
        // CUHK gives Sun's total height. We exclude the bases for the
        // other two works as an interpretation of their quoted heights.
        window.artHeights = ['shaw-sun', 'integration', 'shho-home'].map((key,i) => {
          const work = landmarkRoot.getObjectByName(key);
          const box = new THREE.Box3().setFromObject(work,true);
          return (box.max.y-work.position.y)/.55 - [0,.145,1.59][i];
        });
        // Check the sightline from the shared BMS/annex arrival before
        // batching. A raised courtyard skirt used to hide the LG doors
        // even though the walk to its endpoint succeeded.
        const labs = landmarkRoot.getObjectByName('science-centre');
        labs.updateWorldMatrix(true, true);
        window.bmsDoors = [428.4, 429, 429.6].map(east => {
          const [x, z] = surveyToScene(east, 1754.6);
          const ray = new THREE.Raycaster(new THREE.Vector3(x, 50.13, z), new THREE.Vector3(0, 0, -1));
          return ray.intersectObject(labs, true)[0]?.distance;
        });
    """)
    script = script.replace("  await loading(9,", """
        {
          const office = lower.getObjectByName('estates-office');
          const court7 = lower.getObjectByName('university-tennis-court-7');
          if (!(court7.position.y > office.position.y+3.7*.55+.22)) throw Error('Office projects through court 7');
          const move = (from, to, n) => {
            const eye = new THREE.Vector3();
            const pt = new THREE.Vector3();
            for (let i=0; i<=n; i++) {
              pt.set(from[0]+i/n*(to[0]-from[0]),0,from[1]+i/n*(to[1]-from[1])).applyMatrix4(court7.matrixWorld);
              if (!i) eye.set(pt.x, surfaces.height(pt.x,pt.z,Infinity)+EYE, pt.z);
              if (!tryWalk(eye,pt)) throw Error('Blocked court approach at '+sceneToSurvey(pt.x,pt.z));
            }
            return eye.y-EYE;
          };
          const top = move([-7,-19],[.1,-19],60);
          if (Math.abs(top-court7.position.y)>.02) throw Error('Stair misses court');
          move([.1,-19],[.1,-10],60);
          // Stop in front of the glazing, allowing the collision radius at the sill.
          const street = move([10.8,11.6],[7.9,11.6],32);
          if (street+EYE > top-.18) throw Error('Low headroom under court');
          // Follow the actual passage across the Forum stepping stones
          // and the open, granite-paved route towards the eastern steps.
          for (const [e,s,u,v] of [[91.8,1731,91.8,1715.5],[107,1738.3,204,1738.6]]) {
            const [x,z] = surveyToScene(e,s);
            const eye = new THREE.Vector3(x,surfaces.height(x,z)+EYE,z);
            const next = new THREE.Vector3();
            for (let j=1; j<=500; j++) {
              const [a,b] = surveyToScene(e+(u-e)*j/500,s+(v-s)*j/500);
              if (!tryWalk(eye,next.set(a,eye.y,b))) throw Error('Blocked Mall at '+sceneToSurvey(a,b));
            }
          }
          if (!relief || relief.height(-1800,1120)<120 || !coastlineRoot.getObjectByName('foothill-facades'))
            throw Error('Incomplete foothills');
          for (const name of ['residence-play-area-10','residence-play-area-14',
            'residence-basketball','residence-mini-tennis','haddon-practice-turf']) {
            const site = lower.getObjectByName(name);
            const [x,z] = [site.matrixWorld.elements[12],site.matrixWorld.elements[14]];
            if (solidWall(...sceneToSurvey(x,z),.1) || onRoad(...sceneToSurvey(x,z),.2))
              throw Error('Obstructed play area ' + name);
          }
          // Check the as-built road surfaces, including the wider modelled
          // return on Cheung Shue Tan Road, against each new house wall.
          const { villageRings } = await westTask;
          if (villageRings.length<100) throw Error('Missing Cheung Shue Tan village');
          for (const ring of villageRings) {
            for (const [i,[e,s]] of ring.entries()) {
              const [u,v] = ring[(i+1)%ring.length];
              const n = Math.ceil(Math.hypot(u-e,v-s)/.35);
              for (let j=0; j<n; j++) {
                const a=e+(u-e)*j/n, b=s+(v-s)*j/n;
                if (onRoad(a,b,.3) || onWalk(a,b,.2) || !solidWall(a,b,.04))
                  throw Error('Village wall clearance '+[a,b]);
              }
            }
          }
          const nearHome = makeBuildingClearance(villageRings);
          for (const mesh of campusRoot.children) {
            if (!mesh.isInstancedMesh || !mesh.name.startsWith('campus-forest-')) continue;
            const a=mesh.instanceMatrix.array;
            for (let j=0; j<mesh.count*16; j+=16) {
              const [e,s]=sceneToSurvey(a[j+12],a[j+14]);
              if (e < -250 && s < 1120 && nearHome(e,s,2.6)) throw Error('Village tree at '+[e,s]);
            }
          }
          // The visitor bays follow the grade at the back of the hotel.
          for (const s of [2700,2715,2725,2733]) {
            const [x,z]=surveyToScene(713,s);
            const rise=surfaces.height(x,z,Infinity,'terrace') - surfaces.terrain(x,z);
            if (!(rise>=.025 && rise<.41)) throw Error('Hyatt apron at '+s+': '+rise);
          }
          for (const name of ['le-cap-villas','cheung-shue-tan-houses']) {
            const mesh = coastlineRoot.getObjectByName(name);
            if (!mesh?.geometry.attributes.position.count) throw Error('Missing district mesh ' + name);
          }
          // Sample both banks where different terrain meshes overlap.
          // A road can have the correct plan coordinates and still be buried.
          const road = coastlineRoot.getObjectByName('foothill-roads');
          const layers = [road, campusRoot.getObjectByName('cuhk-terrain'),
            campusRoot.getObjectByName('cuhk-hillside-apron'),
            coastlineRoot.getObjectByName('needle-hill-west-ridge'),
            coastlineRoot.getObjectByName('tolo-landward-shelf')].filter(Boolean);
          // The village roads cross two terrain grids and the hillside
          // apron. Check both edges, not just the centre of each span.
          const villageY = createSurfaces(()=>-Infinity);
          for (const m of [...layers.slice(0,4),coastlineRoot.getObjectByName('cheung-shue-tan-roofs')]) {
            villageY.add(m.geometry.clone().applyMatrix4(m.matrixWorld),
              m===road || m.name==='cheung-shue-tan-roofs' ? 'lane' : 'bank');
          }
          for (const line of [
            [[-521.8,999.8],[-511,982.2],[-501.4,951.3],[-492,930.6],[-489.2,925.6],
              [-482.7,918.3],[-476.7,912.8],[-469.6,908.1],[-423.2,881.5]],
            [[-521.8,999.8],[-492,1028.1],[-489.9,1030],[-486.8,1032.4],[-481.8,1035.2],
              [-475.7,1037.2],[-469.8,1039.1],[-464.9,1041],[-443.7,1052.2],[-435.9,1056.8],[-427.4,1061.8]],
          ]) {
            for (let j=1;j<line.length;j++) {
              const [a,b]=line[j-1], dx=line[j][0]-a, dz=line[j][1]-b, d=Math.hypot(dx,dz);
              for (let i=0;i<=d;i+=1.2) for (const k of [-2,0,2]) {
                const [x,z]=surveyToScene(a+(dx*i-dz*k)/d,b+(dz*i+dx*k)/d);
                const lane=villageY.height(x,z,Infinity,'lane');
                if (!Number.isFinite(lane) || lane<=villageY.height(x,z,Infinity,'bank'))
                  throw Error('Buried village road at '+sceneToSurvey(x,z));
              }
            }
          }
          const checkDeck = new THREE.Raycaster();
          for (const line of [
            [[786,2787],[780.9,2826.7],[765,2900]],
            [[770,2780],[758,2843],[745.3,2900.6]],
            // A Kung Kok Street and the approaches past the Twin Bridges.
            [[1377.2,3533.4],[1351.3,3548],[1210.6,3626.5],[1144.5,3664.4],
              [1102.5,3691.3],[1076.7,3711.1],[1048.9,3735.3],[1022.5,3761.9],
              [989.1,3799.5],[961.8,3830]],
            [[1114.9,3616.9],[1103.1,3627.3],[1064.3,3661.8],[1030.3,3692.6],
              [994.2,3727.1],[936,3789.2],[871.7,3859.9],[818,3922],[758,4000],[707.7,4075.2]],
            [[1154,3628.8],[1132.2,3644.1],[1086,3677],[1063,3696.9],
              [1030.4,3726.8],[984.2,3773.2],[964.2,3795.6],[864.9,3906.2]],
          ]) {
            for (let j=0; j<line.length-1; j++) {
              const [e,s]=line[j], [u,v]=line[j+1];
              for (let i=1; i<12; i++) {
                const [x,z]=surveyToScene(e+(u-e)*i/12,s+(v-s)*i/12);
                checkDeck.set(new THREE.Vector3(x,100,z),new THREE.Vector3(0,-1,0));
                const front=checkDeck.intersectObjects(layers,false)[0];
                if (front?.object !== road)
                  throw Error('Road behind '+front?.object.name+' at '+sceneToSurvey(x,z));
              }
            }
          }
          if (campusRoot.userData.infillCount<6900 || !campusRoot.children.some(m=>m.name.startsWith('campus-roof-base-')))
            throw Error('Campus canopy or rooftop details missing');
        }
        await loading(9,""")
    script = script.replace("window.__ready = true;", """
        Object.assign(window, {railLine: campusRailway.centerline, mapRuntime: runtime, layer: campusRoutes, tour: shuttleTour, controls, cam: runtime.camera, updateLabels,
            makeBuildingClearance, surfaces, protectCamera, clampOrbitTarget, walkingStart, surveyToScene, sceneToSurvey, tryWalk,
            state, pathHeight, stepWalk, walkEye, startOutsideBuilding, solidWall, nearWall, passages, corridor: runtime.corridor, coastlineRoot,
            frame: () => tick(performance.now()),
            advanceFrame: ms => { const now=performance.now(); state.lastTs=now-ms; tick(now); }});
        window.__ready = true;""")
    route.fulfill(body=script, content_type="application/javascript")


OVERVIEW = """count => {
    const check = (ok, why) => { if (!ok) throw Error(layer.activeBus.mesh.userData.routeId + ': ' + why); };
    check(tour.overview && !tour.following, 'expected overview');
    controls.update();
    cam.updateMatrixWorld();
    const map = document.querySelector('#viewport canvas').getBoundingClientRect();
    const hud = document.querySelector('.explore-hud').getBoundingClientRect();
    const panel = document.querySelector('#shuttle-panel').getBoundingClientRect();
    const clear = b => b.left >= map.left && b.right <= map.right && b.top >= hud.bottom &&
        b.bottom <= map.bottom && (b.right <= panel.left || b.left >= panel.right ||
        b.bottom <= panel.top || b.top >= panel.bottom);
    const drawer = document.getElementById('control-drawer');
    check(getComputedStyle(drawer).visibility === 'hidden', 'closed Places drawer can cover stops');
    const trace = document.querySelector('#shuttle-pins polyline').points;
    const points = layer.activeBus.curve.points;
    check(points.length === trace.length, 'incomplete path');
    for (const [i, point] of points.entries()) {
        const p = point.clone().project(cam);
        const x = (1 + p.x) * map.width / 2, y = (1 - p.y) * map.height / 2;
        check(Math.abs(p.z) <= 1 && Math.abs(trace[i].x - x) < 1 && Math.abs(trace[i].y - y) < 1,
              'trace drift at ' + i);
        check(clear({left: x + map.x - 4, right: x + map.x + 4,
                     top: y + map.y - 4, bottom: y + map.y + 4}), 'covered road ' + i);
    }
    const visits = [], boxes = [];
    for (const pin of document.querySelectorAll('.shuttle-pin')) {
        const b = pin.getBoundingClientRect();
        check(clear(b) && document.elementFromPoint(b.x + b.width/2, b.y + b.height/2) === pin,
              'obstructed pin ' + pin.textContent);
        check(boxes.every(a => b.left >= a.right || b.right <= a.left ||
              b.top >= a.bottom || b.bottom <= a.top), 'overlapping pin ' + pin.textContent);
        boxes.push(b);
        visits.push(...pin.textContent.split('/').map(Number));
    }
    check(visits.length === count && visits.sort((a,b) => a-b).every((n,i) => n === i+1), 'missing stop');
    return points.length;
}"""


TRIP = """({id, stops}) => {
    const get = name => document.getElementById('shuttle-' + name);
    const check = (ok, why) => { if (!ok) throw Error(id + ': ' + why); };
    get('tour').click();
    const bus = layer.activeBus, {curve} = bus;
    const offset = cam.position.clone().sub(controls.target);
    const step = () => {
        controls.update();
        layer.update(.05);
        tour.update();
        const point = curve.getPointAt(bus.progress);
        check(controls.target.distanceTo(point) < 1e-6, 'off route');
        check(cam.position.distanceTo(point.add(offset)) < 1e-5, 'camera drift');
    };
    const here = i => {
        const stop = curve.visits[i];
        check(bus.nextStop === i + 1 && stop.id === stops[i], 'out of order ' + i);
        check(bus.progress === stop.progress && controls.target.distanceTo(stop.point) < 1e-6, 'missed ' + i);
        const item = get('stops').children[i];
        check(item.hasAttribute('aria-current') && get('current').textContent ===
            item.querySelector('button').textContent, 'stop label ' + i);
        tour.projectPins();
        const pin = document.querySelector('.shuttle-pin.is-current:not([hidden])');
        check(pin && pin.textContent.split('/').includes(String(i + 1)), 'pin ' + i);
        const box = pin.getBoundingClientRect();
        check(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === pin,
              'covered marker ' + i);
    };
    check(tour.following && get('prev').disabled && bus.mesh.userData.routeId === id, 'start');
    let frames = 0;
    for (let i = 0; i < stops.length; i++) {
        here(i);
        for (let k = 0; k < 40; k++) step();
        check(bus.progress === curve.visits[i].progress, 'short hold ' + i);
        if (i + 1 === stops.length) break;
        do {
            const prior = bus.progress;
            step();
            check(bus.progress > prior && ++frames < 20000, 'stalled ' + i);
        } while (bus.nextStop === i + 1);
    }
    for (let k = 0; k < 100; k++) step();
    here(stops.length - 1);
    check(bus.paused && bus.mesh.visible && get('next').disabled &&
          get('play').textContent === 'Replay' && get('progress').value === 1, 'terminus');
    get('play').click();
    here(0);
    check(!bus.paused, 'replay');
    for (let i = 1; i < stops.length; i++) {
        get('next').click();
        check(bus.paused, 'pause on select');
        here(i);
    }
    for (let i = stops.length - 2; i >= 0; i--) {
        get('prev').click();
        here(i);
    }
    return frames;
}"""


def verify_planner(page, press):
    dialog = page.locator("#trip-dialog")
    cards = dialog.locator(".trip-card")

    def choose(start, end, period="all"):
        page.select_option("#trip-from", "bus-" + start)
        page.select_option("#trip-to", "bus-" + end)
        page.select_option("#trip-period", period)

    press("#shuttle-plan")
    assert dialog.is_visible()
    for select in ("#trip-from", "#trip-to"):
        names = page.locator(select + " option").all_text_contents()
        assert len(names) == len(set(names)) == 50  # 49 distinct stops plus the prompt

    press("#trip-walk")
    choose("rail", "na", "teaching")
    assert cards.count() == 1 and "1 transfer" in cards.inner_text()
    assert cards.locator("li strong").all_text_contents() == ["Bus 1 · Main Campus", "Bus 2 · New Asia / United"]
    assert cards.inner_text().count("University Sports Centre") == 2
    assert cards.locator("a").nth(1).get_attribute("href").endswith("/route/2/")
    assert dialog.evaluate("el => el.scrollWidth <= el.clientWidth")
    press("#trip-results li:nth-child(2) button")
    assert not dialog.is_visible()
    assert page.locator("#shuttle-service").input_value() == "shuttle-2"
    assert page.evaluate("layer.activeBus.paused && layer.activeBus.nextStop === 2")
    assert page.locator(".shuttle-pin.is-destination").inner_text() == "5"
    page.evaluate(OVERVIEW, 9)
    press("#shuttle-plan")
    assert page.locator("#trip-to").input_value() == "bus-na"
    page.select_option("#trip-period", "night")
    assert cards.count() == 2 and "Direct" in cards.first.inner_text()
    assert "Bus N" in cards.first.inner_text()
    press("#trip-visitor")
    assert cards.count() == 0
    choose("paid-station", "res10")
    assert cards.count() == 1 and "Paid Up" in cards.inner_text()
    assert "Temporary stop" in cards.inner_text()
    press("#trip-swap")
    assert cards.count() == 1 and "Paid Down" in cards.inner_text()
    choose("wong", "hotim", "holiday")
    assert cards.locator("li").count() == 2 and "1 transfer" in cards.inner_text()
    press("#trip-visitor")
    choose("na", "piazza")
    assert cards.count() == 0 and "departure stop only" in dialog.inner_text()
    choose("na", "na")
    assert cards.count() == 0 and "No bus needed" in dialog.inner_text()
    press("#trip-walk")
    choose("shho", "wong", "teaching")
    assert "Walk about 20 m" in cards.first.inner_text()
    assert "1 transfer" in cards.first.inner_text()
    press(".trip-card:first-child .trip-show")
    assert page.locator("#journey-steps li").count() == 4
    assert page.locator("#journey-steps small").all_text_contents() == [
        "Bus 3 · Stop 14 → 15", "Walk about 20 m", "Paid Up · Stop 1 → 2"]
    check = """() => {
        const check = (ok, message) => { if (!ok) throw Error(message); };
        check(tour.overview && !layer.activeBus.holder.visible, 'unrelated service');
        const pins = document.querySelector('#shuttle-pins');
        const map = pins.getBoundingClientRect(), panel = document.querySelector('#shuttle-panel').getBoundingClientRect();
        const hud = document.querySelector('.explore-hud').getBoundingClientRect();
        const clear = p => p.left >= map.left && p.right <= map.right && p.top >= hud.bottom &&
            p.bottom <= map.bottom && (p.left >= panel.right || p.bottom <= panel.top);
        const boxes = [];
        for (const pin of pins.querySelectorAll('button')) {
            const p = pin.getBoundingClientRect();
            check(clear(p) && document.elementFromPoint(p.x + p.width / 2, p.y + p.height / 2) === pin,
                'covered marker ' + pin.textContent);
            check(boxes.every(b => b.left >= p.right || b.right <= p.left ||
                b.top >= p.bottom || b.bottom <= p.top), 'overlapping markers');
            boxes.push(p);
        }
        check(boxes.length === 4, 'incomplete journey');
        const lines = [...pins.querySelectorAll('polyline')].filter((_, i) => i % 2);
        check(lines.length === 3 && lines[1].hasAttribute('stroke-dasharray'), 'missing walk');
        const ride = (id, from, to) => {
            const {points, visits} = layer.services.get('shuttle-' + id).curve;
            return points.slice(points.indexOf(visits[from].point), points.indexOf(visits[to].point) + 1);
        };
        const a = ride('3', 13, 14), b = ride('up', 0, 1);
        for (const [i, path] of [a, [a.at(-1), b[0]], b].entries()) {
            // Walks include intermediate terrain samples. Compare boarding
            // points at both ends, and all vertices of the bus legs.
            const points = lines[i].points;
            check(i === 1 ? points.length > 2 : points.length === path.length, 'wrong section');
            for (const [j, point] of path.entries()) {
                const v = point.clone().project(cam), p = points[i === 1 && j ? points.length - 1 : j];
                const x = p.x + map.x, y = p.y + map.y;
                check(Math.abs(p.x - (1 + v.x) * map.width / 2) < 1 &&
                    Math.abs(p.y - (1 - v.y) * map.height / 2) < 1, 'journey drift');
                check(clear({left:x-4,right:x+4,top:y-4,bottom:y+4}), 'obstructed journey');
            }
        }
    }"""
    page.evaluate(check)
    page.evaluate("""() => {
        const line = () => document.querySelector('#shuttle-pins polyline').getAttribute('points');
        const before = line();
        controls.dispatchEvent({type:'start'});
        cam.position.x += 4;
        controls.update();
        cam.updateMatrixWorld();
        tour.projectPins();
        if (!tour.overview || line() === before) throw Error('journey lost on pan');
    }""")
    press("#journey-fit")
    page.evaluate(check)
    press("#journey-plan")
    choose("rail", "piazza")
    assert "Walk only" in cards.first.inner_text()
    press(".trip-card:first-child .trip-show")
    assert page.locator("#journey-steps li").count() == 2
    assert page.locator("#shuttle-pins polyline[stroke-dasharray]").count() == 1
    press("#journey-plan")
    choose("rail", "east", "teaching")
    press(".trip-card:first-child .trip-show")
    assert page.locator("#shuttle-pins polyline[stroke-dasharray]").count() == 2
    assert page.locator("#journey-steps li").count() == 5
    press("#journey-close")
    assert page.evaluate("layer.activeBus.holder.visible && tour.overview")
    press("#shuttle-plan")
    choose("rail", "na", "teaching")
    press("#trip-walk")
    press(".trip-card:first-child .trip-show")
    assert page.locator("#journey-steps li").count() == 3
    assert page.locator("#shuttle-pins polyline").count() == 4
    press("#journey-plan")
    press("#trip-walk")
    press("#trip-close")
    press("#journey-close")
    page.select_option("#shuttle-service", "shuttle-1")
    assert page.locator("#shuttle-leg").is_hidden()
    assert page.locator(".shuttle-pin.is-destination").count() == 0
    print("Planner passed walks, entire journeys, direct, transfer, period, visitor, swap, map and edge-case checks")


def verify_playback(page, press):
    """Drive the same layer → camera order as tick(), without real-time sleeps."""
    def choose(a, b):
        page.select_option("#trip-from", "bus-" + a)
        page.select_option("#trip-to", "bus-" + b)
        page.select_option("#trip-period", "teaching")

    page.evaluate("""() => {
        window.advanceJourney = (n) => {
            for (let i = 0; i < n; i++) {
                controls.update();
                layer.update(.05);
                tour.update(.05);
            }
            tour.projectPins();
        };
    }""")

    def frozen():
        assert page.evaluate("""() => {
            const p = controls.target.clone(), b = layer.activeBus.progress;
            advanceJourney(90);
            return p.distanceTo(controls.target) < 1e-6 && b === layer.activeBus.progress;
        }""")

    press("#shuttle-plan")
    choose("shho", "wong")
    press(".trip-card:first-child .trip-play")
    assert page.evaluate("tour.following && !controls.enablePan && !tour.overview")
    page.select_option("#journey-speed", "4")
    page.evaluate("advanceJourney(65)")
    assert page.evaluate("""layer.activeBus.mesh.userData.routeId === 'shuttle-3' &&
        layer.activeBus.progress > layer.activeBus.curve.visits[13].progress""")
    press("#journey-play")
    frozen()
    press("#journey-fit")
    assert page.evaluate("tour.overview && !tour.following && layer.fleet.length === 0")
    frozen()
    press("#journey-play")
    assert page.evaluate("tour.following && layer.fleet.length === 1")
    press("#journey-restart")
    assert page.evaluate("layer.activeBus.progress === layer.activeBus.curve.visits[13].progress")
    page.evaluate("""() => {
        const { curve } = layer.activeBus;
        for (let i = 0; i < 1500 && layer.fleet.length; i++) {
            if (controls.target.distanceTo(curve.getPointAt(layer.activeBus.progress)) > 1e-5)
                throw Error('bus drift');
            advanceJourney(1);
        }
        if (layer.fleet.length || controls.target.distanceTo(curve.visits[14].point) > .001)
            throw Error('missed walking transfer');
        advanceJourney(36);
    }""")
    assert "Walk about" in page.locator("#journey-stage").inner_text()
    assert page.locator("#shuttle-pins svg circle").count() == 1
    press("#journey-play")
    frozen()
    press("#journey-play")
    page.evaluate("""() => {
        const a = layer.services.get('shuttle-3').curve.visits[14].point;
        const b = layer.services.get('shuttle-up').curve.visits[0].point;
        // This transfer is straight on the map but follows the pavement
        // vertically. Verify both the plan alignment and the sampled grade.
        const horizontal = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
        const length = horizontal(a, b);
        const segments = Math.ceil(length / .35);
        const sample = i => {
            if (i <= 0) return a;
            if (i >= segments) return b;
            const v = a.clone().lerp(b, i / segments);
            v.y = surfaces.height(v.x, v.z, Infinity, null, 'bridge') + .4;
            return v;
        };
        if (controls.target.distanceTo(a) < 1) throw Error('stationary walk');
        for (let i = 0; i < 150 && !layer.fleet.length; i++) {
            const v = controls.target, t = horizontal(a, v) / length * segments;
            const j = Math.floor(t);
            if (Math.abs(horizontal(a, v) + horizontal(v, b) - length) > .001 ||
                sample(j).clone().lerp(sample(j + 1), t - j).distanceTo(v) > .001)
                throw Error('off the walking path');
            advanceJourney(1);
        }
        if (layer.activeBus.mesh.userData.routeId !== 'shuttle-up' || controls.target.distanceTo(b) > .001)
            throw Error('wrong connecting bus');
        advanceJourney(1500);
    }""")
    assert page.locator("#journey-play").inner_text() == "Replay"
    assert "Wong Foo Yuan" in page.locator("#journey-current").inner_text()
    assert page.evaluate("""layer.activeBus.nextStop === 2 && layer.activeBus.paused &&
        document.getElementById('journey-progress').value === 1""")
    frozen()
    press("#journey-play")
    assert page.evaluate("layer.activeBus.nextStop === 14")
    press("#journey-plan")
    frozen()
    choose("rail", "na")
    press("#trip-walk")
    press(".trip-card:first-child .trip-show")
    press("#journey-play")
    page.select_option("#journey-speed", "8")
    page.evaluate("""() => {
        const stops = new Map();
        for (let i = 0; i < 5000 && document.getElementById('journey-play').textContent !== 'Replay'; i++) {
            const bus = layer.activeBus;
            if (bus.progress === bus.curve.visits[bus.nextStop - 1].progress) {
                const key = bus.mesh.userData.routeId + '/' + bus.nextStop;
                stops.set(key, 1 + (stops.get(key) || 0));
            }
            advanceJourney(1);
        }
        if ([...stops.keys()].join() !== 'shuttle-1/1,shuttle-1/2,shuttle-2/2,shuttle-2/3,shuttle-2/4,shuttle-2/5'
            || [...stops.values()].some(n => n < 38)) throw Error('missed stop or hold ' + JSON.stringify([...stops]));
    }""")
    press("#journey-plan")
    press("#trip-walk")
    choose("rail", "piazza")
    press(".trip-card:first-child .trip-play")
    assert page.evaluate("!layer.fleet.length && tour.following")
    page.evaluate("advanceJourney(900)")
    assert page.locator("#journey-play").inner_text() == "Replay"
    press("#journey-close")
    assert page.evaluate("""tour.overview && !tour.following && controls.enablePan &&
        layer.fleet.length === 1 && layer.activeBus.mesh.userData.routeId === 'shuttle-1' &&
        [...layer.services.values()].every(b => b.line.geometry.drawRange.count === Infinity)""")
    print("Playback passed boarding, road tracking, pauses, walking, transfer, resume, restart, exit and replay")


def verify_stop_canopies(page):
    # Sample the centre aisle and access paths using real Ground view steps.
    page.evaluate("""() => {
        const routes = {
            'area39-up': [[-7.2,841],[-12,841],[-14.7,845]],
            'area39-down': [[-8.1,852],[-13,852],[-14.7,845]],
            'area39-transfer': [[-7.2,841],[-13.9,841],[-13.4,846],[-12.9,852],[-8.1,852]],
            'area39-front': [[-14.9,837],[-13,855]],
            'departure':[[509.5,2372.5],[512.5,2369.5],[516,2366.5],[523,2364.8],[525.9,2364]],
            'departure-kerb':[[515,2363.7],[516,2366.5]],
            'paid-kerb':[[522,2360.25],[523,2364.8]],
            'station':[[556.5,2347.65],[551.75,2358.45],[554.8,2370.7]],
            'transfer':[[516,2366.5],[523,2364.8],[526,2362],[531,2360],[536,2358],[540,2356],[546,2355],[551.5,2358]],
            'drop':[[540.2,2352],[546,2355],[551.5,2358]],
            'yia':[[641.5,2111.7],[646.8,2109.35],[650.5,2108.25],[654.2,2107.15]],
            'yia-escalator':[[655,2109.3],[657.2,2108],[668,2101.6],[670.2,2100.8]],
            'yia-door':[[649.7,2124.6],[650.8,2108.1]],
            'wmy-court':[[702.8,2068.2],[707,2072],[710,2080],[697,2093]],
            'yia-steps':[[652.8,2121.5],[661,2114.34],[662.6,2112.7],[669.9,2105.2],[672.8,2101.6]],
            'door':[[646,2109.6],[647,2112],[648,2117],[649,2122]],
            'bus':[[639.4,2120.7],[641.7,2117],[643,2111.6]]
        };
        for (const [name,route] of Object.entries(routes)) {
          for (const path of [route,[...route].reverse()]) {
            const [x,z] = surveyToScene(...path[0]);
            const eye = cam.position.clone().set(x,surfaces.height(x,z)+walkEye(x,z),z);
            for (let i=1; i<path.length; i++) {
              const [e,s] = path[i-1], [u,v] = path[i];
              const count = Math.ceil(Math.hypot(u-e,v-s)*8);
              for (let j=1; j<=count; j++) {
                const [a,b] = surveyToScene(e+(u-e)*j/count,s+(v-s)*j/count);
                if (!tryWalk(eye,eye.clone().set(a,eye.y,b)))
                  throw Error('Blocked ' + [name,...sceneToSurvey(a,b)]);
              }
            }
          }
        }
    }""")
    print('Covered platforms and approaches passed in both directions')


def verify_rock_clearance(page):
    areas = json.loads((ROOT / 'data/cuhk-slopes.json').read_text())
    cover = json.loads((ROOT / 'data/cuhk-slope-cover.json').read_text())
    triangles, trees, shrubs = page.evaluate("""([areas,cover]) => {
        const cuts = areas.filter(([id]) =>
          ['C2','C14','C45','C275','C284'].includes(id.split('/')[1]));
        function inside(e,s,ring) {
          let hit = false;
          for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
            const [x,z] = ring[i], [u,v] = ring[j];
            if ((z>s) !== (v>s) && e < x + (u-x)*(s-z)/(v-z)) hit = !hit;
          }
          return hit;
        }
        const active = new Set();
        const mesh = __cuhkCampusRoot.getObjectByName('campus-rock-ledges');
        const pos = mesh.geometry.attributes.position;
        const decks = ['campus-roads','campus-sidewalks','campus-footpaths',
                       'campus-curbs','steps','path','passage','promenade'];
        function checkSite(x,z,name,pad) {
          const [e,s] = sceneToSurvey(x,z);
          if (solidWall(e,s,pad)) throw Error(name + ' inside building at ' + [e,s]);
          for (const kind of decks) {
            if (Number.isFinite(surfaces.height(x,z,Infinity,kind)))
              throw Error(name + ' overlaps ' + kind + ' at ' + [e,s]);
          }
          return [e,s];
        }
        const checked = new Set();
        let buried = 0, exposed = 0;
        for (let i=0; i<pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          const key = x + ',' + z;
          if (checked.has(key)) continue;
          checked.add(key);
          const rise = y - surfaces.terrain(x,z);
          if (!Number.isFinite(rise) || rise > 1.11 || rise < -.25)
            throw Error('Unexpected rock height at ' + [x,z,rise]);
          if (rise < 0) buried++;
          else exposed++;
          const [e,s] = checkSite(x,z,'Rock',.2);
          const cut = cuts.find(([,angle,ring]) => inside(e,s,ring));
          if (!cut) throw Error('Rock outside exposed cuts at ' + [e,s]);
          if (rise > 0) active.add(cut[0]);
          if (surfaces.height(x,z) < y-.001) throw Error('Rock missing from Ground view');
        }
        if (!buried || !exposed) throw Error('Missing rock feet or faces');
        for (const id of ['7NE-C/C275','7NE-C/C45','7NE-C/C14','7NE-C/C2']) {
          if (!active.has(id)) throw Error('Missing relief at ' + id);
        }
        // Match only crowns planted at aerial samples. Existing forest
        // cells use a different spacing and have a separate height model.
        const sites = new Set(Object.values(cover).flat().map(p => p.join(',')));
        let trees = 0, shrubs = 0;
        for (const m of __cuhkCampusRoot.children) {
          if (!m.name.startsWith('campus-forest-crown-')) continue;
          for (let i=0; i<m.count; i++) {
            const mat = m.instanceMatrix.array.subarray(i*16,i*16+16);
            const x = mat[12], z = mat[14], [e,s] = sceneToSurvey(x,z);
            if (Math.abs(e-Math.round(e)) > .001 || Math.abs(s-Math.round(s)) > .001 ||
                !sites.has([Math.round(e),Math.round(s)].join(','))) continue;
            checkSite(x,z,'Canopy',Math.hypot(mat[0],mat[1],mat[2])/.55);
            const rise = mat[13]-surfaces.terrain(x,z);
            if (Math.abs(rise-.28) < .001) shrubs++;
            else if (rise >= 2 && rise < 2.55) trees++;
            else throw Error('Unexpected canopy height at ' + [e,s,rise]);
          }
        }
        if (!trees || !shrubs) throw Error('Missing hillside vegetation');
        return [pos.count/3,trees,shrubs];
    }""", [areas,cover])
    print('Hillside rock clearance passed for', triangles, 'triangles,', trees, 'trees and', shrubs, 'shrubs')


def verify_shore_visibility(page):
    """Render a round trip so tighter district bounds cannot hide return views."""
    page.evaluate("""() => {
      const scene = mapRuntime.scene;
      const visible = name => scene.getObjectByName(name).visible;
      const view = id => {
        __explore.jumpTo(id, {instant:true});
        frame();
        if (__explore.getState().waypointId !== id) throw Error('Unexpected camera ' + id);
      };
      for (let i=0; i<2; i++) {
        if (visible('tai-po-gardens') || visible('tai-po-metalwork'))
          throw Error('Tai Po fixtures in the University Station draw list');
        view('tai-po');
        if (!visible('tai-po-gardens') || !visible('tai-po-metalwork') || !visible('tai-po-shore'))
          throw Error('Tai Po scenery missing after crossing the harbour');
        view('ma-on-shan-station');
        if (!visible('ma-on-shan-town') || !visible('ma-on-shan-promenade-trees'))
          throw Error('Ma On Shan scenery missing after crossing the harbour');
        view('overview');
      }
    }""")
    print('Station and waterfront visibility round trips passed')


def verify_startup_geometry(page):
    page.evaluate("""async () => {
        const THREE = await import('three');
        const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
        for (const dims of [[.17, 1, 2], [4, 5, 6], [1, 1, 1]]) {
          const original = new RoundedBoxGeometry(...dims, 2, .02);
          const compact = new RoundedBoxGeometry(...dims, 2, .02, true);
          if (!(compact.attributes.position.count < original.attributes.position.count))
            throw Error('Box vertices were not shared');
          const expanded = compact.toNonIndexed();
          for (const attr of ['position', 'normal', 'uv']) {
            const a = original.attributes[attr].array, b = expanded.attributes[attr].array;
            if (a.length !== b.length || a.some((x, i) => x !== b[i])) throw Error('Rounded box ' + attr);
          }
        }
        // The doors are just proud of the wall, 3.6 survey metres away.
        if (!window.bmsDoors.every(d => d > 1.87 && d < 3.6 * 0.55))
          throw Error('BMS south entrance sightlines: ' + window.bmsDoors);
        // The driving surface passes over the northeast lip. At the
        // station-side bend people pass below the slab, outside its footing.
        const [deck, footing] = window.medicalDeck;
        const ray = new THREE.Raycaster();
        for (const [east, south, kind] of [
          [761.32, 2365.40, 'campus-roads'],
          [760.94, 2365.58, 'campus-curbs'],
          [631.82, 2429.98, 'campus-sidewalks'],
        ]) {
          const [x, z] = surveyToScene(east, south);
          const y = surfaces.height(x, z, Infinity, kind);
          ray.set(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0));
          const hits = ray.intersectObject(deck, false);
          if (!Number.isFinite(y) || hits.length < 2) throw Error('Missing hospital crossing ' + kind);
          if (kind === 'campus-sidewalks') {
            if (hits.at(-1).point.y - y < 2.1 || ray.intersectObject(footing, false).length)
              throw Error('Station pavement blocked by hospital podium');
          } else if (y < hits[0].point.y + 0.01) {
            throw Error('Hospital ramp below deck at ' + kind);
          }
        }
        const { scene, renderer } = window.mapRuntime;
        // Every parapet, including southern and Pak Shek Kok tile returns,
        // must stay on its source footprint in the shared harbour frame.
        const town = scene.getObjectByName('ma-on-shan-waterfront');
        const shoreDeck = town.getObjectByName('ma-on-shan-shore');
        const survey = await (await fetch('./data/ma-on-shan.json')).json();
        const vertices = shoreDeck.geometry.attributes.position;
        const roofs = new Set();
        const v = new THREE.Vector3();
        shoreDeck.updateWorldMatrix(true, false);
        for (let i = 0; i < vertices.count; i++) {
          v.fromBufferAttribute(vertices, i).applyMatrix4(shoreDeck.matrixWorld);
          if (v.y < 7) continue;
          roofs.add([...sceneToSurvey(v.x, v.z).map(n=>Math.round(n*10)), Math.round((v.y / .55 - 4) * 10)].join());
        }
        if (survey.blocks.length < 240) throw Error('Missing Ma On Shan estates');
        // Curved/stepped civic roofs have eaves below the measured crest.
        // Check every plinth vertex and the surveyed high point independently.
        const civicDeck=town.getObjectByName('ma-on-shan-civic');
        civicDeck.updateWorldMatrix(true,false);
        const points=civicDeck.geometry.attributes.position, civicBase=new Set();
        for (let i=0;i<points.count;i++) {
          v.fromBufferAttribute(points,i).applyMatrix4(civicDeck.matrixWorld);
          if (Math.abs(v.y/.55-4.28)<.01) civicBase.add(sceneToSurvey(v.x,v.z).map(Math.round).join());
        }
        for (const [index,[height,ring]] of survey.blocks.entries()) {
          if (index===246) {
            // Open-air amphitheatre: the three measured roofs replace
            // a single solid extrusion across the terraced walks.
            for(const [e,s,h] of [[2754.2,831.6,8.34],[2737,820,9.34],[2774,823,9.74]]) {
              const [x,z]=surveyToScene(e,s);
              ray.set(v.set(x,100,z),new THREE.Vector3(0,-1,0));
              const top=ray.intersectObject(shoreDeck,false)[0];
              if (!top || Math.abs(top.point.y/.55-h)>.02) throw Error('Amphitheatre roof '+[e,s]);
            }
            continue;
          }
          if (index===6 || index===45) {
            for (const p of ring) {
              if (!civicBase.has(p.join())) throw Error('Civic foundation shifted '+p);
            }
            const [x,z]=surveyToScene(...(index===6 ? [2579.7,1016.9] : [2659.4,1013.7]));
            ray.set(v.set(x,100,z),new THREE.Vector3(0,-1,0));
            const top=ray.intersectObject(civicDeck,false)[0];
            if (!top || Math.abs(top.point.y/.55-height-4)>.2) throw Error('Incorrect civic crest '+index);
            continue;
          }
          for (const [e,s] of ring) {
            if (!roofs.has([Math.round(e*10),Math.round(s*10),Math.round(height * 10)].join()))
              throw Error('Misplaced Ma On Shan roof at ' + [e,s]);
          }
        }
        for (const {name, towers} of survey.estates) {
          const [id] = towers[0];
          const label = document.querySelector('.map-label[data-id="estate-' + id + '"]');
          const [x, y, z] = label.dataset.pos.split(',').map(Number);
          const [height, ring] = survey.blocks[id];
          if (label.textContent !== name || !makeBuildingClearance([ring])(...sceneToSurvey(x,z)) ||
              Math.abs(y - (height + 10) * .55) > .01)
            throw Error('Misplaced estate label ' + name);
          for (const [block,e,s] of towers) {
            const [h] = survey.blocks[block];
            const [px,pz] = surveyToScene(e,s);
            ray.set(v.set(px, 100, pz), new THREE.Vector3(0, -1, 0));
            const hit = ray.intersectObject(shoreDeck, false)[0];
            if (!hit || Math.abs(hit.point.y - (h + 8) * .55) > .01)
              throw Error('Misplaced rooftop screen ' + name + ' ' + block);
          }
        }
        // TopHeight minus local ground, plus the 4 m town datum.
        for(const [e,s,crest] of [[2890.7,1075.2,121.9],[2606.8,1160.6,111.8],
                                  [2581.1,1102,99.3]]) {
          const [x,z]=surveyToScene(e,s);
          ray.set(v.set(x,100,z),new THREE.Vector3(0,-1,0));
          const hit=ray.intersectObject(shoreDeck,false)[0];
          if (!hit || Math.abs(hit.point.y/.55-crest)>.02) throw Error('Estate crest '+[e,s]);
        }
        // Sample both sides of the formerly missing strip, including the
        // seam at the start of the Shing Mun River bank.
        for (let s = 1707; s <= 2560; s += 10) {
          const e = 1960 - (s - 1707) * 198 / 853;
          for (const offset of [-5, 5]) {
            const [x,z] = surveyToScene(e + offset,s);
            ray.set(v.set(x, 100, z), new THREE.Vector3(0, -1, 0));
            if (Boolean(ray.intersectObject(shoreDeck, false).length) !== (offset > 0))
              throw Error('Discontinuous Ma On Shan waterfront at ' + [e,s]);
          }
        }
        // Sample the actual top faces, including the narrow promenade
        // beside Ning Tai Road. Allow for the dashes above the lane.
        function waterfrontSurface(e, s, base, marking = base) {
          const [x,z] = surveyToScene(e,s);
          ray.set(v.set(x,100,z), new THREE.Vector3(0,-1,0));
          const hit = ray.intersectObject(shoreDeck, false)[0];
          if (!hit || ![base,marking].some(h => Math.abs(hit.point.y - (4+h)*.55) < .002))
            throw Error('Ma On Shan surface at ' + [e,s] + ' is ' + hit?.point.y);
        }
        for (let s = 1750; s <= 2420; s += 25) {
          const e = 1960 - (s - 1707) * 198 / 853;
          // Between the glazed wings and the seawall the running lane
          // narrows the walk. Sample inside the rail and outside the tan lane edge.
          waterfrontSurface(e+(s>=2070 && s<=2275 ? 2.9 : 5),s,.26,.34);
        }
        // Jogging passes inland of the first shelters and seaward of
        // the later ones. Sample each bend and the southern extension.
        const running = [[2204.9,1145],[2099.8,1338],[1983.7,1675],[1952.7,1810],
          [1941.1,1855],[1932.7,1885],[1920.1,1922],[1913.8,1945],[1898.7,2010],
          [1889.2,2050],[1881.5,2071],[1874.8,2100],[1863.9,2146],
          [1856.3,2182],[1848.6,2220],[1838.5,2256],[1834.2,2290],[1813.8,2380],
          [1794.6,2461],[1781.2,2518],[1771,2560],[1757,2618]];
        const cycling = [[2520,817],[2111,1328],[1955,1829],[1918.5,1986],
          [1893.5,2093],[1888.8,2112],[1880.4,2137],[1868.5,2185],[1860.5,2224],
          [1857.4,2234],[1817.5,2388],[1777.9,2580],[1775.6,2590],[1753.8,2659],[1687,2851]];
        const furniture = town.getObjectByName('ma-on-shan-promenade-furniture');
        if (!furniture?.isInstancedMesh) throw Error('Missing waterfront furniture');
        furniture.updateWorldMatrix(true,false);
        // Check the mapped roof centres, both wings of the recessed
        // building and the open slats over the small garden separately.
        for (const [e,s,h,mesh = shoreDeck] of [
          [2195.06,1151.60,4.33],
          [2088.43,1352.18,3.53],
          [1978.05,1675.00,3.88],
          [1947.68,1805.27,4.28],
          [1908.18,1994.05,3.18,furniture],
          [1884.93,2088.75,4.68],
          [1884.6,2077.4,4.96],[1879.2,2098.8,4.96],
          [1881.82,2112.30,3.88],
          [1869.15,2145.50,3.43],
          [1860.37,2185.63,3.58],
          [1854.01,2224.27,3.48],
          [1842.95,2257.12,3.48],
          [1770.80,2584.58,3.48],
          // Seaward slope, trough and raised inland edge of each
          // tapered roof, including the reversed southern tip.
          [2193.68,1151.02,4.66],[2195.98,1151.98,4.11],[2196.91,1152.37,4.37],
          [2087.03,1351.65,3.86],[2089.37,1352.53,3.31],[2090.30,1352.88,3.51],
          [1946.21,1804.96,4.61],[1948.66,1805.48,4.06],[1949.64,1805.68,4.32],
          [1858.87,2185.68,3.91],[1861.37,2185.60,3.36],[1862.37,2185.56,3.56],
          [1841.55,2256.59,3.83],[1843.88,2257.48,3.25],[1844.82,2257.83,3.45],
          [1769.32,2584.32,3.75],[1771.78,2584.76,3.30],[1772.77,2584.93,3.50],
        ]) {
          const [x,z] = surveyToScene(e,s);
          ray.set(v.set(x,100,z), new THREE.Vector3(0,-1,0));
          const top = ray.intersectObject(mesh,false)[0];
          if (!top || Math.abs(top.point.y - (4+h)*.55) > .025)
            throw Error('Missing or displaced promenade roof at ' + [e,s]);
        }
        // Sample a slat between armrests at each seating area. The
        // trellis bench sits alongside the beds, outside the roof.
        // Include the transition from timber decking to the lower walk.
        for (const [e,s,floor = .28] of [
          [2471.72,819.62,.38],[2431.99,841.56,.26],[2399.19,876.60,.26],
          [2194.27,1150.17],[2087.61,1350.73],[1979.64,1674.74],[1946.63,1804.04],
          [1909.25,2005.08,.29],[1883.40,2111.99],[1870.74,2145.23],[1859.05,2184.61],
          [1855.61,2224.05],[1842.13,2255.69],[1769.72,2583.32],
        ]) {
          const [x,z] = surveyToScene(e,s);
          ray.set(v.set(x,100,z), new THREE.Vector3(0,-1,0));
          const seat = ray.intersectObject(furniture,false).find(hit => hit.point.y < (4+2)*.55);
          if (!seat || Math.abs(seat.point.y - (4+floor+.462)*.55) > .004)
            throw Error('Misplaced promenade bench at ' + [e,s]);
        }
        for (const lane of [running,cycling]) {
          for (const [e,s] of lane) {
            if (lane === running) waterfrontSurface(e,s,.37,.49);
            else waterfrontSurface(e,s,.46,.57);
            if (ray.intersectObject(furniture,false).some(h => h.point.y < (4+2.5)*.55))
              throw Error('Obstructed waterfront lane at ' + [e,s]);
          }
        }
        waterfrontSurface(1937,2092,.72);
        waterfrontSurface(1937,2070,.46);
        waterfrontSurface(1866,2234,.44);
        waterfrontSurface(2747,940,.43);
        const mesh = scene.getObjectByName('tolo-harbour-water'), geo = mesh.geometry;
        const indices = geo.index.array, pos = geo.attributes.position;
        const camera = new THREE.PerspectiveCamera(53, 1.4, .05, 2400);
        const point = new THREE.Vector3(), frustum = new THREE.Frustum();
        const masks = new Uint8Array(pos.count);
        const previous = { ...geo.drawRange };
        let reduced = false;
        for (const [x, y, z, tx, tz] of [
          [0, 180, 70, 0, 0], [250, 6, -400, 900, -410], [860, 320, 680, 350, -860],
          [-1590,225,-1960,-1714,-2298], [260,865,-622,-761,-2067],
          [300, 680, -1100, 220, -900], [-60, 110, 60, -400, -70],
        ]) {
          camera.position.set(x, y, z);
          camera.lookAt(tx, 0, tz);
          camera.updateMatrixWorld();
          mesh.onBeforeRender(renderer, scene, camera);
          const { start, count } = geo.drawRange;
          if (start % 3 || count % 3 || start + count > indices.length) throw Error('Invalid water range');
          if (count < indices.length / 2) reduced = true;
          frustum.setFromProjectionMatrix(new THREE.Matrix4()
            .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld));
          for (let i = 0; i < pos.count; i++) {
            point.fromBufferAttribute(pos, i);
            masks[i] = 0;
            for (let j = 0; j < 6; j++) {
              if (frustum.planes[j].distanceToPoint(point) < 0) masks[i] |= 1 << j;
            }
          }
          // Each skipped triangle must lie entirely beyond a clipping plane.
          for (let i = 0; i < indices.length; i += 3) {
            if (i >= start && i < start + count) continue;
            if (!(masks[indices[i]] & masks[indices[i+1]] & masks[indices[i+2]]))
              throw Error('Visible water triangle skipped at ' + i);
          }
        }
        geo.setDrawRange(previous.start, previous.count);
        if (!reduced) throw Error('Water culling inactive');
    }""")
    print('Indexed station geometry and harbour clipping passed')


def verify_surfaces(page):
    count = page.evaluate("""async () => {
        const m = __explore, info = m.getSurfaceStats();
        const {journeySurface} = await import('./campus-links.js');
        const {default: {links}} = await import('./data/cuhk-pedestrian.json', {with: {type:'json'}});
        const {default: {nodes}} = await import('./data/cuhk-walks.json', {with: {type:'json'}});
        const sample = journeySurface(surfaces), landings = new Map();
        const college = new Set([230131246, 1564302982, 230172775, 1116933332, 230129219, 230129224,
            201907978, 1349568931, 696387725, 742501025,
            ...links.filter(w => w.approach).map(w => w.id)]);
        for (const id of [...college, 188010215, 136995431, 136995433, 188010214,
                          1548082087, 1492178658, 1492178659, 1492178660]) {
          const link = links.find(w => w.id === id);
          if (college.has(id) && !info.features.some(f => f[0] === id && f[1] > 0))
            throw Error('Missing college connection ' + id);
          const way = link.nodes.map(i => nodes[i]);
          for (let i = 1; i < way.length; i++) {
            const a = way[i - 1], b = way[i];
            const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) * .55 / .06);
            let last;
            for (let j = 0; j <= n; j++) {
              const x = (a[0] - 636 + (b[0] - a[0]) * j / n) * .55;
              const z = 50 + (a[1] - 2529 + (b[1] - a[1]) * j / n) * .55;
              const y = sample(x, z, a, b);
              if (!Number.isFinite(y) || Math.abs(y - sample(x, z, b, a)) > .001 ||
                  (j && Math.abs(y - last) > .42)) throw Error('Bridge discontinuity ' + [id, j, y, last]);
              if (college.has(id)) {
                const kind = link.bridge ? 'bridge' : link.kind === 'steps' ? 'steps' : 'path';
                const slab = surfaces.height(x, z, Infinity, kind);
                const road = surfaces.height(x, z, Infinity, 'campus-roads');
                if (!Number.isFinite(Math.max(slab, road)) || y < surfaces.terrain(x, z) - .001 ||
                    (Number.isFinite(road) && slab > road + .25 && slab < road + 2.85))
                  throw Error('College clearance ' + [id, j, slab, road, y]);
              }
              last = y;
              if (j && j < n) continue;
              const point = j ? b : a;
              // At Shaw the stair is one low riser above the road.
              const tolerance = id === 'place-103' || id === 'place-161' ? .1 : .001;
              if (landings.has(point) && Math.abs(landings.get(point) - y) > tolerance)
                throw Error('Landing mismatch ' + [id, point, y, landings.get(point)]);
              landings.set(point, y);
            }
          }
        }
        const v = footpaths.attributes.position.array, ids = footpaths.index.array;
        // Check between corners too. A paved strip can straddle a ridge.
        for (let i = 0; i < ids.length; i += 3) {
          const a = 3 * ids[i], b = 3 * ids[i + 1], c = 3 * ids[i + 2];
          for (let j = 0; j <= 4; j++) for (let k = 0; k <= 4 - j; k++) {
            const at = d => ((4 - j - k) * v[a + d] + j * v[b + d] + k * v[c + d]) / 4;
            if (!(at(1) >= surfaces.terrain(at(0), at(2)) - .001))
              throw Error('Buried footpath at ' + [at(0), at(2), at(1), surfaces.terrain(at(0), at(2))]);
          }
        }
        if (!info.features.some(([id, count]) => id === 191770423 && count === 54))
          throw Error('Missing PK Stairs');
        for (const id of [136991777, 191766973, 230172579, 746662490, 188010215, 219389533, 230183235]) {
          if (!info.features.some(f => f[0] === id)) throw Error('Missing way ' + id);
        }
        m.jumpTo('cuhk-overview', {instant:true});
        let samples = 0;
        for (let x = -460; x < 280; x += 16) for (let z = -875; z < 90; z += 17) {
          const ground = surfaces.terrain(x, z);
          if (ground < 1) continue;
          cam.position.set(x, -1, z);
          controls.target.set(x + 2, -3, z + 4);
          clampOrbitTarget();
          protectCamera();
          if (!(cam.position.y >= ground + .719 && controls.target.y >= surfaces.terrain(x + 2, z + 4)))
            throw Error('Underground at ' + [x, z]);
          ++samples;
        }
        for (const [e, s] of [[291.4, 1848], [291.4, 1866], [409.67, 1958.51]]) {
          const x = (e - 636) * .55, z = 50 + (s - 2529) * .55;
          const y = surfaces.height(x, z, Infinity, 'bridge');
          const road = surfaces.height(x, z, Infinity, 'campus-roads');
          if (!Number.isFinite(y + road) || y - road < 2.85 ||
              surfaces.walk(x, z, road) >= y || surfaces.walk(x, z, y) < y - .01)
            throw Error('Bridge crossing ' + [s, y, road]);
        }
        m.jumpTo('overview', {instant:true});
        frame();
        return samples;
    }""")
    assert count > 1000
    print(count, 'hillside cameras, college connections and three bridge crossings passed')


def verify_map_controls(page, press):
    press('#drawer-toggle')
    press('#live-campus')
    assert not page.evaluate('__explore.getState().live')
    press('#view-traffic')
    page.evaluate("""async () => {
        const {stationDrop} = await import('./landmarks/station-datum.js');
        frame();
        const vehicles = mapRuntime.route.userData.interchange.vehicles;
        const position = vehicles.map(o => o.position.clone());
        frame();
        if (vehicles.some((o,i) => o.position.distanceTo(position[i]) > .001))
            throw Error('Live campus failed to pause');
        if (vehicles.length !== 23 || !layer.ambient.visible) throw Error('Missing traffic');
        // Through traffic can be well outside the shot. Check the whole
        // terminal, including both ends of the bays, at every departure.
        const check = (v, name) => {
            const p = v.clone().project(cam);
            if (Math.abs(p.x) > .97 || Math.abs(p.y) > .94) throw Error('Cropped at ' + name);
        };
        const world = cam.position.clone();
        for (const [x,z] of [[-16,17], [38,18], [-6,6], [-6,38], [17,43], [17,12]])
            check(world.set(x, 2-stationDrop(x,z), z), [x,z]);
        const visited = vehicles.map(() => new Set());
        const panels = vehicles.map(o => {
            const leaves = [];
            o.traverse(child => { if (child.name==='boarding-door') leaves.push(child); });
            const count = o.userData.taxi ? 0 : o.userData.route.startsWith('807') ? 1 : 2;
            if (leaves.length !== count) throw Error('Boarding door lost during batching '+o.name);
            return leaves;
        });
        const lamps=vehicles.map(o=>[o.getObjectByName('boarding-light'),o.getObjectByName('boarding-indicator')]);
        const opened = new Set(), signalled = new Set();
        for (let i=0; i<mapRuntime.route.userData.interchange.period*10; i++) {
            mapRuntime.route.userData.interchange.update(.1);
            vehicles.forEach((o,k) => {
                const {x,y,z} = o.getWorldPosition(world);
                const {boarding,entry} = o.userData;
                if (boarding===1) opened.add(k);
                if (panels[k].length===2) {
                    const [light,indicator]=lamps[k];
                    if (light?.visible !== (boarding>0) || !indicator)
                        throw Error('Missing or mistimed boarding light '+o.name);
                    if (indicator.visible) signalled.add(k);
                    const [a,b] = panels[k].map(d=>d.rotation.y);
                    if (Math.abs(a+b)>.001 || Math.abs(b-boarding*Math.PI/2)>.001)
                        throw Error('Out of sync front doors '+o.name);
                } else if (panels[k].length===1) {
                    const panel = panels[k][0].position;
                    if ((boarding===1 && panel.z>entry.rear-(entry.front-entry.rear)) ||
                        (!boarding && Math.abs(panel.z-entry.rear)>.001))
                        throw Error('Minibus door failed to slide '+o.name);
                }
                if (z > 3) {
                    visited[k].add('terminal');
                    check(world, o.name);
                    // At the bays both axles are on the .16 m forecourt.
                    if (boarding===1 && Math.abs(y+stationDrop(x,z)-.16)>.01)
                        throw Error('Vehicle above or below bay '+[o.name,x,y,z]);
                }
                if (z < -15) {
                    const road = surfaces.height(x,z,Infinity,'campus-roads');
                    if (!Number.isFinite(road) || Math.abs(road-y) > .13)
                        throw Error('Off road ' + [o.name,x,y,z,road]);
                    if (x > 80) visited[k].add('roundabout');
                }
            });
        }
        if (visited.some(v => v.size !== 2)) throw Error('Incomplete interchange run');
        if (panels.some((leaves,i)=>signalled.has(i)!==(leaves.length===2))) throw Error('KMB indicator cycle');
        if (vehicles.some((o,i)=>opened.has(i)===o.userData.taxi)) throw Error('Missed boarding cycle');
        const station = railLine.filter(p => p.z >= -116 && p.z < 90);
        for (let i=1; i<station.length; i++) {
            const a=station[i-1], b=station[i];
            if (b.z <= a.z || Math.abs(b.yaw-a.yaw) > .07)
                throw Error('East Rail kink at ' + b.z);
        }
        // P1 starts two samples north of D. Check the actual indexed
        // walking surface beside the running rail through the C gates.
        const deck = station.filter(p => p.z <= -44.2).slice(2);
        if (!deck.length || deck.at(-1).z < -48) throw Error('Incomplete D to C track');
        for (const p of deck) {
            const x=p.x-3.61*Math.cos(p.yaw), z=p.z+3.61*Math.sin(p.yaw);
            const y=surfaces.height(x,z,Infinity,'bridge');
            const height=12+y/.55;
            if (!(Math.abs(y-p.y-.44)<.01) || height<11 || height>11.3)
                throw Error('Platform 1 height at '+[x,z,height]);
        }
    }""")
    distance = page.evaluate('controls.getDistance()')
    press('#map-in')
    assert page.evaluate('controls.getDistance()') < distance
    press('#map-out')
    assert abs(page.evaluate('controls.getDistance()') - distance) < .01
    press('#map-north')
    assert abs(page.evaluate('controls.getAzimuthalAngle()')) < .001
    press('#drawer-toggle')
    press('#live-campus')
    assert page.evaluate('__explore.getState().live')
    page.fill('#building-search', "Pi Ch'iu Building")
    page.press('#building-search', 'Enter')
    assert page.locator('#place-stops li').count() == 2
    page.select_option('#place-door', 'place-12-mall')
    press('#place-to')
    assert page.locator('#trip-building-to').input_value() == 'place-12'
    assert page.locator('#trip-entrance-to').input_value() == 'place-12-mall'
    press('#trip-close')
    press('#place-walk')
    assert page.evaluate("""() => {
        const {x, y, z} = cam.position;
        const paving = surfaces.height(x, z, Infinity, 'terrace');
        return __explore.getState().mode === 'walk' && Number.isFinite(paving)
            && y >= paving + 1.619 && surfaces.walk(x, z, surfaces.terrain(x, z)) >= paving;
    }""")
    press('[data-mode="orbit"]')
    press('[data-mode="walk"]')
    assert page.locator('#walk-picker').is_visible()
    press('#walk-cancel')
    assert page.locator('#walk-picker').is_hidden()
    assert page.evaluate("!layer.group.visible && __explore.getState().mode === 'orbit'")
    page.evaluate("__explore.jumpTo('cuhk-overview', {instant:true}); frame()")
    # The additional street doors are a manual choice. Both selections
    # should reach the corresponding walkable threshold, including under the cantilever.
    for key in ('place-155', 'place-155-uphill'):
        page.evaluate("""document.querySelector('[data-building="C39c"]').click()""")
        assert page.locator('#place-door').input_value() == 'place-155'
        page.select_option('#place-door', key)
        press('#place-to')
        assert page.locator('#trip-entrance-to').input_value() == key
        press('#trip-close')
        press('#place-walk')
        assert page.evaluate("""key => {
            const [end] = walkingStart('place-155',key);
            const [x,z] = surveyToScene(...end);
            return __explore.getState().mode === 'walk' && Math.hypot(cam.position.x-x,cam.position.z-z)<1
                && Math.abs(surfaces.height(x,z)-7.42)<.025;
        }""",key)
        press('[data-mode="orbit"]')
    page.evaluate("__explore.jumpTo('cuhk-overview', {instant:true}); frame()")
    print('Interchange, motion, camera controls and entrance actions passed')


def verify_ground_view(page, press, mobile):
    # Centre the map on a known outdoor path by University Mall.
    page.evaluate("""() => {
        const [, end] = walkingStart('place-12', 'place-12-mall');
        const [x, z] = surveyToScene(...end);
        const y = surfaces.height(x, z);
        __explore.lookAt([x + 14, y + 32, z + 20], [x, y, z]);
        frame();
    }""")
    before = page.evaluate('__explore.getState().camera')
    for use_centre in [False, True]:
        press('[data-mode="walk"]')
        assert page.locator('#walk-picker').is_visible()
        if use_centre:
            press('#walk-centre')
        else:
            rect = page.locator('#viewport canvas').bounding_box()
            point = (rect['x'] + rect['width']/2, rect['y'] + rect['height']/2)
            if mobile:
                page.touchscreen.tap(*point)
            else:
                page.mouse.click(*point)
        assert page.evaluate("""() => {
            const [, end] = walkingStart('place-12', 'place-12-mall');
            const [x, z] = surveyToScene(...end);
            const p = cam.position;
            return __explore.getState().mode === 'walk' && !layer.group.visible
                && Math.hypot(p.x - x, p.z - z) < 1 && p.y >= surfaces.terrain(p.x, p.z) + 1.619;
        }""")
        press('[data-mode="orbit"]')
        assert page.evaluate('p => cam.position.distanceTo(cam.position.clone().fromArray(p)) < .01', before)
    press('[data-mode="walk"]')
    page.keyboard.press('Escape')
    assert page.locator('#walk-picker').is_hidden()
    assert page.locator('[data-mode="walk"]').evaluate("b => b === document.activeElement")
    page.evaluate("__explore.jumpTo('cuhk-overview', {instant:true}); frame()")
    print('Ground view, map centre, camera return and keyboard cancellation passed')


def verify_outdoor_art(page, press):
    for locale, couplet in [('zh-Hant', '崇聯'), ('zh-Hans', '崇联'), ('en', 'College Couplet')]:
        page.select_option('#map-language', locale)
        clock = {'en': 'New Asia College Clock Tower', 'zh-Hant': '新亞書院鐘樓', 'zh-Hans': '新亚书院钟楼'}[locale]
        towers = [text for text in page.locator('.map-label').all_text_contents()
                  if text.endswith(('Clock Tower', '鐘樓', '钟楼'))]
        assert towers == [clock], towers
        assert page.locator('.map-label[data-id="na-clock"][data-building]').count() == 1
        for key, title in [('na-clock', clock), ('cc-couplet', couplet), ('cc-zhong', 'Zhong' if locale == 'en' else '众')]:
            assert page.locator(f'.map-label[data-id="{key}"]').text_content() == title
            assert title in page.locator(f'#waypoint-list [data-id="{key}"]').text_content()
    heights = page.evaluate("window.artHeights")
    assert len(heights) == 3 and all(abs(h-target) < .025 for h, target in
                                     zip(heights, (3.3, 3, 3))), heights
    ids = [
        "shaw-terrace", "na-confucius", "na-tang", "na-universe",
        "lws-harmony", "na-clock", "shaw-sun", "uc-glorious", "uc-om",
        "uc-cosmos", "uc-release", "shho-home", "cc-zhong",
        "cc-lao", "cc-couplet", "ics-li", "gate", "integration",
    ]
    for key in ids:
        press("#drawer-toggle")
        press(f'#waypoint-list [data-id="{key}"]')
        assert page.locator(f'.map-label[data-id="{key}"]').count() == 1
        assert page.locator('#drawer-toggle').get_attribute('aria-expanded') == 'false'
        assert page.evaluate("id => state.waypointId === id && state.flying", key)
        if key == "uc-release":
            # Start a real flight from the ordinary outdoor zoom limit.
            page.evaluate("__explore.jumpTo('cuhk-overview', {instant:true})")
            page.evaluate("__explore.jumpTo('uc-release')")
            page.wait_for_timeout(1550)
            assert page.evaluate("""() => {
              frame();
              return !state.flying && cam.position.distanceTo(controls.target) < 3;
            }""")
        # The test harness disables the render loop. Jump to the same final
        # pose and exercise the Ground view picker with a real tap or click.
        page.evaluate("id => __explore.jumpTo(id, {instant:true})", key)
        press('[data-mode="walk"]')
        press('#walk-preset')
        result = page.evaluate("""() => {
          const p = cam.position, start = p.clone();
          const feet = p.y - 1.62;
          const clean = !nearWall(p.x,p.z,feet,p.y)
            && (!solidWall(...sceneToSurvey(p.x,p.z),.22) || surfaces.inPassage(p.x,p.z,feet))
            && Math.abs(surfaces.walk(p.x,p.z,feet)-feet) < .02;
          if (state.waypointId === 'cc-couplet') {
            const [x,z] = surveyToScene(564.36,2276.47);
            const h = surfaces.terrain(x,z);
            if (!nearWall(x,z,h,h+1.62)) throw Error('Missing Palm Garden plinth');
            for (let s=2272; s<=2279; s+=.1) {
              const [u,v] = surveyToScene(560.7,s);
              const y = surfaces.height(u,v);
              if (nearWall(u,v,y,y+1.62)) throw Error('Blocked lakeside path');
            }
          }
          if (state.waypointId === 'gate') {
            // The two pier footprints flank the arch. The central aisle
            // and both parallel paths must be open at eye level.
            for (const s of [1735.8, 1739.55, 1744.1]) {
              for (let e=87.2; e<=95.2; e+=.08) {
                const [x,z] = surveyToScene(e,s);
                const h = surfaces.height(x,z);
                if (nearWall(x,z,h,h+1.62)) throw Error('Blocked gate at '+[e,s]);
              }
            }
            for (const s of [1737.25, 1742.67]) {
              const [x,z] = surveyToScene(91,s);
              const h = surfaces.height(x,z);
              if (!nearWall(x,z,h,h+1.62)) throw Error('Missing gate pier');
            }
          }
          if (state.waypointId === 'lws-harmony') {
            // Cross the lobby apron from the doors to the inside kerb.
            // A hole between the path meshes drops to the hillside below.
            for (let s=1421; s<=1427; s+=.1) {
              let previous;
              for (let e=-.5; e<6; e+=.05) {
                const [x,z] = surveyToScene(e,s);
                const h = surfaces.height(x,z);
                if (Math.abs(h-previous) > .42) throw Error('Gap at Lee Woo Sing lobby');
                if (Number.isFinite(surfaces.height(x,z,Infinity,'campus-roads'))) break;
                previous = h;
              }
            }
          }
          if (state.waypointId === 'integration') {
            // Trace across the paved disk to its circular walk.
            const [x,z] = surveyToScene(951.32,1480.09);
            const centre = surfaces.height(x,z);
            for (let i=0; i<32; i++) {
              const theta = Math.PI*i/16;
              for (let r=0; r<3.65; r+=.09) {
                const h = surfaces.height(x+r*Math.sin(theta),z+r*Math.cos(theta));
                if (Math.abs(h-centre) > .04) throw Error('Gap in Integration court');
              }
            }
          }
          state.stick.z = 1;
          for (let i=0; i<8; i++) stepWalk(.025);
          const advance = start.distanceTo(p);
          if (state.waypointId === 'shaw-terrace') {
            for (let i=8; i<54; i++) stepWalk(.025);
            if (start.y-p.y < 1.4) throw Error('Blocked Shaw stair');
            state.stick.z = -1;
            for (let i=0; i<54; i++) stepWalk(.025);
            if (start.distanceTo(p) > .01) throw Error('Shaw stair return');
            state.stick.z = 1;
            for (let i=0; i<92; i++) {
              stepWalk(.025);
              if (Math.hypot(p.x-controls.target.x,p.z-controls.target.z) < 1.25)
                throw Error('Walked through Shaw sculpture');
            }
          }
          state.stick.z = 0;
          return [state.waypointId, state.mode, clean, advance, p.y-surfaces.terrain(p.x,p.z)];
        }""")
        assert result[:3] == [key, 'walk', True] and result[3] > .63 and result[4] > 1.619, result
        press('[data-mode="orbit"]')
        assert page.evaluate("id => state.mode === 'orbit' && state.waypointId === id", key)
    press('#full-campus')
    print(f'All {len(ids)} outdoor art views, Ground view starts and map returns passed')


def verify_tolo_harbour(page, press):
    """Check rendered surfaces, ground continuity, fly-to limits and translations."""
    page.evaluate("""async () => {
      const {harbourFloor,harbourHeight} = await import('./tolo-harbour.js');
      const {harbourViews,maOnShanViews} = await import('./harbour-views.js');
      const {default:data} = await import('./data/tolo-harbour.json',{with:{type:'json'}});
      const scene = mapRuntime.scene, bank = scene.getObjectByName('tolo-north-bank');
      const terrain = bank.getObjectByName('tolo-north-terrain');
      const deck = bank.getObjectByName('tai-po-shore');
      bank.updateWorldMatrix(true,true);
      const T = await import('three'), ray = new T.Raycaster();
      const level = (obj,e,s) => {
        const [x,z] = surveyToScene(e,s);
        ray.set(new T.Vector3(x,100,z),new T.Vector3(0,-1,0));
        return ray.intersectObject(obj,false)[0]?.point.y/.55;
      };
      if (!terrain || !deck || data.blocks.length<450) throw Error('North bank incomplete');
      for (const [e,s] of [[-2440,-1555],[-2831,-1559],[0,-1210],[-1460,-1700]]) {
        if (Number.isFinite(level(terrain,e,s)) || harbourHeight(e,s)!==0)
          throw Error('Terrain in open water at '+[e,s]);
      }
      for (const [e,s] of [[-2480,-1558],[-2831,-1559],[-4131.7,-1642.3],[-4493,-1541]]) {
        if (!Number.isFinite(level(scene.getObjectByName('tolo-harbour-water'),e,s)))
          throw Error('Missing water at '+[e,s]);
      }
      if (harbourFloor(-2765,-1480)!=null || harbourFloor(-2514,-1661)!=null)
        throw Error('Open water or tower core walkable');
      if (!(level(deck,-2514,-1661)>32)) throw Error('Lookout missing');
      if (Math.abs(level(deck,-2831,-1559)-7.19)>.08) throw Error('Missing river deck');
      // Follow the same ramp up and back down through all stacked turns.
      let feet=7.63;
      for (let i=0;i<=1440;i++) {
        const u=1-Math.abs(i-720)/720, a=.8+u*5.5*Math.PI, r=14.98-6.9*u;
        const h=harbourFloor(-2514+r*Math.cos(a),-1661+r*Math.sin(a),feet);
        if (!Number.isFinite(h) || Math.abs(h-feet)>.44 || Math.abs(h-7.63-14.8*u)>.3)
          throw Error('Lookout ramp level at '+[u,h,feet]);
        feet=h;
      }
      // The old extrapolated campus rim used to bury the western approach.
      const rim=scene.getObjectByName('cuhk-terrain');
      for (const [e,s] of [[-473,722],[-470,727],[-459.2,741.2]]) {
        if (!(level(deck,e,s)>level(rim,e,s))) throw Error('Buried approach at '+[e,s,level(deck,e,s),level(rim,e,s)]);
      }
      if (railLine[0].x>surveyToScene(-3470,-1045)[0]) throw Error('Short East Rail line');
      for (const [e,s] of [[-3184,-1034],[-3142,-1032],[-2900,-981],[-220,640]]) {
        const [x,z]=surveyToScene(e,s);
        const closest=railLine.reduce((a,b)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a);
        const [u,v]=sceneToSurvey(closest.x,closest.z);
        if (!(Math.hypot(e-u,s-v)<5 && level(deck,u,v)-closest.y/.55>6))
          throw Error('East Rail clearance at '+[e,s,u,v,level(deck,u,v),closest.y/.55]);
      }
      // Follow both levels at Yuen Shin Road. Passing the previous foot
      // elevation prevents the lower path from snapping to the bridge.
      function walkLine(line) {
        let prev=line[0], y=harbourFloor(...prev), distance=0;
        const [x,z]=surveyToScene(...prev);
        const walker=new T.Vector3(x,y*.55+walkEye(x,z),z), dest=walker.clone();
        for (const p of line.slice(1)) {
          const dx=p[0]-prev[0], dz=p[1]-prev[1], length=Math.hypot(dx,dz);
          distance+=length;
          const count=Math.ceil(3*length);
          for(let i=1;i<=count;i++) {
            const e=prev[0]+dx*i/count, s=prev[1]+dz*i/count;
            const h=harbourFloor(e,s,y);
            const [u,v]=surveyToScene(e,s);
            if (!Number.isFinite(h) || Math.abs(h-y)>.18 || !tryWalk(walker,dest.set(u,walker.y,v))
                || Math.abs(walker.y-h*.55-walkEye(u,v))>.01) throw Error('Path gap at '+[e,s,h,y]);
            y=h;
          }
          prev=p;
        }
        return distance;
      }
      for (const path of [data.cycle,...data.cycleLinks,...data.jog,data.rail]) {
        const length=walkLine(path);
        walkLine([...path].reverse());
        if (path===data.cycle && length<5700) throw Error('Incomplete cycleway');
      }
      // The landing is outside the old terrain edge. Its connecting path
      // must stay on the concrete deck all the way from the promenade.
      const landing=data.paths.find(([,r])=>r.at(-1)[0]===-1172 && r.at(-1)[1]===-1734.8);
      if (!landing || !(level(deck,-1182,-1746)>4)) throw Error('Missing Tolo Corner landing');
      walkLine(landing[1]);
      walkLine([...landing[1]].reverse());
      const stair=[[-1199.23,-1764.36],[-1208.2,-1775.1],[-1211.41,-1778.94]];
      walkLine(stair);
      walkLine([...stair].reverse());
      if (Math.abs(harbourFloor(-1206.92,-1773.56,4.24)-4.649)>.01)
        throw Error('Tolo Corner steps below paving');
      const clear=(x,z,min)=>{
        for (let j=1;j<data.cycle.length;j++) {
          const [u,v]=data.cycle[j-1], dx=data.cycle[j][0]-u, dz=data.cycle[j][1]-v;
          const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
          if (Math.hypot(x-u-t*dx,z-v-t*dz)<min) throw Error('Cycle obstruction at '+[x,z]);
        }
      };
      for (const [x,z] of data.shade) clear(x,z,2.8);
      for (const [x,z] of data.understory) clear(x,z,3.1);
      for (const [,x,z] of data.furniture) clear(x,z,2.8);
      for (const [x,z,a] of data.cycleRacks) {
        for (const side of [-1,1]) for(let u=-3.7;u<=3.701;u+=.2)
          clear(x+u*Math.cos(a)-side*1.125*Math.sin(a),z+u*Math.sin(a)+side*1.125*Math.cos(a),2.5);
      }
      for (const [e,s] of [[-2841.27,-1593.49],[-2833.04,-1591.17],[-2826.23,-1589.26]]) {
        const low=harbourFloor(e,s,2);
        if (!(Math.abs(low-2)<.08 && level(deck,e,s)-low>4.5)) throw Error('Underpass '+[e,s,low]);
      }
      // Step across both the original walking limit and the Science Park
      // joint. A visible red strip alone does not make a surface walkable.
      const track=scene.getObjectByName('tolo-harbour-cycle-track').userData.centre;
      const approach=track.filter(([x,z])=>sceneToSurvey(x,z)[1]<810);
      const [x,z]=approach[0];
      const eye=new T.Vector3(x,surfaces.height(x,z,Infinity,'promenade')+walkEye(x,z),z);
      const seam=approach.concat(data.cycle.slice(0,9).map(p=>surveyToScene(...p)));
      for (const [u,v] of seam.concat(seam.slice().reverse())) {
        const a=eye.x,b=eye.z,n=Math.ceil(Math.hypot(u-a,v-b)/.07);
        for (let i=1;i<=n;i++) {
          const dest=eye.clone().set(a+(u-a)*i/n,eye.y,b+(v-b)*i/n);
          if (!tryWalk(eye,dest)) throw Error('Science Park track blocked at '+sceneToSurvey(dest.x,dest.z));
        }
      }
      const click = selector => document.querySelector(selector).click();
      const {taiPoEstates} = await import('./harbour-views.js');
      const estateIds = new Set(taiPoEstates.map(e=>e.id));
      const towers=data.blocks.filter(b=>b[3]);
      if (estateIds.size!==21 || towers.length<120 || towers.some(b=>!estateIds.has(b[3][0])))
        throw Error('Incomplete estate coverage');
      if (towers.reduce((n,b)=>n+(b[3][7]?.length || 0),0)!==8)
        throw Error('Missing Kwong Fuk courtyards');
      for (const {id,orbit,harbour} of taiPoEstates) {
        const [x,y,z]=harbour.anchor, [e,s]=sceneToSurvey(x,z);
        const roof=level(deck,e,s);
        if (!(Math.abs(roof+3-y/.55)<.1) || !towers.some(([,,,p])=>
            p[0]===id && Math.hypot(e-p[3],s-p[4])<.1))
          throw Error('Estate pin off roof '+[id,e,s,roof]);
        __explore.jumpTo(id,{instant:true});
        frame();
        for(let i=0;i<25;i++) updateLabels();
        const btn=document.querySelector('#label-layer [data-id="'+id+'"]');
        if (!btn || btn.hidden || cam.position.distanceTo(new T.Vector3(...orbit.pos))>.1)
          throw Error('Missing estate label or clamped view '+id);
      }
      for (const [e,s,h] of [[-3600,-1708,14.45],[-3265.35,-1629,6.34],[-3021.1,-1636.95,7.35],
                              [-3344,-1707,4.2],[-2846,-1552,7.25]]) {
        if (!(Math.abs(level(deck,e,s)-h)<.08)) throw Error('River deck '+[e,s,level(deck,e,s)]);
      }
      const kwongFuk=level(bank.getObjectByName('tolo-beaches'),-4084.2,-1665.27);
      if (!(Math.abs(kwongFuk-10.6)<.08)) throw Error('Kwong Fuk Bridge canopy '+kwongFuk);
      const town = scene.getObjectByName('ma-on-shan-waterfront');
      const districts = town.getObjectByName('ma-on-shan-town');
      const terraces=town.getObjectByName('ma-on-shan-centre-gardens');
      const civic=town.getObjectByName('ma-on-shan-civic');
      const {squareRoutes}=await import('./ma-on-shan-civic.js');
      const {default:onChun}=await import('./data/on-chun.json',{with:{type:'json'}});
      const {at}=await import('./ma-on-shan-centre.js');
      town.updateWorldMatrix(true,true);
      for (const [x,z,h] of [[-31,49,25.663], [4.5,50,25.663], [5,-96,29.363],
                              [212,-49,29.363], [-131,49,25.59], [110,63,25.59],
                              [-5,-51,31.35], [-157,-82,29.32]]) {
        const actual=level(terraces,...at([x,z]).slice(0,2));
        if (Math.abs(actual-h)>.05 || !Number.isFinite(actual)) throw Error('Terrace at '+[x,z,h,actual]);
      }
      for (const [x,z,h] of [[-163,-192,26],[-85,-194,19.27],[-111,-176.25,12.7]]) {
        const [e,s]=at([x,z]);
        if (!(Math.abs(level(civic,e,s)-h)<.04)) throw Error('Civic roof at '+[x,z]);
      }
      for (const id of [22,194,215,220]) {
        const wall=town.getObjectByName('apartments-'+id);
        if (!wall || !wall.geometry.attributes.uv.count) throw Error('Missing apartment bays '+id);
      }
      const waterfront = town.getObjectByName('ma-on-shan-shore');
      town.updateWorldMatrix(true,true);
      const {poolWalks}=await import('./ma-on-shan-pool.js');
      // Competition, teaching, training, round pool, launch platform,
      // spectator roof and the separate curved canopy over the approach.
      for(const [x,z,h] of [[2617.35,911.8,4.53],[2589.2,847.7,4.53],[2593.7,863.9,4.53],
          [2570.86,872.36,4.53],[2544.8,860.4,4.54],[2510,869,12.85],[2580,925,17.8],
          [2596.4,947.38,8.58]]) {
        if (!(Math.abs(level(waterfront,x,z)-h)<.015)) throw Error('Swimming complex '+[x,z]);
      }
      const {terraceWalks}=await import('./marine-square.js');
      const {parkPaths,mazePaths,gardenSteps}=await import('./ma-on-shan-park.js');
      for(const [x,z,h] of [[2745,930,4.43],[2751.6,874.1,6.48],[2762.9,995.2,8.42],
                           [2689,895,9.43],[2661,875,8.75]]) {
        if (!(Math.abs(level(waterfront,x,z)-h)<.02)) throw Error('Ma On Shan Park '+[x,z]);
      }
      const {terminalWalks,junctionWalks}=await import('./sai-sha.js');
      for(const [u,v,h] of [[-28,20,4.34],[-28,-20,4.34],[-18.3,-28.31,7.39],[15,28.91,7.39],
          [1,52,9.96],[70,11.12,29.22]]) {
        const [e,s]=at([u,v]);
        if (!(Math.abs(level(districts,e,s)-h)<.05)) throw Error('Sai Sha Road '+[u,v]);
      }
      // The western loop, both carriageways and their approaches should
      // all be asphalt, including where they used to end in grass.
      if (onChun.stripes.length!==12 || onChun.crossings.length!==7 ||
          onChun.signals.length!==14) throw Error('Missing On Chun Street signals');
      for (const line of onChun.streets) for (let i=1;i<line.length;i++) {
        const [a,b]=[line[i-1],line[i]], n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/8);
        for (let k=0;k<n;k++) {
          const t=(k+.5)/n, [e,s]=a.map((x,j)=>x+(b[j]-x)*t);
          const h=level(waterfront,e,s);
          // The On Chun crossing is directly over the road.
          if (!(h>=4.33 && h<=4.43)) throw Error('On Chun carriageway '+[e,s,h]);
        }
      }
      if (!(Math.abs(level(waterfront,2771.6,1011.8)-7.63)<.025))
        throw Error('Ma On Shan Park stop canopy');
      // Check the bridge and entrance roof on both sides of the join.
      for (const [e,s,h] of [[4043.8,637,14.65],[4044.8,641,14.96],[4046.8,649.4,14.96]]) {
        if (!(Math.abs(level(districts,e,s)-h)<.05))
          throw Error('Gap at Wu Kai Sha concourse '+[e,s]);
      }
      if (maOnShanViews.length!==22) throw Error('Missing Ma On Shan destinations');
      for (const {id,harbour} of maOnShanViews) {
        if (['ma-on-shan-town','ma-on-shan-bridges','wu-kai-sha-bridge'].includes(id)) continue;
        const [x,y,z]=harbour.anchor, [e,s]=sceneToSurvey(x,z);
        const roof=Math.max(level(districts,e,s) || 0,level(waterfront,e,s) || 0,level(civic,e,s) || 0);
        const park=id==='marine-square' || id==='ma-on-shan-park' || id==='ma-on-shan-maze';
        if (!(roof>(park ? 4 : 17) && y/.55>roof && y/.55-roof<9)) throw Error('Incorrect roof pin '+id);
      }
      for (const {id,orbit} of [...harbourViews,...maOnShanViews]) {
        __explore.jumpTo(id,{instant:true});
        frame();
        if (maOnShanViews.some(w=>w.id===id)) {
          for (let i=0;i<25;i++) updateLabels();
          const label=document.querySelector('#label-layer [data-id="'+id+'"]');
          if (!label || label.hidden) throw Error('Missing Ma On Shan label '+id);
        }
        const pos=cam.position.clone();
        if (pos.distanceTo(new T.Vector3(...orbit.pos))>.1) throw Error('Clamped '+id);
        click('[data-mode="walk"]');
        click('#walk-preset');
        frame();
        const start=cam.position.clone();
        state.stick.z=1;
        for (let i=0;i<16;i++) stepWalk(.025);
        state.stick.z=0;
        const [e,s]=sceneToSurvey(cam.position.x,cam.position.z);
        if (state.mode!=='walk' || !(start.distanceTo(cam.position)>1.25)
            || !(cam.position.y>harbourHeight(e,s)*.55+walkEye(cam.position.x,cam.position.z)-.05))
          throw Error('Invalid waterfront start '+id);
        click('[data-mode="orbit"]');
        if (cam.position.distanceTo(pos)>.05) throw Error('Lost return view '+id);
      }

      // Traverse the actual decks and the storey cut through each podium.
      // An elevation test alone would miss a facade left across an opening.
      const {default:links}=await import('./data/ma-on-shan-bridges.json',{with:{type:'json'}});
      const {default:district}=await import('./data/ma-on-shan-town.json',{with:{type:'json'}});
      const obstacles=town.children.filter(m=>!m.isInstancedMesh);
      const {lower,parkRamp,parkLift,gardenRamp,gardenLifts}=links;
      const levelWalk=(paths,h)=>paths.map(line=>[line,h,h]);
      const routes=[
        ...levelWalk([...district.bridges,...links.links],10.5),
        ...links.stairs.map(line=>[line,4.44,10.5]),
        [parkRamp.slice(0,2),4.44,7.47],
        [parkRamp.slice(1,-1),7.47,7.47],
        [parkRamp.slice(-2),7.47,10.5],
        [gardenRamp,4.44,10.5],
        ...levelWalk([835,837,851].map(i=>district.walks[i]),4.44),
        ...levelWalk(lower.routes,.38),
        ...lower.approaches.map(([,a,b])=>[[a,b],4.44,.38]),
        ...levelWalk([links.exitC,...links.landings,...squareRoutes,...poolWalks],4.44),
        ...levelWalk(onChun.crossings,4.4),
        ...levelWalk(onChun.walks,4.45),
        ...levelWalk(terminalWalks,4.42),
        ...levelWalk(junctionWalks,4.42),
        ...terraceWalks,
        ...levelWalk(parkPaths,4.44),
        ...levelWalk(mazePaths,4.92),
        ...gardenSteps.map(r=>[r,4.44,4.92]),
      ];
      if (district.bridges.length!==10 || links.stairs.length!==4 || lower.approaches.length!==9
          || gardenLifts.length!==2 || gardenRamp.length<8
          || links.halls.length!==4) throw Error('Missing pedestrian spans or entrances');
      __explore.jumpTo('ma-on-shan-bridges',{instant:true});
      click('[data-mode="walk"]');
      click('#walk-preset');
      frame();
      const pose=([e,s],h)=>{
        const [x,z]=surveyToScene(e,s);
        return new T.Vector3(x,(h+1.62)*.55,z);
      };
      for (const [n,[line,from,to]] of routes.entries()) {
        const total=line.slice(1).reduce((v,[x,z],i)=>v+Math.hypot(x-line[i][0],z-line[i][1]),0);
        for (const sign of [1,-1]) {
          let walked=0;
          const path=sign>0?line:line.slice().reverse();
          const height=()=>from+(to-from)*(sign===1?walked/total:1-walked/total);
          cam.position.copy(pose(path[0],height()));
          for (let i=1;i<path.length;i++) {
            const a=path[i-1], b=path[i], dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
            const steps=Math.ceil(len/.24), start=pose(a,height());
            state.yaw=Math.atan2(dx,dz);
            state.stick.z=1;
            for (let j=1;j<=steps;j++) {
              stepWalk(len*.55/steps/3.4);
              protectCamera();
              walked+=len/steps;
              const target=pose([a[0]+dx*j/steps,a[1]+dz*j/steps],height());
              if (cam.position.distanceTo(target)>.16) throw Error('Lost station walk '+[n,sign,i,j]);
            }
            state.stick.z=0;
            if (sign===1) {
              const diff=pose(b,height()).sub(start);
              ray.far=diff.length();
              ray.set(start,diff.normalize());
              const hit=ray.intersectObjects(obstacles,false)[0];
              if (hit) throw Error('Obstruction '+hit.object.name+' on station walk '+[n,i]);
            }
          }
        }
      }
      // Join the approaches through each unpaid A–B hall without
      // resetting either camera height or position at the portal seams.
      const reverse=line=>line.slice().reverse();
      const access=i=>[lower.approaches[i][1], ...lower.routes[6+i]];
      const passages=[
        [...access(1),...lower.routes[0].slice(1),...reverse(access(0)).slice(1)],
        [...access(5),...lower.routes[1].slice(1),...reverse(access(6)).slice(1)],
      ];
      for (const passage of passages) {
        cam.position.copy(pose(passage[0],4.44));
        for (const path of [passage,reverse(passage)]) {
          for (const [i,p] of path.entries()) {
            if (!i) continue;
            const expected=pose(p,i===path.length-1 ? 4.44 : .38);
            const dx=expected.x-cam.position.x, dz=expected.z-cam.position.z;
            const length=Math.hypot(dx,dz), count=Math.ceil(length/.11);
            state.stick.z=1;
            state.yaw=Math.atan2(dx,dz);
            for (let k=0;k<count;k++) stepWalk(length/count/3.4);
            state.stick.z=0;
            protectCamera();
            if (cam.position.distanceTo(expected)>.08) throw Error('Disconnected subway at '+p);
          }
        }
      }
      // Go from the station through the plaza to the park, then return
      // by ramp, without resetting height or position at any junction.
      const climb=(path,h)=>{
        for (const p of path) {
          const goal=pose(p,h);
          const dx=goal.x-cam.position.x, dz=goal.z-cam.position.z;
          const distance=Math.hypot(dx,dz), n=Math.ceil(distance/.1);
          if (!n) continue;
          state.yaw=Math.atan2(dx,dz);
          state.stick.z=1;
          for (let k=0;k<n;k++) stepWalk(distance/n/3.4);
          state.stick.z=0;
        }
        protectCamera();
        if (cam.position.distanceTo(pose(path.at(-1),h))>.06) throw Error('Park access '+path.at(-1));
      };
      // Sunshine City. Follow the Phase 4 gallery to both entrances,
      // descend through the garden, return by stair and enter each lift.
      const [crossing,doors,turn,rampTop]=links.links.slice(19);
      cam.position.copy(pose(links.links[3][0],10.5));
      climb([...crossing,...reverse(doors.slice(0,3))],10.5);
      climb(doors.slice(1),10.5);
      climb([...reverse(doors.slice(3,-1)),...rampTop,...reverse(gardenRamp.slice(0,-1))],4.44);
      climb([...district.walks[819].slice(1),district.walks[837][1]],4.44);
      climb([...links.stairs[3].slice(1),...reverse(turn.slice(0,-1)),...gardenLifts[0]],10.5);
      climb([gardenLifts[0][0],...crossing.slice(3),gardenLifts[1][1]],10.5);
      // Turn into each entrance from the park footway without resetting the eye.
      cam.position.copy(pose(links.landings[4][1],4.44));
      climb(squareRoutes[0],4.44);
      climb(squareRoutes[3],4.44);
      climb(reverse(squareRoutes[3]),4.44);
      climb(squareRoutes[2],4.44);
      // Continue from the park stairs to the covered stop, then leave
      // the island behind the boarding point along the main footway.
      cam.position.copy(pose(links.landings[4][1],4.44));
      climb(links.landings[4].slice(2),4.44);
      climb(onChun.walks[6],4.45);
      climb(onChun.walks[5].slice(3),4.45);
      climb(onChun.crossings[4],4.4);
      const parkBridge=links.links[15], parkStair=links.stairs[2], approachPaths=links.landings;
      cam.position.copy(pose(district.bridges[0][1],10.5));
      climb(parkBridge.slice(0,4),10.5);
      climb(reverse(parkStair),4.44);
      climb([...approachPaths[4].slice(1,3),...reverse(approachPaths[2]).slice(1,-1),approachPaths[5][1]],4.44);
      climb([...reverse(approachPaths[5]),...parkRamp],10.5);
      climb([...reverse(parkBridge),district.bridges[0][1]],10.5);
      climb([...parkBridge.slice(0,5),parkLift[1]],10.5);
      frame();
    }""")
    lift = '#passage-card button:first-child'
    assert page.locator(lift).inner_text() == 'Lift to Street level'
    press(lift)
    assert page.locator(lift).inner_text() == 'Lift to Footbridge'
    press(lift)
    assert page.locator(lift).inner_text() == 'Lift to Street level'
    print('On Chun Street crossing, park stairs, ramp and lift passed')
    for index in range(2):
        page.evaluate("""async i=>{
          const {default:data}=await import('./data/ma-on-shan-bridges.json',{with:{type:'json'}});
          const [x,z]=surveyToScene(...data.gardenLifts[i][1]);
          cam.position.set(x,(10.5+1.62)*.55,z);
          frame();
        }""",index)
        for label,h in [('Street level',4.44),('Footbridge',10.5)]:
            assert page.locator(lift).inner_text() == 'Lift to '+label
            press(lift)
            assert page.evaluate("""h=>Math.abs(cam.position.y-(h+1.62)*.55)<.02""",h)
    press('[data-mode="orbit"]')
    print('Sunshine City galleries, ramp, stairs and both lifts passed')
    verify_station_lifts(page, press)
    verify_mtr(page, press)
    for lang, park, tower in [('zh-Hant','大埔海濱公園','香港回歸紀念塔'),
                              ('zh-Hans','大埔海滨公园','香港回归纪念塔'),
                              ('en','Tai Po Waterfront Park','Spiral Lookout Tower')]:
        page.select_option('#map-language', lang)
        assert page.locator('#waypoint-list [data-id="tai-po"]').text_content().endswith(park)
        assert page.locator('#label-layer [data-id="lookout-tower"]').text_content() == tower
        station = {'zh-Hant':'烏溪沙站','zh-Hans':'乌溪沙站','en':'Wu Kai Sha Station'}[lang]
        assert page.locator('#label-layer [data-id="wu-kai-sha-station"]').text_content() == station
        assert page.locator('#waypoint-list [data-id="wu-kai-sha-station"]').text_content() == station
        library = {'zh-Hant':'馬鞍山公共圖書館','zh-Hans':'马鞍山公共图书馆','en':'Ma On Shan Public Library'}[lang]
        arena = {'zh-Hant':'馬鞍山體育館','zh-Hans':'马鞍山体育馆','en':'Ma On Shan Sports Centre'}[lang]
        pool = {'zh-Hant':'馬鞍山游泳池','zh-Hans':'马鞍山游泳池','en':'Ma On Shan Swimming Pool'}[lang]
        assert page.locator('#label-layer [data-id="ma-on-shan-pool"]').text_content() == pool
        marine = {'zh-Hant':'海洋廣場','zh-Hans':'海洋广场','en':'Marine Square'}[lang]
        assert page.locator('#label-layer [data-id="marine-square"]').text_content() == marine
        maze = {'zh-Hant':'馬鞍山公園迷宮','zh-Hans':'马鞍山公园迷宫','en':'Ma On Shan Park Maze'}[lang]
        assert page.locator('#label-layer [data-id="ma-on-shan-maze"]').text_content() == maze
        assert page.locator('#label-layer [data-id="ma-on-shan-library"]').text_content() == library
        assert page.locator('#label-layer [data-id="ma-on-shan-sports-centre"]').text_content() == arena
        names = page.locator('#label-layer [data-tai-po-estate]').all_text_contents()
        assert len(set(names)) == 21
        assert all(any('\u4e00' <= c <= '\u9fff' for c in name) == (lang != 'en') for name in names)
        assert {'zh-Hant':'廣福邨','zh-Hans':'广福邨','en':'Kwong Fuk Estate'}[lang] in names
    press('#drawer-toggle')
    press('#waypoint-list .harbour-list:has([data-id="fu-shin"]) summary')
    press('#waypoint-list [data-id="fu-shin"]')
    assert page.evaluate("state.waypointId==='fu-shin'")
    print('Tai Po estate roof anchors, labels, translations and river crossings passed')
    press('#drawer-toggle')
    press('#waypoint-list [data-id="tai-po"]')
    page.wait_for_timeout(1550)
    page.evaluate("() => {frame(); for(let i=0;i<25;i++) updateLabels()}")
    press('#label-layer [data-id="lookout-tower"]')
    assert page.evaluate("state.waypointId==='lookout-tower'")
    page.evaluate("__explore.jumpTo('cuhk-overview',{instant:true}); frame()")
    print('Tolo Harbour cycleway, labels, district views and walking starts passed')


def verify_station_lifts(page, press):
    """Walk the fare line, car and both platform edges without moving the camera by hand."""
    for station in ['ma-on-shan', 'wu-kai-sha', 'heng-on', 'tai-shui-hang']:
        page.evaluate("id=>{__explore.jumpTo(id,{instant:true});frame()}", station+'-station')
        press('[data-mode="walk"]')
        press('#walk-gates')
        page.evaluate("""async id=>{
          const {stations}=await import('./station-walks.js');
          const {length:L,at,start,end,floor,platform}=stations.find(s=>s.id===id);
          const T=await import('three'), ray=new T.Raycaster();
          const town=mapRuntime.scene.getObjectByName('ma-on-shan-waterfront');
          town.updateWorldMatrix(true,true);
          const meshes=town.children.filter(m=>!m.isInstancedMesh);
          const pose=([u,v],h)=>{
            const [x,z]=surveyToScene(...at(u,v));
            return new T.Vector3(x,(h+1.62)*.55,z);
          };
          function walk(line,h) {
            if (cam.position.distanceTo(pose(line[0],h))>.05) throw Error(id+' wrong landing');
            for (const p of line.slice(1)) {
              const target=pose(p,h), delta=target.clone().sub(cam.position);
              const len=delta.length(), n=Math.ceil(len/.12);
              ray.far=len;
              ray.set(cam.position,delta.normalize());
              const hit=ray.intersectObjects(meshes,false)[0];
              if (hit) throw Error(id+' obstruction '+hit.object.name+' toward '+p);
              state.yaw=Math.atan2(delta.x,delta.z);
              state.stick.z=1;
              for (let i=0;i<n;i++) stepWalk(len/n/3.4);
              state.stick.z=0;
              protectCamera();
              if (cam.position.distanceTo(target)>.05) throw Error(id+' blocked to '+p);
            }
            frame();
          }
          walk([[0,0],[L,0]],floor);
          window.stationWalk={
            platform:()=>walk([[L,0],[L-3,0],[L-3,3],[start+1,3],[end-1,3],
              [end-1,-3],[start+1,-3],[L-3,-3],[L-3,0],[L,0]],platform),
            exitC:()=>walk([[L,0],[L+28,0],[L,0]],4.44),
            out:()=>walk([[L,0],[0,0]],floor)
          };
          const {harbourFloor}=await import('./tolo-harbour.js');
          for (const u of [start+3,end-3]) for (const v of [-5,5]) {
            if (Math.abs(harbourFloor(...at(u,v),platform)-platform)<.8)
              throw Error(id+' track reachable');
          }
        }""", station+'-station')
        button = '#passage-card button:first-child'
        assert page.locator(button).inner_text() == 'Lift to Platforms'
        press(button)
        page.evaluate('stationWalk.platform()')
        if station == 'heng-on':
            press('#passage-card button:last-child')
            page.evaluate('stationWalk.exitC()')
            press('#passage-card button:last-child')
        assert page.locator(button).inner_text() == 'Lift to Concourse'
        press(button)
        page.evaluate("stationWalk.out(); delete window.stationWalk")
        assert page.locator('#passage-card').is_hidden()
        press('[data-mode="orbit"]')
    print('Four station lift round trips, five fare lines and eight platform edges passed')


def verify_mtr(page, press):
    """Exercise the rendered controls and use simulation time for the six running legs."""
    page.evaluate("""async ()=>{
      const {stops,lines,forward,trackOffset}=await import('./tuen-ma-line.js');
      const {doorAt,cars,centre,doorCount,nearestDoor,carLength,poleOffsets,carCentre}=await import('./station-walks.js');
      const {harbourFloor}=await import('./tolo-harbour.js');
      for (const line of lines) for (const [i,r] of stops.entries()) {
        for (let k=0;k<doorCount;k++) {
          const along=doorAt(k), p=line.sample(line.marks[i]+along);
          const [u,v]=r.local([p.x,p.z]);
          if (doorCount!==40 || nearestDoor(along)!==k || u<r.start+1 || u>r.end-1 ||
              Math.abs(u-centre(r)-forward(r)*along)>.02 ||
              Math.abs(v-forward(r)*line.side*trackOffset)>.02 ||
              Math.abs(p.y-r.platform)>.01) throw Error('Door mismatch '+r.id+' '+k);
        }
      }
      const T=await import('three');
      const root=mapRuntime.scene.getObjectByName('Tuen Ma Line');
      const info=()=>__explore.getState().mtr;
      const viewAt=(r,along,across)=>{
        const sign=forward(r);
        state.yaw=-r.yaw+Math.atan2(sign*along,sign*across);
      };
      const walk=(metres)=>{
        state.stick.z=1;
        stepWalk(metres/3.4);
        state.stick.z=0;
        frame();
      };
      window.railTest={
        clearance(i,dir){
          // Check the rendered mesh, independently of the walking boundary.
          // A hanging grip across the doorway clears the eye but not a tall
          // passenger. Also require a clear lane either side of the poles.
          const r=stops[i], side=-dir*forward(r);
          root.updateWorldMatrix(true,true);
          const p=(x,v,h)=>{
            const [e,s]=r.at(centre(r)+forward(r)*x,side*v);
            return root.parent.localToWorld(new T.Vector3(e,r.platform+h,s));
          };
          const ray=new T.Raycaster();
          const clear=(a,b,key)=>{
            const d=b.sub(a);
            ray.far=d.length();
            ray.set(a,d.normalize());
            const hit=ray.intersectObject(root,true)[0];
            if(hit) throw Error('MTR obstruction '+[r.id,key,hit.object.name]);
          };
          for(const h of [.32,1.62,2]) {
            const end=cars*carLength/2-.86;
            for(const v of [-.39,.39]) clear(p(-end,trackOffset+v,h),p(end,trackOffset+v,h),'aisle');
            for(let j=0;j<doorCount;j++) {
              const x=doorAt(j);
              clear(p(x,3.15,h),p(x,trackOffset,h),j);
            }
          }
        },
        crossing(){
          // Advance the assisted walk and reject any jump across the gap.
          const start=cam.position.clone();
          for(let i=0;i<100;i++) {
            const before=cam.position.clone();
            advanceFrame(50);
            if(before.distanceTo(cam.position)>.1) throw Error('Door crossing jumped');
            if(!['entering','leaving'].includes(info().stage)) {
              if(start.distanceTo(cam.position)<1.6) throw Error('Short crossing');
              return;
            }
          }
          throw Error('Incomplete crossing');
        },
        manual(){
          const r=stops[2];
          viewAt(r,1,0);
          walk(.55); // scene metres, one survey metre past the door
          viewAt(r,0,-1);
          walk(1.2);
          if (info().carriage) throw Error('Walked through platform fence');
          viewAt(r,-1,0);walk(.55);
          viewAt(r,0,-1);walk(1.45);
          if(info().stage!=='riding') throw Error('Failed to enter through open door');
          walk(2);
          if(info().across < -1.16) throw Error('Crossed far wall');
          viewAt(r,0,1);walk(3);
          if(info().across>1.16) throw Error('Exited through closed doors');
          viewAt(r,1,0);
          walk(2.3);
          viewAt(r,0,1);walk(1);
          if (info().across>.55) throw Error('Walked through a bench');
          // Walk the length of the moving train in both directions.
          const visited=new Set();
          for(const sign of [1,-1]) {
            const start=cam.position.clone();
            const yaw=state.yaw+(sign===1?Math.PI/2:Math.PI);
            state.yaw=yaw;
            state.stick.z=1;state.stick.run=true;
            for(let i=0;i<(sign===1?85:170);i++){
              const before=cam.position.clone();
              stepWalk(.15);
              advanceFrame(145);
              const now=info();
              if (Math.abs(now.across)<.31 && poleOffsets.some(x=>Math.abs(now.along-carCentre(now.carriage-1)-x)<.32))
                throw Error('Passed through centre handrail');
              if(now.stage!=='riding'||!Number.isFinite(cam.position.y) ||
                 before.distanceTo(cam.position)>4.25) throw Error('Lost moving carriage '+JSON.stringify([now,i,before.distanceTo(cam.position)]));
              visited.add(now.carriage);
            }
            state.stick.z=0;state.stick.run=false;
            if(cam.position.distanceTo(start)<200 || info().carriage!==(sign===1?8:1) ||
               Math.abs(Math.abs(info().along)-(carLength*cars/2-.81))>.08) throw Error('Cab boundary '+JSON.stringify([info(),cam.position.distanceTo(start)]));
          }
          if(visited.size!==cars)throw Error('Missed gangway');
        },
        walkOff(){
          const r=stops[3];
          viewAt(r,1,0);walk(doorAt(0)-info().along);
          viewAt(r,0,1);walk(2.83-info().across);
          const [x,z]=sceneToSurvey(cam.position.x,cam.position.z);
          const [u,v]=r.local([x,z]);
          if (info().stage!=='platform' || Math.abs(u-centre(r)-forward(r)*doorAt(0))>.08 ||
              Math.abs(forward(r)*v+3.15)>.35) throw Error('Missed first car exit '+[u,v]);
        },
        start(i){__explore.jumpTo(stops[i].id,{instant:true});frame()},
        advance(){
          const first=cam.position.clone();
          let count=0;
          while (__explore.getState().mtr.stage==='riding' && count++<300) {
            const before=cam.position.clone();
            state.lastTs=performance.now()-250;
            frame();
            if (cam.position.distanceTo(before)>4.6 || !Number.isFinite(cam.position.y)) throw Error('Camera jump');
          }
          if (count<100 || count>=300 || first.distanceTo(cam.position)<450) throw Error('Incomplete ride '+count);
        },
        check(i,onboard){
          const r=stops[i], [x,z]=sceneToSurvey(cam.position.x,cam.position.z);
          const [u,v]=r.local([x,z]), h=cam.position.y/.55-1.62;
          if (Math.abs(r.platform-h)>.02 || u<r.start || u>r.end ||
              Math.abs(Math.abs(v)-(onboard?trackOffset:3.15))>.03) throw Error('Wrong landing '+r.id+' '+[u,v,h]);
          if (!onboard) {
            if (Math.abs(harbourFloor(x,z,h)-h)>.01) throw Error('Missing island');
            const p=cam.position.clone();
            state.stick.z=1;stepWalk(.05);state.stick.z=0;
            if (cam.position.distanceTo(p)<.15) throw Error('Stranded passenger');
          }
        }
      };
    }""")
    def act(key):
        press('#mtr-card [data-action="'+key+'"]')
        page.evaluate('railTest.crossing()' if key in ('board','exit') else 'frame()')
    def start(index):
        page.evaluate('i=>railTest.start(i)',index)
        press('[data-mode="walk"]')
        press('#walk-train')
        page.evaluate('frame()')
    for origin, direction in [(0,1),(3,-1)]:
        start(origin)
        key='east' if direction==1 else 'west'
        act(key)
        act('cancel')
        act(key)
        page.evaluate('([i,d])=>railTest.clearance(i,d)', [origin,direction])
        act('board')
        for n in range(1,4):
            dest=origin+direction*n
            page.evaluate('railTest.advance()')
            page.evaluate('i=>railTest.check(i,true)',dest)
            assert page.locator('#mtr-card').get_attribute('data-stage')=='stopped'
            if n==2:
                act('continue')
            else:
                act('exit')
                page.evaluate('i=>railTest.check(i,false)',dest)
                if n<3:
                    act(key)
                    act('board')
        press('[data-mode="orbit"]')
        assert page.locator('#mtr-card').is_hidden()
    start(2)
    act('east')
    page.evaluate('railTest.manual()')
    act('skip')
    page.evaluate('railTest.walkOff()')
    press('[data-mode="orbit"]')
    start(1)
    act('east')
    act('board')
    act('skip')
    act('exit')
    page.evaluate('railTest.check(2,false)')
    act('west')
    act('board')
    press('[data-mode="orbit"]')
    page.evaluate('frame(); delete window.railTest')
    assert page.locator('#mtr-card').is_hidden()
    print('MTR trains passed six running legs, 320 doors, eight moving carriages, boarding, alighting, continuation and map return')


def verify(browser, port, mobile):
    size = (390, 844) if mobile else (1280, 800)
    page = browser.new_page(viewport=dict(zip(("width", "height"), size)),
                            is_mobile=mobile, has_touch=mobile)
    page.set_default_timeout(360000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""window.stages = [];
        new MutationObserver(() => {
            const bar = document.querySelector('#load-progress');
            if (!bar || stages.at(-1) === bar.value) return;
            stages.push(bar.value);
            if (bar.value === 5) {
                const b = bar.getBoundingClientRect();
                window.progressVisible = document.elementFromPoint(b.x + b.width/2, b.y + b.height/2) === bar;
            }
        }).observe(document, {childList: true, subtree: true, attributes: true, attributeFilter: ['value']});""")
    # The instrumentation injects hooks into the source module before bundling.
    page.route("**/explore.js*", instrument)
    page.goto(f"http://127.0.0.1:{port}/explore-3d/?src=1", wait_until="domcontentloaded")
    page.wait_for_function("window.__ready || window.__error", timeout=1800000)
    assert page.evaluate("window.__ready"), page.evaluate("String(window.__error)")
    page.wait_for_function("window.__harbourReady || window.__error", timeout=1800000)
    assert page.evaluate("window.__harbourReady"), page.evaluate("String(window.__error)")
    page.evaluate("""() => {
      for (const name of ['tai-po-sports-complex','riverfront-basins','sha-tin-racecourse',
        'tolo-innopark','tai-wo-east-rail','ma-on-shan-sports-ground']) {
        const mesh = coastlineRoot.getObjectByName(name);
        if (!mesh?.geometry.attributes.position.count) throw Error('Missing district mesh ' + name);
      }
    }""")

    assert page.evaluate('window.progressVisible')
    assert page.evaluate('window.stages') == list(range(11))
    assert page.locator('#loading').is_hidden()

    def press(selector):
        button = page.locator(selector)
        if mobile:
            button.tap()
        else:
            button.click()

    assert page.locator('h1').inner_text() == 'CUHK Campus Map'
    assert page.evaluate("__explore.getState().waypointId === 'overview' && !__explore.getState().routeOn")
    assert page.locator('#toggle-walking, #pick-walk').count() == 0
    assert page.locator('[data-mode="walk"]').inner_text().strip() == 'Ground view'
    assert not page.evaluate('layer.group.visible')
    verify_shore_visibility(page)
    press('#full-campus')
    assert page.evaluate("__explore.getState().waypointId === 'cuhk-overview'")
    press('#directions')
    assert page.locator('#trip-dialog').is_visible()
    assert page.locator('#trip-buildings').get_attribute('aria-pressed') == 'true'
    press('#trip-close')
    before = page.evaluate('__explore.getState().camera')
    press('[data-mode="walk"]')
    assert page.locator('#walk-picker').is_visible()
    assert page.locator('#walk-preset').inner_text() == 'University Station'
    assert page.evaluate("!layer.group.visible && __explore.getState().mode === 'orbit'")
    press('#walk-preset')
    assert page.locator('[data-mode="orbit"]').inner_text().strip() == 'Back to map'
    assert page.locator('#walk-picker').is_hidden()
    assert page.locator('#walk-pad').is_visible() and page.locator('#full-campus').is_hidden()
    assert page.evaluate("__explore.getState().waypointId === 'station' && __explore.getState().mode === 'walk'")
    page.evaluate("""() => {
        const {x,y,z}=cam.position;
        const feet=y-walkEye(x,z);
        const h=12+feet/.55;
        if (!(h>5 && h<6.2 && Math.abs(feet-surfaces.walk(x,z,feet))<.04))
            throw Error('Exit B Ground view starts off the pavement at '+[x,z,h]);
    }""")
    press('[data-mode="orbit"]')
    assert page.locator('#walk-pad').is_hidden()
    assert page.evaluate("__explore.getState().waypointId === 'cuhk-overview'")
    assert page.evaluate("p => cam.position.distanceTo(cam.position.clone().fromArray(p)) < .01", before)
    print("Campus view, directions and manual walking passed")
    assert page.evaluate('!corridor.children.length && !corridor.visible')
    verify_startup_geometry(page)
    verify_tolo_harbour(page, press)
    verify_harbour_walks(page, press, mobile)
    verify_rock_clearance(page)
    verify_stop_canopies(page)
    verify_surfaces(page)
    # Exercise both cold paths. Desktop enters the guide first. On mobile
    # visit the room before ever starting playback, then return outdoors.
    if mobile:
        page.evaluate("__explore.jumpTo('room928', {instant:true}); frame()")
        assert page.evaluate("corridor.visible && !!corridor.userData.welcome")
        page.evaluate("__explore.jumpTo('overview', {instant:true}); frame()")
        assert page.evaluate("!corridor.visible")
    verify_map_controls(page, press)
    verify_navigation(page, press, mobile)
    verify_ground_view(page, press, mobile)
    verify_ground_walk(page, press, mobile)
    verify_outdoor_art(page, press)
    verify_buildings(page, press)
    verify_parking(page, press)
    verify_directions(page, press)
    press("#toggle-shuttle")
    verify_planner(page, press)
    verify_playback(page, press)
    page.evaluate(OVERVIEW, 6)
    press(".shuttle-pin.is-current")
    assert page.evaluate("layer.activeBus.paused && !tour.overview")
    press("#shuttle-overview")
    page.evaluate(OVERVIEW, 6)
    assert page.evaluate("layer.activeBus.progress === 1")
    press("#shuttle-tour")
    page.evaluate("frame()")
    press(".shuttle-pin.is-current")  # University Station is also the final stop.
    assert page.evaluate("layer.activeBus.progress === 1 && layer.activeBus.paused")
    press("#shuttle-play")
    press("#shuttle-next")
    press("#shuttle-prev")
    press("#shuttle-play")
    page.select_option("#shuttle-speed", "0.5")
    page.evaluate("for(let i=0;i<41;i++){layer.update(.05);tour.update()}")
    slow = page.evaluate("layer.activeBus.progress")
    assert slow > 0
    press("#shuttle-play")
    page.evaluate("layer.update(.05);tour.update()")
    assert page.evaluate("layer.activeBus.progress") == slow
    press("#shuttle-follow")
    assert page.evaluate("!tour.following && controls.enablePan")
    press("#shuttle-play")
    page.select_option("#shuttle-speed", "8")
    page.evaluate("layer.update(.05);tour.update()")
    press("#shuttle-follow")
    assert page.evaluate("tour.following && !controls.enablePan")
    assert abs(page.evaluate("layer.activeBus.progress") / slow - 17) < 1e-6
    page.select_option("#shuttle-service", "shuttle-3")
    press("#shuttle-summary")
    press("#shuttle-stops li:nth-child(6) button")
    page.evaluate("frame()")
    assert page.evaluate("""layer.activeBus.paused && layer.activeBus.nextStop === 6 &&
        !document.getElementById('map-stage').scrollTop && !scrollY""")
    data = json.loads((ROOT / "data/cuhk-routes.json").read_text())
    routes = [r for r in data["routes"] if r["type"] == "shuttle"]
    assert {r["id"] for r in routes} == {"shuttle-" + s for s in SERVICES}
    for route in routes:
        page.select_option("#shuttle-service", route["id"])
        vertices = page.evaluate(OVERVIEW, len(route["stops"]))
        frames = page.evaluate(TRIP, dict(id=route["id"], stops=route["stops"]))
        print(size, route["id"], vertices, "vertices,", len(route["stops"]), "visits,", frames, "moving frames")

    if mobile:
        press("#shuttle-overview")
        for width, height in [(320, 568), (844, 390), size]:
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
            page.evaluate(OVERVIEW, len(routes[-1]["stops"]))
            for route in routes:
                page.select_option("#shuttle-service", route["id"])
                page.evaluate(OVERVIEW, len(route["stops"]))
            print((width, height), "all overviews fit")
        press("#shuttle-tour")
    press('#drawer-toggle')
    assert not page.locator('#control-drawer .station-walk, #toggle-route, [data-mode="guide"]').count()
    assert page.locator('#waypoint-list [data-id="room928"]').is_visible()
    press('#drawer-close')
    # The station guide remains available to the playback API.
    page.evaluate('__explore.setCampusRoutes({guide:true})')
    assert page.evaluate('__explore.getState().routeOn')
    page.evaluate('__explore.setCampusRoutes({guide:false}); __explore.play()')
    assert page.evaluate('__explore.getState().playing && __explore.getState().guideT === 0')
    assert page.locator('#control-drawer').get_attribute('inert') is not None
    press('#guide-play')
    assert not page.evaluate('__explore.getState().playing')
    assert page.evaluate("!tour.following && !layer.activeBus && __explore.getState().mode === 'guide'")
    page.evaluate("__explore.play()")
    assert page.evaluate("__explore.getState().playing")
    page.evaluate("__explore.pause()")
    page.evaluate("""async () => {
        const {stationDrop} = await import('./landmarks/station-datum.js');
        // The authored camera pauses at B, on the covered walk, at the
        // CYT entrance and at the lift. Only the outdoor set changed datum.
        const pauses = new Map([[0,2.35],[10,2.05],[16,1.83],[30,1.66],
                                [35,1.64],[42,1.58],[48,1.56]]);
        for (let t=0; t<=90; t++) {
            __explore.applyGuideTime(t);
            const {camera,sceneKey}=__explore.getState();
            if (!camera.every(Number.isFinite)) throw Error('Invalid guide camera at '+t);
            if (!pauses.has(t)) continue;
            const [x,y,z]=camera;
            const outdoor=t<46.4;
            const expected=pauses.get(t)-(outdoor ? stationDrop(x,z) : 0);
            if (sceneKey!==(outdoor ? 'route' : 'corridor') || Math.abs(y-expected)>.01)
                throw Error('Guide camera height at '+[t,sceneKey,y,expected]);
        }
    }""")
    assert page.evaluate("__explore.getState().sceneKey === 'corridor'")
    assert page.evaluate('corridor.visible && !!corridor.userData.welcome')
    hall_count = page.evaluate('corridor.children.length')
    press('#guide-exit')
    assert page.evaluate("__explore.getState().mode === 'orbit' && !corridor.visible")
    assert page.locator('#guide-bar').is_hidden()
    print('Named walkthrough, route layer, pause and map return passed')
    press("#toggle-shuttle")
    press("#shuttle-tour")
    page.evaluate("__explore.jumpTo('room928', {instant:true}); frame()")
    assert page.evaluate("""!tour.following && __explore.getState().waypointId === 'room928'
        && __explore.getState().sceneKey === 'corridor' && !layer.activeBus""")
    assert page.evaluate('corridor.children.length') == hall_count
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=str(ROOT.parent))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                      args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for mobile in (False, True):
            verify(chromium, server.server_port, mobile)
        chromium.close()
        server.shutdown()
