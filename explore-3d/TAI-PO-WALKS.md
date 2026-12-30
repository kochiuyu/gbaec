# Western Tai Po in Ground view

Open a view from **Places**, then select **Ground view**.

* [Tai Po Sports Ground](?view=tai-po-sports-ground) starts between the
  north stand and the running track. Walk towards the pitch to follow
  the oval. On the east side, a short apron connects to the service
  road. Following the road around the north bend leads to Tai Po Tau
  Road and the pedestrian paths by the tennis courts.
* [Lam Tsuen River Footbridge](?view=lam-tsuen-bridge) faces the south
  bank on Kwong Fuk Bridge. Walk across the open side, or turn into
  the covered middle passage from either landing. The stairs on the
  Ting Kok Road side lead to the lower north bank. On the opposite
  side, turn left through the gap in the railing and follow the stairs
  around the corner to Po Yick Lane. Both paths pass under the bridge.
  Follow the south bank upstream for the shaded ramp or downstream for
  the steps into Kwong Fuk Bridge Garden.
* [Shan Tong Road Footbridge](?view=shan-tong-bridge) opens beside the
  vehicle crossing. The two footbridges follow opposite sides of the
  road. At the north landing, take the shaded bend towards Hiu Wan Road
  or follow the island across Shan Tong Road. At the south landing,
  follow the river, cross to the opposite footway beneath Tolo Highway,
  or walk up Shan Tong Road.

These are outdoor walking surfaces for exploring the model. Check site
access and restrictions locally, especially at sports facilities, on
private roads and on the separately coloured cycling tracks. The new
paths do not establish a public right of way or an accessible itinerary.

## Survey and modelling

Positions in [the district data](data/tolo-districts.json) use the
[harbour frame and sources](TOLO.md). The new `footways` rows contain
a path class, an absolute coordinate and successive east/south offsets
in quarter metres. Class 0 is a footway and class 1 a cycleway. The
924 sections cover about 33 km, including short approaches and junction
links. The rendered road decks and walking surfaces share their vertices.
The district wall index uses the same building rings as the façades.

* The centre lines come from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
  under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/).
  Clip the western network to land, clear building outlines and railway
  piers, and join the older town survey near east coordinate −3925.
  Motorways, unmapped interiors, tunnel interiors and unverified elevated
  links remain outside this addition.
* At the [Lam Tsuen crossing](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428408/228578.png),
  ways 217322497 and 244067229 locate the paired footbridge and cycle
  deck. Ways 207663815 and 733042229 follow the lower banks. The north
  stair follows 243807080 and its landing. The south approaches follow
  243742441–3 and 244067228. The exposed ends of the bridges are about
  6–7 mPD in [CEDD surface tile 7NW9A](https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1629267205233_87895).
  The [Lands Department 3D Pedestrian Network](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/FeatureServer/0)
  names route 160017624 Kwong Fuk Bridge. Its heights around 4.1–4.4
  mPD follow the lower terrain and conflict with the visible overpass.
  [LandsD 3D-BIT00](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637306559892_42396)
  object I35016345110206010 on sheet 7-NW-9A has an upper surface at
  6.44–6.45 mPD and is 0.30 m thick. Use that depth, the exposed deck
  levels and a shallow crown to clear both modelled towpaths at 4.12 m.
  The main deck stays near 6.8 m on this local datum.
