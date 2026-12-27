# Walking to CUHK buildings

The planner uses separate points for roof labels and pedestrian arrivals. Both walking-only and bus journeys use the same access nodes in either direction. An endpoint means the outdoor side of a door, landing or forecourt. Access hours, step-free access and interior circulation need checking on site.

## Sources and level of confidence

The [CUHK campus map](https://www.cuhk.edu.hk/en/campus/cuhk-campus-map.html) and [print map](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf) identify the buildings and adjacent roads. The [directory](https://www.cuhk.edu.hk/english/js/campus/cuhk_location_db.js?20161006) provides photographs for 143 of the 158 numbered records on this map. The 20 additional local entries have no directory IDs. The planner opens photos on CUHK's site only when requested. Some show a distant elevation, an interior or an older building name. An image alone cannot establish a door coordinate.

The initial review gives 28 places specific guidance. For the other 150 the planner explicitly identifies the approach as approximate, including cases where a rendered landing fits a wall but its public entrance is unclear. Keep the directory ID even when another building shares its printed map code.

## Repositioned routes

The coordinates in the regression tests are local survey metres. The positions below use [OpenStreetMap](https://www.openstreetmap.org/copyright) entrance tags, the building models and the additional sources linked below. These are map estimates. There has been no on-site survey.

| Directory ID | Arrival and supporting evidence |
| --- | --- |
| 13 | Y.C. Liang Hall. Approach the south recess at [the main entrance](https://www.openstreetmap.org/node/14239559820) from the mall path. |
| 40 | Mong Engineering. The [west entrance](https://www.openstreetmap.org/node/1502845935) is at bridge level. Stop at the portal before the indoor junction. |
| 44 | Esther Lee. [North entrance](https://www.openstreetmap.org/node/1484572797) beside Lee Hysan Concert Hall. |
| 52 | Chung Chi Chapel. [Southwest door](https://www.openstreetmap.org/node/14206752333) on the uphill side. Fit to the upper terrace near Chapel Road. The lake-facing gable in the [photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/52.jpg) stands above two lower levels. |
| 77 | [InnoPort's directions](https://innoport.cuhk.edu.hk/contact-us/) and [Exit A diagram](https://innoport.cuhk.edu.hk/wp-content/uploads/2024/10/InnoPort-map.png) show the left turn. Follow the existing approach between the station wing and InnoPort. Only this spur was added. The service yard stays outside the pedestrian network. |
| 82, 83, 84 | The [New Asia map](https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/campus-map/) shows the bus stop and courtyard stairs. Use Cheng Ming's bus stop side, Humanities' courtyard stairs and the courtyard side of Ch'ien Mu Library. Compare the [ground floor plan](https://www.lib.cuhk.edu.hk/en/floorplan/nal/) and [recessed entrance photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/84.jpg). These three positions are inferred from the mapped frontages. |
| 98 | Hang Seng Hall. Use the [west wing door](https://www.openstreetmap.org/node/14241213745). |
| 135 | [Business School](https://www.bschool.cuhk.edu.hk/contact-us/) and [station map](https://www.mtr.com.hk/archive/en/services/maps/uni.pdf). Follow the covered walk through the guided walk's FRONT point to the opening between the glass panels. The external building polygon is offset from the modelled lobby. Use the separate Room 928 guide inside. |
| 136 | Hyatt. Use the [north arrival loop](https://www.openstreetmap.org/node/1958106247) and avoid the route through the footprint. |
| 139 | Li Dak Sum. Stop just outside the [north door](https://www.openstreetmap.org/node/14188651462) along the public path. |
| 141 | Art Museum East Wing. The [north door](https://www.openstreetmap.org/node/13097334988) faces the path across the two wings. |
| 145 | Pommerenke. Use the [southeast main entrance](https://www.openstreetmap.org/node/13096567675). The northwest approach serves a different side. |
| 153 | YIA. Use the [west wing door](https://www.openstreetmap.org/node/8571189400) by the plaza. The wider complex clearance outline also encloses open space. |
| 154 | Wu Ho Man Yuen. Use the [south entrance](https://www.openstreetmap.org/node/8571189380) next to the YIA link. |
| 177 | CUHK Medical Centre. Use the [station-side arrival](https://www.openstreetmap.org/node/7215835154). The forecourt extends beyond the tower footprint. |

Existing arrivals retained include University Library, Elisabeth Luce Moore Library and Wu Chung Library. Check the [University](https://www.lib.cuhk.edu.hk/en/floorplan/ul/), [Chung Chi](https://www.lib.cuhk.edu.hk/en/floorplan/ccl/) and [United](https://www.lib.cuhk.edu.hk/en/floorplan/ucl/) floor plans. Wu Chung's western approach is underneath its cantilever. Other retained guidance covers the Art Museum, its West Wing, Orchid Lodge, Pentecostal Mission Hall, Adam Schall Residence, High View Road, Huen Wing Ming and Kunkle.

## Updating the graph

Use the same OSM extract with both commands from this directory. Recheck connected nodes and levels if the extract changes. Keep private locations and service-only aisles out of the graph.

```sh
python tools/bake_walking_network.py campus.osm
python tools/bake_connections.py campus.osm
node tools/verify_connections.mjs
node tools/verify_building_planner.mjs
python tools/verify_shuttle_tours.py
```

Place explicit connected nodes in the walking network baker. Short spurs across existing paving only need graph geometry. For new steps or paths use the measured landing and two sill offsets in `tools/college_approaches.py`. Check the final strip against the building and the pavement, especially on oblique walls. Keep `building-entrances.js` and the endpoint regression tests consistent with the evidence.
