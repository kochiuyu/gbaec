#!/usr/bin/env python3
"""Drive each CUHK service over the rendered asphalt in headless Chromium.

Run with Python 3, Playwright (Chromium), NumPy and Shapely 2 installed.
Only the test page is instrumented. The site needs no test dependencies.
"""
import functools
import http.server
import json
from pathlib import Path
import shutil
import threading

import numpy as np
from playwright.sync_api import sync_playwright
import shapely

ROOT = Path(__file__).resolve().parents[1]
SERVICES = "1 2 2h 2s 3 4 5 6a 6b 7 8 8b n n-via h h-via up down".split()


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def instrument(route):
    # Advance simulated time explicitly and retain the deck before batching.
    script = (ROOT / "explore.js").read_text()
    script = script.replace("requestAnimationFrame(tick);", "")
    script = script.replace("roadGeometry: campusRoads.", "roadGeometry: window.deck = campusRoads.")
    script = script.replace("window.__ready = true;", "window.layer = campusRoutes; window.__ready = true;")
    marker = "const onRoad = roadSurfaceClearance(campusRoads);"
    script = script.replace(marker, "window.roadCheck = (" + ROAD_CHECK + ")(); " + marker)
    route.fulfill(body=script, content_type="application/javascript")


def instrument_roads(route):
    script = (ROOT / "campus-roads.js").read_text()
    marker = "fitRoadMouths(sections, getGroundY);"
    assert script.count(marker) == 1
    script = script.replace(marker, marker + " window.sections = sections;")
    marker = "const samples = buildRoad(buffers, section.frames, getGroundY, section);"
    assert script.count(marker) == 1
    script = script.replace(marker, "section.start = buffers.white.vertices; " + marker
                            + " section.end = buffers.white.vertices;")
    route.fulfill(body=script, content_type="application/javascript")


