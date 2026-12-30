# Ma On Shan

Open **Places → Ma On Shan town** or the [town overview](?view=ma-on-shan-town).
Follow the Tuen Ma Line from [Tai Shui Hang](?view=tai-shui-hang-station)
through [Heng On](?view=heng-on-station) and [Ma On Shan](?view=ma-on-shan-station)
to [Wu Kai Sha](?view=wu-kai-sha-station). The same menu has nine estate views.
The original waterfront and its 20 estate shortcuts are still available.

### Walk the connecting bridges

Choose **Places → Ma On Shan town** and open either of these views. Select
**Ground view**, then the named start to begin on the upper deck.

* [Ma On Shan Plaza footbridges](?view=ma-on-shan-bridges) starts facing
  the station and MOSTown. Turn back to follow the curve toward the two
  plaza entrances. The western crossing has stairs down to the pavement.
* [Double Cove footbridge](?view=wu-kai-sha-bridge) starts facing Wu Kai
  Sha Station and Lake Silver. The short branch on the right leads down
  to the street.

Tapping a covered span also selects the upper level. Walking beneath it
keeps you on the pavement.

### Walk the station passages

Open a station from **Places → Ma On Shan town**, select **Ground view**,
then select the station name. Follow the dark floor strip through the public hall.

* [Heng On](?view=heng-on-station) starts on the Heng On Estate side.
  Go down the stairs and turn left at the bottom for the A–B passage.
  Continue round the bend for the western stairs. Exit C has a separate
  street-level approach.
* [Tai Shui Hang](?view=tai-shui-hang-station) starts on the Chevalier
  Garden side. Descend and turn left toward the hall and Kam Tai Court.
  The two sides have six stair or ramp connections in total.
* [Ma On Shan](?view=ma-on-shan-station) and
  [Wu Kai Sha](?view=wu-kai-sha-station) start upstairs. Walk past the gates
  for the shopping galleries, or turn around for the footbridges.

### From the fare gates to the platforms

At any of the four stations, select **Ground view → Start at fare gates**
for a direct start. Walk forward through the wide gate with green lights.
Follow the dark strip into the open lift. The walk is longest at Tai Shui
Hang, about 97 m. Choose **Lift to Platforms** and step out, then turn
left or right to explore either side of the island. Return to the lift
and choose **Lift to Concourse** to go back. Heng On also offers **Exit C**.

The lift changes levels immediately. Fare payment and shop interiors are
omitted. These walks are for exploration and may include private areas.
Directions and shuttle planning still cover CUHK.

### Ride between stations

From the platform, choose a direction toward **Wu Kai Sha Station** or
**Tai Shui Hang Station**. You can also select **Ground view → Ride MTR**
at any of the four station views to start on the island. Choosing a train
skips the wait and places you facing an open door. Walk forward through
the platform gate and into the carriage. The train departs once you are
clear of the doorway. **Board train** can walk you in and turn you toward
the aisle.

Use **WASD**, the arrow keys or the touch joystick to walk. Drag to turn.
Follow the aisle through the flexible gangways between all eight carriages.
The panel shows your current carriage. The driving cabs at the ends stay closed.

The train stops at every station. Walk out through any open door on the
platform side, even in a different car. **Get off** guides you along the
aisle and out through the nearest doorway. You can also stay aboard and
continue at intermediate stops. **Skip to next stop** advances just one
leg. On a keyboard, **E** activates the first available action.

The model runs two independent eight-car shuttles on the four-station
section. Each reverses on its own track at the edge of this simulation.
Tai Shui Hang is the limit of the model. Real Tuen Ma Line services continue
beyond it. The running times and turnbacks are illustrative.
The train waits for your choice at each stop.

The track mesh and moving carriages share the same smoothed alignments
and viaduct gradient in [tuen-ma-line.js](tuen-ma-line.js). Track centres
ease onto parallel tangents along the platform edges. The five pairs of
doors per side on each car share the platform gate positions in
[station-walks.js](station-walks.js). The platform boundary opens only at
aligned doors on a stationary train. Each gangway and the walking camera
interpolate between the same two moving car ends on curves and grades.
Walk straight to pass the centre poles on the nearer side. Sidestep into the
standing recess in cars 3 and 6. The automatic exit also follows the aisle
past the poles before turning across the sill.

### C-Train interior references

Each simulated train represents a **CRRC Changchun C-Train** used on the
Tuen Ma Line. Other types also run on the real line. Reference photographs
are linked here and are not loaded by the map.

