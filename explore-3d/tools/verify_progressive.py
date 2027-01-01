#!/usr/bin/env python3
"""Check the real WebGL handoff while distant harbour detail is stalled."""
import functools
import http.server
from pathlib import Path
import shutil
import threading

from playwright.sync_api import sync_playwright


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify(browser, port, mobile):
    width, height = (390, 844) if mobile else (1280, 800)
    page = browser.new_page(viewport={"width": width, "height": height},
                            device_scale_factor=2 if mobile else 1, has_touch=mobile,
                            is_mobile=mobile, reduced_motion="reduce")
    page.set_default_timeout(300000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    held = []
    # Source boots fetch the harbour survey JSON. Bundled boots inline that
    # JSON into the deferred tolo-harbour chunk, so stall either request.
    page.route("**/data/tolo-harbour.json*", lambda route: held.append(route))
    page.route("**/tolo-harbour*.js*", lambda route: held.append(route))
    page.goto(f"http://127.0.0.1:{port}/explore-3d/", wait_until="commit")
    page.wait_for_function("document.querySelector('#loading.is-progressive') || window.__error")
    assert not page.evaluate("window.__error") and not errors, errors
    assert page.locator("#directions").is_disabled()
    assert page.locator("#drawer-toggle").is_disabled()
    assert page.locator('[data-mode="walk"]').is_hidden()
    assert page.locator("#viewport canvas").evaluate("c => c.width === c.clientWidth")
    assert page.locator("#map-in").is_visible()
    # Pan horizontally. After switching to top-down, the camera should be
    # directly over the displaced target, even after the final DPR change.
    x, y = width // 2, height // 2
    if mobile:
        session = page.context.new_cdp_session(page)
        for kind, dx in [('Start', 0), ('Move', 48), ('End', None)]:
            session.send("Input.dispatchTouchEvent", {"type": "touch" + kind,
                         "touchPoints": [] if dx is None else [{"x": x + dx, "y": y}]})
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 48, y)
        page.mouse.up()
    for selector in ["#map-in", "#map-tilt"]:
        button = page.locator(selector)
        button.tap() if mobile else button.click()
    page.wait_for_function("document.querySelector('#map-tilt').textContent === '3D'")
    # Full campus construction must finish even while the harbour survey is stalled.
    page.wait_for_function("window.__ready || window.__error")
    assert not page.evaluate("window.__error")
    assert held and not page.evaluate("!!window.__harbourReady")
    assert page.locator("#loading").is_hidden()
    assert page.locator("#directions").is_enabled()
    assert page.locator("#drawer-toggle").is_enabled()
    assert page.locator('[data-mode="walk"]').is_visible()
    for route in held:
        route.continue_()
    page.wait_for_function("window.__harbourReady || window.__error")
    assert not page.evaluate("window.__error") and not errors, errors
    assert page.locator("#map-tilt").text_content() == "3D"
    assert page.locator("#viewport canvas").evaluate("c => c.width === c.clientWidth * devicePixelRatio")
    cx, cy, cz = page.evaluate("__explore.getState().camera")
    tx, tz = (2, 22) if mobile else (-4, 16)
    assert abs(cx - tx) + abs(cz - tz) > 1, (cx, cy, cz)
    assert 100 < cy < 130, (cx, cy, cz)
    print(width, "early pan, zoom, tilt, campus-ready harbour stall and loaded camera passed")
    page.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    handler = functools.partial(Handler, directory=str(root))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                      args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for touch in (False, True):
            verify(chromium, server.server_port, touch)
        chromium.close()
        server.shutdown()
