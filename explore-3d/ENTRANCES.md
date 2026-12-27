# Walking to CUHK buildings

The planner uses separate points for roof labels and pedestrian arrivals. Both walking-only and bus journeys use the same access nodes in either direction. An endpoint means the outdoor side of a door, landing or forecourt. Access hours, step-free access and interior circulation need checking on site.

## Sources and level of confidence

The [CUHK campus map](https://www.cuhk.edu.hk/en/campus/cuhk-campus-map.html) and [print map](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf) identify the buildings and adjacent roads. The [directory](https://www.cuhk.edu.hk/english/js/campus/cuhk_location_db.js?20161006) provides photographs for 143 of the 158 numbered records on this map. The 20 additional local entries have no directory IDs. The planner opens photos on CUHK's site only when requested. Some show a distant elevation, an interior or an older building name. An image alone cannot establish a door coordinate.

The first review identified 28 approaches. The next pass checked the remaining 150 directory and local records against the campus map, the model and the available photos. Of these, 118 have a CUHK directory image. Twelve numbered places and the 20 local records lack that source. The second pass adds 12 named approaches, giving 40 overall. It leaves 138 explicitly approximate, including nine destinations described as grounds. A named approach identifies a side or landing. All precise coordinates are model estimates.

### Multiple entrances and third review

Directions now distinguish **59 named outdoor approaches** among 178 destinations. The other records comprise 31 with CUHK entrance information but an approximate arrival, 79 with an unconfirmed door and nine outdoor destinations. None of these counts implies a survey of the actual door threshold or current access permission.

| Previously unresolved | Reviewed | Now named by side or frontage | Still approximate with CUHK guidance | Door still unconfirmed |
|---|---:|---:|---:|---:|
| Door unconfirmed | 87 | 6 | 2 | 79 |
| Entrance reference only | 42 | 13 | 29 | 0 |

The third review checked the map, walking network and building outlines for these 129 sites, including the 105 available directory photos. A location map or a photo of a distant tower, auditorium or sports field cannot establish the position of a public door. At residential buildings, access can depend on a college or hostel card. Interior distances, operating hours and wheelchair suitability are unknown.

#### New evidence

- The [2021 CUHK tactile guide](https://wacc.osa.cuhk.edu.hk/accessibility-tactile-path_new/) adds the UG/F at Lee Shau Kee and a G/F rear door at Grace Tien. The schedules also list LG/F and 3/F at Lee Shau Kee and 4/F at Grace Tien. Do not assign these levels to individual coordinates without a floor plan. The guide also records the shared lobbies at Lee Woo Sing and Wu Yee Sun.
- Compare the [Law Faculty approach map](https://www.law.cuhk.edu.hk/app/wp-content/uploads/2024/02/map_cuhklaw_20180126.jpg), [Lee Shau Kee photo](https://www.avsu.cuhk.edu.hk/cache/img/534a02fadc5b151ef138c5bbb021bde4.jpg), [Fung King Hey lobby](https://www.avsu.cuhk.edu.hk/cache/img/74a0e89b6d77f85a7c5ff571973fea57.png), [parking locations](https://wacc.osa.cuhk.edu.hk/accessibility-disabled-parking/) and [John Fulton portico](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/38.jpg). Stop Lee Shau Kee’s east path at the foot of the existing steps. Centre John Fulton’s paths under the modelled canopies. The south canopy is a model-based alternative.
- The [Chung Chi gallery and illustrated map](https://www.ccc.cuhk.edu.hk/en/content.php?wid=1479) give additional views of Hua Lien, Ying Lin, Wen Chih and Lee Shu Pui. The two Administration Building approaches follow opposite ends of the passage. The lower campus guide lists two levels without locating them individually. For Chen Kou Bun, the [classroom photo](https://www.avsu.cuhk.edu.hk/cache/img/adc649daa50233a96fcfe5799c5be354.png) shows a recessed entry. Use the lower campus guide to choose a neighbouring lobby for the UG/F classrooms.
- At [New Asia](https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/campus-map/) retain the courtyard approach at Chih Hsing and the road approach at Daisy Li. The Xuesi arrival meets the south frontage. The English descriptions of the G/F entry vary between side and rear. At United, compare the G/F entries at Tsang Shiu Tim and Cheung Chuk Shan with the tactile guide, and use the lecture theatre side at T.C. Cheng. At Shaw, follow the open plaza at Wen Lan Tang and distinguish Ya Qun’s south steps from the opposite bridge landing.
- The [postgraduate hall gallery](https://www.pgh.cuhk.edu.hk/hostels-and-facilities/jcpgh-2-3/) and [directory photos of Chiangs](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/25.jpg) and [Chan Kwan Tung](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/24.jpg) support separate approaches from the drive. The newer Jockey Club Postgraduate Halls 2 and 3 have their own records. Do not transfer historic floor descriptions to them.

#### How to select and maintain an approach

In **Directions → Buildings**, choose a departure or arrival entrance when available. Nineteen buildings have 39 selectable approaches. Nine offer automatic selection across alternatives. This compares mapped walking metres for each journey independently. At the other ten, the default stays on the building’s own approach. A user can explicitly choose a secondary doorway or a connection via another building. Confirm access locally.

| Choices by directory ID | Basis |
|---|---|
| 12, 32, 38 | Opposing frontages, with the alternate aligned to existing model doors, steps or canopies. |
| 34, 40 | Engineering bridge landings. A covered connection may require indoor navigation. |
| 46, 81, 95, 154 | Distinct connected pedestrian nodes. WMY has further tagged entries inside the model footprint. Leave those out until the internal walkways are resolved. |
| 5, 55, 145 | Explicit secondary or adjacent approach. Check the main entrance first. |
| 18, 47, 50, 139 | Explicit connection via another building. The map ends at the host approach. Follow CUHK floor guidance for the rest. |
| 165, 169, 170 | Shared hostel entrances. The outdoor route ends at the East Wing or the Lee Woo Sing entrance court. |

The campus map establishes context, the CUHK guides describe entries and lifts, and the [walking database](data/cuhk-walks.md) supplies connected nodes. A secondary doorway from OSM or a model is not necessarily an official CUHK main entrance. Keep these evidence types separate when changing the planner.

### Second review

[CUHK Student Affairs](https://wacc.osa.cuhk.edu.hk/sen-service/campus-accessibility-other-resources/campus-accessibility/) lists entrances by campus level. The [central](https://wacc.osa.cuhk.edu.hk/accessibility-accessible-entrance-central/) and [upper](https://wacc.osa.cuhk.edu.hk/accessibility-accessible-entrance-upper/) guides date from November 2014 and the [lower guide](https://wacc.osa.cuhk.edu.hk/accessibility-accessible-entrance-lower/) from March 2018. They supply floor or access information for 54 of the 150 records, including the 12 named approaches. The other 42 keep an explicit approximation because the guide may identify a lobby without pinning the door. These are historical accessible entrances. An outdoor walk can use stairs or end at a different level. The planner displays the source year and links the original PDF on request.

Compare CUHK's [lower](https://www.avsu.cuhk.edu.hk/en/classroom_service/lower_level/), [middle](https://www.avsu.cuhk.edu.hk/en/classroom_service/middle_level/) and [upper](https://www.avsu.cuhk.edu.hk/en/classroom_service/upper_level/) classroom photographs with the directory images. The following numbers are CUHK directory IDs.

| ID | Map and photo check | Outdoor arrival |
| --- | --- | --- |
| 12 | The [Pi Ch’iu photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/12.jpg) shows a long façade with multiple bays. The central guide explicitly puts the rear door opposite Y.C. Liang Hall. | Match the north steps to the cross-campus axis of 13. The two doors face each other across the road. |
| 14 | [Shaw Hall](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/14.jpg) has a deep overhang. The guide identifies the foyer. | Stop at the foot of the recessed mall steps. |
| 15, 16 | [Science Centre](https://www.avsu.cuhk.edu.hk/cache/img/c0ab5b3ea83b867c8c2bd639f4d72f8d.jpg) and the central guide distinguish the South and East blocks. | Separate south and courtyard approaches. The exact LG/F bays are uncertain. |
| 34, 39 | [Ho Sin-Hang](https://www.avsu.cuhk.edu.hk/cache/img/7a671a4a296c03ce43d4fd98671473dd.jpg) and [Mong Man Wai](https://www.avsu.cuhk.edu.hk/cache/img/8cf55af6dd3db3fe6808af27c371d7c7.jpg) occupy different hillsides. | For 34 stop at the north bridge landing. The guide lists a separate G/F car park entrance. For 39 follow the exterior west path to the existing raised porch. |
| 48, 49 | The lower classroom directory shows [Hui Yeung Shing](https://www.avsu.cuhk.edu.hk/cache/img/2fbdaa0c97f16c125d3c71bfce00dfbd.jpg) and [Wong Foo Yuan](https://www.avsu.cuhk.edu.hk/cache/img/3679e826133818fd08504b6ef85d0848.jpg) with covered entries. | Approach their separate southwest frontages. The photo of 49 shows the lobby canopy. |
| 55 | The guide names Pond Crescent. The [Ho Tim close-up](https://www.avsu.cuhk.edu.hk/cache/img/3cbb8a6c2b6a944ffe286ebd8e45c07d.jpg) shows a recessed doorway above a flight of steps. | Use the lower pavement east of the building. The previous stop was on the Chung Chi Road side. |
| 85, 89 | Compare the [New Asia map](https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/campus-map/), [college photo of Leung Hung Kee](https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/buildings-and-facilities/) and [Grace Tien forecourt](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/89.jpg). | Trim the south steps to 85. Follow the modelled turning circle to the inside of the elbow at 89. The guide places the main entrance on 4/F. |
| 104 | The [Shaw lecture theatre](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/104.jpg) has steps beside its entrance. | Stop the approach from Residence Lane 1 outside the south wall. The precise side door is uncertain. |

Other changes keep provisional endpoints. The paths to 7, 17, 32, 36 and 37 reach the survey outlines. The 46 and 67 stops now end on the forecourt or steps. The path to Sports Field Annex 1 (133) and the sports field skirts the west wall. The 178 arrival stops on the exterior part of the upper stair. The mapped covered passage at 46, engineering connection at 34 and level-one stair at 178 still pass under roof outlines. The model does not resolve those interiors.

For 50 the guide directs classroom visitors through 49 or 51. For 165 and 167 it lists the East Wing for both hostels. Keep these distinctions separate from the outdoor wing approaches. The [Wu Yee Sun photos](https://wys.cuhk.edu.hk/about-us/campus/), [C.W. Chu location map](https://cwchu.cuhk.edu.hk/wp-content/uploads/CWC-Location-Map.jpg), [S.H. Ho directions](https://www.shho.cuhk.edu.hk/map-and-location/), [Lee Woo Sing walking guide](https://www.ws.cuhk.edu.hk/wp-content/uploads/2020/09/Campus-Walk-Central-to-WS.pdf) and [postgraduate hostel galleries](https://www.pgh.cuhk.edu.hk/hostels-and-facilities/jcpgh-2-3/) give context at college or complex scale. They do not establish individual public doors. Keep private residential, service and remote research stops approximate.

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