ROAD_CHECK = """() => {
    const { height, terrain } = surfaces;
    const asphalt = (x,z) => height(x,z,Infinity,'campus-roads');
    let count = 0, underpass = 0, maxGap = 0, maxPaint = 0;
    // Recessed returns alongside the Library Boulevard and New Asia
    // Road turns must stay below the asphalt, even near the kerb.
    for (const [west,east,north,south] of [[-37,-10,1698,1706],[165,180,1685,1694]]) {
        for (let e=west; e<east; e+=.1) for (let s=north; s<south; s+=.1) {
            const [x,z] = surveyToScene(e,s), road = asphalt(x,z);
            if (Number.isFinite(road) && height(x,z,Infinity,'campus-sidewalks') > road + .001)
                throw Error('Paving covers Central Avenue turn at '+[e,s]);
        }
    }
    // At Area 39 the opposite edge of the two bays is an island between
    // two separate ways. Check the bed, its paved corners and the loop.
    const deck39 = asphalt(...surveyToScene(-7.2,841));
    for (const [e,s] of [[0,847],[-2,839],[8,846],[0,853]]) {
        const [x,z] = surveyToScene(e,s);
        const y = height(x,z);
        if (!Number.isFinite(y) || Number.isFinite(asphalt(x,z)) || Math.abs(y-deck39) > .3)
            throw Error('Area 39 island gap or conflict at ' + [e,s]);
    }
    const islands = new Set();
    let maxEdge = 0;
    for (const {way, samples, half, circle} of window.sections) {
        if (circle) {
            islands.add(circle);
            const [cx,cz] = surveyToScene(...circle);
            const bed = height(cx,cz,Infinity,'campus-road-islands');
            if (!samples.every(({h}) => Math.abs(bed-h.deck-.1)<.01))
                throw Error('Uneven island at ' + circle);
        }
        for (const [i, {frame: f, h}] of samples.entries()) {
            // Move an endpoint just inside the Float32 mesh boundary.
            const next = i === 0 ? samples[1] : i === samples.length-1 ? samples[i-1] : samples[i];
            const x = f.x + .001*(next.frame.x-f.x), z = f.z + .001*(next.frame.z-f.z);
            const y = asphalt(x,z);
            if (!Number.isFinite(y) || terrain(x,z) > h.deck+.001 || solidWall(f.e,f.s,.22))
                throw Error('Missing, buried or obstructed road ' + [way,i]);
            count++;
            if (way === '843154080' && y-h.deck > 3.5) {
                underpass++;
                if (Math.abs(height(x,z,h.deck+.1,'campus-roads')-h.deck) > .01) throw Error('Missing underpass');
                continue;
            }
            // Probe inside both kerbs. At a skew fork a wheel can reach
            // the other deck well before the centre of the vehicle.
            for (const side of [-.83,.83]) {
                const track = asphalt(x+f.nx*half*side,z+f.nz*half*side);
                if (way === '843154080' && track-h.deck > 3.5) continue;
                if (!Number.isFinite(track) || Math.abs(track-h.deck) > .1)
                    throw Error('Road edge step ' + [way,i,side,track,h.deck]);
                maxEdge = Math.max(maxEdge, Math.abs(track-h.deck));
            }
            maxGap = Math.max(maxGap, Math.abs(y-h.deck));
            if (Math.abs(y-h.deck) > .03 || height(x,z,h.deck+2)-y > .12)
                throw Error('Road or kerb step ' + [way,i,y,h.deck]);
        }
    }
    // A side road opens only its own kerb. Across the Lake Ad Excellentiam
    // junction the opposite sidewalk and yellow lines must remain continuous.
    const {samples, half} = window.sections.find(r => r.way === '135097861');
    const distance = f => Math.hypot(f.e - 600.9, f.s - 2241.7);
    const fork = samples.map(s => s.frame).filter(f => distance(f) < 14);
    const probe = new THREE.Raycaster();
    probe.ray.direction.set(0,-1,0);
    function hits(f, lateral, name) {
        const x = f.x + lateral*f.nx, z = f.z + lateral*f.nz;
        probe.ray.origin.set(x,100,z);
        const hit = probe.intersectObject(campusRoads.getObjectByName(name), false)[0];
        return hit && hit.point.y >= asphalt(x,z);
    }
    // The south lane at United College has transverse bars and gaps.
    const uc = window.sections.find(section => section.way === '33412236');
    for (const e of [31.5,79,85,91,96,102.5,111.5,117.5]) {
        const i = uc.frames.findIndex(f => f.e >= e);
        const a = uc.frames[i-1], b = uc.frames[i], t = (e-a.e)/(b.e-a.e);
        const f = Object.fromEntries(['x','z','nx','nz'].map(k => [k,a[k]+t*(b[k]-a[k])]));
        if (!hits(f,0,'campus-road-white') || hits(f,-.9,'campus-road-yellow') ||
            Boolean(hits(f,.9,'campus-road-yellow')) !== (e !== 96))
            throw Error('United Road stripe at '+e);
    }
    // Cast through every bar on the finished road, including the two
    // rows of studs where only the crossing limits are known.
    let crossings = 0, bars = 0;
    for (const {way, frames, half, crossings: marks} of window.sections) {
        for (const {centre, kind} of marks || []) {
            crossings++;
            const span = 2*(half-.16);
            const n = Math.max(3, Math.round(span/.55));
            for (const delta of kind === 'limits' ? [-1.02,1.02] : [-.9,0,.9]) {
                const d = centre+delta;
                const i = frames.findIndex(f => f.dist >= d);
                const a = frames[i-1], b = frames[i];
                const t = (d-a.dist)/(b.dist-a.dist);
                const f = {};
                for (const key of ['x','z','nx','nz']) f[key] = a[key]+t*(b[key]-a[key]);
                for (let j=0; j<n; j++) {
                    const name = kind === 'yellow' ? 'campus-road-yellow' : 'campus-road-white';
                    if (!hits(f, ((j+.5)/n-.5)*span, name))
                        throw Error('Hidden crossing paint ' + [way,kind,centre,j,delta]);
                    bars++;
                }
            }
        }
    }
    if (crossings !== 35) throw Error('Missing crossing ' + crossings);
    const stop = campusRoads.getObjectByName('shuttle-stop-sports');
    if (!stop || stop.children.length !== 5) throw Error('Missing Sports Centre shelter');
    for (const post of stop.children.slice(0,3)) {
        const {x, y, z} = post.position;
        const base = y-post.geometry.parameters.height/2;
        if (Number.isFinite(asphalt(x,z)) || Math.abs(height(x,z)-base) > .2)
            throw Error('Sports Centre post off pavement ' + [x,z,height(x,z),base]);
    }
    const shelters = {
        'station-road':10, united:3, 'new-asia':3, administration:6, 'staff-residence':2, shaw:3,
    };
    for (const [id,bays] of Object.entries(shelters)) {
        const group = campusRoads.getObjectByName('shuttle-stop-' + id);
        const posts = group?.children.filter(m => m.name === 'post');
        const panels = group?.children.filter(m => m.name === 'roof');
        if (posts?.length !== bays+1 || panels.length !== bays)
            throw Error('Incomplete boarding shelter ' + id);
        for (const post of posts) {
            const {x,y,z} = post.position;
            const base = y - post.geometry.parameters.height/2;
            const walk = height(x,z,Infinity,'campus-sidewalks');
            if (Number.isFinite(asphalt(x,z)) || !(walk >= base-.025 && walk <= base+.2))
                throw Error('Post off pavement ' + [id,x,z,walk,base]);
        }
        for (const roof of panels) {
            const {x,y,z} = roof.position;
            // UC uses a survey-scale eye. Check the actual soffit, including
            // the beam, at the measured roof datum on all three bays.
            if (id === 'united' && (Math.abs(y/.55+12-141.5) > .02 || y-.23-height(x,z) < 2*.55))
                throw Error('United roof datum or soffit clearance');
            if (Number.isFinite(asphalt(x,z)) || !(y - height(x,z) > (id === 'united' ? 2.4*.55 : 1.72)))
                throw Error('Roof clearance ' + [id,x,z,y,height(x,z)]);
        }
    }
    // A parking row replaces the kerb on its own side of the road.
    // Sample the finished meshes, including both arms of the Fulton lot.
    let aprons = 0, humanities = 0;
    const privateDrives = new Set(['157658087','1361374672','1185438245','1185438246']);
    for (const road of window.sections) {
        for (const side of [-1, 1]) {
            const parked = f => f?.parking & (side === -1 ? 1 : 2);
            for (const [i, {frame: f, h}] of road.samples.entries()) {
                if (!parked(f)) continue;
                const at = t => [f.x + side*t*f.nx, f.z + side*t*f.nz];
                const y = asphalt(...at(road.half + .3));
                if (!Number.isFinite(y) || Math.abs(y - h.deck) > .1)
                    throw Error('Parking disconnected from road ' + [road.way, i]);
                if (parked(road.samples[i-1]?.frame)) continue;
                if (privateDrives.has(road.way))
                    throw Error('Driveway marked as a roadside row ' + road.way);
                aprons++;
                if (road.way === '157735086' && side === 1 && f.e > 358 && f.e < 390) humanities++;
                // Check midway along the opening, beyond the footway returns.
                let last = i;
                while (parked(road.samples[last+1]?.frame)) last++;
                const mid = road.samples[Math.floor((i+last)/2)].frame;
                if (hits(mid, side*(road.half-.22), 'campus-road-yellow') ||
                    hits(mid, side*(road.half+.72), 'campus-sidewalks'))
                    throw Error('Paint or pavement across parking ' + [road.way, i]);
            }
        }
    }
    // The separate Humanities recess joined the previous 60 openings.
    if (aprons !== 61 || humanities !== 1) throw Error('Incorrect parking strips ' + [aprons,humanities]);
    // The private parking is off the lane, under a 25 m solar array.
    // Probe each modelled stall from the aisle, including the end bays.
    const bungalow = campusRoads.getObjectByName('red-bridge-walls');
    for (let i=0; i<10; i++) {
        const u=2.5*i+1.25;
        for (const v of [1,3,4.5,6.5,8]) {
            const [x,z]=surveyToScene(404+.914*u+.406*v,2715.24-.406*u+.914*v);
            const floor=height(x,z,Infinity,'terrace');
            if (!Number.isFinite(floor) || height(x,z)>floor+.01 || solidWall(...sceneToSurvey(x,z),.22))
                throw Error('Obstructed Hung Kiu bay ' + [i,v]);
            if (v>4.9) continue;
            probe.ray.origin.set(x,floor+3,z);
            const clearance=probe.intersectObject(bungalow,false)[0]?.point.y-floor;
            if (!(clearance>2.25*.55 && clearance<2.6*.55))
                throw Error('Missing or misplaced solar canopy ' + [i,v,clearance]);
        }
    }
    // At Humanities the footway returns to the kerb beyond each end
    // of the opening and runs behind both the marked bays and loading area.
    for (const [e,s] of [[358.62,1488.7],[365,1491],[380,1491],[386.4,1485]]) {
        const [x,z] = surveyToScene(e,s);
        const walk = height(x,z,Infinity,'campus-sidewalks');
        if (!Number.isFinite(walk) || Number.isFinite(asphalt(x,z)) || terrain(x,z) > walk)
            throw Error('Humanities footway gap or conflict at ' + [e,s]);
    }
    // One independent roof quad per stall. Test the aisle-facing edge,
    // middle and rear against the finished paving and collision mask.
    const roof = campusRoads.getObjectByName('parking-shelters').geometry.attributes.position;
    const covered = roof.count / 4;
    if (covered !== 91) throw Error('Missing covered bays ' + covered);
    for (let i = 0; i < roof.count; i += 4) {
        const front = new THREE.Vector3().fromBufferAttribute(roof, i)
            .lerp(new THREE.Vector3().fromBufferAttribute(roof, i+1), .5);
        const rear = new THREE.Vector3().fromBufferAttribute(roof, i+2)
            .lerp(new THREE.Vector3().fromBufferAttribute(roof, i+3), .5);
        for (let t = .05; t < 1; t += .1) {
            const {x,y,z} = front.clone().lerp(rear, t);
            const floor = asphalt(x,z);
            if (!Number.isFinite(floor) || y-floor < 2.05 || height(x,z) > floor+.08
                || solidWall(...sceneToSurvey(x,z), .22))
                throw Error('Obstructed covered bay ' + [i/4,t,x,z,y,floor]);
        }
    }
    for (const {r} of campusRoads.userData.parkingColumns) {
        const [e,s] = r[0].map((n,i) => (n+r[2][i])/2);
        if (!solidWall(e,s,.01)) throw Error('Missing carport post ' + [e,s]);
    }
    let dashes = 0;
    for (const f of fork) {
        if (![.22, .34].every(d => hits(f, d-half, 'campus-road-yellow'))
            || !hits(f, -half-.72, 'campus-sidewalks'))
            throw Error('Broken lakeside edge at ' + [f.e,f.s]);
        const phase = f.dist % (6*.55);
        if (phase > .1 && phase < 3*.55-.1) {
            if (!hits(f, 0, 'campus-road-white')) throw Error('Missing dash at ' + [f.e,f.s]);
            dashes++;
        }
    }
    if (dashes < 3) throw Error('Insufficient Station Road samples');
    const mouth = fork.sort((a,b) => distance(a)-distance(b))[0];
    if (hits(mouth, half+.72, 'campus-sidewalks') || hits(mouth, half-.22, 'campus-road-yellow'))
        throw Error('Pavement or paint blocks the Station Road turn');
    // The Station Road car park has a paved centre row and two open
    // aisles. The old loop left grass between the lanes and folded kerbs
    // across both ends. Check real mesh heights, including the turnout.
    function parking(u, v) {
        const [x,z] = surveyToScene(659.7+(u+v)*Math.SQRT1_2, 2177.5+(v-u)*Math.SQRT1_2);
        const road = asphalt(x,z);
        if (!Number.isFinite(road) || terrain(x,z) >= road || height(x,z) > road+.08)
            throw Error('Obstructed Station Road parking surface ' + [u,v]);
        return {x,z};
    }
    for (let u=-12; u<=38; u+=.5) {
        for (let v=-3; v<12; v+=.5) parking(u,v);
    }
    for (let u=39.5; u<52; u+=.5) parking(u,4);
    const painted = (u,v,name) => hits({...parking(u,v), nx:0, nz:0}, 0, name);
    for (const u of [1.5, 9, 19, 29]) {
        if (!painted(u,5,'campus-road-white') || painted(u,0,'campus-road-white')
            || painted(u,10,'campus-road-white')) throw Error('Parking divider or aisle ' + u);
    }
    for (const u of [-6, -18.5]) {
        if (!painted(u, u === -6 ? 2 : 2.25, 'campus-road-yellow'))
            throw Error('Missing keep-clear box at ' + u);
    }
    // At the Moore Library T the north branch must leave the lakeside
    // edge intact. The former circular exclusion cut both stripes.
    const pond = window.sections.find(s => s.way === '33278102');
    const turn = pond.frames.find(f => Math.hypot(f.e-488.3, f.s-2072.2) < .1);
    if (![.22,.34].every(d => hits(turn, pond.half-d, 'campus-road-yellow'))
        || hits(turn, .22-pond.half, 'campus-road-yellow')) throw Error('Moore junction paint');

    // The six estate lanes used to break into 22 pieces. Check both
    // endpoints as well as each inner bend so a clipped end cannot pass.
    const estates = [
        ['599638043', -346.3,2240.1, -414.4,2167.1],
        ['655057312', -353.8,2284.1, -100.1,2386.4],
        ['688206553', -421.6,2538.7, -324.2,2638.3],
        ['723796952', -354.3,862.3, -339.6,899.2],
        ['751038766', -110.8,2564.6, -300.9,2538.4],
        ['751038769', -378.6,2458.6, -201,2550.7],
    ];
    for (const [way, e, s, u, v] of estates) {
        const roads = window.sections.filter(r => r.way === way);
        if (roads.length !== 1) throw Error('Fragmented drive ' + way);
        const {frames, half} = roads[0], first = frames[0], last = frames.at(-1);
        if (Math.hypot(first.e-e, first.s-s, last.e-u, last.s-v) > .1)
            throw Error('Clipped drive ' + way);
        for (let i=1; i<frames.length; i++) {
            const a = frames[i-1], b = frames[i];
            for (const side of [-half, half]) {
                const dx = b.x-a.x + side*(b.nx-a.nx), dz = b.z-a.z + side*(b.nz-a.nz);
                if (dx*a.nz-dz*a.nx <= 0 || dx*b.nz-dz*b.nx <= 0)
                    throw Error('Folded edge at ' + [way,i]);
            }
        }
    }

    // Check the actual street edges, including the change from two-way
    // to separate one-way arms. Side signs follow each way's direction.
    for (const [way, end, side, next, nextEnd, nextSide] of [
        ['33412273',0,1, '135097862',0,-1],
        ['33412273',0,-1, '561528297',-1,-1],
        ['516258172',0,-1, '33412230',-1,-1],
        ['1379114317',-1,1, '33278102',0,1],
    ]) {
        const edges = [[way,end,side],[next,nextEnd,nextSide]].map(([id,index,sign]) => {
            const {frames, half} = window.sections.find(r => r.way === id);
            const f = frames.at(index);
            const inner = frames.at(index === 0 ? 2 : -3);
            const normal = Math.hypot(inner.nx, inner.nz);
            if (!hits(inner, sign*(half-.22/normal), 'campus-road-yellow'))
                throw Error('Broken edge stripe ' + id);
            return [f.x+sign*half*f.nx, f.z+sign*half*f.nz];
        });
        if (Math.hypot(edges[0][0]-edges[1][0], edges[0][1]-edges[1][1]) > .001)
            throw Error('Unequal road widths at ' + [way,next]);
    }

    const {position: white, uv} = campusRoads.getObjectByName('campus-road-white').geometry.attributes;
    // Each paint quad records its along-road start and end in the UVs.
    // Reassemble every marked circle and check each dash and gap across
    // arc boundaries, including the final join back to the first arc.
    const loops = new Map();
    for (const road of window.sections) {
        if (!road.circle) {
            if (road.markings && !road.flyover && !road.medical && road.frames.at(-1).dist
                - road.frames[0].dist > 6 && road.start === road.end)
                throw Error('Entire marked section lost paint: ' + road.way);
            continue;
        }
        if (!loops.has(road.circle)) loops.set(road.circle, []);
        loops.get(road.circle).push(road);
    }
    let markedLoops = 0;
    for (const arcs of loops.values()) {
        if (arcs.every(r => r.start === r.end)) continue;
        markedLoops++;
        const spans = [];
        let length = 0, arc = arcs[0];
        for (let i = 0; i < arcs.length; i++) {
            const origin = length - arc.frames[0].dist;
            for (let j = arc.start; j < arc.end; j += 4) {
                const a = origin + uv.getY(j), b = origin + uv.getY(j+2);
                if (spans.length && Math.abs(spans.at(-1)[1]-a) < .0001) spans.at(-1)[1] = b;
                else spans.push([a,b]);
            }
            const f = arc.frames.at(-1);
            length = origin + f.dist;
            arc = arcs.find(r => Math.hypot(r.frames[0].e-f.e, r.frames[0].s-f.s) < .01);
        }
        const dash = length / (2*spans.length);
        if (arc !== arcs[0] || Math.abs(dash-1.65) > .17 || spans.some(([a,b], i) =>
            Math.abs(a-2*i*dash) > .001 || Math.abs(b-a-dash) > .001))
            throw Error('Irregular roundabout divider ' + arcs[0].circle);
    }

    for (let i=0; i<white.count; i++) {
        const x = white.getX(i), z = white.getZ(i);
        let y = asphalt(x,z);
        // Paint and asphalt are separately rounded at open ends and triangle seams.
        if (white.getY(i)-y > .03) {
            y = Math.max(y, asphalt(x+.001,z), asphalt(x-.001,z), asphalt(x,z+.001), asphalt(x,z-.001));
        }
        if (!Number.isFinite(y) || white.getY(i)-y > .03)
            throw Error('Floating white marking ' + [i,x,z,white.getY(i)-y]);
        maxPaint = Math.max(maxPaint,white.getY(i)-y);
    }
    return {count, crossings, bars, aprons, covered, underpass, markedLoops, islands: islands.size, maxEdge, maxGap, maxPaint, paintVertices: white.count};
}"""


