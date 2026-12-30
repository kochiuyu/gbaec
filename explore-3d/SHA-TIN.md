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
  beside two riding lanes. Ways 1068023511–12 provide the stair axes.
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
and the separate cycling surfaces are excluded.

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

The [2006 interior](https://commons.wikimedia.org/wiki/File:PenfoldPark_Tunnel.jpg),
[2016 passage and exit photos](https://hk.news.yahoo.com/遊車河揸車去彭福寵物盡情放電-032015556.html),
[roof and columns](https://hkmytravel.com/image/penfold-park-3.jpg)
and [stair rails](https://hkmytravel.com/image/penfold-park-4.jpg) inform
the finishes. Width, ceiling height, individual treads, railings, furnishings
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

[The red deck and pale railings](https://commons.wikimedia.org/wiki/File:Twin_Bridges,_Shing_Mun_River_01.jpg)
and [the other span seen from the shared bridge](https://commons.wikimedia.org/wiki/File:Twin_Bridges,_Shing_Mun_River_04.jpg)
show the straight bridge edges and open bars. Water masks in
[7SE2D](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7SE2D(e839n828,e840n829).zip)
leave the middle of both spans unsampled. We joined the two ends with a
steady grade. The west-bank model adds 8.74 m to local heights and the
east landings add 1.15 m. The visible slope across the river reflects
this change of datum. The east path blends into the existing Tai Shui
Hang pavement.

[Tolo Highway west](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7SE2A(e839n829,e839n830).zip)
and [east](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7SE2B(e839n829,e840n830).zip)
use the same 8.74 m offset. The [2017 aerial photo](https://commons.wikimedia.org/wiki/File:Shatin_Sewage_Treatment_Works_Aerial_view_201712.jpg)
shows the crossing just east of the railway. The long ramp starts beside
Shui Chong Street. The section under tree crowns interpolates between
visible landings. Over the highway, returns include both the road and the deck.
The model follows the upper, continuous surface.

The [Fo Tan channel](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7SE6D(e838n827,e839n828).zip)
uses a local offset of 8.96 m at the crossings. Its water mask is about
26 m wide. [Aerial imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/228671/428461)
shows the riverside bridge beside the rowing centre. Its pedestrian strip
now connects the Yuen Wo Road bank to the promenade independently of the
cycle lane. Step counts, pier spacing, rails, short transitions to the
existing paths and heights beneath trees remain estimates.
