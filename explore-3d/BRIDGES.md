# Walking between bridge entrances

In Ground view, follow the deck through the framed opening. Where the route changes level, walk up to the lift and choose a destination. The camera turns towards the connecting corridor. A bridge can pass above another path. You can still walk underneath it at street level.

## What the model represents

The [CUHK campus map](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf), [entrance review](ENTRANCES.md), local surveyed exteriors and CUHK photos identify the buildings and approach sides. The [walking graph](data/cuhk-walks.md) supplies the outdoor landings and some indoor turns. Graph numbers in the code are local node indices. The links below refer to the corresponding OpenStreetMap features.

| Connection | Evidence and limits |
| --- | --- |
| Mong Man Wai Building, New Asia Circle to Central Avenue | Two passages meet at the [mapped lift](https://www.openstreetmap.org/node/13674323069). Choose 7/F for the New Asia Circle steps or G/F for Central Avenue. The [entrance survey](data/campus-detail.md#mong-man-wai-building) constrains the exterior. The lift position and internal layout are estimated. |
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

## Covered walks and stair landings

- At [Yasumoto](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/153.jpg), the west approach crosses a [short bridge](https://www.openstreetmap.org/way/1426728929). The west entrance base, piers and façades bound the walk under the tower. The [open paved court](https://www.google.com/maps/@22.4166289,114.2114545,0a,73.7y,225h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIC4u6aZKg!2e10) leads to [two parallel flights](https://www.google.com/maps/@22.4165379,114.2113233,0a,73.7y,55h,90t/data=!3m4!1e1!3m2!1s8sUUIdc1vKLBjWm5_RRIVg!2e0) rising to the [upper landing](https://www.google.com/maps/@22.4170016,114.2116995,0a,73.7y,140h,90t/data=!3m4!1e1!3m2!1syAf1W7AHWKhMyx_HEtWGXg!2e0) of Wu Ho Man Yuen Building. Only the building side has a glass awning. The separate [Station Road entrance](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/154.jpg) sits below the glazed stairwell.
- The [Campus Development Office photo](https://www.cdo.cuhk.edu.hk/wp-content/uploads/2021/07/TITB.jpg) shows the shorter wing facing Yasumoto. The [Lands Department aerial](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856953/457262.png) places the long façade parallel to Station Road. Use the ten-corner harbour roof and the 53.6 m model height for Wu Ho Man Yuen. Campus ring 147 spans the court and stair runs. Treating it as a continuous roof would enclose the outdoor route. The setback, terrace edge, pier locations, canopy clearance and intermediate landing levels are estimates.
- At [Benjamin Franklin Centre](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/1.jpg), follow the [north](https://www.openstreetmap.org/way/985480337) and [south](https://www.openstreetmap.org/way/985480336) paths through the block. At [Chung Chi College Administration](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/46.jpg), a [covered path](https://www.openstreetmap.org/way/1018457592) joins the two mapped doors. The model follows these centre lines and fits the floors to the outdoor approaches. The exterior photos and Lands Department orthophotos cannot establish the interior layout, dimensions or access hours.

## University Station, CYT and the Hyatt

The [MTR station layout](https://www.mtr.com.hk/archive/ch/services/layouts/uni.pdf) distinguishes the unpaid concourse from the platforms. The [station area map](https://www.mtr.com.hk/archive/ch/services/maps/uni.pdf), [aisle photo](https://commons.wikimedia.org/wiki/File:University_Station_aisle_2024_09_part1.jpg) and [Exit C photo](https://commons.wikimedia.org/wiki/File:University_Station_Exit_C_2025_04_part1.jpg) show the relationship to the covered approaches. The model follows [the mapped passage](https://www.openstreetmap.org/way/1228641962) from the campus side, meeting [Lands Department opening 7](data/university-station.md#where-the-canopy-ends-and-the-tunnel-emerges) between the shops on the interchange side. The portal is 3.04 m wide on the plan. The continuous 3 m aisle width and headroom are estimates.

The [CUHK map](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf), [CYT exterior](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/135.jpg), [hotel exterior](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/136.jpg) and [Lands Department imagery](https://mapapi.geodata.gov.hk/) locate the forecourts.

The [Lands Department 3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261)
shows the hotel driveway climbing from 7.13 to 15.31 metres above Hong Kong
Principal Datum (mPD). The sections in `landmarks/hyatt-drive.js` use the
inner and outer edges on sheet 7-NE-22D, tiles 6 and 11. The local scene
height at the foot of the ramp is 0.155. Heights elsewhere on the driveway
are relative to this joint at 0.55 scene units per metre. The [station-side photograph](https://commons.wikimedia.org/wiki/File:HK_STD_沙田_Sha_Tin_馬料水_Ma_Liu_Shui_澤祥街_Chak_Cheung_Street_中大_鄭裕彤樓_CUHK_Cheng_Yu_Tung_Building_facade_n_Hyatt_Regency_June_2025_R12S_09.jpg)
shows the stone facing, palms and canopy. The front edge of the canopy
rises from 22.06 to 22.81 mPD. The south garden is on two levels at 15.31 and
11.98 mPD. The individual treads, railings, plants and garage details are estimates.

[Hyatt's transport guide](https://www.hyatt.com/hyatt-regency/en-US/shahr-hyatt-regency-hong-kong-sha-tin/parking-and-transportation)
describes access beneath the hotel from Exit B. The [3D pedestrian network](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637222018065_52265)
separates the pavement around the lower loop (150008836) from the climb
along the inside of the ramp (150008864). The walk from University Station
Exit B follows the canopy beside the bus bays and turns around Cheng Yu
Tung Building. The pavement also connects to the east side of the loop.
Both approaches lead between the piers under the 11.75 mPD soffit. The
upper drop-off remains an explicit choice for this trip and the default
for arrivals from other buildings. The [service tunnel](https://www.openstreetmap.org/way/804319426)
stays outside public directions.

On 3D Visualisation Map sheet 7-NE-22D, tile 6, a horizontal section
below the canopy locates the two piers and the back wall. The fascia
above them gives the curved edge over the turning circle. The aerial
shows the island, divider and paired traffic humps at the approach.
The [view from above the interchange](https://www.flickr.com/photos/pandamak/51258042896)
and [2016 view](https://commons.wikimedia.org/wiki/File:MaLiuShuiPTI_2016.jpg)
show the trees, vents and separation of the two drives. The
[entrance planting photograph](https://www.flickr.com/photos/real_cheung/3462333197)
informs the low planting and stone finishes. The precise planting, paving
details, short pavement join beside CYT and glazed bay are estimates.
The route ends on the covered apron outside the doors.

The road between the hotel and Tolo Highway is a separate part of the
[Ma Liu Shui interchange](https://www.openstreetmap.org/way/435904526).
The fork reaches about 15.3 mPD above the two through roads at roughly
6.6 mPD. The hotel-side slip descends on an embankment. The other two
arms meet on a deck spanning both carriageways. The cross sections in
`campus-highways.js` follow the aerial and 3D surfaces on sheet 7-NE-22D.
The north end blends into the existing hospital roundabout. The two
southern ends meet the wider terrain model in `campus-foothills.js`.

The [2026 forecourt photo](https://commons.wikimedia.org/wiki/File:UniversityStationPTI2026.jpg)
and [view across the covered walk](https://commons.wikimedia.org/wiki/File:Ma_Liu_Shui_Public_Transport_Interchange.jpg)
show the yellow crossings, railings, minibus queues and the approach to the glass doors.
The apron, vehicles and islands share one layout in `campus-motion.js`. The straight
ranks follow the aerial at a slope of 0.24 scene units south per unit east.
The [walking graph](data/cuhk-walks.md#university-station-and-cheng-yu-tung-building)
follows the staggered crossings. The station end is shortened to meet the existing
Exit B model.

The [April 2025 taxi photo](https://commons.wikimedia.org/wiki/File:Ma_Liu_Shui_Public_Transport_Interchange_2025_04_part2.jpg)
puts the green rank next to the medical centre and the red rank beside the
pick-up lane. The paired broken lines, give-way triangle, short crossing and
shelter frames follow that view. The [2025 boarding view](https://commons.wikimedia.org/wiki/File:Ma_Liu_Shui_Public_Transport_Interchange_2025_04_part1.jpg)
and [elevated photo](https://commons.wikimedia.org/wiki/File:Ma_Liu_Shui_Public_Transport_Interchange.jpg)
show the 87K at the curved kerb, tactile branches, the fluted canopy with a
central drain, and the two shorter bus roofs. The bus lanes follow the
[2016 view](https://commons.wikimedia.org/wiki/File:MaLiuShuiPTI_2016.jpg)
and [2019 view](https://commons.wikimedia.org/wiki/File:Ma_Liu_Shui_Public_Transport_Interchange_28-11-2019.jpg).
The 807K and 807A represent two of the
[minibus services](https://data.etagmb.gov.hk/stop-route/20002275) seen in
the 2026 photo. The taxi roofs curve over the waiting strips. Their ribs,
railings and bins sit back from the tactile paths and the crossing.

The animation holds the weekday 08:48 Hong Kong time service frequencies
constant throughout a five-minute loop. The [Transport Department GTFS](https://static.data.gov.hk/td/pt-headway-en/gtfs.zip)
weekday service 287 lists 5 minutes for 272K, 10 for 272A and 87K and 20 for
289K at that time. The [807A](https://data.etagmb.gov.hk/route/NT/807A) and
[807K](https://data.etagmb.gov.hk/route/NT/807K) list 6–8 minutes. Compressing
these intervals by four gives 75, 150, 300 and 90–120 seconds respectively.
The vehicles slow for bends and accelerate away from the stands at normal
speed. The loop represents local circulation as far as the roundabout.
Taxi frequency, vehicle liveries, departure offsets and 1.8-second queue
reactions are illustrative. Lighting presets and live services do not change this loop.

### Waiting and boarding

The [13:46:32](https://commons.wikimedia.org/wiki/File:HK_STD_沙田_Sha_Tin_馬料水_Ma_Liu_Shui_PTI_澤祥街_Chak_Cheung_Street_KMB_bus_87K_stop_June_2025_R12S_19.jpg),
[13:46:38](https://commons.wikimedia.org/wiki/File:HK_STD_沙田_Sha_Tin_馬料水_Ma_Liu_Shui_PTI_澤祥街_Chak_Cheung_Street_KMB_bus_87K_stop_n_CUHK_Medical_Centre_June_2025_R12S.jpg) and
[13:46:55](https://commons.wikimedia.org/wiki/File:HK_STD_沙田_Sha_Tin_馬料水_Ma_Liu_Shui_PTI_澤祥街_Chak_Cheung_Street_bus_station_n_Cheng_Yu_Tung_Building_June_2025_R12S.jpg)
photographs from 8 June 2025 show the same 87K beside CYT over a 23-second
span. At [13:47:27](https://commons.wikimedia.org/wiki/File:HK_STD_沙田_Sha_Tin_馬料水_Ma_Liu_Shui_PTI_澤祥街_Chak_Cheung_Street_KMB_bus_stop_June_2025_R12S_23.jpg)
a different 87K is at the covered ST904 stop. In the simulation the 87K
waits with doors closed in the outer rank, moves to the curve and opens
there. A blue minibus has its door open at 13:46:38 and 13:46:55.
The pink and white minibus is open at 13:46:38 and again at
[13:47:01](https://commons.wikimedia.org/wiki/File:HK_STD_沙田_Sha_Tin_馬料水_Ma_Liu_Shui_PTI_澤祥街_Chak_Cheung_Street_green_minibus_stop_n_CUHK_Medical_Centre_June_2025_R12S_02.jpg). The 24-second fully open interval allows for that
23-second span. Camera timestamps establish two observed states. The
door could have closed and reopened between the photographs.

Earlier photos from 29 August 2013 show the 272K at its stand from
[18:50:59](https://commons.wikimedia.org/wiki/File:HK_馬料水_Ma_Liu_Shui_渾祥街_Chak_Cheung_Street_Bus_Terminus_evening_Aug-2013_KMBus_272K_282K_stop.JPG) to [18:51:47](https://commons.wikimedia.org/wiki/File:HK_馬料水_Ma_Liu_Shui_渾祥街_Chak_Cheung_Street_Bus_Terminus_evening_Aug-2013_KMBus_272K.JPG) and the 289K from
[18:50:43](https://commons.wikimedia.org/wiki/File:HK_馬料水_Ma_Liu_Shui_渾祥街_Chak_Cheung_Street_Bus_Terminus_evening_Aug-2013_KMBus_289K_minibus_stop_sign.JPG) to [18:51:14](https://commons.wikimedia.org/wiki/File:HK_馬料水_Ma_Liu_Shui_渾祥街_Chak_Cheung_Street_Bus_Terminus_evening_Aug-2013_KMBus_289K_head.JPG). Use these as historical checks
on total stand time. The animation models boarding separately from
the longer wait between services.

In a [KMB video at Yen Chow Street, Sham Shui Po](https://commons.wikimedia.org/wiki/File:KMB_Route_286D_first_service_(20250526175451).webm),
the double-decker preceding the featured service starts opening at about
02:09.6. Sampling every 0.2 seconds puts the doors fully open at 02:10.8,
starting to close near 02:27.0 and shut at 02:29.0. At 0.1-second intervals
the horizontal separation between its headlight and the fixed red stop
marker first increases steadily near 02:31.2. The resulting delay before
movement is about 2.2 seconds. The amber lamp brightens near 02:29.0,
02:30.2 and 02:31.3. The model uses a 1.15-second period, with a cool
step light while the door is open. The University Station walk does not
show a complete boarding cycle. All times below are estimates in seconds.

| Vehicle | Settle | Open | Fully open | Close | Closed before moving | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bus | 0.4 | 1.2 | 16.2 | 2.0 | 2.2 | 22.0 |
| Minibus | 0.5 | 1.5 | 24.0 | 1.5 | 1.5 | 29.0 |

Run `node tools/verify_campus_motion.mjs` for a full cycle at 60 Hz.
The clearance checks include the vehicle bodies, the CYT hold and
the positions and speeds at which the doors can open.

### Cheng Yu Tung Building lobby

The [2018 Business School plan](https://www.bschool.cuhk.edu.hk/wp-content/uploads/Grad18_CYT-Floor-Map.jpg)
shows Levels 1 and 2 with no printed scale. The [CUHK accessibility schedule](https://wacc.osa.cuhk.edu.hk/wp-content/uploads/SENS/accessibility-accessible-entrance-lower.pdf)
places the main entrance on Level 1. Four lift openings, two column
centres and two stair corners align the two drawings to within 0.8 pixels
on the original 862 × 515 image. To convert a Level 1 pixel to Level 2,
multiply both coordinates by 1.083 and add (−48.24, 250.75).

For scale, fit the curved Level 2 façade to the [Lands Department 3D-BIT](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637306559892_42396)
outline B39736303420106013 on sheet 7-NE-22C. Varying the traced span,
orientation (±0.5°) and fit tolerance across 36 fits gave 0.090–0.097 m/px
on Level 2 and 0.097–0.105 m/px on Level 1. These ranges describe fit
sensitivity only. Wall setbacks and changes since the survey remain
possible. The model uses rounded estimates of 0.094 and 0.10 m/px.

| Feature | Source and position in pixels | Model |
| --- | --- | --- |
| Clear stair width | Level 1 y = 42–112, Level 2 y = 297–372 | 7 m |
| White column from stair corner | Level 1 (583,124) relative to (607,112) | 2.4 m along, 1.2 m across |
| Lift centres | Level 1 x = 338, 302, 275, 248 | 3.6, 2.7 and 2.7 m intervals |
| Typical lift opening | Level 1 about 12 px | 1.2 m |

The exterior retains the campus survey transform. The lobby fits between
the existing door and lift anchors. The wider second opening accommodates
the moving lift and walk trigger. The hall is compressed across its width
and the bench recess is shallower than in the footage.

The [stair photograph](https://www.bschool.cuhk.edu.hk/wp-content/uploads/MBA-stair-art-e1527144873785-1.jpg)
and Level 2 plan show 16 lower risers, a landing, 13 upper risers and two
interior handrails. [Looking upstairs](https://www.bschool.cuhk.edu.hk/wp-content/uploads/278_CYT-interior.jpg)
and [toward the entrance](https://www.bschool.cuhk.edu.hk/wp-content/uploads/CYT_2000x1125.jpg)
show the white column beside the glazed stair. The model omits temporary
event booths and stair artwork. Riser height, tread depth, the landing
and the simplified upper gallery are estimates.

The [station approach](https://www.youtube.com/watch?v=L4axLBhOnk4)
and [walk to the lifts](https://www.youtube.com/watch?v=ONuqnSEsL64)
guided the entrance mats, stair glazing, stone floor, timber soffit, lighting,
columns and stainless lift surrounds. The column and adjacent display set
the relative widths at the bench recess. The lift hall end wall, screen
and row of six queue posts use proportions from the approach to the bank.
A perspective fit to four approach frames assumes a 3.36 m clear ceiling
and gives a 2.69 m typical lift spacing, a 4.64 m end wall and a 1.32 m
waiting area depth out from the lift bank. Frame 02 places the wheeled
cabinets about 5–9 m from the end wall, with tops about 1.13 m above the
floor. The six posts follow the spacing in frame 04 (about 0.37 m).
The staggered stone pattern follows the grout lines in frame 03. The [Business School](https://www.bschool.cuhk.edu.hk/cuhk-business-school/venues-and-facilities/#ees)
identifies the Executive Education Suite on the ground floor. The open
second lift and its G/F trigger share the cabin position and moving door gap.
Roof slopes, furniture positions, lobby dimensions and the wall return behind
the lift are estimates. The in-cabin rail and mirror follow the open-door
frame. The mirror approximates nearby cabin surfaces only.

The [Lands Department 3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261)
tiles 7-NE-22C-10 and 7-NE-22D-6 resolve two longer taxi roofs, two short bus shelters
and the entrance canopy at 11.9 mPD. The model allows extra headroom under the
shelters for Ground view. The [3D-BIT](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637306559892_42396)
sheets 7-NE-22C and 7-NE-22D put the main CYT roof at 77.1 mPD, 70.5 m above
the 6.6 mPD base. The wing and terrace reach 57.6 and 34.5 mPD. The four
plan outlines come from `scene/lae-cyt-footprint.json`. Pedestrian link 150008690
sets the entrance angle. The door leaves, internal layout and façade details are
estimates from photographs and the existing walkthrough.

## Ho Tim Building

[CUHK's corner view](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/55.jpg) shows five small windows on a square stair tower. The [AVSU entrance photo](https://www.avsu.cuhk.edu.hk/cache/img/3cbb8a6c2b6a944ffe286ebd8e45c07d.jpg) shows steps, a deep rectangular canopy and a grid of classroom windows. The model uses the full outline of survey 267054 and its 26.5 m height above the 23.6 m base. The teaching block, low wing and roof details are estimated from those photos and the aerial. Both the Pond Crescent steps and the north approach remain in the walk graph.

## Other levels

The [official central campus schedule](https://wacc.osa.cuhk.edu.hk/wp-content/uploads/SENS/accessibility-accessible-entrance-central.pdf) lists G/F and 9/F at Mong, LG/F and 3/F at Lee Shau Kee, and a separate G/F approach via the car park at Ho Sin-Hang. The [Faculty of Law arrival map](https://www.law.cuhk.edu.hk/app/wp-content/uploads/2024/02/map_cuhklaw_20180126.jpg) shows the approach to Lee Shau Kee. Neither maps the indoor turns. The [Shaw hostel description](https://www.shaw.cuhk.edu.hk/en/node/427) confirms the bridge between the two residential blocks. The simulated lift in the low block remains approximate. The [tactile path schedule](https://wacc.osa.cuhk.edu.hk/accessibility-tactile-path_new/) identifies a 10/F path at Chan Chun Ha without specifying an indoor through route.

## Verification

Run `python tools/verify_shuttle_tours.py` in the Chromium test environment. The Ground view checks walk each section in both directions using keyboard and touch input, test the lobby walls, use every lift destination and check the existing building starts. Run `node tools/verify_openings.mjs` for the rendered doorway and adjacent walls. Use `node tools/verify_surfaces.mjs` and `node tools/verify_connections.mjs` for independent deck, clearance and outdoor graph checks.
