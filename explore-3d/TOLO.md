# Tolo Harbour and Tai Po Waterfront Park

Choose **Places → Tolo Harbour** or **Places → Tai Po Waterfront Park**.
**More harbour views** includes the [promenade](?view=tai-po-promenade),
[Formal Garden](?view=formal-garden), [fitness trail](?view=fitness-trail),
tower, Lam Tsuen River and islands.
**Tai Po housing estates** opens 21 estate views, including
[Tai Po Centre](?view=tai-po-centre), [Kwong Fuk Estate](?view=kwong-fuk)
and [Fu Shin Estate](?view=fu-shin). Tap a roof label to focus the estate.
The same views open with `?view=tolo-harbour`, `?view=tai-po` and the other
IDs in [harbour-views.js](harbour-views.js).

**Places → Sha Tin and Tai Po walks** opens the [Twin Bridges](?view=twin-bridges),
[Pak Shek Kok waterfront](?view=pak-shek-kok-east), [Tai Po Centre Footbridge](?view=tai-po-centre-bridge),
[Penfold Park Access Tunnel](?view=penfold-tunnel), [Yuen Shin Park](?view=yuen-shin-park),
[Yuen Shin Road Bridge](?view=yuen-shin-road) and other starts along the coast.
[Lake Egret](?view=lake-egret) starts on the access lane. [Tolo Harbour Garden](?view=tolo-harbour-garden)
opens on the garden loop. [Tolo Pond](?view=tolo-pond) starts on the public
waterfront across Tolo Highway. The tidal banks and private moorings are scenery.
Select **Ground view** and choose the named start or tap a path.
The 21 estate views offer nearby outdoor starts. Where
there is no mapped walk, including on the islands, the suggested start
is Tai Po Waterfront Park. See [Sha Tin](SHA-TIN.md), [Pak Shek Kok](PAK-SHEK-KOK.md)
and [western Tai Po](TAI-PO-WALKS.md) for route notes.

Ground view follows the rendered triangles of mapped footways, local
streets, cycleways, stairs and bridge decks. At stacked crossings it uses
your current floor to distinguish the street and deck. Motorways and
unmapped building interiors are outside the walking network. The visualisation does not establish
public access, current closures or permission to walk on cycle tracks.
Building directions and shuttle planning remain limited to CUHK.

## Sources and processing

The map reads [local data](data/tolo-harbour.json). No tile service or
geocoding request is needed when viewing it.