* Compare the [three parallel passages](https://commons.wikimedia.org/wiki/File:3rd_Generation_Kwong_Fok_Bridge_201401.jpg),
  [covered walkway and seats](https://commons.wikimedia.org/wiki/File:HK_KwongFukBrdge_RoofedPart.JPG)
  and [adjacent cycle lane](https://commons.wikimedia.org/wiki/File:HK_KwongFukBridge_BicycleLane.JPG).
  The higher roof returns between the two open decks reach approximately
  10–11 mPD near both ends. The model interpolates the three green
  hipped roofs, column spacing and overhead lights over the missing
  returns in midstream. Water beneath the sampans extends upstream to
  the surveyed bend west of the bridge at about 4654 m west of the
  survey origin.
* At [Shan Tong Road](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428416/228590.png),
  ways 246072009 and 962854331 locate the footbridges and 99859796 the
  road. The exposed northern end rises gently in CEDD tile 7NW9D.
  LandsD 3D-BIT00 object I35575336640206010 resolves the structure
  underneath Tolo Highway. The road surface rises from 8.13–8.25 to
  9.23–9.28 mPD, consistent with route 160022801 rising from 7.91 to
  9.34 mPD. Subtract the 1.4 mPD harbour datum and grade the modelled
  road from 6.80 to 7.86 m. Both footways share the rise with a 63 mm
  lip. See the landing profiles below for the separate grades on each
  side of the river.
* For the [athletics ground](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/18/214203/114285.png)
  use the painted track edges, adjacent service lane and open sections
  of the paved apron. The two short links to the track are approximate.
  Walking access ends before the stands and pool basins.
* Compare the [western estates](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/17/107101/57144.png)
  with Lands Department imagery at zooms 17–19. Planting uses 1,012
  additional samples from foliage-coloured areas with elevated CEDD
  returns, clear of mapped paths and buildings. Individual trees,
  moored boats, lights, handrails, tread counts, pier spacing and path
  widths are illustrative. Imagery and survey data © Government of
  the Hong Kong SAR. No external imagery is fetched by the app.

## Walking levels under trees and viaducts

Use the [CEDD 2019–20 LiDAR terrain and surface models](https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1629267205233_87895)
on the same half-metre grid. Compare the median of the nine bare-earth
pixels around each path sample with the surface return above it. Use
the [Lands Department pedestrian routes](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/FeatureServer/0)
to separate the ground, bridge and highway. Route numbers below are
`PedestrianRouteID` values. Heights in mPD are above Hong Kong Principal
Datum. The local metres used by Ground view include adjustments to join
the town mesh. These are model checks, not surveyed clearances.

### Shan Tong Road

* On the north side, routes 160022632–635 identify two signal crossings
  and a traffic island. Their 7.69–7.87 mPD levels fall between the
  Nam Wan Road ramp and the shaded approaches to the bridge. The
  [aerial](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428416/228590.png)
  and [Wan Tau Tong photograph](https://commons.wikimedia.org/wiki/File:Wan_Tau_Tong_201707.jpg)
  show the road alignment and tree cover. Follow routes 160022813,
  160022812 and 160022804 around the bend to Hiu Wan Road. Tile 7NW9D
  has exposed readings of about 8.2 mPD and shaded ground around
  7.5–8.5 mPD here, with foliage reaching over 20 mPD.
* On the south side, follow 160022640, 160022641 and 160022639 across
  Shan Tong Road, then 160022986, 160022671 and 160022670 across the
  branch. Both are cautionary crossings. From the bridge the footway
  rises through 9.34–10.00 mPD before the steeper climb along
  160022750 and 160022901. At survey coordinates (−3492.61, −790.20)
  the model has 8.66 m at walking level and 19.52 m at the underside
  of the highway. The 124 m path beside the river follows 160008760.
  Terrain samples through its first 95 m fall from 9.61 to 9.05 mPD
  while the surface repeatedly jumps above 20 mPD. Continue that low
  grade to the clipped end beyond the tile. The route height rising
  towards 11.69 mPD near the verge conflicts with these terrain samples.
* Compare the [barrier seen from Tolo Highway](https://commons.wikimedia.org/wiki/File:Wang_Fuk_Court_after_fire_via_Tolo_Highway.jpg)
  with the green screen on the river side. Tile 7NW9D shows a fall
  from approximately 24.0 to 20.2 mPD along the exposed carriageway.
  The screen, piers and deck thickness are approximate. No photograph
  resolves the sheltered turns under the highway. The grade beyond the
  sampled approaches blends back into the surrounding terrain.
* The mapped riverside approaches on both banks continue on a slope.
  No outdoor staircase in the pedestrian network crosses either bridge
  mouth. The model adds edge rails to the raised bank sections and leaves
  the turns and crossing entrances open. The exposed bank line guides
  their placement. The trees obscure the exact rail ends and finish.

### Kwong Fuk Bridge

On tile 7NW9A the north ramp from Ting Kok Road passes ground returns
of 5.03, 5.34, 6.03 and 6.29 mPD beneath trees and rises to the deck.
The west stair landing is beside returns around 6.3–6.6 mPD. On the south
bank, sample upstream from (−4094, −1640) to (−4122.5, −1629). The
bare-earth heights rise from about 3.5 to 5.0 mPD over 30 m while the
tree canopy reaches 15 mPD. Keep that relative rise from the model's
4.12 m lower towpath to the 5.63 m upper landing. Tie the branches
back to the existing paths on both sides of the shaded ramp.

### Stairs and railings

The [Lands Department pedestrian network](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/FeatureServer/0)
records `Location=1`, `FeatureType=12` and `PositionCertainty=1` for the
14 staircase segments below. Use the plan positions, adjoining paths
and changes in bare-earth height to place each flight. Unless noted
below, tread counts, rail lengths, materials and post spacing are
estimates. In Ground view each slab top supports a step. A rail blocks
movement at its own height, leaving the path below a bridge open.

* **Ting Kok Road** — route 160017476 ends about 4 m short of the lower
  towpath. Tile 7NW9A falls from 6.47 to 3.46 mPD and briefly levels
  near 5.1 mPD. The two modelled flights meet at a short landing.
  Follow 160018062 across the level return to the north bank.
  At both ends of the landing, the paving and walking boundary share
  the end face of each flight. Independent offsets left small gaps
  half a metre either side of the centreline. Both the Ting Kok and
  Po Yick landings continue the paired stair rails around the turn.
* **Po Yick Lane** — 160018001 leaves the eastern edge of the bridge.
  Stair 160017405 turns at (−4063.36, −1643.81). The bare-earth profile
  climbs from 3.47 to 5.10 mPD by the turn and reaches 5.47 mPD on
  the upper branch. Apply those proportions between the local 4.12 m
  bank and 6.60 m deck. The [lane photograph](https://commons.wikimedia.org/wiki/File:Po_Yick_Lane_2024.jpg)
  shows the shaded pavement and metal railing. It does not resolve the
  individual treads.
* **Kwong Fuk Bridge Garden** — 160017581 and 160018203 flank path
  160017437. Stairs 160017446 and 160017960 join the eastern and
  southern paths. The four drops on 7NW9A measure 0.57, 0.74, 0.84
  and 0.85 m respectively. Match these local differences above the
  existing paths. The [garden photograph](https://commons.wikimedia.org/wiki/File:Kwong_Fuk_Bridge_Garden_2024.jpg)
  shows pale paving and dark rails beneath the trees. The
  [view from Po Heung Road Bridge](https://commons.wikimedia.org/?curid=142009593)
  shows a wider riverside stair with a central divider. There is no
  basis for copying it onto the four short garden flights.
* **Kam Shan** — the long [shopfront stair](https://commons.wikimedia.org/wiki/File:Kam_Shan_Village.jpg)
  rises behind the pavement beside [Kam Shan Road](https://commons.wikimedia.org/wiki/File:Kam_Shan_Road_2024.jpg).
  Routes 160017158–9 run uphill to the path near (−4617, −1467).
  The network rises from 6.82 to 12.92 mPD. The measured profile on
  [CEDD tile 7NW8B](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NW8B%28e833n834,e834n834%29.zip)
  rises from 6.82 through 10.00 to 12.91 mPD.
  The Commons camera location projects to (−4625.62, −1497.66),
  across the road from the foot of these steps. At the right edge of
  the [full-resolution photograph from 21 March 2017](https://upload.wikimedia.org/wikipedia/commons/6/68/Kam_Shan_Village.jpg),
  a shallow lip and eight steps reach the first rest. Eleven more tread
  edges lead to the next rest. The model uses seven, five and ten
  above that. The upper counts are less certain in shadow. The green
  guard on the right ascending and low masonry on the left follow
  the visible lower runs. Their continuation uphill and the precise
  landing lengths are estimates. Both sides block lateral movement
  on the intermediate landings as well as on the stairs.
  The existing hill mesh is higher here, so join its two footways at
  about 13.89 and 18.87 local metres. Further east, short stairs
  160017439, 160017339, 160018236, 160017997, 160018155 and 160017601
  connect hillside paths and their branches. Use the grade
  directions on tile 7NW9A and the heights of the paths on each side.
  The [aerial view](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/17/107100/57145.png)
  resolves the village and wooded slopes. Individual stair edges and
  rail positions under the trees remain approximate.

### Shaded stair checks

Sample the [Lands Department 3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261)
at 20 cm intervals along each pedestrian centreline. The highest
surface often follows foliage. Tile 7-NW-9A-9 returns roughly 19–20 mPD
over garden route 160018203, where the bare ground is near 4 mPD.
Tile 7-NW-9A-14 shows the south flight falling from 6.0 to 5.3 mPD
with a 15.1 mPD obstruction in the middle of the profile. Tile
7-NW-9A-10 rises at the low end of the east flight. None resolves
individual treads or post positions reliably.

At Kam Shan, tile 7-NW-9A-12 rises from 6.5 to 7.7 mPD along
160018155, close to the network rise of 1.16 m. On 7-NW-9A-16
the lower part of 160017601 rises from 29.1 to 30.3 mPD before the
surface jumps above 44 mPD. The route ends at (−4463.33, −1422.99),
leaving space for the west turn. The model follows the footway to
the surveyed start latitude, 0.55 m before the old join.

The six village flights use the absolute network height changes in
the order above (2.27, 2.57, 2.81, 0.81, 1.16 and 2.07 m). Dividing
by 0.16 m and rounding gives **estimated** counts of 14, 16, 18, 5,
7 and 13. The local terrain compresses these rises, so the treads
fit between the existing paths. On all ten garden and village runs,
each path meets the same end corners as its stair. Check both ways
at the centre and 0.30 and 0.50 m to each side to catch gaps near
the rails.
