"""Bake the walkthrough's static sky once for the interactive map.

Run with the same Chromium and Playwright setup as verify_shuttle_tours.py
when the sky texture, ground colour or Three.js version changes.
"""
import base64
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def bake():
    handler = functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT.parent))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                     args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.route('**/explore.js*', lambda route: route.fulfill(body='', content_type='text/javascript'))
        page.goto(f'http://127.0.0.1:{server.server_port}/explore-3d/')
        png = page.evaluate("""async () => {
            const THREE = await import('three');
            const {skyReflections} = await import('./scene/walkthrough.js');
            const renderer = new THREE.WebGLRenderer();
            const target = skyReflections(renderer);
            const {width, height} = target;
            const buffer = new Uint16Array(width * height * 4);
            renderer.readRenderTargetPixels(target, 0, 0, width, height, buffer);
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            const pixels = ctx.createImageData(width, height);
            for (let i = 0; i < buffer.length; i++) {
                pixels.data[i] = i % 4 === 3 ? 255 : THREE.DataUtils.fromHalfFloat(buffer[i]) * 255;
            }
            if (!pixels.data.some((x, i) => i % 4 !== 3 && x)) throw Error('Empty reflection atlas');
            ctx.putImageData(pixels, 0, 0);
            return canvas.toDataURL().split(',')[1];
        }""")
        browser.close()
        server.shutdown()
    raw = base64.b64decode(png)
    target = ROOT / 'scene/sky-reflections.webp'
    try:
        from io import BytesIO
        from PIL import Image
        image = Image.open(BytesIO(raw))
        image.save(target, 'WEBP', lossless=True, quality=100, method=6, exact=True)
    except Exception:
        import subprocess
        import tempfile
        with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
            tmp.write(raw)
            tmp.flush()
            subprocess.check_call(['cwebp', '-lossless', '-exact', '-quiet', tmp.name, '-o', str(target)])


if __name__ == '__main__':
    bake()