* Coastline, river polygons, footways, cycleway, piers, roads and rail
  alignment use © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  [Hong Kong extract](https://download.geofabrik.de/asia/china/hong-kong.html).
  The database of OSM-derived features is available under the
  [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/).
  Cut the river polygons out of the mainland before triangulation. Keep
  the first cycle vertex at the end of the existing Science Park track.
* [Lands Department buildings](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637211194312_35158)
  from FeatureServer layer 0 supply 516 selected building components. Use the
  difference between top and base heights, or 3.1 m per storey when those
  heights are unavailable. Omit overlapping duplicate shells and simplify
  general outlines by roughly 1–2 m. The façades, colours and rooftop details
  are illustrative. The park and rail station have additional custom geometry.
* [CEDD 2019–20 LiDAR](https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1629267205233_87895)
  supplies park ground levels (7NW10A), surface profiles (7NW10A/B and
  7NE6A), the Tai Po Kau tunnel hill (7NE11A) and island elevations
  (7NE13A, 7NE7B/D, 7NE8A/B, 7NE2D and 7NE3B/C/D). The tower peak is
  about 39.8 mPD. The ramp rise, turns and structural details are estimated
  from the profiles and photographs. Canopy peaks guide the park planting.
  Other trees and boats are scenic. Wider hills use
  [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)
  (Terrarium, zoom 12), smoothed into the coastal platform.
* Checked park features against the LCSD [map](https://www.lcsd.gov.hk/en/parks/tpwp/map.html),
  [photos](https://www.lcsd.gov.hk/en/parks/tpwp/gallery.html) and
  [outdoor facilities](https://www.lcsd.gov.hk/en/parks/tpwp/facilities/outdoor.html).
  Compare the shoreline, tower, terrace, piers and bridge against
  [Lands Department imagery](https://www.map.gov.hk/) at zooms 17–20.
  Government data and imagery © Government of the Hong Kong SAR.
  Road grades, bridge profiles and trains are visual approximations.

## Waterfront details

* Use the LCSD park plan and photographs for the red promenade, pink
  railing, lamps, blue jogging track, Formal Garden and Viewing Terrace.
  Match the sloping revetment to the shore in Lands Department imagery.
  Nine small shelters use OSM roof outlines. The two at Tolo Corner
  are separate from the two service buildings by the cycle gate.
  Roof pitches, furniture, planting and trail sections under trees are
  estimates. The paving colours distinguish surfaces in the model.
* At the [Spiral Lookout Tower](?view=lookout-tower), follow the timber
  approach around the turn onto the ramp. The [2017 approach](https://commons.wikimedia.org/wiki/File:Tai_Po_Waterfront_Park_Spiral_lookout_tower_view_2017.jpg)
  shows transverse boards, paired brown uprights, pale crossbars and stays.
  The [view into the tower](https://commons.wikimedia.org/wiki/File:Tai_Po_Waterfront_Park_Spiral_lookout_tower_view1_2017.jpg)
  shows the horizontal handrails on the spiral. The mesh infill is
  simplified. Ground view uses the outer ramp to the observation deck.
  The final turn steps in through the opening in the summit rail.
* Compare the [official side view](https://www.gohk.gov.hk/en/spots/spot_detail.php?spot=Tai+Po+Waterfront+Park)
  with the [view down the bridge](https://hkmytravel.com/image/tai-po-waterfront-park-3-1024x768.jpg)
  and [timber fascia](https://hkmytravel.com/image/tai-po-waterfront-park-5-1024x768.jpg).
  The two brown portals stand over a level deck. The seaward landing
  has a pale crosswise canopy. Lands Department 3D Visualisation Map
  tiles 7-NW-10A-9, 10 and 15 show its footprint. Sharp height changes
  over the bridge include the portal frames and canopy.
* Use 3D Pedestrian Network 160007302 for the bridge axis and 160006689
  and 160006528 for the turns at the sea end. The network gives levels
  of 9.96, 8.66, 7.10 and 6.44 mPD. The scene uses the existing tower
  base and promenade levels (7.63 and 4.21), scaling the three drops
  between them. The model uses 8, 10 and 4 risers. These counts,
  the middle rest and rail offsets are estimates. Follow 160007294
  underneath and turn onto 160006925 at the foot of the steps.
  The deck, stair and underpass are separate walking surfaces.
* At Tolo Corner, 7-NE-6A-8 shows the terracotta apron and the nested
  pale arcs. Check the three steps in both directions through the
  centre of the pergola. The posts and landing rail stop lateral travel.
* Compare road widths, medians and turning areas with the aerial view
  from Yuen Shin Road to Dai King Street. Merge asphalt outlines before
  clipping lane markings at junctions. Widths and paint are approximate.

### Tai Po Kau and Tolo Pond

* The Lands Department aerial at zooms 18–20 shows the arcades, pontoons
  and clustered roofs at Lake Egret, the tidal outlet under Tolo Highway,
  and the armoured edges of Tolo Pond. Compare [Tai Po Kau from above](https://commons.wikimedia.org/wiki/File:Tai_Po_Kau_201707.jpg),
  [the railway](https://commons.wikimedia.org/wiki/File:MLR_Train_near_Tai_Po_Kau_2012.jpg)
  and [the seaward breakwater](https://commons.wikimedia.org/wiki/File:Tolo_Highway_Aerial_View_201707.jpg).
  On both open approaches the hillside follows the railway cutting. The
  simplified twin archways span the animated track pair at the Tai Po Kau
  tunnel (208047841 and 208047843). The real tracks diverge farther at
  the portals. On the hill the roof plates follow ways 808678216–218
  with the Girassol Barretto cross-wing traced on the zoom 20 aerial.
  [Lands Department Buildings](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/FeatureServer/0)
  records 164585, 241299 and 164584 give heights of 5.8, 7.6 and 6.6 m
  respectively for Girassol Barretto, Casa Orquidia and Casa Pequena.
  The compact woodland layer samples likely canopy from the imagery and
  excludes the rail corridor, mapped streets, buildings, water and paths.
* The [April 2024 view over Lake Egret](https://commons.wikimedia.org/wiki/File:Lake_Egret_Nature_Park_30-04-2024.jpg)
  and [earlier photos](https://commons.wikimedia.org/wiki/Category:Lake_Egret_Nature_Park)
  show the pale arcades, roof lantern, planted terrace and red tile roofs.
  The main building record 301478 has one top at 14.3 m above Hong Kong
  Principal Datum (mPD). The 2020 CEDD 0.5 m surface on sheets
  [7NW15D](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NW15D%28e836n832,e837n833%29.zip)
  and [7NE11C](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE11C%28e837n832,e838n833%29.zip)
  resolves the arcade at 10.3, planted terrace at 14.7, tower at 21.8
  and rear ridge at 21.9 mPD. Add 0.7 m to these levels to carry the
  building from its 3.3 m base to local ground at 4 m. The lower arcade
  projects 4.2 m beyond the upper drum. The west wing (59892) rises
  7 m. The two smaller buildings (184460, 184676) retain the recorded
  heights of 5.3 and 6.2 m despite lower laser samples near their centres.
  Generic meshes are suppressed at the two wings and landing (448480833).
* The lake (157735360, 157735347), reed pool, Tolo Pond (224754473) and
  inlet share one locally generated texture atlas, with a separate
  shoreline gradient for each. The inlet continues under the highway.
  At Tolo Pond the tidal culvert (245447239) breaks the armoured bank.
  CEDD 2020 surface minus terrain heights on 7NE11A and 7NE11B guide
  groups of trees and scrub. The west bank carries 9–12 m woodland.
  Open stone on the eastern apron separates two groups of trees.
  The Chinese description of the pond retains its mapped English name.
* The harbour surface changes colour gradually over tidal flat 822207252.
  The detached breakwater (253335374) is separate from the shore armour
  (1518438186). The garden (201059731) has a six-sided shelter (617550503)
  and a loop (200965619) joining the through path (56061358). The inlet
  cuts the land mesh beneath the promenade, cycleway and carriageways.
  The Lands Department 3D Visualisation Map (7-NW-15B, +249/+222)
  puts the shelter apex at 10.48 mPD above paving at about 7.07 mPD.
  The 3.41 m rise is relative to the existing walkable terrace.
  The supports under the eaves, individual arches, furniture, trees,
  bridge substructure, water levels and colours are estimates. Tide,
  reflections and moorings vary with conditions and date.
  Sources © Lands Department and Civil Engineering and Development
  Department, HKSAR Government and © OpenStreetMap contributors.

### Yuen Shin Park and the Lam Tsuen River

From **Yuen Shin Park**, climb either side of the palm-lined steps to the
Star Lookout. The spiral garden walk also reaches the plaza. The ground
arches are open. The curved stair on the structure itself has a gate in
[the photograph](https://commons.wikimedia.org/wiki/File:HK_Yuen_Shin_Park_Look_Out_Area.jpg).
The model stops there because current access is uncertain. The
[steps](https://commons.wikimedia.org/wiki/File:Yuen_Shin_Park_Area_D.jpg)
and [aerial view](https://commons.wikimedia.org/wiki/File:Kwong_Fuk_Estate_overview_2017.jpg)
show the landings, paired palms, cream walls, centre rail and circular walk.
The photograph of the grille dates from 2009. The park's published hours
do not establish whether visitors can climb the separate tower stair.

The July 2021 [entrance](https://commons.wikimedia.org/wiki/File:HK_大埔_Tai_Po_完善公園_Yuen_Shin_Park_July_2021_S64_001.jpg)
and [approach](https://commons.wikimedia.org/wiki/File:HK_大埔_Tai_Po_完善公園_Yuen_Shin_Park_July_2021_S64_005.jpg)
show the shallow threshold, curved apron, contrasting nosings on the right,
silver centre tubes and side rails. Compare the [intermediate
landings](https://commons.wikimedia.org/wiki/File:TaiPo_YuenShinPark.jpg).
Counting the visible leading edges gives four groups of seven up to
the spiral, plus the separate entrance lip. The paired handhold begins
on the second flared step. The path crosses the open apron on the north
side. In Ground view, start on the flat approach and walk straight up
the left lane. Both sides connect to the spiral between the rail ends.

Compare the textured surfaces on 7-NW-10A-6 and 7-NW-10A-7. Above the
spiral the pictures show at least 20 edges. The intervening rests hide
parts of the upper runs. Four groups of seven fit the remaining 4.66 m
rise from the upper junction to the last tread with a similar pitch.
Those upper counts, landing lengths and post spacings are estimates.
Across the river, 7-NW-10A-17 shows the narrow diagonal approach curving
towards the lower path, with a lamp near (−2825.7, −1476.2).

The lower garden path connects by steps to the riverside pavement under
Yuen Shin Road. Walk east to the park crossing, or use **Yuen Shin Road
Bridge** to start on the upper footway beside the cycle track. Follow the
south steps to the lower pavement on that bank. Compare the
[bridge profile](https://commons.wikimedia.org/wiki/File:Kwong_Fuk_Estate_2009.jpg)
and [waterfront](https://commons.wikimedia.org/wiki/File:Tai_Po_Waterfront_Park_1.jpg).

* [Lands Department 3D Pedestrian Network](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637222018065_52265)
  links 160006755, 160006232, 160006971 and 160006649 trace the garden.
  Links 160006869, 160006584, 160006369 and 160006088 mark the four
  main flights. Links 160006413, 160007094–95 and 160007268 locate the
  lower connection. Links 160007244, 160024429, 160007217, 160007235
  and 160006398 locate the upper walk, bend and south stair.
* The [July 2021 view from Lam Tsuen River footbridge](https://commons.wikimedia.org/wiki/File:HK_大埔_Tai_Po_林村河_Lam_Tsuen_River_footbridge_July_2021_S64_002.jpg)
  shows the **western** stair (160006127), a landing between two
  flights, pale cheeks and a rail on each side. Ten upper bands are
  visible. The parapet obscures the bottom, so the lower ten are
  estimated. Links 160007101, 160007100 and 160007225 cross the cycle
  route to bank path 160006331. The textured surface ranges from
  about 6.9 to 3.6 mPD. The scene eases onto the existing cycle deck.
* At the separate north approach, the textured profile drops near
  southings −1618 and −1614 m. The two groups of six on 160006413
  are estimates. The bend beyond them (160007095) is a sloping footway
  into crossing 160007094. On the opposite bank the approach turns
  before the first tread. The surface falls from about 7.6 to 4.3 mPD
  along 160006398. Two estimated groups of seven meet the existing park
  level. Check headroom beneath the crowns on both bridge approaches.
* Compare CEDD 2020 [bare ground](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NW10A(e836n834,e836n834).zip)
  with the [surface model](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NW10A(e836n834,e836n834).zip).
  Under trees on the eastern bend the surface reaches 12.8–13.2 mPD,
  while the ground falls from 9.3 to 6.3 mPD. The summit paving is
  about 15.2 mPD. The model subtracts about 1.4 m to match the existing
  waterfront. The 4 m relief grid is graded below the path edges and
  fades into the surrounding terrain. The paving supplies the walking
  heights. Points beside the water with no ground return stay level.
* The [Lands Department 3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261)
  subtiles 7-NW-10A-7, 12 and 17 show the lookout crest around 19–20 mPD,
  the bridge at about 8.3–8.9 mPD and the lower path around 3.2–3.8 mPD.
  The crossing uses the upper deck profile where the route elevations
  drop towards the river. The two walking surfaces have separate pick
  and movement triangles. Under foliage, landing transitions, tread counts,
  handrail positions and the precise arch openings remain estimates.

### Shaded paths and furniture

* Compare the [LCSD bike kiosk photographs](https://www.lcsd.gov.hk/en/parks/tpwp/facilities/others.html)
  with the two small roofs by the tower in the Lands Department aerials.
  Both have CEDD surface returns around 8.4 mPD. The pink fabric, fencing
  and palms follow the photographs. Parked bikes are illustrative.
* At [Tolo Corner](?view=tolo-corner), match the steps, cream pergola and
  planting to the [ground photograph](https://commons.wikimedia.org/wiki/Category:Tolo_Corner)
  and the fan-shaped apron in the aerial. Use the mapped outline for the
  adjacent [landing](https://commons.wikimedia.org/wiki/File:Tai_Po_Promenade_Pier_Open_space_201602.jpg).
  Its street furniture and public path are modelled. Tidal landing steps
  and the adjoining industrial property are outside the walking network.
* Check the cycleway against Lands Department imagery at zooms 19–20,
  the [track photograph](https://commons.wikimedia.org/wiki/File:Route_to_Sam_Mun_Tsai_Cycling_Track_5.jpg)
  and the gaps between crowns in CEDD surface tiles 7NW10A/B, 7NW5C/D
  and 7NE6A. Keep the OSM alignment under dense cover. Smooth short kinks
  by less than a metre. Paint, lane arrows and surface colours are approximate.
* Use OSM amenity points for the seating, bins, drinking fountains and
  cycle parking. Fit fixtures clear of the mapped paths. Individual seats,
  bins and fountains may move up to 1.75 m to leave usable clearance.
  Four groups of racks illustrate mapped parking areas. Three positions
  are flagged as approximate in OSM. Rack counts do not represent capacity.
  Omit the conflicting point on the eastern bend near Dai King Street.
* Sample tree peaks and crown spread from the CEDD surface grid at half-metre
  resolution. Model trunks away from paths and leave vertical clearance
  below the crowns. The canopy is an estimate of survey-era cover. Exact
  trunk locations, understory and present-day visibility are uncertain.

## Tai Po housing and riverbanks

* Match the estate groups to named Lands Department blocks, OSM estate
  boundaries and aerial imagery. Check against the plan at ground level.
  High roofs in oblique aerials can appear displaced from their bases.
  For 120 residential blocks, retain the finer recesses (about 0.6 m
  simplification), inner rings, storey count and absolute top elevation
  relative to the local 1.4 mPD water datum. Place the label 3 m above
  one representative roof core. One label covers the estate, including
  where only the waterfront-facing blocks are modelled.
* Compare [Tai Po Centre](https://commons.wikimedia.org/wiki/File:Tai_Po_Centre_2014.jpg)
  and its [podium gardens](https://commons.wikimedia.org/wiki/File:Tai_Po_Centre_Swimming_Pool,_Podium_Garden_and_Children%27s_Playground.jpg)
  with the mapped pool outlines. Other façade references include
  [Kwong Fuk](https://commons.wikimedia.org/wiki/File:Kwong_Fuk_Estate_2009.jpg),
  [Fu Shin](https://commons.wikimedia.org/wiki/File:Fu_Shin_Estate_2009.jpg),
  [Ming Nga](https://commons.wikimedia.org/wiki/File:Ming_Nga_Court_after_renovation.jpg),
  [Yee Nga](https://commons.wikimedia.org/wiki/File:Yee_Nga_Court_%28blue_sky%29.jpg),
  [Tai Yuen](https://commons.wikimedia.org/wiki/File:Tai_Yuen_Estate_%28sky-blue_version%29.JPG),
  [Fu Tip phase one](https://commons.wikimedia.org/wiki/File:2021年11月-富蝶邨一期A.jpg)
  and [Sun Hing Garden](https://commons.wikimedia.org/wiki/File:Sun_Hing_Garden_%28clear_view%29.jpg).
  Photographs span several years. Colours, roof plant and garden details
  are approximations. **Wang Fuk Court (2024)** deliberately depicts
  the [pre-fire buildings](https://commons.wikimedia.org/wiki/File:Wang_Fuk_Court_2024_01_part2.jpg).
* Use CEDD surface tiles 7NW9A–D, 7NW10A–D and 7NW4C/D and 7NW5C/D
  for likely tree crowns. Combine height peaks with Lands Department
  imagery at zooms 17–18 and local surface variation in shaded areas.
  Exclude mapped structures, sports surfaces and transport corridors.
  The hillside at Fu Tip has changed since the LiDAR survey. Blend
  7NW4B and 7NW5A ground levels into building bases on a 30 m mesh
  and use the aerial vegetation pattern for hillside planting.
### Tai Po town and the Lam Tsuen River

Coordinates follow the HK1980 transform below. Use the Lands Department
aerials together with © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
for the geometry beneath roofs and tree canopy. Way and node IDs refer
to OpenStreetMap.

* At [Tai Po Centre](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856830/457154.png),
  compare covered way 111523998, stairways 244056978, 244055716 and 547080890
  and lift nodes 5742334468, 5742334472 and 5742334476 with
  [the bridge model](tai-po-centre.js). Approach a lift landing and
  select the other floor. The [Lands Department 3D Pedestrian Network](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/FeatureServer/0)
  marks routes 160020601, 160020716 and 160021029 as field checked.
  Keep their 10.29–10.30 mPD deck as the local 10.30 m reference.
  The street levels for lifts 160023763, 160023756 and 160023747 are
  6.00, 4.65 and 5.12 m respectively from north to south. The steps
  follow routes 160019517, 160019838 and 160019504. On the middle
  return, 160023754 descends from 6 m to the lower landing. Follow
  160023755, 160023758 and 160023757 east to the lift's west door.
  Pavement 535 shifts 0.66 m north beside the lower steps so its full
  width clears the railing. It rejoins 573 at the mapped position.
* On the [Lands Department 3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261),
  inspect horizontal tread faces beneath the canopy in tile 7-NW-9B-7.
  The two western returns each resolve into four groups of twelve.
  On the upper legs the flat between flights spans east −3611.45 to
  −3609.42 m. On the lower legs the breaks span −3611.03 to −3609.13 m
  and −3610.35 to −3608.44 m. The angled south stair has three groups.
  These are counts from the mesh. The real risers are partly hidden in
  the photographs. Interpolate each group between network levels and
  use a level rest where the mesh has inconsistent adjoining heights.
  The nine steps on the continuation under the deck, the intermediate
  heights, door widths and transitions to the town mesh are estimated.
* [Tai Po Tai Wo Road in 2021](https://commons.wikimedia.org/wiki/File:Tai_Po_Tai_Wo_Road_2021.jpg)
  shows pale corner piers at the western turns, dark pickets and silver
  handholds inset below the cap. Compare the [south stair by Tung Cheong
  Street](https://commons.wikimedia.org/wiki/File:2021年2月-大埔東昌街康體大樓B.jpg)
  for white posts on the slope and at changes of pitch. The railing
  offsets and dimensions are estimates. Ground view uses the handhold
  line as the limit of travel on both stairs and landings.
* Check the [covered passage](https://commons.wikimedia.org/wiki/File:HK_Tai_Po_footbridge_Lam_Tsuen_River_night_July_2021_SS2.jpg)
  and [river piers](https://commons.wikimedia.org/wiki/File:Tai_Po_Central,_Hong_Kong.jpg)
  for colours, posts, lighting and framing. Exposed roof returns on
  [CEDD surface tile 7NW9B](https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1629267205233_87895)
  rise from 15.24 to 15.85 mPD then fall to around 15.67 mPD.
  [LandsD 3D-BIT00](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637306559892_42396)
  objects B35517346460106010, B35516346060106010 and B35517345420106011
  give shaft tops of 17.0, 17.0 and 17.7 mPD. Render these roofs
  relative to the 1.4 mPD harbour datum. The deck uses a separate
  local reference to preserve clearance above Tai Po Tai Wo Road.
  Ceiling depths and the canopy over the river are interpolated.
* Compare the two open spans [east of the covered crossing](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856840/457157.png)
  and [at Kwong Fuk](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856847/457157.png)
  with ways 111523999, 111524000 and 610569006. The approaches use
  190670641, 515657015 and 610587046. Compare the [open river span](https://commons.wikimedia.org/wiki/File:Lam_Tsuen_River_Near_Kwong_Fuk.jpg)
  and [pedestrian and cycle lanes](https://commons.wikimedia.org/wiki/File:HK_大埔_Tai_Po_林村河_Lam_Tsuen_River_footbridge_July_2021_S64_003.jpg).
  The first span follows field-checked route 160020937 from 7.92 to
  7.56 mPD, or 6.52 to 6.16 m relative to the water. At the paired
  span near Kwong Fuk Estate, route 160007107 follows the lower bank
  level across the water. Use the exposed 6.58–7.24 mPD returns from
  CEDD tile 7NW10A directly on the local town datum to clear the
  towpath below. The 7.31 m crown and approach slopes interpolate
  missing returns. This crossing is distinct from [Kwong Fuk Bridge
  upstream and the Shan Tong Road crossing](TAI-PO-WALKS.md).
* Under the [Plover Cove Road podium](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428422/228580.png)
  follow ways 191342045, 605602390, 1074504366, 1074504367, 191342052,
  193316169, 1454666468 and 1454666471. The road and footways pass
  beneath the upper floors. [Tat Wan Road at Tai Po Market Station](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428415/228587.png)
  uses 193316164 and 438006968. The extent of each opening under cover
  is inferred from the centreline and roof outline.

### Tai Po sports facilities

* Check [Tai Po Sports Ground](https://www.lcsd.gov.hk/clpss/en/webApp/Facility/Details.do?ftid=38&did=12)
  against Lands Department aerials at zooms 18 and 19. The eight-lane
  400 m track surrounds the grass pitch. Its centre in survey metres is
  approximately (−4346, −2224). Keep the service lane between the northern
  bend and the [curved stand](https://commons.wikimedia.org/wiki/File:HK_TaiPoSportsGround_SubStand.JPG).
  CEDD surface tile 7NW4C puts both canopies about 12.5 m above the
  concourse and the floodlight banks about 21–24 m above it. The adjoining
  Squash and Tennis Centre has [six full courts](https://www.lcsd.gov.hk/clpss/en/webApp/Facility/Details.do?ftid=42&did=12)
  and [two practice courts](https://www.lcsd.gov.hk/clpss/en/webApp/Facility/Details.do?ftid=50&did=12).
* Use the [LCSD pool directory](https://www.lcsd.gov.hk/clpss/en/webApp/Swimming.do?dist=loc16)
  for the 50 × 25 m main basin, two 20 × 12 m teaching pools and 12 × 11 m
  diving well. Check the three smaller free-form outlines against OSM and
  the aerial. The water level depicts the swimming season. The stands,
  [slides](https://commons.wikimedia.org/wiki/File:TaiPoSwimmingPool_FunPool.jpg),
  colours, furniture, planting and parking layout are simplified. These
  facilities are scenery. The adjoining streets and paths and the stadium
  running track are available in Ground view.

* North of the stadium, compare the 141 smaller blocks around San Wai
  Tsai Road and Serenity Villa with Lands Department aerials at zooms
  17–18. OSM supplies nine service-lane segments, 84 footpath segments
  and the two paved lots beside the pool approach. Bays obscured by
  trees are left unmarked. The aerial also guides the 15 m land-cover
  classes here. `groves` and `verges` store canopy groups and smaller
  trees as metre-grid points. Paths under foliage are approximate.

## North shore, islands and outer districts

[District scenery](tolo-districts.js) uses a second
[local survey](data/tolo-districts.json). It loads with the harbour and
adds western Tai Po walking surfaces and outer district scenery. The fixed
East Rail tracks continue from Tai Po Market through Tai Wo. Train service
and boarding locations are unchanged.

* The Lands Department layer above supplied 5,131 additional active block
  outlines. Retain larger blocks in the outer villages and smaller houses
  at Sam Mun Tsai and north of Tai Po Sports Ground.
  Simplify walls by about 0.7–2.2 m and remove overlaps
  with other buildings and transport corridors. Use the height difference
  when available. Fill gaps with a storey estimate and seat the skirts
  against the rendered hillside. Façade colours and roof equipment are
  illustrative. The two wings of Tai Wo Plaza follow blocks 71173 and
  336166. The white monument at Tsz Shan Monastery uses block 98571 and
  its measured top of 130 mPD. The sculpted profile is approximate.
* OSM supplied the outlying street and trail alignments, playing surfaces,
  parking areas, industrial yards, tanks and basins, tidal flats, mangroves,
  beaches, ponds, the Plover Cove Reservoir shoreline and dam alignments.
  Compare the two fish culture areas with Lands Department imagery at
  zoom 16. The 94 raft groups approximate the clusters visible in the
  aerial view. Individual pens, boats and berths can change. The three
  mooring groups are scenic placements within mapped anchorages.
* Compare the platform roofs, adjacent malls, waterfront embankments,
  wooded slopes and industrial compounds with Lands Department imagery
  at zooms 15–18. The 15 m land-cover colours represent broad classes
  from OSM, with estimated ground cover in the gaps. Tree clusters use
  woodland, roadside and wetland masks. Exclude transport corridors and
  building outlines. Individual tree positions are illustrative.
  Reservoir levels, rail and bridge heights, lane and bay markings, and
  details obscured by trees or shadows remain estimates.
* Coordinate pairs in this supplemental file begin with an absolute
  position followed by deltas. The default unit is one metre. Wall,
  lane, court, parking, plaza, link, span and rail support outlines
  use quarter metres. The track centreline uses decimetres. The first
  two values in each block give height in metres and façade class.
  `lakeRim`, `trackRim` and `sportsRim` identify terrain vertices where
  coarse elevation samples would penetrate water, railway structures or
  the sports surfaces.
  `prune` identifies old tree indices displaced by mapped features.
* Check [Yim Tin Tsai](?view=yim-tin-tsai),
  [Ma Shi Chau](?view=ma-shi-chau), [Tai Po Market](?view=tai-po-market),
  [INNOPARK](?view=tai-po-innopark) and [Pak Shek Kok](?view=pak-shek-kok-east)
  at desktop and phone widths. Return to the park after visiting the
  campus to confirm that the local vegetation and metalwork reappear.

## Geometry and checks

Coordinates are HK1980 Grid (EPSG:2326) in metres, relative to the campus
origin. Use `east = E − 839111.896` and `south = 832867.419 − N`. The
northern group uses the same 0.55 scale as CUHK. Vertical values use local
levels, with the main waterfront platform around 4 m.

* `terrain` holds a flat array of east, south, height triples in decimetres
  and triangle indices. `relief` and `bore` store decimetres above the
  platform on 8 m and 12 m grids. Use the same triangle diagonal for
  walking and rendering.
* `blocks` stores height, façade class and footprint. `roads` stores width,
  bridge flag, centreline and optional approach profile.
  `paths` stores bridge flag and centreline.
  Optional fourth and fifth block fields hold a residential profile
  (estate ID, floors, top, core east and south, radius, yaw, optional voids)
  and a podium or secondary building top level. `grounds` pairs a surface
  type with a polygon. `townPaths` pairs a cycle flag with a centreline.
  `streets` contains pavement, yard and road polygons and marking lines.
  `cycleLinks` holds the north-bank, Fu Shin and Kwong Fuk branches in
  that order. `underpass` bounds the cut below the bridge. `jog` holds
  trail centrelines and `fitness` the exercise pads. `pavilions` records
  east, south, width and yaw. The points of `rail` and `promenade`
  pair the railing and the foot of the revetment. East Rail is in
  [campus-railway.js](campus-railway.js).
* `shade` and `branches` hold east, south, radius and crown top above
  local ground. `understory` holds planting points. `furniture` uses type,
  east, south, yaw and optional colour. `cycleRacks` uses east, south
  and yaw. `landing` holds the concrete platform outline.
* Run `python tools/verify_shuttle_tours.py` with Playwright and Chromium.
  The harbour checks cover the water and land masks, track joins, road
  clearances, ramp ascent and descent, language switching, camera limits,
  Ground view starts, return to map, all 21 estate anchors, their label
  visibility, language changes and river deck heights.
  [District checks](tools/verify_harbour_walks.py) also exercise the
  two directions of each test walk, all three lift round trips, starting
  near each estate and returning to the original map camera.
