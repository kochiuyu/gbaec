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
from verify_shuttles import Handler, ROOT, SERVICES


def instrument(route):
    # Drive the site's real animation clock deterministically between UI actions.
    script = (ROOT / "explore.js").read_text().replace("requestAnimationFrame(tick);", "")
    script = script.replace("window.__ready = true;", """
        Object.assign(window, {layer: campusRoutes, tour: shuttleTour, controls, cam: runtime.camera,
            frame: () => tick(performance.now())});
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
    press("#trip-close")
    page.select_option("#shuttle-service", "shuttle-1")
    assert page.locator("#shuttle-leg").is_hidden()
    assert page.locator(".shuttle-pin.is-destination").count() == 0
    print("Planner passed direct, transfer, period, visitor, swap, map and edge-case checks")


def verify(browser, port, mobile):
    size = (390, 844) if mobile else (1280, 800)
    page = browser.new_page(viewport=dict(zip(("width", "height"), size)),
                            is_mobile=mobile, has_touch=mobile)
    page.set_default_timeout(360000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/explore.js*", instrument)
    page.goto(f"http://127.0.0.1:{port}/explore-3d/", wait_until="domcontentloaded")
    page.wait_for_function("window.__ready || window.__error", timeout=1800000)
    assert page.evaluate("window.__ready"), page.evaluate("String(window.__error)")

    def press(selector):
        button = page.locator(selector)
        if mobile:
            button.tap()
        else:
            button.click()

    press("#toggle-shuttle")
    verify_planner(page, press)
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
    press('[data-mode="guide"]')
    assert page.evaluate("!tour.following && !layer.activeBus && __explore.getState().mode === 'guide'")
    page.evaluate("__explore.play()")
    assert page.evaluate("__explore.getState().playing")
    page.evaluate("__explore.pause()")
    for t in range(91):
        page.evaluate("t => __explore.applyGuideTime(t)", t)
        assert page.evaluate("__explore.getState().camera.every(Number.isFinite)")
    assert page.evaluate("__explore.getState().sceneKey === 'corridor'")
    press("#toggle-shuttle")
    press("#shuttle-tour")
    page.evaluate("__explore.jumpTo('room928', {instant:true}); frame()")
    assert page.evaluate("""!tour.following && __explore.getState().waypointId === 'room928'
        && __explore.getState().sceneKey === 'corridor' && !layer.activeBus""")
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
