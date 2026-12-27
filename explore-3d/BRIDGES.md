# Walking between bridge entrances

In Ground view, follow the deck through the framed opening. Where the route changes level, walk up to the lift and choose a destination. The camera turns towards the connecting corridor. A bridge can pass above another path. You can still walk underneath it at street level.

## What the model represents

The [CUHK campus map](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf), [entrance review](ENTRANCES.md), local surveyed exteriors and CUHK photos identify the buildings and approach sides. The [walking graph](data/cuhk-walks.md) supplies the outdoor landings and some indoor turns. Graph numbers in the code are local node indices. The links below refer to the corresponding OpenStreetMap features.

| Connection | Evidence and limits |
| --- | --- |
| Engineering Bridge to Ho Sin-Hang and New Engineering Bridge | [Ho Sin-Hang photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/34.jpg) and [connecting footway](https://www.openstreetmap.org/way/1548082087). The two decks in the model are at different heights. The lift at the turn is an estimate. |
| New Engineering Bridge, Mong north bridge and east exit | [Mong photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/40.jpg), [west door](https://www.openstreetmap.org/node/1502845935), [west and east link](https://www.openstreetmap.org/way/1492178658) and [north link](https://www.openstreetmap.org/way/1492178659). Both links share a [mapped lift](https://www.openstreetmap.org/node/13674323072). |
| United College approach to Lee Shau Kee | [CUHK photo](https://www.avsu.cuhk.edu.hk/cache/img/534a02fadc5b151ef138c5bbb021bde4.jpg) and [connection to the east approach](https://www.openstreetmap.org/way/1492178660) via the [mapped lift](https://www.openstreetmap.org/node/13674323073). |
| Chan Bridge and Chan Chun Ha Hostel | [CUHK entrance schedule](https://wacc.osa.cuhk.edu.hk/accessibility-accessible-entrance-upper/) and [footway](https://www.openstreetmap.org/way/1492178655). The simulated route continues across the landing to the west path. Check access on site. |
| Kunkle Student Centre | [Bridge](https://www.openstreetmap.org/way/1116933332) to a short lobby. There is no confirmed onward indoor link in the graph. Return by the same door. |
| Yat Sen Hall to Hostel II Low Block | [Shaw College](https://www.shaw.cuhk.edu.hk/en/node/427) and [bridge photo](https://www.shaw.cuhk.edu.hk/sites/default/files/share/images/facilities_hostels/student-hostel-5.jpg). The two outdoor approaches meet a modelled residential passage. Corridor bends and lift location are estimates. |

Indoor widths, finishes, level changes and precise door positions are schematic. The map does not establish opening hours, permission to enter or step-free access. The planner continues to use the existing outdoor arrivals and estimated journey profiles. Decorative links without an identified pedestrian approach, including the shared wall between the Morningside blocks, are outside this set.

## Verification

Run `python tools/verify_shuttle_tours.py` in the Chromium test environment. The Ground view checks walk each section in both directions using keyboard and touch input, test the lobby walls, use every lift destination and check the existing building starts. Run `node tools/verify_openings.mjs` for the rendered doorway and adjacent walls. Use `node tools/verify_surfaces.mjs` and `node tools/verify_connections.mjs` for independent deck, clearance and outdoor graph checks.
