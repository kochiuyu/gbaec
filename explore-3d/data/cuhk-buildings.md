# CUHK building directory

The Places drawer and outdoor labels use the same records in
[cuhk-buildings.json](cuhk-buildings.json). The file is local to the map.
It includes 158 active building entries from the
[CUHK interactive map](https://www.cuhk.edu.hk/en/campus/cuhk-campus-map.html)
with H16 excluded, plus 20 named buildings and landmarks. A directory
entry can denote a wing, auditorium, hostel, sports facility or an entire
complex. Several entries can therefore share one 3D model.

## Sources and placement

- The [CUHK location database](https://www.cuhk.edu.hk/english/js/campus/cuhk_location_db.js?20161006)
  supplies record IDs, map codes, short names and bilingual names. Preserve
  the two H4 entries. A code alone cannot identify the building.
- The [print map](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf),
  the named models in `landmarks/` and the harbour survey provide additional
  locations. Keep former directory names searchable when a use or name changes.
  Examples include InnoPort, International Houses 4 and 5, and Mei Yun Tang.
- The [University Fitness Room](https://www.peu.cuhk.edu.hk/en/facilities/fitness-room/the-university-fitness-room/)
  and [annex](https://www.peu.cuhk.edu.hk/en/facilities/fitness-room/university-fitness-room-annex/)
  share the H21 sports centre roof and entrance. Keep University Gymnasium
  as a search alias. The trackside huts remain a separate meeting point.
- [CW Chu College](https://cwchu.cuhk.edu.hk/about-cw-chu-college/college-premises/)
  identifies Feng Yu as the central block. From the piazza looking south,
  the Ina Chan Ho wing is on the left and the Chu wing on the right.
- Match the directory pin to the constructed footprint. Use
  `cuhk-harbour-exteriors.json`, the individual wing rings in `landmarks/`
  and Lands Department imagery to distinguish offset copies in
  `cuhk-campus.json`. Keep the point out of courtyards and light wells.
- E13 uses OpenStreetMap way 744825499 (© OpenStreetMap contributors,
  [ODbL](https://www.openstreetmap.org/copyright)). H21a is approximate.
  CUHK's pin is on the verge beside the track. The model uses the nearest
  small roof visible in [Lands Department imagery](https://www.hkmapservice.gov.hk/).
  The image alone cannot establish the room number.

## Updating the map

`survey` is east and south in metres in the local HK1980 grid used by
`surveyToScene`. Set `roofY` to the highest world Y of the roof mesh
before static batching. The label adds 0.75 scene units of clearance.
For a terrain-relative landmark, use `lift` above local ground instead.
Use `landmark` to reuse an existing overview label and its priority.
Each `areas` tuple holds the English name, Chinese name and search abbreviation.

Run `python tools/verify_shuttle_tours.py` with Chromium and Playwright
installed. The building checks exercise name and code lookup, browse,
camera targeting and label placement on desktop and touch viewports
before the shuttle, guided walk and Room 928 checks.
