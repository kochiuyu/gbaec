"""Exercise the building directory in the desktop and touch tour tests."""

import json
from pathlib import Path


def verify_buildings(page, press):
    catalog = Path(__file__).resolve().parents[1] / 'data/cuhk-buildings.json'
    places = json.loads(catalog.read_text())['places']
    ids = [p['id'] for p in places if 'id' in p]
    assert len(ids) == len(set(ids)) == 158
    assert all(p.get('code') != 'H16' for p in places)
    assert len(set(tuple(p['survey']) for p in places)) == len(places)
    assert page.locator('.map-label[data-building]').count() == len(places)
    press('#toggle-labels')
    press('#drawer-toggle')
    search = page.locator('#building-search')
    results = page.locator('#building-results button')
    search.fill('not a campus name')
    assert results.count() == 0
    for term, code in [('Ma Lin', ''), ('聯合書院', 'U5'), ('CML', 'N3'),
                       ('InnoPort', 'C30'), ('Minor Staff Quarters 1', 'H18')]:
        search.fill(term)
        assert page.locator(f'#building-results [data-code="{code}"]').count() >= 1
    search.fill('H4')
    assert page.locator('#building-results [data-code="H4"]').count() == 2
    search.fill('鄭裕彤樓')
    search.press('Enter')
    page.evaluate('frame()')
    assert page.locator('.is-selected[data-building="E8"]').is_visible()
    assert page.locator('#toggle-labels').get_attribute('aria-pressed') == 'true'
    press('#drawer-toggle')
    press('#building-browse')
    assert results.count() == len(places)
    assert page.locator('#building-results').evaluate('el => el.scrollWidth <= el.clientWidth')
    press('#building-results [data-code="U6"]')
    page.evaluate('frame()')
    assert page.locator('.is-selected[data-building="U6"]').is_visible()
    press('.is-selected[data-building="U6"]')
    # Exercise each real result button. Skip rasterizing the whole campus
    # between selections, but run the real orbit camera and label layout.
    page.evaluate("""places => {
      const buttons = [...document.querySelectorAll('#building-results button')];
      const canvas = document.querySelector('#viewport canvas').getBoundingClientRect();
      const hud = document.querySelector('.explore-hud').getBoundingClientRect();
      for (const p of places) {
        const button = buttons.find(b => b.dataset.code === (p.code || '') && b.textContent.includes(p.name));
        if (!button) throw Error('Missing result ' + p.name);
        button.click();
        controls.update();
        cam.updateMatrixWorld();
        updateLabels();
        const chosen = document.querySelectorAll('.map-label.is-selected');
        const label = chosen[0], rect = label.getBoundingClientRect();
        const [x, y, z] = label.dataset.pos.split(',').map(Number);
        const point = cam.position.clone().set(x, y, z).project(cam);
        const px = canvas.left + canvas.width * (1 + point.x) / 2;
        const py = canvas.top + canvas.height * (1 - point.y) / 2;
        if (chosen.length !== 1 || !label.textContent.includes(p.name) ||
            Math.abs(x - (p.survey[0]-636)*.55) > .01 || Math.abs(z - 50 - (p.survey[1]-2529)*.55) > .01 ||
            !rect.width || rect.left < 0 || rect.right > innerWidth || rect.top < hud.bottom ||
            rect.bottom > innerHeight || Math.abs(px - (rect.left + rect.right)/2) > 1 ||
            Math.abs(py - rect.bottom - 12) > 1) {
          throw Error(JSON.stringify({place: p.name, rect, px, py, hud}));
        }
      }
      __explore.jumpTo('overview', {instant:true});
      if (document.querySelector('.map-label.is-selected')) throw Error('Selection survived navigation');
    }""", places)
    print(len(places), 'building labels and search results verified')
