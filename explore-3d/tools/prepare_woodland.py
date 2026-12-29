"""Build canopy infill using the z19 tile cache described in cuhk-slopes.md.

Run from explore-3d with Python, pyproj, Pillow, Shapely, NumPy and Playwright.
The second pass uses the actual road triangles, route graph and terrace heights.
"""
import base64
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
import sys
import threading

import numpy as np
from playwright.sync_api import sync_playwright

from prepare_slope_cover import aerial, pixel

ROOT = Path(__file__).resolve().parents[1]


def samples(folder):
    image, left, top = aerial(folder)
    for row in range(829, 2697, 7):
        for col in range(-420, 906, 7):
            seed = (col*73856093 ^ row*19349663) & 0xffffffff
            e, s = col + seed % 5, row + (seed//256) % 5
            # Exclude reclamation, the stadiums, station and lake precincts.
            if s < 1160 and e > 155 + (s-830)*1.23:
                continue
            if (450 < e < 555 and 2144 < s < 2343 or
                716 < e < 827 and 1719 < s < 1920 or
                621 < e < 688 and 1870 < s < 1921 or
                542 < e < 785 and 2312 < s < 2720):
                continue
            x, y = pixel(e, s)
            u, v = x-left, y-top
            patch = image[v-14:v+14, u-14:u+14].astype(np.int16)
            r, g, b = patch.transpose(2,0,1)
            # Distinguish crowns in deep shade from dark roofs, and avoid
            # even grass and painted courts. Only export a size class.
            green = (g > r+6) & (b < g+13)
            density = green.mean()
            if density < .52 or green[9:19,9:19].mean() < .63 or g.mean() > 128 or g.std() < 3.8:
                continue
            yield [e, s, int(np.searchsorted([.67, .8, .92], density))]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def instrument(route):
    module = route.request.url.split('?')[0].split('/')[-1]
    source = (ROOT / module).read_text()
    if module == 'campus-environment.js':
        source = source.replace('  const cover = addForestCanopy(', '''
  window.bankClear = (e,s,pad) => clearBank(e,s,pad) && !onRockFace(e,s)
    && !COURT_BANKS.some(c => courtDistance(e,s,c) < 6)
    && !PRACTICE_FIELDS.some(c => courtDistance(e,s,c) < pad)
    && !inScienceParkFootprint(e,s,pad);
  const cover = addForestCanopy(''')
    else:
        source = source.replace('    preview.draw();', '').replace('  requestAnimationFrame(tick);', '')
        source = source.replace('  drawFrame(performance.now());', '''
  window.selectTrees = candidates => {
    const lake = makeBuildingClearance(campusData.lake);
    const buildings = makeBuildingClearance([...campusData.buildings, ...extraClearance]);
    const planted = new Set();
    const key = (e,s) => Math.floor(e/4)*1024 + Math.floor(s/4);
    for (const mesh of campusRoot.children) {
      if (!mesh.name.startsWith('campus-forest-crown-')) continue;
      for (let i=0; i<mesh.count; i++) {
        const m = mesh.instanceMatrix.array, j=16*i;
        const [e,s] = sceneToSurvey(m[j+12],m[j+14]);
        planted.add(key(e,s));
      }
    }
    const tracks = campusRailway.centerline.filter(p=>p.z>-940);
    const kinds = ['campus-curbs','bridge','steps','path','terrace','passage','promenade','station'];
    const result = [];
    for (const [e,s,size] of candidates) {
      const [x,z] = surveyToScene(e,s);
      const ground = surfaces.terrain(x,z);
      if (ground < .5 || campusSampler.sample(e,s).water > .1 || lake(e,s,4)
          || tracks.some(p=>Math.abs(p.z-z)<9 && Math.hypot(p.x-x,p.z-z)<8)
          || kinds.some(k=>Number.isFinite(surfaces.height(x,z,Infinity,k)))
          || bays.some(([u,v])=>Math.hypot(e-u,s-v)<10)) continue;
      const k=key(e,s);
      if ([0,1,-1,1024,-1024].some(d=>planted.has(k+d))) continue;
      for (let rank=size; rank>=0; rank--) {
        const pad = 2.7 + rank*.8;
        if (buildings(e,s,pad) || !bankClear(e,s,pad)) continue;
        result.push([e,s,rank]);
        planted.add(k);
        break;
      }
    }
    return result;
  };''')
    route.fulfill(body=source, content_type='application/javascript')


def select(sites):
    handler = functools.partial(Handler, directory=str(ROOT.parent))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                     args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page(reduced_motion='reduce')
        page.route('**/data/cuhk-woodland.json*', lambda r: r.fulfill(json=[]))
        page.route('**/explore.js*', instrument)
        page.route('**/campus-environment.js*', instrument)
        page.goto(f'http://127.0.0.1:{server.server_port}/explore-3d/', wait_until='commit')
        page.wait_for_function('window.__ready || window.__error', timeout=600000)
        assert not page.evaluate('window.__error'), page.evaluate('window.__error')
        result = page.evaluate('sites => selectTrees(sites)', sites)
        browser.close()
        server.shutdown()
    return result


if __name__ == '__main__':
    banks = json.loads((ROOT / "data/cuhk-slope-cover.json").read_text())
    existing = {tuple(site) for areas in banks.values() for site in areas}
    candidates = [p for p in samples(Path(sys.argv[1])) if tuple(p[:2]) not in existing]
    print(len(candidates), 'aerial samples')
    sites = select(candidates)
    print(len(sites), 'sites after clearance checks')
    rows = []
    for i in range(0, len(sites), 96):
        data = b''.join(((e+430) << 13 | (s-800) << 2 | rank).to_bytes(3, 'big')
                        for e,s,rank in sites[i:i+96])
        rows.append(base64.b64encode(data).decode('ascii'))
    (ROOT / 'data/cuhk-woodland.json').write_text(json.dumps(rows, indent=2)+'\n')