* [Saloon](https://commons.wikimedia.org/wiki/File:MTR_EWL_C-Train_(9).JPG)
  and [seating bay](https://commons.wikimedia.org/wiki/File:MTR_EWL_C-Train_(13).JPG)
  show the pressed metal pans, red pads, split yellow grips, overhead
  bars, blue loops and dark flooring.
* [Sliding doors](https://commons.wikimedia.org/wiki/File:MTR_EWL_C-Train_(8).JPG)
  and [door head](https://commons.wikimedia.org/wiki/File:EWL_C-Train_display1_201707.jpg)
  show the black seals, rounded window corners and striped edges.
* [Articulation](https://commons.wikimedia.org/wiki/File:MTR_EWL_C-Train_(5).JPG)
  shows the grey shrouds, sill plates and lighting over the passage.
* The [fleet description](https://zh.wikipedia.org/wiki/港鐵屯馬綫中國製列車)
  gives a 24.136 m intermediate module, 920 mm joint, five door pairs
  and multipurpose areas in cars 3 and 6. The model repeats that module
  at the driving ends and uses a common 192 m island length, centred on
  the previous platform axes. Door pitch, end benches, position of the
  standing recess and walking clearances are estimates. The screens use
  plain panels. No passengers or advertising are included.

## Sources

* [Lands Department, HKSAR Government, Building](https://portal.csdi.gov.hk/csdi-webpage/dataset/landsd_rcd_1637211194312_35158)
  provides footprint rings and heights. The extension combines 806 additional
  building parts, including podiums, low-rise village buildings and 109 parts
  taller than 42 m, with the [existing waterfront](data/ma-on-shan.json).
* [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  ODbL, via the [Geofabrik Hong Kong extract](https://download.geofabrik.de/asia/hong-kong.html),
  provide road and path alignments, tracks, crossing spans, parks, sports
  pitches, school grounds and the inlet near Whitehead.
* The [Lands Department imagery service](https://mapapi.geodata.gov.hk/)
  was used to compare building outlines, street corridors and both tracks
  at zooms 17 and 19 around all four stations and zoom 18 in the town centre.
  The MTR street maps for [Tai Shui Hang](https://www.mtr.com.hk/archive/en/services/maps/tsh.pdf),
  [Heng On](https://www.mtr.com.hk/archive/en/services/maps/heo.pdf),
  [Ma On Shan](https://www.mtr.com.hk/archive/en/services/maps/mos.pdf) and
  [Wu Kai Sha](https://www.mtr.com.hk/archive/en/services/maps/wks.pdf)
  give the surrounding street and estate context.

### Station layouts and photo references

The station plans distinguish the unpaid connections from the platforms.
The photos inform the appearance of the stations and surrounding podiums.
The renderer uses local geometry and loads no photographs.

* [Ma On Shan layout](https://www.mtr.com.hk/archive/en/services/layouts/mos.pdf),
  [Exit A1](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Station_Exit_A1_2021_07_part1.jpg),
  [Exit A2](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Station_Exit_A2_2021_07_part2.jpg),
  [Exit B](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Station_Exit_B_2021_07_part3.jpg),
  [bridge view](https://commons.wikimedia.org/wiki/File:HK_STD_MOS_馬鞍山站_Ma_On_Shan_MTR_Station_bridge_view_January_2023_Px3.jpg)
  and [Bayshore Towers](https://commons.wikimedia.org/wiki/File:Bayshore_Towers_2017.jpg).
* [Wu Kai Sha layout](https://www.mtr.com.hk/archive/en/services/layouts/wks.pdf),
  [exterior](https://commons.wikimedia.org/wiki/File:Wu_Kai_Sha_Station_2021_04_part2.jpg),
  [Exit A1](https://commons.wikimedia.org/wiki/File:Wu_Kai_Sha_Station_Exit_A1_2021_07_part1.jpg),
  [Double Cove Place](https://commons.wikimedia.org/wiki/File:Double_Cove_Place_Outside_view_201511.jpg)
  and [Lake Silver](https://commons.wikimedia.org/wiki/File:Lake_Silver_Entrance_2017.jpg).
* [Heng On layout](https://www.mtr.com.hk/archive/en/services/layouts/heo.pdf),
  [exterior](https://commons.wikimedia.org/wiki/File:Heng_On_Station_exterior_2025_10_part1.jpg)
  and [pedestrian subway](https://commons.wikimedia.org/wiki/File:Heng_On_Station_Pedestrian_tunnel_2025_10_part1.jpg).
* [Tai Shui Hang layout](https://www.mtr.com.hk/archive/en/services/layouts/tsh.pdf),
  [exterior](https://commons.wikimedia.org/wiki/File:Tai_Shui_Hang_Station_exterior_2025_10_part2.jpg)
  and [Exit B](https://commons.wikimedia.org/wiki/File:Tai_Shui_Hang_Station_Exit_B_2025_10_part2.jpg).

Additional references for the public halls, gates, paving, lighting and walls
include [Ma On Shan gates](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_gate_02-03-2020.jpg),
[Wu Kai Sha concourse](https://commons.wikimedia.org/wiki/File:Wu_Kai_Sha_Station_concourse_2025_10_part2.jpg),
[Wu Kai Sha Exit B](https://commons.wikimedia.org/wiki/File:Wu_Kai_Sha_Station_Exit_B_2021_07_part3.jpg),
[Heng On Exit A](https://commons.wikimedia.org/wiki/File:Heng_On_Station_Exit_A_2025_10_part1.jpg),
[Heng On Exit C](https://commons.wikimedia.org/wiki/File:Heng_On_Station_Exit_C_2025_10_part1.jpg),
[Heng On concourse](https://commons.wikimedia.org/wiki/File:Heng_On_Station_concourse_2025_10_part2.jpg),
[Tai Shui Hang Exit A](https://commons.wikimedia.org/wiki/File:Tai_Shui_Hang_Station_Exit_A_2025_10_part1.jpg)
and [Tai Shui Hang concourse](https://commons.wikimedia.org/wiki/File:Tai_Shui_Hang_Station_concourse_2025_10_part2.jpg).

Platform references include [Ma On Shan](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Station_platforms_2021_07_part1.jpg),
[Heng On](https://commons.wikimedia.org/wiki/File:Heng_On_Station_platforms_2025_10_part1.jpg),
[Tai Shui Hang](https://commons.wikimedia.org/wiki/File:Tai_Shui_Hang_Station_platforms_2025_10_part2.jpg)
and two views of Wu Kai Sha
([island](https://commons.wikimedia.org/wiki/File:Wu_Kai_Sha_Station_platforms_2025_10_part1.jpg),
[canopy](https://commons.wikimedia.org/wiki/File:Wu_Kai_Sha_Station_platforms_2025_10_part4.jpg)).

## Geometry and limits

The platform axes follow the station roofs and tracks. The paid corridors,
gate spacing, lift positions, platform widths and vertical separations are
estimates. The model simplifies each journey to one open gate lane and
one lift connecting the concourse and island. Heng On’s separate Exit C
uses an intermediate landing on the same lift in this model. The photos
guide the column colours, floor markings, lighting and platform barriers.
The four stations use the same 1.62 m eye height in local metres.

For the lower walks, the MTR plans establish the station connections and
fare boundaries. Passage centrelines follow OSM ways 41888466, 407671787–88,
779024420 and 1179640818 at Heng On, and 191392939, 407671786, 407671790
and 258736884 at Tai Shui Hang. The surface positions were compared with
Lands Department imagery. Aerial views cannot establish tunnel depths.
The model uses a common floor 4.06 m below the walking surface. Stair counts,
landings, hall widths, gate positions and the approach to Exit C are illustrative.
The western Heng On stair is offset slightly to clear the adjacent building.
All nine shafts use the same outlines for the cuts in the land and tunnel roof.
Map taps can start on a descent or at street level. Hidden passages are excluded from picking.


The [town data](data/ma-on-shan-town.json) uses east and south metres from
114.2045° E, 22.4352° N in HK1980 Grid. Each block stores height, an exterior
ring and, for tall buildings, the centre and radius of a roof screen. Heights
use TopHeight minus BaseHeight. Podiums and blocks share the waterfront's
level base. The mountain mesh eases down behind the development. Retaining
walls, sloping streets, grade-separated highways and podium levels are
simplified. The station roof forms, viaduct clearances, façades, road widths,
paint and tree positions are illustrative. Some paths stop at deck edges
or where the source continues inside a building.

The upper walks share one modelled elevation, 6.5 m above the shelf.
The station slabs and rails rise to clear this level. Stair pitches, passage
widths, shopfronts and short links inside podiums are approximations.
The deck boundaries are the union of all connecting spans. Door openings
are cut at passage height wherever this union crosses an exterior wall.
The Double Cove Place roof uses its surveyed 16.1 mPD top to allow for the
rise from street level to its 8 mPD site.

## Rebuild

With Python, osmium, pyproj and Shapely 2.1, run
`python tools/bake_ma_on_shan_town.py hong-kong.osm.pbf /path/to/tiles`
from this directory. Inputs can change with source revisions.

For the tiles, save the JSON from [Building layer 0](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/FeatureServer/0)
as `blockE_S` per 800 m square. Use E = 1600, 2400, 3200, 4000 and
S = 0, 800, 1600, 2400, 3200 where 2400 < E + S < 6650. Query a grid
envelope from (839112 + E, 832867 − S − 800) to (839112 + E + 800, 832867 − S)
with input and output SR 2326, geometry precision 1 and fields OBJECTID,
TopHeight, BaseHeight, BuildingNameEN and Status. Check for truncated tiles.
The baker deduplicates overlapping returns, excludes existing towers and
clips the walking surfaces around the exterior rings. Only the baked JSON
is loaded by the map.


Run `python tools/bake_ma_on_shan_bridges.py` after either building layer
changes. The baker combines the ten town spans with connecting lines
based on OpenStreetMap ways 1111439592–95, 1111439607–09, 1111439613–14
and 1227106566. The stair approaches follow ways 556465800, 556481891,
169227783 and 169227822. Verify both directions in `verify_tolo_harbour`
in [the desktop and touch regression](tools/verify_shuttle_tours.py).

### The four podiums around Ma On Shan Station

[Station view](?view=ma-on-shan-station) looks between **Sunshine City**
on the left and **Bayshore Towers** and **Ma On Shan Centre** on the
right. **The Tolo Place** is beyond the western end of the station.
The apartment bays begin above their respective podiums. Each follows
the existing surveyed wall returns. The repeated units, furnishings,
planting species, cladding and storey divisions are interpretations.

[Terrace details](ma-on-shan-centre.js) use metres along and across Sai
Sha Road from (2792, 1151) in map coordinates, rotated by −0.301 radians.
The roofs are survey blocks 22, 194, 215 and 220. Position checks use
[Lands Department imagery](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428503/228618.png)
at zoom 19. The garden paths and pools are decorative private amenities.
The eastern pair of courts is tennis sized. The western pairing measures
about 13 by 6 m per court, so the badminton markings are inferred.
Shadows cover parts of the planting and the pool outlines.

* [Sunshine City from above](https://commons.wikimedia.org/wiki/File:Sunshine_City_202010.jpg)
  and [Phase 4 at street level](https://commons.wikimedia.org/wiki/File:Sunshine_City_Phase_4_(little_distance).JPG)
  show the warm vertical apartment piers above the curved retail frontage.
* [Bayshore Towers](https://commons.wikimedia.org/wiki/File:Bayshore_Towers_2017.jpg)
  shows the freeform pool, open white pergola, garden pavilions and
  horizontal glazing along the On Chun Street frontage.
* [Ma On Shan Centre](https://commons.wikimedia.org/wiki/File:HK_MOS_MaOnShanCentre.jpg)
  and [The Tolo Place](https://commons.wikimedia.org/wiki/File:HK_SunshineCity_ToloPlace.JPG)
  inform the window bays and concrete finishes.

### Sunshine City and On Shing Street Garden

From Ma On Shan Station in Ground view, follow the Phase 4 gallery south
across On Luk Street. The first lift and stairs on the left lead down to
the garden. The open ramp on the right at the clock curves back through
the trees to the garden paths. Continue straight across On Shing Street
for the Phase 3 and Phase 1 entrances and a second street lift.

The [MTR location map](https://www.mtr.com.hk/archive/en/services/maps/mos.pdf)
and [Lands Department imagery](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/857012/457241.png)
show the crossings and the curved return. A [2017 view from the garden](https://commons.wikimedia.org/wiki/File:Sunshine_City_Phase_1%262_201707.jpg)
shows the clock gable, pale pink roof, square posts and dark rails.

* OpenStreetMap ways 1111439596, 169227813 and 169271461 give the
  gallery and covered bridge axes. The 167 m route includes the stretch
  inside Phase 4. The two southern entrances lead into short lobbies.
  The model stops 3.2 m inside each doorway.
* Ways 169271435 and 620136041 give the 75 m ramp. The stairs follow
  ways 169271443 and 463370174 with the upper landing shifted about
  1 m north to clear the return flight. Ways 1208114198 and 1208113776
  lead to the lifts at nodes 11194353424 and 11194351186 respectively.
* The deck height, ramp gradient, stair geometry, pier spacing and
  roof details are estimates. The piers leave room for the paths
  and roads below. The regression walks through both doors, descends
  the ramp, climbs the stairs and uses both lifts in each direction.

### On Chun Street and the park entrance

From the station the covered bridge now leads through Ma On Shan Plaza,
under the oval skylight and across On Chun Street. Turn left for the stairs
or the ramp and right for the lift. The lift links only the street and the
footbridge. The two rail lifts inside the nearby elevated stations continue
to operate independently.

* [Bayshore Towers from the park](https://commons.wikimedia.org/wiki/File:Bayshore_Towers_2017.jpg)
  shows the crossing entering the white podium below the swimming pool.
  [The plaza interior](https://commons.wikimedia.org/wiki/File:HK_MOS_Plaza_VOID.jpg)
  shows the tiled diamonds, balconies and radial glazing. The upper shops,
  tile pattern, clearance and interior circulation are schematic.
* Lands Department imagery at zoom 19 establishes the deck and return
  beside the street. OpenStreetMap ways 1111439610, 1278202178–79,
  1051024246, 150664609, 514603436, 1194667418, 1216068716 and 1216068718
  supply the walk alignment, including the parts below trees. Lift node
  [14519036016](https://www.openstreetmap.org/node/14519036016) and ways
  1597317528–29 locate the two lift approaches. Heights, railings, lift
  enclosure, ramp gradients and the link to the lawn are approximations.
* The upper slab and the opening under the skylight are baked together.
  The stairs and covered return ramp share their geometry with the Ground
  view walk surfaces. The regression walks the complete route via the
  stairs and back via the ramp. It also checks the lift in both directions.

### Library and sports centre at 14 On Chun Street

The [public library](?view=ma-on-shan-library) and the
[sports centre](?view=ma-on-shan-sports-centre) share a square. From the
park stairs beneath the On Chun Street bridge, follow the pavement west.
The paths reach the glass entrance fronts. The short connector above the
square is shown from outside only.

* [Library overview](https://commons.wikimedia.org/wiki/File:HK_MOS_PublicLibrary_Overview.JPG)
  shows the round stone-clad volume, glass-block band, low entrance
  canopies, seating and the connector. [Reading area](https://commons.wikimedia.org/wiki/File:HK_MOS_PublicLibrary06.jpg)
  shows the recessed ground-floor windows.
* [Sports centre entrance](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Sports_Centre_2025.jpg)
  shows dark glazing at the corners, grey stone walls, a projecting lobby
  and clerestory. [Pool overview](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Swimming_Pool_2017.jpg)
  shows the end profile of the roof and raised spine.
* [The civic model](ma-on-shan-civic.js) retains the foundation outlines
  of shore blocks 6 and 45 and the side buildings of town blocks 551 and
  557. The roof crests are 26 and 20 m on the map datum. The central
  ridge, four roof vents and round reading room were checked against
  Lands Department imagery at zoom 19. The eave heights, tile courses,
  shape of the glazing and furniture are visual approximations.
* Pavements use OpenStreetMap ways 1216068716, 514603437 and 163967086.
  The link follows way 1051024247. The two short walks across the open
  paving to the façades are estimated from the entrances in the photos.

### On Chun Street

[The street mesh](on-chun.js) follows the two arms of On Luk Street and
On Chiu Street to the one-way loop at the two primary schools. Road edges,
the planted divider, lowered kerbs and broken lane lines are cut from a
single set of polygons. To rebuild [the data](data/on-chun.json) run
`python tools/bake_on_chun.py` with Shapely 2.

* OpenStreetMap contributor way IDs and the local coordinates used for
  each centreline are in [the generator](tools/bake_on_chun.py).
  The junctions, central refuges and shape of the school loop were
  compared with Lands Department imagery at zoom 19. Seven pedestrian
  crossings are connected, including both staggered crossings at On Chiu
  Street. The unmarked crossing east of the bus stop has no stripes.
* [Ma On Shan Park](https://www.openstreetmap.org/node/2621926076)
  and the adjacent [boarding point](https://www.openstreetmap.org/node/11847506424)
  are modelled with shared cover. The exact canopy, paving widths, island
  returns, signal positions and paint spacing are estimates. The signals
  are static scenery.

### Ma On Shan Swimming Pool

The [swimming complex](ma-on-shan-pool.js) uses the roof corners of
shore block 44, the support buildings of town blocks 261, 296, 333 and
443 and a curved entrance canopy replacing 555. The ticket plaza walk
follows OpenStreetMap way 150664636 from the path between the sports
centre and park. The final approach across the plaza is estimated and
stops outside the paid enclosure.

* [LCSD facility list](https://www.lcsd.gov.hk/clpss/en/webApp/Swimming.do?swpId=34)
  gives 50 × 25 m for the main pool, 25 × 11 m for training and
  20 × 12 m for both teaching pools. OpenStreetMap ways 150664416,
  150664652, 150664667, 150664668 and 150664679 give the pool deck
  and basin outlines, checked against Lands Department aerial imagery
  at zoom 19.
* [Overview](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Swimming_Pool_2017.jpg)
  shows the five seating sections, yellow roof, lane markings,
  waterslides and parasol court. The columns, slide bends, launch
  heights and small play features are approximations from that view.
* [Entrance](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Swimming_Pool_Entrance_2012.jpg)
  shows the blue masts and radial framing, gold fascia and glass blocks.
  The photo dates from 2012. Exact finishes may have changed.

### Ma On Shan Park and maze

[LCSD layout](https://www.lcsd.gov.hk/en/parks/mosp/layout.html) ·
[Outdoor facilities](https://www.lcsd.gov.hk/en/parks/mosp/facilities/outdoor.html) ·
[Park gallery](https://www.lcsd.gov.hk/en/parks/mosp/gallery.html) ·
[Entrance](https://commons.wikimedia.org/wiki/File:HK_MaOnShanPark_MainEntrance.JPG) ·
[Maze](https://commons.wikimedia.org/wiki/File:HK_MOS_Park_Adventure_Maze.jpg).

* The central lawn, playgrounds, tai chi canopy, fitness areas, floral
  planting and mining exhibit follow the official park plan. The aerial
  image at zoom 19 shows the lawn and maze clearly. Under trees the
  layout is from the plan and OpenStreetMap. Individual fittings, play
  equipment, planting and lighting are representative.
* [Park data](data/ma-on-shan-park.json) is in the local survey frame.
  The numeric keys in paths, maze and areas refer to OpenStreetMap
  ways. The lawn path is 554484441. The ticket plaza and civic square
  connect at 150664501 and 150664576. The short approach across the
  gate plaza is interpolated from the entrance photo to the pavement
  around the bridge and bus stop.
* The raised garden uses the turns and intersections of ways 1194667409
  and 1194667411–16. The three stairways are the outer ends of ways
  554493935–37. In the maze list, entries 0–2 continue those lines at
  the top landing. The planter walls fill the space between paths,
  leaving approximately 1.8 m clear. Rise, wall sections, ramp grade and
  step counts are estimates. These are virtual walks, not certification
  of an accessible route.

### Sai Sha Road at Ma On Shan Station

* [Station street view](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Station_Sai_Sha_Road.jpg)
  shows the ribbed eave, green fascia, terracotta and white mechanical
  bays, roadside palms and white footbridge cladding.
* [View from the bridge](https://commons.wikimedia.org/wiki/File:HK_STD_MOS_馬鞍山站_Ma_On_Shan_MTR_Station_bridge_view_January_2023_Px3.jpg)
  shows the curb lane, shelter profile, barrier and bus access. Boarding
  locations follow OpenStreetMap nodes 2640715103–07 and 4337103516–21.
  Each group shares cover in the model. The exact number of individual
  canopy modules is uncertain. Street furniture is representative.
* [Ma On Shan Town Centre Public Transport Interchange](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Town_Centre_Public_Transport_Interchange_2025.jpg)
  shows concrete piers, islands, overhead beams, ducting and railings.
  The sheltered roads follow the mapped aisles within way 1258961127.
  Exact pier spacing and walking lines are approximations. The ground
  floor opening in MOSTown ends below the existing upper gallery.
* [The road generator](tools/bake_sai_sha.py) uses station metres from
  [the podium transform](ma-on-shan-centre.js) and Shapely 2. Through
  roads, ramps, boarding bays and the private drive under the tracks
  form a single polygon network. Aerial checks use the Lands Department
  zoom 19 mosaic. The station and both malls conceal parts of the road.

### The two Sai Sha Road junctions

The approaches at On Luk Street and On Chiu Street use the same station
frame and [generator](tools/bake_sai_sha.py). They continue to the
existing roads and stop at the two north seams from the On Chun Street
bake. The west slip lanes follow OpenStreetMap ways 150664430–31 and
150664456–57. The southeast approach is Ma On Shan Road.

* On Luk north uses the crossing points 5368134026 and 12379333985.
  South of the MTR the four sections use 7273731520, 7273731522,
  1635556721 and 12379333986. The On Chiu crossing uses 6275421620
  and 6275421618. Curb lines, lane transitions and the yellow stripes
  are aligned to the Lands Department zoom 19 mosaic where visible.
  The elevated line obscures parts of Sai Sha Road. Pole positions
  and lane paint spacing are estimates.
* The marked surface crossings carry continuous Ground view paths.
  The crossing south of On Chiu on Ma On Shan Road is an underpass
  (ways 772502063–64), omitted from the surface network.

### Station skyline

[Residential references](#the-four-podiums-around-ma-on-shan-station) ·
[Lands Department Building layer](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/FeatureServer/0) ·
[Rebuild script](tools/bake_station_towers.py).

* Use the same Building FeatureServer/0 tile as the town generator.
  After regenerating the town and waterfront, run
  `python tools/bake_station_towers.py /path/to/tiles/block2400_800`,
  then rebake the bridges. The former two offset tower returns are
  replaced after the main estate lookup so its historic centroid keys
  remain stable. Both new outlines lie wholly on their respective podiums.
* Each of the 22 towers on Ma On Shan Plaza, Ma On Shan Centre and
  both MOSTown podiums has a record in `stationTowers`, keyed by block
  index with the storey count and Lands Department object ID. The Tolo
  Place Block 1 comes from the town supplement. The local crest is
  TopHeight minus the shopping centre's ground BaseHeight plus the
  four-metre shelf datum. The lift enclosure sits within that envelope.
* Ma On Shan Centre Block 1 (70780) reaches 124 mPD and The Tolo Place
  Block 4 (225626) reaches 113.2 mPD. The changes in model height are
  +42.9 m and +40.8 m. Standardised podium heights remain in place to
  keep the concourses and bridge connections level. The window spacing
  distributes each tower's storeys above that podium. Screen sections,
  grille shapes and parapet heights are visual estimates from the imagery.

### Marine Square

[LCSD plaza](https://www.lcsd.gov.hk/en/parks/mosp/common/graphics/marine1.jpg) ·
[Masts and gallery](https://www.lcsd.gov.hk/en/parks/mosp/common/graphics/gallery/11_l.jpg) ·
[Amphitheatre](https://www.lcsd.gov.hk/en/parks/mosp/common/graphics/gallery/08_l.jpg) ·
[View west](https://www.lcsd.gov.hk/en/parks/mosp/common/graphics/marine2.jpg).

* The three roof returns replace the generic solid block 246. Lands
  Department Building records 262487, 87395 and 130427 have heights
  above base of 4.9, 3.9 and 5.3 metres. The gallery follows covered
  path 554493919. Marine Square uses the outline of way 554493917.
* OpenStreetMap ways 554498074–80 share a radial grid centred near
  2756.8 east, 785.5 south. The two pairs of switchbacks, short
  landings and the lawn stair (150664534) are continuous in Ground
  view. Intermediate levels, step counts, canopy, planting and
  the three masts are estimates from photos and the zoom 19 aerial.

### Ma On Shan Sports Ground and the neighbouring courts

[LCSD facilities](https://www.lcsd.gov.hk/clpss/en/webApp/Facility/Details.do?fid=413) ·
[2025 view](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Sports_Ground_2025.jpg) ·
[Grandstand](https://commons.wikimedia.org/wiki/File:HK_MaOnShanSportsGround_Platform.jpg) ·
[Track](https://commons.wikimedia.org/wiki/File:HK_MaOnShanSportsGround_RunningTrack.jpg).

* LCSD describes an eight-lane 400 m track, grass football pitch,
  covered 1,387-seat stand and floodlights. The local origin is
  (2453.05, 1594.7) in survey metres. OpenStreetMap ways 156496311,
  915049682, 150664677 and 150664687 and the Lands Department level 19
  aerial give the orientation, infield, run-off and parking layout.
  The lane model uses a 36.5 m inside radius and 1.22 m lane spacing.
* Waterfront building 61 supplies the grandstand canopy. The blue
  seating is grouped in banks with aisle gaps. Floodlight height, seat
  rows, aisle widths, jump pits and individual parking lines are estimates.
* For local pitches, match the sport tag and fit lines to all four
  corners of the surveyed surface. Irregular courts and surfaces with
  no recorded game retain their outlines without guessed line markings.

### Ma On Shan Recreation Ground and neighbourhood parks

The recreation ground is immediately south of the stadium. The Lands
Department orthophotos show the [smaller hard court](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428499/228626.png),
[grass pitch](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428501/228627.png)
and [curved shelter](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428500/228626.png).

* OpenStreetMap ways 915049655, 915049665, 915049669, 915049670 and
  915049674 give the five enclosures for the six playing surfaces. The
  two basketball courts share a fence. All twelve mapped gates have
  openings where the paths end. Eight covered benches occupy the fence
  recesses. Way 915049666 traces the curved wall between the pitches.
* The [school basketball court](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/857008/457245.png)
  at Fung Yiu King Memorial Secondary School uses way 174903005. Its
  mapped position overlaps the model of the school hall. The court
  moves 4.2 m east and 2.7 m south to clear that building.
* [On Shing Street Garden](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428505/228620.png)
  has seven mapped shelters and [Heng Fai Street Park](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428498/228632.png)
  has three. The long Heng Fai roof extends west of its path junction.
  Ways 620136037 and 258068795 locate the two play surfaces. The model
  omits individual play equipment.
* The tree positions are sampled in park polygons 169271433, 218451811,
  150664389 and 533837094, including On Luk Street Park. They leave room
  for the paths, courts, shelters and surrounding streets. The colours,
  roof profiles under foliage, bench lengths, fence and lamp heights,
  fixture positions and paving edges are estimates.

### Wu Kai Sha and the outer estates

[Public pier](https://commons.wikimedia.org/wiki/File:Wu_Kai_Sha_Public_Pier_2026.jpg) ·
[Earlier view](https://commons.wikimedia.org/wiki/File:Wu_Kai_Sha_Public_Pier_2023.jpg) ·
[Chevalier Garden](https://commons.wikimedia.org/wiki/File:Chevalier_Garden_201408.jpg) ·
[Heng On](https://commons.wikimedia.org/wiki/File:Heng_On_Estate.jpg) ·
[Kam Tai](https://commons.wikimedia.org/wiki/File:HK_KamTaiCourt2.JPG) ·
[Kam Ying](https://commons.wikimedia.org/wiki/File:Kam_Ying_Court.jpg) ·
[Saddle Ridge](https://commons.wikimedia.org/wiki/File:Saddle_Ridge_Garden_202102.jpg) ·
[Kam Lung](https://commons.wikimedia.org/wiki/File:Kam_Lung_Court.jpg).

* Wu Kai Sha beach and its footway follow ways 256538274 and 163931607.
  Pier 111103518 and its head 883812249 have a five-wave canopy, a
  raised transverse cap, blue rails and open piles. Ground view follows
  the footway to the pier head. The two flights down into the water
  (883812251–52) are scenery. Dimensions of the rails, steps, piles
  and roof profile are visual estimates.
* Lands Department building footprints and estate groupings govern the
  wall finishes and orientation of the lift houses. Rooftop vents,
  village stair heads and terraces are representative. Recheck the
  block IDs in `ma-on-shan-estates.js` after regenerating either survey.
* Lake Silver clubhouses 355, 356 and 662 sit on podium 358. The pool
  outlines, tennis courts and planting strips on the private decks
  at Lake Silver, Double Cove and Monte Vista use the orthophoto and
  ways 493866607, 493480020, 1189061520 and 169669568. The private
  decks are excluded from the public walking network.

### Tai Shui Hang, streets and woodland

[Lands Department aerial layer](https://mapapi.geodata.gov.hk/) ·
[Yiu On terminus](https://commons.wikimedia.org/wiki/File:Yiu_On_Bus_Terminus.jpg) ·
[© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright).

* Ma On Shan Road and its missing links at Tai Shui Hang use ways
  406755617, 739045954–55 and 755452770. The Tate's Cairn approach
  uses 24285413, 87304054, 41856611 and 41887981. The eastern spans
  meet the two 16 m decks in `campus-foothills.js` at elevation 11 m.
  The model leaves Hang Shun Street and the paths under the viaducts
  open. The ramps, pier spacing and vertical clearances are estimates.
* At Wu Kai Sha, the bypass carries both carriageways over the walking
  path and the two slip roads. Ways 120521416 and 150664359 locate the
  flyover. The pale overhead covers follow the level 18 orthophoto.
  The four portals of 41888392 and 41888399 are exterior models only.
  The landscape and trails across them remain continuous in Ground view.
* At Hang Fai Street, ways 41888216, 41888276, 156336181 and 884322535
  restore the approaches and the western arc of the roundabout beneath
  the railway. Routes 150664283 and 150664473 help position the
  neighbouring Sui Tai and Hang Tai Road approaches.
* The 46 additional crossings come from signal or zebra tags within
  three metres of a modeled road and walking path intersection. The 40
  roadside shelters use mapped roof positions, with small shifts for
  road clearance. The two island roofs at Chevalier Garden use
  1318431777–78. The Yiu On roof follows the photographed boarding
  island. Posts, paving, colours and signal details are indicative.
  Additional parking outlines use 494611761, 799949559, 1432532371 and
  1488766735. Painted bays do not establish parking capacity.
* Zoom 16–19 imagery, mapped woods and bare-rock outlines guide the
  mountain fringe, 56 smaller wooded patches and 17 exposed rock
  formations. Individual tree positions and the rock profiles are
  procedural. The terrain grid determines the elevation of each
  cluster. Instanced trees are grouped by district so that a nearby
  view can skip distant crowns and trunks.
