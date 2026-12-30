# Sha Tin walks

Choose **Twin Bridges**, **Penfold Park** or **Hong Kong Sports Institute**
from Places and enter Ground view. These starts use the same geometry as
picking a mapped walk on the ground.

* From the pedestrian span of the Twin Bridges, cross to the east bank
  and turn left towards Tai Shui Hang. Turn right for the second bridge
  and the shared route to Shui Chong Street. A crossing over Tolo Highway
  branches off this route near the bend.
* At the western ends of the bridges, take the steps down to the
  riverside footway. Follow the bank southwest past the racecourse
  and sports grounds to the Fo Tan channel. Cross beside the cycle
  lane or follow the channel to the institute drive and Yuen Wo Road.
* For [Penfold Park Access Tunnel](?view=penfold-tunnel), start on the
  grandstand side. Walk down the stairs, turn left into the long passage
  and continue up through the tiled gateway. At the tunnel ends the
  two lifts also connect to outdoor paths. Walk inside a lift and choose
  **Lift to Tunnel** or **Lift to Street level**. The **Penfold Park**
  start remains inside the racecourse. The tracks are off the walking
  network.

The model illustrates a selection of paths, service drives and crossings.
It cannot establish current access, permissions, closures or accessible
grades. Observe local rules at the private sports facilities, racecourse,
works entrance and cycleway. CUHK directions and shuttle services stay
within their existing network.

## Alignment and evidence

Measurements use the campus survey origin in Hong Kong 1980 Grid metres,
east and south positive. Buildings and planting use the existing foothill
instance batches. The Sha Tin additions introduce no new runtime imagery.

