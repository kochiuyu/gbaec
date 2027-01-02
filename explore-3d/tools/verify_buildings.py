"""Exercise the building directory in the desktop and touch tour tests."""

import json
from pathlib import Path


def verify_buildings(page, press):
    catalog = Path(__file__).resolve().parents[1] / 'data/cuhk-buildings.json'
    places = json.loads(catalog.read_text())['places']
    ids = [p['id'] for p in places if 'id' in p]
    assert len(ids) == len(set(ids)) == 159
    assert [p['id'] for p in places if p.get('code') == 'H16'] == [22]
    assert len(set(tuple(p['survey']) for p in places)) == len(places)
    assert page.locator('.map-label[data-building]').count() == len(places)
    press('#toggle-labels')
    press('#drawer-toggle')
    search = page.locator('#building-search')
    results = page.locator('#building-results button')
    search.fill('not a campus name')
    assert results.count() == 0
    for term, code in [('Ma Lin', ''), ('聯合書院', 'U5'), ('CML', 'N3'),
                       ('I-House 6', 'R3'), ('International House 6', 'R3'),
                       ('InnoPort', 'C30'), ('Minor Staff Quarters 1', 'H18')]:
        search.fill(term)
        assert page.locator(f'#building-results [data-code="{code}"]').count() >= 1
    for name in ['University Gymnasium', 'Fitness Room Annex', '中大健身室']:
        search.fill(name)
        assert 'University Fitness Room' in results.first.text_content()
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
        const button = buttons.find(b => b.dataset.code === (p.code || '') && b.querySelector('b').textContent === p.name);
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
        if (chosen.length !== 1 || label.textContent !== p.name ||
            Math.abs(x - (p.survey[0]-636)*.55) > .01 || Math.abs(z - 50 - (p.survey[1]-2529)*.55) > .01 ||
            !rect.width || rect.left < 0 || rect.right > innerWidth || rect.top < hud.bottom ||
            rect.bottom > innerHeight || Math.abs(px - (rect.left + rect.right)/2) > 1 ||
            Math.abs(py - rect.bottom - 12) > 1) {
          throw Error(JSON.stringify({place: p.name, rect, px, py, hud}));
        }
      }
      const park = document.querySelectorAll('.map-label[data-park="1"]');
      if (new Set([...park].map(b => b.textContent)).size !== 28) throw Error('Science Park labels');
      for (const b of park) {
        b.click();
        clampOrbitTarget();
        controls.update();
        cam.updateMatrixWorld();
        updateLabels();
        const [x,,z] = b.dataset.pos.split(',').map(Number);
        if (!b.classList.contains('is-selected') || b.hidden || !b.offsetWidth ||
            Math.hypot(x-controls.target.x, z-controls.target.z) > .01)
          throw Error('Science Park focus ' + b.textContent);
      }
      const estates = [...document.querySelectorAll('.map-label[data-estate]')];
      const shortcuts = [...document.querySelectorAll('.estate-list button')];
      const names = new Set(estates.map(b => b.textContent));
      if (names.size !== 20 || shortcuts.length !== names.size || shortcuts.some(b => !names.has(b.textContent)))
        throw Error('Ma On Shan estate names');
      for (const shortcut of shortcuts) {
        shortcut.click();
        clampOrbitTarget();
        controls.update();
        cam.updateMatrixWorld();
        updateLabels();
        const b = estates.find(label => label.textContent === shortcut.textContent);
        const [x,,z] = b.dataset.pos.split(',').map(Number);
        if (!b.classList.contains('is-selected') || b.hidden || !b.offsetWidth ||
            Math.hypot(x-controls.target.x, z-controls.target.z) > .01)
          throw Error('Ma On Shan focus ' + shortcut.textContent);
      }
      __explore.jumpTo('overview', {instant:true});
      if (document.querySelector('.map-label.is-selected')) throw Error('Selection survived navigation');
    }""", places)
    print(len(places), 'building labels and search results verified')
    verify_languages(page, press, places, catalog.parent)


def verify_languages(page, press, places, data):
    """Search in any script, then change language without losing the place."""
    press('#drawer-toggle')
    search = page.locator('#building-search')
    for query, expected in [('H16', 'University Health Centre'),
                            ('大學保健醫療中心', 'University Health Centre'),
                            ('大学保健医疗中心', 'University Health Centre'),
                            ('UMSO', 'University Health Centre'),
                            ('YIA', 'Yasumoto International Academic Park'),
                            ('H30', 'Mong Man Wai Building'),
                            ('MMW', 'Mong Man Wai Building'),
                            ('蒙民偉樓', 'Mong Man Wai Building'),
                            ('蒙民伟楼', 'Mong Man Wai Building'),
                            ('合一亭', 'Pavilion of Harmony'),
                            ('Staff Quarters E', 'Project E (former Staff Quarters E)'),
                            ('Science Centre Lecture Theatres', 'R.C. Lee Lecture Hall'),
                            ('銘澤樓', 'R.C. Lee Lecture Hall'),
                            ('铭泽楼', 'R.C. Lee Lecture Hall'),
                            ('危险品贮存库', 'Dangerous Goods Stores'),
                            ('科学馆一号演讲厅', 'R.C. Lee Lecture Hall'),
                            ('科學館 L2 演講廳', 'R.C. Lee Lecture Hall'),
                            ('潘孙丝娜', 'Sheila Poon Life Sciences Research Building'),
                            ('综合科研实验大楼（第2座）', 'Sheila Poon Life Sciences Research Building'),
                            ('Centralised General Research', 'Sheila Poon Life Sciences Research Building'),
                            ('狮子亭', 'Lions Pavilion'),
                            ('逸华楼', 'Mona Shaw Hall'),
                            ('國際生堂四座', 'International House 4'),
                            ('国际生舍堂五座', 'International House 5'),
                            ('CYT', 'Cheng Yu Tung Building'),
                            ('郑裕彤楼', 'Cheng Yu Tung Building')]:
        search.fill(query)
        assert page.locator('#building-results button b').first.text_content() == expected
    search.press('Enter')
    page.evaluate('frame()')
    pairs = json.loads((data / 'map-zh.json').read_text())['simplified']
    simplified = str.maketrans(dict(pairs))
    for language, title in [('zh-Hant', '鄭裕彤樓'), ('zh-Hans', '郑裕彤楼'),
                            ('en', 'Cheng Yu Tung Building')]:
        page.select_option('#map-language', language)
        page.evaluate('frame()')
        assert page.locator('html').get_attribute('lang') == language
        assert page.evaluate("localStorage.getItem('cuhk-map-language')") == language
        assert page.locator('.map-label[data-id="tech-8w"]').text_content() == (
            'Building 8W' if language == 'en' else '8W座')
        labels = page.locator('.map-label[data-building]').evaluate_all(
            "items => Object.fromEntries(items.map(el => [el.dataset.placeId, el.textContent]))")
        choices = page.locator('#trip-building-from option').evaluate_all(
            "items => Object.fromEntries(items.map(el => [el.value, el.textContent]))")
        for place in places:
            key = 'place-' + str(place.get('id', place.get('routeKey', place['name'])))
            expected = place['name'] if language == 'en' else place['zh']
            if language == 'zh-Hans':
                expected = expected.translate(simplified)
            assert labels[key] == choices[key] == expected, (language, key, expected)
        assert page.locator('.is-selected[data-building="E8"]').text_content() == title
        assert page.locator('#place-title').text_content() == title
        assert 'CYT' in page.locator('#place-subtitle').text_content()
        assert 'E8' in page.locator('#place-area').text_content()
        assert page.locator('#place-resources a[href^="https://"]').count() > 0
    page.evaluate("__explore.jumpTo('overview', {instant:true}); frame()")
    print('Building names, search, details and directions verified in all three languages')
    verify_photos(page, press)


def verify_photos(page, press):
    # Keep this browser test offline. Exercise a successful decode, switching
    # to a room, changing language, and failure of the next remote photo.
    from base64 import b64decode

    gif = b64decode('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==')
    requests = []
    verified_sites = False

    def photo(route):
        requests.append(route.request.url)
        if route.request.resource_type == 'document':
            route.fulfill(content_type='text/html', body='<p>Photo sphere</p>')
        elif len(requests) > 2 and not verified_sites:
            route.fulfill(status=404, body='')
        else:
            route.fulfill(content_type='image/gif', body=gif)

    pattern = 'https://**/*'
    page.route(pattern, photo)
    try:
        press('#drawer-toggle')
        page.fill('#building-search', 'YIA')
        page.press('#building-search', 'Enter')
        page.evaluate('frame()')
        assert page.locator('#place-room option').count() == 37
        page.wait_for_selector('#photo-open img')
        assert requests[0].endswith('buildings/153.jpg')
        page.select_option('#place-room', '1')
        page.wait_for_selector('#photo-open img')
        assert requests[1].startswith('https://www.avsu.cuhk.edu.hk/')
        page.select_option('#map-language', 'zh-Hans')
        assert 'YIA LT1' in page.locator('#photo-caption').inner_text()
        assert '/chinese/' in page.locator('#place-resources a').first.get_attribute('href')
        press('#photo-open')
        assert page.locator('#photo-dialog').is_visible()
        assert page.locator('#photo-title').text_content() == '康本国际学术园'
        page.keyboard.press('Escape')
        assert page.locator('#photo-dialog').is_hidden()
        assert page.locator('#place-card').is_visible()
        page.select_option('#map-language', 'en')
        assert page.locator('#place-room').input_value() == '1'
        assert page.locator('#place-nearby button').count() == 3
        page.locator('#place-nearby button').first.click()
        assert page.locator('#place-title').inner_text() != 'Yasumoto International Academic Park'
        page.wait_for_function("document.querySelector('.photo-wait').textContent === 'Photo unavailable'")
        assert page.locator('#photo-open').is_disabled()
        assert page.locator('#place-to').is_enabled()
        assert page.locator('#place-card').evaluate('el => el.scrollWidth <= el.clientWidth')
        verified_sites = True
        press('#drawer-toggle')
        page.fill('#building-search', 'Lo Kwee-Seong Integrated')
        page.press('#building-search', 'Enter')
        page.evaluate('frame()')
        page.wait_for_selector('#photo-open img')
        assert 'Area 39' in page.locator('#photo-caption').inner_text()
        assert 'Photo-of-Lo-Kwee-Seong' in page.locator('#photo-open img').get_attribute('src')
        press('#photo-open')
        assert 'campus-area-39' in page.locator('#photo-source').get_attribute('href')
        press('#photo-close')

        press('#drawer-toggle')
        page.fill('#building-search', '高锟楼')
        page.press('#building-search', 'Enter')
        page.evaluate('frame()')
        page.wait_for_selector('#photo-open img')
        assert 'North wing on the left' in page.locator('#photo-caption').inner_text()
        page.select_option('#place-room', '1')
        page.wait_for_selector('#photo-open canvas')
        assert 'G43' in page.locator('#place-detail').inner_text()
        assert 'campus-map.pdf' in page.locator('#place-resources a').first.get_attribute('href')
        press('#photo-open')
        assert page.locator('#photo-frame canvas').is_visible()
        page.keyboard.press('Escape')
        page.select_option('#map-language', 'zh-Hans')
        assert '地政总署' in page.locator('#photo-credit').inner_text()
        assert '理学院' in page.locator('#place-detail').inner_text()
        assert page.locator('#place-resources a[href*="/zh-hans/faculty/"]').count() == 1
        page.select_option('#place-room', '2')
        page.wait_for_selector('#photo-open img')
        assert page.locator('#photo-open canvas').count() == 0
        press('#drawer-toggle')
        page.fill('#building-search', 'Chan Chun Ha Hostel')
        page.press('#building-search', 'Enter')
        page.evaluate('frame()')
        assert page.locator('#photo-panorama').is_visible()
        assert not any('google.com/maps/embed' in url for url in requests)
        press('#photo-panorama')
        page.frame_locator('#photo-frame iframe').get_by_text('Photo sphere').wait_for()
        assert '和声书院' in page.locator('#photo-description').inner_text()
        assert page.locator('#photo-license').is_hidden()
        press('#photo-close')
        page.wait_for_selector('#photo-frame iframe', state='detached')
        page.select_option('#place-room', '1')
        page.wait_for_selector('#photo-open img')
        press('#photo-open')
        assert '2014' in page.locator('#photo-description').inner_text()
        assert page.locator('#photo-license').is_visible()
        press('#photo-close')
        press('#drawer-toggle')
        page.fill('#building-search', '物業管理處總部')
        page.press('#building-search', 'Enter')
        page.evaluate('frame()')
        assert page.locator('#photo-panorama').is_visible()
        press('#photo-panorama')
        page.frame_locator('#photo-frame iframe').get_by_text('Photo sphere').wait_for()
        assert '物业管理处入口' in page.locator('#photo-description').inner_text()
        assert 'Google 街景' in page.locator('#photo-source').inner_text()
        press('#photo-close')
        page.wait_for_selector('#photo-frame iframe', state='detached')
        press('#drawer-toggle')
        page.fill('#building-search', '科学馆 L2 演讲厅')
        page.press('#building-search', 'Enter')
        page.evaluate('frame()')
        assert page.locator('#photo-panorama').is_hidden()
        assert page.locator('#place-room').input_value() == '1'
        assert page.locator('#photo-caption').inner_text() == '科学馆 L2 演讲厅（1楼）'
        press('#drawer-toggle')
        page.fill('#building-search', '香港中文大学科学馆5号演讲厅')
        page.press('#building-search', 'Enter')
        page.evaluate('frame()')
        assert page.locator('#place-room option').count() == 5
        assert page.locator('#place-room').input_value() == '4'
        assert page.locator('#place-title').inner_text() == '铭泽楼'
        directory = page.locator('#place-resources a[href$="/cdo/bldgdir.htm"]')
        assert '/uniTS/' in directory.get_attribute('href')
        page.select_option('#map-language', 'zh-Hant')
        assert page.locator('#place-title').inner_text() == '銘澤樓'
        assert directory.get_attribute('href') == 'https://www.cuhk.edu.hk/cdo/bldgdir.htm'
        page.wait_for_selector('#photo-open img')
        page.select_option('#map-language', 'en')
        assert page.locator('#photo-caption').inner_text() == 'SC L5 (2/F)'
        assert page.locator('#place-title').inner_text() == 'R.C. Lee Lecture Hall'
        page.evaluate("__explore.jumpTo('overview', {instant:true}); frame()")
    finally:
        page.unroute(pattern, photo)
    # A hidden card must not retain a live binding to a cleared selection.
    page.select_option('#map-language', 'zh-Hant')
    page.select_option('#map-language', 'en')
    assert page.locator('h1').inner_text() == 'CUHK Campus Map'
    print('Photo viewer, room selection, nearby navigation and image failure verified')


def verify_parking(page, press):
    press('#drawer-toggle')
    press('#browse-parking')
    results = page.locator('#building-results [data-parking]')
    assert results.count() == 88
    search = page.locator('#building-search')
    search.fill('public')
    assert results.count() == 73
    search.fill('private')
    assert results.count() == 15
    assert not page.locator('#building-results [data-parking="179"]').count()
    search.fill('Fong Yun')
    assert results.count() == 1
    press('#building-results [data-parking="148"]')
    page.evaluate('frame()')
    assert page.locator('.map-label.is-selected[data-parking="148"]').is_visible()
    assert page.locator('#place-to').is_hidden()
    assert 'Public use' in page.locator('#place-subtitle').inner_text()
    press('#parking-back')
    assert results.count() == 88
    page.evaluate("""()=>{
      const labels=document.querySelectorAll('#building-results [data-parking]');
      const unique=new Set();
      for (const button of labels) {
        unique.add(button.dataset.parking);
        button.click();
        controls.update();cam.updateMatrixWorld();updateLabels();
        const pins=document.querySelectorAll('.map-label[data-parking]');
        const pin=pins[0],box=pin.getBoundingClientRect();
        if(pins.length!==1 || pin.dataset.parking!==button.dataset.parking || !box.width ||
           box.left<0 || box.right>innerWidth || box.bottom>innerHeight ||
           !pin.dataset.pos.split(',').map(Number).every(Number.isFinite))
           throw Error('Missing parking pin '+button.dataset.parking);
        if(document.getElementById('place-card').hidden)throw Error('Missing parking details');
      }
      if(unique.size!==88) throw Error('Duplicate parking IDs');
    }""")
    press('#place-close')
    assert not page.locator('.map-label[data-parking]').count()
    press('#drawer-toggle')
    search.fill('car parks')
    assert results.count() == 88
    search.fill('parking Indoor')
    assert results.count() >= 3
    press('#drawer-close')
    page.evaluate("__explore.jumpTo('overview',{instant:true}); frame()")
    print('All 88 parking pins and mixed search passed')


def verify_hyatt_route(page, press):
    start, end = '#trip-building-from', '#trip-building-to'
    page.select_option(start, 'place-station-b')
    page.select_option(end, 'place-136')
    walk = page.locator('.trip-card').first
    assert 'University Station · Exit B' in walk.inner_text()
    assert 'Lower forecourt' in walk.inner_text()
    page.select_option('#trip-entrance-to', 'place-136')
    assert 'Upper drop-off' in walk.inner_text()
    press('#trip-swap')
    assert 'Upper drop-off' in walk.inner_text()
    page.select_option('#trip-entrance-from', '')
    assert 'Lower forecourt' in walk.inner_text()
    press('#trip-swap')
    assert 'Lower forecourt' in walk.inner_text()


def verify_directions(page, press):
    """Run building walks, transfers and route playback on the same map as stop trips."""
    press('#drawer-toggle')
    page.fill('#building-search', 'CYT')
    page.press('#building-search', 'Enter')
    press('#drawer-toggle')
    press('#building-directions')
    start, end = '#trip-building-from', '#trip-building-to'
    assert page.locator(start).input_value() == 'place-135'
    for selector in (start, end):
        assert page.locator(selector + ' option').count() == 180
    verify_hyatt_route(page, press)
    page.select_option(start, 'place-135')
    page.select_option(end, 'place-135')
    assert not page.locator('.trip-card').count()
    page.select_option(start, 'place-12')
    page.select_option(end, 'place-55')
    walk = page.locator('.trip-card').first
    departure, arrival = '#trip-entrance-from', '#trip-entrance-to'
    assert page.locator(departure).input_value() == ''
    assert 'University Mall' in walk.text_content()
    page.select_option(departure, 'place-12-mall')
    page.select_option(arrival, 'place-55-north')
    assert 'Chung Chi Road' in walk.text_content()
    press('#trip-swap')
    assert page.locator(departure).input_value() == 'place-55-north'
    assert page.locator(arrival).input_value() == 'place-12-mall'
    press('#trip-swap')
    assert page.locator('#trip-dialog').evaluate('el => el.scrollWidth <= el.clientWidth')
    route = page.locator('.trip-card').filter(has_text='Walk only').first
    if not route.evaluate('el => el.open'):
        route.locator('summary').click()
    route.locator('.trip-show').click()
    page.wait_for_function('tour.overview && !layer.fleet.length')
    assert 'University Mall' in page.locator('#journey-steps li').first.inner_text()
    assert 'Chung Chi Road' in page.locator('#journey-steps li').last.inner_text()
    press('#journey-plan')
    page.select_option(start, 'place-3')
    page.select_option(departure, 'place-3-south')
    page.select_option(end, 'place-158')
    page.select_option(arrival, 'place-shho-drive')
    assert 'South colonnade' in walk.text_content()
    assert 'Shared entrance drive' in walk.text_content()
    press('#trip-swap')
    assert page.locator(departure).input_value() == 'place-shho-drive'
    assert page.locator(arrival).input_value() == 'place-3-south'
    page.select_option(start, 'place-171')
    page.select_option(end, 'place-5')
    assert page.locator(departure).input_value() == 'place-5'
    assert 'Shared approach' in walk.text_content()
    page.select_option(departure, 'place-5-side')
    assert 'Side entrance at University Library' in walk.text_content()
    assert 'Shared approach' not in walk.text_content()
    page.select_option(end, 'place-173')
    page.select_option(start, 'place-111')
    assert page.locator(departure).input_value() == 'place-111'
    assert page.locator(arrival).input_value() == 'place-173'
    page.select_option(departure, 'place-110')
    page.select_option(arrival, 'place-174')
    assert walk.text_content().count('G/F counter') == 2
    assert walk.locator('a[href*="hostels-and-facilities"]').count() == 2
    press('#trip-swap')
    assert page.locator(arrival).input_value() == 'place-110'
    page.select_option(start, 'place-23')
    assert page.locator(departure).input_value() == 'place-23'
    page.select_option(departure, 'place-25')
    assert 'Guest House front desk' in walk.text_content()
    assert walk.locator('a[href$="Guest-house/policy.html"]').count() == 1
    page.select_option(start, 'place-18')
    page.select_option(end, 'place-17')
    assert page.locator(departure).input_value() == 'place-17'
    assert 'Shared approach' in walk.text_content()
    page.select_option(departure, 'place-18')
    assert 'Approximate east-side' in walk.text_content()
    page.select_option(start, 'place-107')
    page.select_option(end, 'place-108')
    assert walk.locator('a[href*="12.-IH1-1"]').count() == 2
    for select in [departure, arrival]:
        page.select_option(select, 'place-ih-fork')
    assert 'Shared approach' in walk.text_content()
    page.select_option(start, 'place-43')
    page.select_option(end, 'place-151')
    assert page.locator(departure).input_value() == 'place-43'
    page.select_option(departure, 'place-151')
    assert 'Shared approach' in walk.text_content()
    page.select_option(start, 'place-45')
    assert page.locator(departure).input_value() == 'place-44'
    assert 'Lee Hysan Concert Hall on LG' in walk.text_content()
    page.select_option(start, 'place-Li Koon Chun Hall')
    page.select_option(end, 'place-Si Yuan Amenities Centre')
    assert page.locator(departure).input_value() == 'place-51'
    assert page.locator(arrival).input_value() == 'place-93'
    assert 'Sino Building' in walk.text_content() and 'T.C. Cheng' in walk.text_content()
    page.select_option(arrival, 'place-Si Yuan Amenities Centre')
    assert walk.locator('a[href$="facilities/37.jpg"]').count() == 1
    page.select_option(start, 'place-Mona Shaw Hall')
    page.select_option(end, 'place-Choi Kai Yau Residence')
    assert 'glazed frontage' in walk.text_content() and 'North Block main entrance' in walk.text_content()
    assert walk.locator('a[href$="entrance-night.jpg"]').count() == 1
    page.select_option(departure, 'place-mona-passage')
    page.select_option(arrival, 'place-choi-court')
    assert 'covered opening' in walk.text_content() and 'head of the steps' in walk.text_content()
    press('#trip-swap')
    assert page.locator(departure).input_value() == 'place-choi-court'
    assert page.locator(arrival).input_value() == 'place-mona-passage'
    page.select_option(start, 'place-University Fitness Room')
    page.select_option(end, 'place-30')
    assert 'Shared approach' in walk.text_content() and 'new wing' in walk.text_content()
    page.select_option(end, 'place-99')
    assert page.locator(arrival + ' option').count() == 4
    page.select_option(arrival, 'place-99-minibus')
    assert walk.locator('a[href$="PSLB.pdf"]').count() == 1
    page.select_option(arrival, 'place-99-shuttle')
    assert walk.locator('a[href$="Shuttle.pdf"]').count() == 1
    assert page.locator('#trip-dialog').evaluate('el => el.scrollWidth <= el.clientWidth')
    page.select_option(arrival, 'place-99')
    page.select_option(start, 'place-124')
    page.select_option(end, 'place-125')
    page.select_option(departure, 'place-res-16-17')
    page.select_option(arrival, 'place-res-16-17')
    assert 'Shared approach' in walk.text_content()
    page.select_option(start, 'place-Science Centre Lecture Hall')
    page.select_option(end, 'place-99')
    assert page.locator(departure).input_value() == 'place-Charles Kuen Kao Building'
    assert 'recess' in walk.text_content()
    page.select_option(departure, 'place-Ma Lin Building')
    assert 'South approach at Ma Lin' in walk.text_content()
    assert walk.locator('a[href*="middle_level_rooms/3/"]').count() == 1
    assert page.locator('#trip-dialog').evaluate('el => el.scrollWidth <= el.clientWidth')
    press('#trip-swap')
    assert page.locator(arrival).input_value() == 'place-Ma Lin Building'
    page.select_option(start, 'place-106')
    page.select_option(end, 'place-99')
    page.select_option(departure, 'place-105')
    page.select_option(arrival, 'place-99-south')
    assert 'footbridge' in walk.text_content() and 'uphill' in page.locator(arrival).inner_text()
    assert walk.locator('a[href$="student-hostel-1.jpg"]').count() == 1
    assert page.locator('#trip-dialog').evaluate('el => el.scrollWidth <= el.clientWidth')
    press('#trip-swap')
    assert page.locator(departure).input_value() == 'place-99-south'
    assert page.locator(arrival).input_value() == 'place-105'
    page.select_option(start, 'place-37')
    assert page.locator(departure).input_value() == 'place-37-east'
    page.select_option(end, 'place-55')
    page.select_option(start, 'place-50')
    assert page.locator(departure + ' option').count() == 4
    page.select_option(departure, 'place-50-west')
    assert 'West canopy' in walk.text_content()
    page.select_option(departure, 'place-49')
    assert 'via its LG/F lobby' in walk.text_content()
    page.select_option(start, 'place-12')
    assert page.locator(departure).input_value() == ''
    page.select_option(departure, 'place-12')
    page.select_option(arrival, 'place-55')
    assert 'opposite Y.C. Liang Hall' in walk.text_content()
    assert 'Pond Crescent' in walk.text_content()
    for area in ('central', 'lower'):
        assert walk.locator(f'a[href$="entrance-{area}/"]').count() == 1
    assert page.locator('#trip-dialog').evaluate('el => el.scrollWidth <= el.clientWidth')
    page.select_option(start, 'place-135')
    assert page.locator(departure).is_hidden()
    page.select_option(end, 'place-40')
    page.select_option(arrival, 'place-40')
    first = page.locator('.trip-card').first
    assert 'Glass lobby doors' in first.text_content()
    assert 'engineering footbridge' in first.text_content()
    assert first.locator('a[href$="/135.jpg"]').count() == 1
    page.select_option(end, 'place-100')
    assert 'High block on the Kuo Mou' in first.text_content()
    page.select_option('#trip-period', 'teaching')
    press('#trip-swap')
    assert page.locator(start).input_value() == 'place-100'
    press('#trip-swap')
    assert page.locator('#trip-dialog').evaluate('el => el.scrollWidth <= el.clientWidth')
    press('#trip-visitor')
    assert 'Bus ' not in page.locator('#trip-results').text_content()
    page.select_option('#trip-period', 'night')
    assert 'Paid Down' not in page.locator('#trip-results').text_content()
    page.select_option('#trip-period', 'teaching')
    press('#trip-visitor')

    def show(label):
        summary = page.locator('.trip-card summary').filter(has_text=label).first
        card = summary.locator('..')
        if not card.evaluate('el => el.open'):
            summary.click()
        card.locator(".trip-show").click()
        page.wait_for_function('tour.overview && !layer.fleet.length')
        assert page.locator('#journey-steps li').first.inner_text().find('Cheng Yu Tung') >= 0
        assert 'Glass lobby doors' in page.locator('#journey-steps li').first.inner_text()
        assert 'High block on the Kuo Mou' in page.locator('#journey-steps li').last.inner_text()
        assert 'Kuo Mou' in page.locator('#journey-steps li').last.inner_text()
        assert page.evaluate("""() => {
          const box = document.getElementById('shuttle-pins').getBoundingClientRect();
          const pins = [...document.querySelectorAll('#shuttle-pins button')];
          return pins.length === document.querySelectorAll('#journey-steps li').length &&
            pins.every(b => {
              const r = b.getBoundingClientRect();
              return r.left >= box.left && r.right <= box.right && r.bottom <= box.bottom &&
                document.elementFromPoint(r.x+r.width/2,r.y+r.height/2) === b;
            });
        }""")

    def play(rides):
        press('#journey-play')
        page.select_option('#journey-speed', '8')
        assert page.evaluate("""rides => {
          const used = new Set();
          const play = document.querySelector('#journey-play');
          for (let i = 0; i < 18000 && play.textContent !== 'Replay'; i++) {
            controls.update();
            layer.update(.05);
            tour.update(.05);
            if (layer.fleet.length) used.add(layer.activeBus.mesh.userData.routeId);
            if (!controls.target.toArray().every(Number.isFinite)) throw Error('Invalid camera');
          }
          tour.projectPins();
          return used.size === rides && play.textContent === 'Replay' &&
            document.querySelector('#journey-progress').value === 1 &&
            document.querySelector('#journey-current').textContent.includes('Kuo Mou');
        }""", rides)

    show('Walk only')
    assert page.locator('#shuttle-pins polyline[stroke-dasharray]').count() == 1
    assert page.locator('#shuttle-pins polyline').first.evaluate('line => line.points.length > 20')
    play(0)
    press('#journey-plan')
    show('1 transfer')
    assert page.locator('#shuttle-pins polyline[stroke-dasharray]').count() >= 2
    play(2)
    press('#journey-plan')
    page.select_option('#trip-period', 'all')
    press('#trip-stops')
    assert page.locator('#trip-from').is_visible()
    press('#trip-close')
    press('#journey-close')
    press('#toggle-shuttle')
    page.evaluate("__explore.jumpTo('overview',{instant:true}); frame()")
    print('Building directions passed walking, transfer, filters, swap, map, playback and return')
