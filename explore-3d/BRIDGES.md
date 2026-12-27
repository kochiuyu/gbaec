# Walking between bridge entrances

In Ground view, follow the deck through the framed opening. Where the route changes level, walk up to the lift and choose a destination. The camera turns towards the connecting corridor. A bridge can pass above another path. You can still walk underneath it at street level.

## What the model represents

The [CUHK campus map](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf), [entrance review](ENTRANCES.md), local surveyed exteriors and CUHK photos identify the buildings and approach sides. The [walking graph](data/cuhk-walks.md) supplies the outdoor landings and some indoor turns. Graph numbers in the code are local node indices. The links below refer to the corresponding OpenStreetMap features.

| Connection | Evidence and limits |
| --- | --- |
| Engineering Bridge to Ho Sin-Hang and New Engineering Bridge | The [CSE walking directions](https://www.cse.cuhk.edu.hk/about/visiting-us/) link both routes to photographs of a 5/F footbridge entrance, [from the main campus](https://www.cse.cuhk.edu.hk/wp-content/uploads/general/eng_bldg_5F-1.jpg) and [from the station side](https://www.cse.cuhk.edu.hk/wp-content/uploads/general/eng_bldg_5F-2.jpg). Follow the [mapped turn](https://www.openstreetmap.org/way/1548082087) on one level. No lift transfer is needed in the model. |
| New Engineering Bridge, Mong north bridge and east exit | [Mong photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/40.jpg), [west door](https://www.openstreetmap.org/node/1502845935), [west and east link](https://www.openstreetmap.org/way/1492178658) and [north link](https://www.openstreetmap.org/way/1492178659). Both links share a [mapped lift](https://www.openstreetmap.org/node/13674323072). |
| United College approach to Lee Shau Kee | [CUHK photo](https://www.avsu.cuhk.edu.hk/cache/img/534a02fadc5b151ef138c5bbb021bde4.jpg) and [connection to the east approach](https://www.openstreetmap.org/way/1492178660) via the [mapped lift](https://www.openstreetmap.org/node/13674323073). |
| Chan Bridge and Chan Chun Ha Hostel | [CUHK entrance schedule](https://wacc.osa.cuhk.edu.hk/accessibility-accessible-entrance-upper/) and [footway](https://www.openstreetmap.org/way/1492178655). The simulated route continues across the landing to the west path. Check access on site. |
| Kunkle Student Centre and Leung Fung Yee Building | [Chung Chi](https://www.ccc.cuhk.edu.hk/en/content.php?wid=1285) and the [CUHK opening announcement](https://www.cpr.cuhk.edu.hk/en/press/chung-chi-student-development-complex-celebrates-grand-opening/) confirm a double-deck pedestrian connection and onward access towards Engineering. See the notes below. |
| Yat Sen Hall to Hostel II Low Block | [Shaw College](https://www.shaw.cuhk.edu.hk/en/node/427) and [bridge photo](https://www.shaw.cuhk.edu.hk/sites/default/files/share/images/facilities_hostels/student-hostel-5.jpg). The two outdoor approaches meet a modelled residential passage. Corridor bends and lift location are estimates. |

Indoor widths, finishes, level changes and precise door positions are schematic. The map does not establish opening hours, permission to enter or step-free access. The planner continues to use the existing outdoor arrivals and estimated journey profiles. Decorative links without an identified pedestrian approach, including the shared wall between the Morningside blocks, are outside this set.

## Kunkle and the high block

- Select Kunkle Student Centre in Places, enter Ground view and turn around to face the lift. Walk up to it and choose **Entrance steps** for the downhill courtyard or **Upper bridge** to cross to Leung Fung Yee and continue towards Mong Engineering. The lower deck keeps the existing side path open.
- The [Campus Development Office gallery](https://www.cdo.cuhk.edu.hk/portfolio/chung-chi-student-development-complex/) shows the [downhill steps](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/03/Chung-Chi-Student-Development-Complex-20221101-2.jpg) and [covered bridge](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/03/Chung-Chi-Student-Development-Complex-20221101-3.jpg). Compare the two surveyed roof rings and the [mapped bridge](https://www.openstreetmap.org/way/1116933332) with Lands Department imagery. The route planner retains its original deck and graph indices. Only Ground view uses the second deck.
- [Chung Chi's 2026–27 handbook, pp. 149–150](https://www.ccc.cuhk.edu.hk/attachment/upload/files/publication/handbook2627.pdf) and [Kunkle level directory and photos](https://www.ccc.cuhk.edu.hk/en/content.php?wid=1283) describe the rooms on LG1 through LG5. These sources do not locate the lift shaft or assign the two decks to specific floors. The walk uses an estimated lift, corridors and deck heights. Follow signs on site and check venue access with the college.

## Other levels

The [official central campus schedule](https://wacc.osa.cuhk.edu.hk/wp-content/uploads/SENS/accessibility-accessible-entrance-central.pdf) lists G/F and 9/F at Mong, LG/F and 3/F at Lee Shau Kee, and a separate G/F approach via the car park at Ho Sin-Hang. The [Faculty of Law arrival map](https://www.law.cuhk.edu.hk/app/wp-content/uploads/2024/02/map_cuhklaw_20180126.jpg) shows the approach to Lee Shau Kee. Neither maps the indoor turns. The [Shaw hostel description](https://www.shaw.cuhk.edu.hk/en/node/427) confirms the bridge between the two residential blocks. The simulated lift in the low block remains approximate. The [tactile path schedule](https://wacc.osa.cuhk.edu.hk/accessibility-tactile-path_new/) identifies a 10/F path at Chan Chun Ha without specifying an indoor through route.

## Verification

Run `python tools/verify_shuttle_tours.py` in the Chromium test environment. The Ground view checks walk each section in both directions using keyboard and touch input, test the lobby walls, use every lift destination and check the existing building starts. Run `node tools/verify_openings.mjs` for the rendered doorway and adjacent walls. Use `node tools/verify_surfaces.mjs` and `node tools/verify_connections.mjs` for independent deck, clearance and outdoor graph checks.
