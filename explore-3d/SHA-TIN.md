# Sha Tin walks

Choose **Twin Bridges**, **Penfold Park** or **Hong Kong Sports Institute**
from Places and enter Ground view. These starts use the same geometry as
picking a mapped walk on the ground.

* From the pedestrian span of the Twin Bridges, cross to the east bank
  and turn left towards Tai Shui Hang. Turn right for the second bridge
  and the shared route to Shui Chong Street. A crossing over Tolo Highway
  branches off this route near the bend.
* At the western ends of the bridges two short flights of steps lead down
  to the riverside footway. Follow the bank southwest past the racecourse
  and sports grounds to the Fo Tan channel, the institute drive and Yuen
  Wo Road.
* Penfold Park is inside the racecourse. Start in the park to visit its
  paths and circular lawns. The access tunnel beneath the track and the
  race surfaces are outside the walking network.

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
surface depicts the channel on the raised terrain. Bridge grades, step
counts, building heights, individual fixtures and trees are illustrative.
The slopes between the two banks follow the district model's terrain
levels and do not represent surveyed elevations.

## Ground view geometry

`campus-foothills.js` indexes walk surfaces while writing the district
mesh. Each quad has four [east, south, height] vertices. Reordering the
vertices preserves the exact triangle diagonal, including on bends and
uneven grades. `sha-tin.js` contributes only the top faces of the walk
strips, local roads and individual treads. Piers, sidewalls, water, rails
and the separate cycling surfaces are excluded.