TRIP = """id => {
    const select = document.querySelector('#shuttle-service');
    select.value = id;
    select.dispatchEvent(new Event('change'));
    const [bus] = layer.fleet;
    const { curve, mesh } = bus;
    if (mesh.userData.routeId !== id || !mesh.parent.visible) throw Error(id);
    const visits = [curve.visits[0].id], samples = [];
    const wheel = mesh.position.clone(), previous = mesh.position.clone();
    let retired = false;
    for (let i = 0; i < 90000; i++) {
        const next = bus.nextStop, progress = bus.progress;
        layer.update(0.025);
        if (!mesh.visible) { retired = true; break; }
        if (progress === 1 && bus.progress === 0) break;
        if (mesh.position.distanceTo(previous) > 0.15) throw Error('Jump on ' + id);
        if (bus.nextStop > next) visits.push(curve.visits[next].id);
        if (i && progress === bus.progress) continue;
        previous.copy(mesh.position);
        const p = curve.getPointAt(bus.progress);
        samples.push(p.x, p.z, mesh.position.x, mesh.position.z);
        mesh.updateMatrix();
        for (const axle of mesh.userData.wheels) {
            wheel.copy(axle.position).applyMatrix4(mesh.matrix);
            samples.push(wheel.x, wheel.z);
        }
    }
    if (retired === curve.closed || (!retired && bus.progress !== 0)) throw Error('Terminus ' + id);
    const stops = curve.visits.map(({point, progress}) => {
        const dx = curve.getPointAt(progress + 0.0001).x - curve.getPointAt(progress - 0.0001).x;
        return [point.x, point.z, progress, Math.sign(dx)];
    });
    return [visits, samples.join(','), stops];
}"""