* The [Twin Bridges aerial](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/17/107119/57163.png)
  shows a broad pale deck to the north and a narrower red deck to the south.
  [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/114326/214239)
  shows the separate landings. The names Twin Bridges and 孖橋 come from
  OpenStreetMap ways [217397651](https://www.openstreetmap.org/way/217397651)
  and [1068023495](https://www.openstreetmap.org/way/1068023495). The
  pedestrian span excludes bicycles. The other has a marked foot strip
  beside two riding lanes. Way 1068023511 locates the lower stair. The
  upper stair follows Lands Department route 150023151.
  The adjoining stable follows the L-shaped outline 556471706.
* [Shui Chong Street](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/17/107118/57161.png)
  follows way 135716459. Ways 1068023552 and 1076075935 locate the
  adjacent shared path. Ways 1076075941–45 give the Tolo Highway crossing
  and the two approach ramps. The highway and railway below are excluded.
* The west-bank paths use 557322856 and 86127471. On the east bank,
  ways 799839359, 1068023516, 1068023505 and 540207147 follow the river
  edge and join the existing Tai Shui Hang paving at (1433.2, 3208.8).
* [Penfold Park](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/17/107117/57164.png)
  retains its winding paths and pond outlines. Way 1550271952 locates
  the perimeter service lane. Two small connections to the existing park
  paving are estimates.
* At the [Hong Kong Sports Institute](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/114334/214230),
  ways 88594546, 721202028 and 818009419 separate the vehicle and pedestrian
  decks. Ways 818009416–18 and 171796625 locate the gate and driveway.
  Way 515611839 is adjusted at the modelled tennis fence. The Rowing
  Centre uses way 962840308. The neighbouring hall is an approximate
  envelope from aerial imagery.

Lands Department imagery was available locally at zoom 17. The live
tile service timed out during the cross-check. The inset Fo Tan water
surface depicts the channel on the raised terrain. Building heights,
individual fixtures and trees are illustrative. See the elevation
checks below for the model's vertical offsets and remaining estimates.

## Ground view geometry

`campus-foothills.js` indexes walk surfaces while writing the district
mesh. Each quad has four [east, south, height] vertices. Reordering the
vertices preserves the exact triangle diagonal, including on bends and
uneven grades. `sha-tin.js` contributes only the top faces of the walk
strips, local roads and individual treads. Piers, sidewalls, water, rails
and the separate cycling surfaces are excluded. The rail segments also
act as walking boundaries at deck height, leaving lower paths open.
At a staircase the side rails follow the horizontal landings and the
slope of the flight. Each visible tread has its own level walking surface.

## Penfold Park subway

The [Lands Department 3D Pedestrian Network](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/FeatureServer/0)
provides three-dimensional routes in HK1980 Grid. The survey heights below
are in metres above Hong Kong Principal Datum. The rendered park path
is at 14.05 in local metres. Subtract 6.08 from that to get the offset
of 7.97 applied throughout the subway. The height differences and the
two distinct lift rises survive this translation.

| Route link | Location | Elevation (mPD) |
| --- | --- | --- |
| 150022970, 150022894 | Grandstand approach and stairs | 7.13 to 7.19, then down to 1.99 |
| 150023037, 150023128 | Turn and passage beneath the track | 1.99 |
| 150022901, 150022933, 150022964 | Park stairs and upper approach | 1.99 to 4.69 to 6.08 and 6.10 |
| 150023129–133 | Grandstand lift and lobby | 1.99 to 6.70 at the lift |
| 150023122–127 | Park lift and outside ramp | 1.99 to 4.82, then up to 6.03 |

[Lands Department 3D models](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637306559892_42396/FeatureServer/0)
on sheet 7-SE-2C give the grandstand lift housing (B39077288760106011)
a 2.93 × 4.38 m footprint and roof at 11.70 mPD. The park housing
(B39145288240106011) runs along the ramp and measures 4.49 × 2.39 m
with a roof at 9.20 mPD. Lobby openings match the pedestrian links.

The [2020 CEDD surface model](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7SE2C(e839n828,e839n829).zip)
shows the stair wells and the level park approach. Its returns over the
track represent the surface above the subway. Stair axes also follow
OpenStreetMap ways 179092825 and 1197599866 and the subway follows
201124408. The racecourse and terrain meshes have openings only at the
two wells. Ground view follows the treads and the lower level under the
track. Map taps cannot select the buried floor through the turf.

The [Lands Department 3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261)
textures for 7-SE-2C-16 and 17 give more detail than the 0.5 m surface
model. We projected the two textured meshes onto the tunnel axes at
18 pixels per metre. In this frame *u* increases towards the park and
*v* points right, from the origin (−29.58, 3996.28).

* The grandstand stair has a central line of posts near *u* = −6.84 m.
  About ten edges are visible at roughly 0.29 m intervals in the first
  flight. The lower flights are partly in shadow. The model uses three
  flights of ten to descend 5.20 m. The upper apron is continuous
  across both lanes. Ground view starts on the park-bound side of the
  divider and faces down the staircase.
* The park stair shows two bands of treads near *u* = 83–86.5 m and
  88–91 m. Their spacing is about 0.31 m. The last tread opens onto a
  level landing before the gate roof at *u* ≈ 96.4 m. Surface returns are
  already near 6 mPD at this gate. We keep the network's overall rise
  of 4.09 m and use 8, 10 and 9 risers from the tunnel upwards. The first
  flight is largely obscured. The gate and rail positions across the
  passage follow the modelled bore so the adjacent lift ramp stays clear.

Counts are interpretations of the visible stripes and total rises.
Neither the texture nor the pedestrian network gives a surveyed count.

The [2006 interior](https://commons.wikimedia.org/wiki/File:PenfoldPark_Tunnel.jpg),
[2016 passage and exit photos](https://hk.news.yahoo.com/遊車河揸車去彭福寵物盡情放電-032015556.html),
and [gate approach](https://hkmytravel.com/image/penfold-park-3.jpg) inform
the finishes. The closely spaced vertical balusters on the park stair
change to double silver tubes on the upper landing. Both lanes lead
through the gate. The lift ramp rejoins beyond the end of the railing.
Width, ceiling height, individual treads, railings, furnishings
and short joins to the older park paths are estimates. The [Hong Kong
Jockey Club](https://charities.hkjc.com/en-us/about-us/community-footprint/community-footprint-details?id=generalpage/about-us/community-footprint/index/facility-cards/penfold-park)
reports works on the tunnel and park connections. The model illustrates
the documented route and does not guarantee access during construction.

## River crossings and Tolo Highway elevations

The Lands Department 3D Pedestrian Network locates the links. For deck
levels we also sampled the 0.5 m CEDD 2020 LiDAR surface model in the
same grid. This matters where a route's interpolated height passes below
a bridge. For example, route 150023218 runs at 4.86 mPD, while clear
returns on **both** shared-bridge landings are near 7 mPD.

| Location | Lands Department route IDs | Approximate LiDAR heights (mPD) |
| --- | --- | --- |
| Twin Bridges | 150023238, 150023218, 150023151 | 7.2 at both ends of the northern span and 7.0 on the southern span |
| West-bank steps | 150023089, 150023217 near the junction | 5.2 on the bank, 5.6 at the foot of the stairs, 6.9 on top |
| East-bank paths | 150027672, 150023180, 150023147 | 3.5 rising to 7.1, then descending to 5.2 towards Tai Shui Hang |
| Tolo Highway | 290054897–900 | 5.6 at the junction, 10.5 partway up, 14.5 to 12.9 across the span, about 8.9 near East Rail |
| Fo Tan channel | 150027286, 150027294, 150027311, 150027304, 150041538 | 5.2 at the institute bridge and 5.9 at the separate footbridge by the river |

### Twin Bridges

[The red deck and pale railings](https://commons.wikimedia.org/wiki/File:Twin_Bridges,_Shing_Mun_River_01.jpg),
[the other span seen from the shared bridge](https://commons.wikimedia.org/wiki/File:Twin_Bridges,_Shing_Mun_River_04.jpg)
and the [2017 aerial photo](https://commons.wikimedia.org/wiki/File:Shatin_Sewage_Treatment_Works_Aerial_view_201712.jpg)
show the relative widths, deck edges, piers and open bars. The water mask
in the [CEDD surface model](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7SE2D(e839n828,e840n829).zip)
omits the middle of both spans. The [Lands Department 3D Visualisation
Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261)
covers this gap in OBJ subtiles 7-SE-2D-2, 3, 7 and 8. Sampling across the
deck triangles at quarter-metre intervals gives these approximate profiles.

| Span | Full width | High point | Six pier distances from the western path junction |
| --- | --- | --- | --- |
| Northern footbridge | 12.8 m | 7.48 mPD | 19, 50, 84, 117, 151 and 183 m |
| Southern shared bridge | 6.8 m | 7.16 mPD | 18, 49, 83, 116, 150 and 182 m |

Both ends now use the same local height offset of 8.74 m. Previously the
east bank used an offset of 1.15 m, producing a 7.59 m descent on each
crossing. The promenade and cycleway carry the correction back to the
existing relief at south coordinates 3208.8 and 3900. A retaining wall
behind the paths leaves the highway at its original level. The
[terrain model](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7SE2D(e839n828,e840n829).zip)
puts the eastern descent at 5.46 mPD beneath trees near (1057, 3628)
and 5.23 mPD near (1069, 3615).

The 7-SE-2D-2 model texture shows the turn around trees on the west
bank. Routes 150023185, 150023151 and 150023238 locate the upper flight
between (863.2, 3520.7) and (864.4, 3519.1). In the orthographic
projection of 7-SE-2D-2, three pale stripes run obliquely to that link.
The model follows the normal to these stripes from (862.72, 3520.47)
to (864.46, 3519.43), about 22 degrees off the link heading. The
estimated width between side rails is 2.65 m, with three 13 cm rises.
Both approaches use the actual end sections of this rotated flight.

On the lower flight the LiDAR surface rises from about 5.6 to 6.9 mPD
between (855.4, 3539.9) and (857.5, 3537.3), then levels out before
the cycle track. Foliage obscures the individual steps. Eight even
risers approximate that rise.

[The southern railing](https://commons.wikimedia.org/wiki/File:Twin_Bridges,_Shing_Mun_River_03.jpg)
shows twelve narrow uprights per panel, a low crossbar and a drain
beside the track. A [second view along the drain](https://commons.wikimedia.org/wiki/File:Twin_Bridges,_Shing_Mun_River_02.jpg)
shows the posts mounted outside the drain on the river edge. Neither
photo resolves the lower stair under the trees. The view of the northern span
shows the curved dark lamp heads. Post spacing and lamp heights are
estimates from these views.

### Tolo Highway

The [view from Kau To Shan](https://commons.wikimedia.org/wiki/File:Kau_To_Shan_201712.jpg)
shows the open bridge between the highway and East Rail. Structure
`I396892968503062H0` in the [Lands Department 3D-BIT00 model](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637306559892_42396)
locates the deck edges, abutments and intermediate supports. Its upper
surface descends by roughly 1.6 m across the carriageways. Ground view
uses the [western](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7SE2A(e839n829,e839n830).zip)
and [eastern](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7SE2B(e839n829,e840n830).zip)
LiDAR deck heights with the 8.74 m offset. A bend in pedestrian route
290054897 takes the approach west to (575.1, 3208.9) under the trees.
Subtiles 7-SE-2A-10 and 15 show the rising deck. The
[bare terrain](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7SE2A(e839n829,e839n830).zip)
there drops below the ramp. For example at (612.2, 3177.2) the ground
reads 6.42 mPD and the walking surface 10.46 mPD.

Across the highway, cross sections of the 3D-BIT00 model measure
4.8 m between deck edges. The top rail is about 1.2 m above the deck.
The 7-SE-2A-10 texture shows the dark surface and pale outer rails at
the turn beside East Rail. Intermediate rail details are approximate.

### Fo Tan channel

The [surface model](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7SE6D(e838n827,e839n828).zip)
has a water mask about 26 m wide. [Aerial imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/228671/428461)
shows the riverside bridge beside the rowing centre. The 3D Visualisation
Map in sheet 7-SE-6D places its central deck at about 5.98 mPD. The
[terrain model](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7SE6D(e838n827,e839n828).zip)
resolves the shaded footway on the institute bank at 4.8 to 4.9 mPD
where surface returns can reach 16 mPD in the trees. These paths use
a local offset of 8.96 m. Tree cover, transitions between datasets
and simplified railings and support shapes limit the model's accuracy.

The [view from the riverside bridge](https://commons.wikimedia.org/wiki/File:Fo_Tan_Nullah_2016.JPG)
and [the canal-side path](https://commons.wikimedia.org/wiki/File:Fo_Tan_Nullah,_Hong_Kong.jpg)
show light posts with red-brown handrails along the banks. The texture
and cross sections of 7-SE-6D-9 show a single 6.15–6.21 m deck beside the
rowing centre. The red cycle track occupies the upstream half, with
guardrails at the two outer edges. The 7-SE-6D-3 model at the
[institute entrance](https://commons.wikimedia.org/wiki/File:HKSI_entrance_2014.jpg)
shows a 13.5 m deck. Its two footways are about 3 m wide each.

Lands Department staircase 150027012 links the bank to Yuen Wo Road.
The 2020 terrain model rises from 5.12 to 5.45 mPD between
(−391.3, 4867.9) and (−392.1, 4868.9). The 3D texture shows the tree
canopy here. Two 16.5 cm risers are an estimate. The remaining rise to
the turn at (−393.6, 4870.3) follows the terrain.

The top landing has two exits. The 3D Pedestrian Network places link
150026990 along the higher footway under the trees, with 150026583
leading to the institute crossing. The terrain model rises gradually
from 5.10 mPD near (−471.9, 4801.4) to 5.27 at (−447.7, 4822.5),
5.47 near (−408, 4858) and 5.69 at the head of the steps. Ground view
also retains the roadside approach and eases both ends into the
existing pavements.

In the other direction link 150027410 curves toward the
[rowing centre](https://commons.wikimedia.org/wiki/File:HK_ShatinRowingCentre.JPG).
The 7-SE-6D-9 texture shows the bend and the crossing of the cycle
track at (−377.1, 4900.5). Links 150027443–445 and 150026746 return
to the bridge along the river. The photograph confirms the curve and
the separate paving. It does not show the two shaded stair edges.
