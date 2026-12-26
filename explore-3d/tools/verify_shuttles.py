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
    route.fulfill(body=script, content_type="application/javascript")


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
    page.goto(f"http://127.0.0.1:{port}/", wait_until="domcontentloaded")
    page.wait_for_function("window.__ready || window.__error", timeout=240000)
    assert page.evaluate("window.__ready"), page.evaluate("String(window.__error)")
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