def verify(browser, port):
    page = browser.new_page()
    page.route("**/explore.js*", instrument)
    page.route("**/campus-roads.js*", instrument_roads)
    page.goto(f"http://127.0.0.1:{port}/", wait_until="domcontentloaded")
    page.wait_for_function("window.__ready || window.__error", timeout=240000)
    assert page.evaluate("window.__ready"), page.evaluate("String(window.__error)")
    stats = page.evaluate("window.roadCheck")
    print("Road deck and markings", stats)
    assert stats["islands"] >= 19 and stats["markedLoops"] >= 10
    assert stats["count"] > 39000 and stats["underpass"] > 0 and stats["paintVertices"] > 0
    page.locator("#toggle-shuttle").click()
    assert page.locator("#shuttle-panel").is_visible()
    vertices, indices = page.evaluate("[deck.attributes.position.array.join(','), deck.index.array.join(',')]")
    xz = np.fromstring(vertices, sep=",").reshape(-1, 3)[:, [0, 2]]
    triangles = np.fromstring(indices, sep=",", dtype=int).reshape(-1, 3)
    tree = shapely.STRtree(shapely.polygons(xz[triangles]))
    data = json.loads((ROOT / "data/cuhk-routes.json").read_text())
    routes = {r["id"]: r["stops"] for r in data["routes"] if r["type"] == "shuttle"}
    assert set(routes) == {"shuttle-" + s for s in SERVICES}
    assert page.locator("#shuttle-service option").count() == len(routes)
    stops = {s["id"]: s for s in data["stops"] if s["kind"] == "shuttle"}
    assert set(stops) == {sid for ids in routes.values() for sid in ids}
    # CUHK marks distinct regular bays on the building side of the loop.
    # Keep the bus, the stop marker and the building planner in agreement.
    walks = json.loads((ROOT / "data/cuhk-walks.json").read_text())
    for sid in ("bus-area", "bus-area-down"):
        assert walks["nodes"][walks["access"][sid]] == stops[sid]["survey"]
    assert stops["bus-area"]["survey"][1] + 8 < stops["bus-area-down"]["survey"][1]
    for sid, stop in stops.items():
        assert set(stop["routes"]) == {k for k, ids in routes.items() if sid in ids}
    assert routes["shuttle-up"][0] == routes["shuttle-down"][-1] == "bus-paid-station"
    # On both paid trips, enter New Asia via the west side, turn at
    # the north end, then approach the stop southbound. United Road's
    # split junction also has separate one-way approaches.
    for route in data["routes"]:
        if route["id"] not in ("shuttle-up", "shuttle-down"):
            continue
        for way, x, z, end_x, end_z in route["legs"]:
            if way == "135905416":
                assert end_z < z, "New Asia entrance"
            elif way == "157735086":
                assert end_z > z, "New Asia boarding lane"
            elif way in ("1560458325", "1560458327"):
                assert end_z > z, "United Road approach"
    for service, expected in routes.items():
        visits, raw, marks = page.evaluate(TRIP, service)
        assert visits == expected, (service, visits)
        # Check the actual visit, including forced first and last stops.
        # The same street may be traversed again on the return journey.
        assert np.all(np.diff(np.array(marks)[:, 2]) > 0), service
        for sid, (x, z, _, sign) in zip(expected, marks, strict=True):
            stop = stops[sid]
            point = np.array([x, z - 50]) / 0.55 + [636, 2529]
            assert np.linalg.norm(point - stop["survey"]) < 1, (service, sid, point)
            if "heading" in stop:
                assert sign == {"west": -1, "east": 1}[stop["heading"]], (service, sid)
        xy = np.fromstring(raw, sep=",").reshape(-1, 2)
        hits, _ = tree.query(shapely.points(xy), predicate="intersects")
        misses = np.flatnonzero(np.bincount(hits, minlength=len(xy)) == 0)
        print(service, len(visits), "visits,", len(xy) // 6, "positions,", len(misses), "misses")
        assert not len(misses), (service, misses[:5] % 6, xy[misses[:5]])
    page.locator("#toggle-shuttle").click()
    assert not page.locator("#shuttle-panel").is_visible()
    assert page.evaluate("__explore.getShuttleFleet().length === 0")


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                      args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        verify(chromium, server.server_port)
        chromium.close()
        server.shutdown()
