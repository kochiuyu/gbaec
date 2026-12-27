# Walking and bus directions

The directory contains 178 places. Each place and shuttle stop has an
`access` node in [cuhk-walks.json](cuhk-walks.json). Names with a CUHK
record ID use `place-<id>`. Other named sites use `place-<name>`. This
preserves distinct destinations that share a map code.

## Walking

Rebuild the network with [bake_walking_network.py](../tools/bake_walking_network.py).
It uses a CUHK [OpenStreetMap extract](https://api.openstreetmap.org/api/0.6/map?bbox=114.2001,22.4106,114.215,22.4281).
The derived walking database is © OpenStreetMap contributors, available
under the [Open Database License](https://www.openstreetmap.org/copyright).

Nodes are east and south metres in the campus survey frame. Each edge
holds two node indices and a name index. The planner calculates the
shortest distance along mapped footways, stairs, paths and local streets
where walking is allowed by the available tags. It preserves separate
levels at bridges by using OSM junctions. It does not connect crossing
lines just because they appear close on a plan.

These are outdoor approaches. The generator projects each place onto the
connected network and splits the chosen segment. The public approach to
the Vice-Chancellor's Residence ends outside the private driveway. Wu Yee
Sun College uses Residence Lane 1. Adjacent buildings can share one
approach. A zero distance means the same access point. The user must
locate the entrance on site. There is no indoor, step-free or real-time
closure information. The 3D trace follows the terrain, pavement, stair
treads and the appropriate level of each bridge.

### Multiple approaches

[Entrance choices](../building-entrances.js) use the building key for the
primary arrival. Alternatives can point to a distinct graph terminal or
to another building's access node for shared facilities. An explicit
choice fixes the endpoint. Otherwise a multi-source search starts at
each eligible approach at distance zero. A second search does the same
from the destination for walks after bus trips. This does not add
shortcuts through buildings to the walking network.

Walking legs retain the selected buildings in `from` and `to`. The actual
access keys in `fromAccess` and `toAccess` determine the plotted endpoints,
directions and playback notes. See [the review](../ENTRANCES.md) for
sources, limitations and regeneration steps.

## Bus options

[building-planner.js](../building-planner.js) starts at all reachable
boarding points and considers the walk from each possible last stop.
It uses the same ordered ride edges, visitor rules, periods and short
walking connections as the stop planner. Switching off short transfers
preserves the initial and final walks. Each period is searched separately.

The ranking compares walking metres plus one quarter of the ridden
distance, 30 metres per stop interval and 220 metres per boarding.
A second search puts more weight on reducing walking, using one
twenty-fifth of ridden distance, 6 metres per interval and 80 metres per
boarding. It adds an alternative if it saves at least 40 metres on foot.
Only bus options that reduce walking compared with the direct walk are
shown. These are comparison weights, not estimated arrival times.
Check the linked CUHK timetables before travelling.

## Verification

Run from `explore-3d/` with Node 22+, Python, Chromium and Playwright.

```sh
node tools/verify_building_planner.mjs
node tools/verify_shuttle_planner.mjs
python tools/verify_shuttle_tours.py
```

The Node sweep uses each route's average segment length for ranking
without a scene. The browser uses the actual road distances between
visits and exercises selection, filters, route fitting and playback.

## Rendered paths and levels

After rebuilding the walking graph, use the **same OSM XML extract** with
`python tools/bake_connections.py campus.osm`. This creates
`cuhk-pedestrian.json` locally. The source, licence and attribution above
apply to this companion database too. The graph includes local survey
adjustments at Mei Yun Tang, the engineering buildings, Kunkle Student
Centre and the Chung Chi library walk. Walk directions
and the geometry renderer share the corrected coordinates.

[college_approaches.py](../tools/college_approaches.py) extends 29 outdoor
destinations across the nine colleges. Both generators use the same list.
Each extension starts at the former access point and ends just outside a
building or plaza. These last few metres are modelled from the surrounding
architecture and pavement. They have no independent OSM way ID. Their
string IDs match the place keys. Morningside and Ying Lin Tang also have
named connections along existing service lanes.

The optional `landing` field sets the target elevation in scene units.
The `sill` pair records the remaining distances in survey metres along
the two sides of the approach to the building outline. The renderer
fits a short threshold there, keeping the route endpoint outside the wall.
Refit these distances if the outline or the approach width changes.
A gallery continues an elevated walk to the side of a building. The small
canopies and glazed panels at some landings are illustrative. Use the
building directory and on-site information to find the public entrance.

Each OSM run records its way ID, kind, ordered graph indices and
available bridge, layer, slope and stair metadata. Si Yuan Stairs retain
their own centreline because the planner prunes the dead end. A bridge tag
alone does not establish deck height. Only identified crossings with usable
landings receive a new span. The custom engineering and lake decks supply
their own walking surfaces.

Stair counts, widths and elevations are approximate except where explicitly
mapped. Steps rise above the rendered slope, with terrain skirts under the
outer edges. New strips yield to existing pavement, building clearances,
the authored station scene and road crossings. A counted run may therefore
contribute only part of its length. Building approaches are still outdoor
approximations. An elevated link through a building may require finding a
lift or entrance on site.

Run `node tools/verify_connections.mjs` and `node tools/verify_surfaces.mjs`
before the browser tests. In the browser, `__explore.getSurfaceStats()`
reports indexed triangles and the lengths of the newly drawn runs. Each
feature entry contains the way or connection ID, emitted section count and rounded length
in survey metres.

The walking preview uses bridge node pairs to select the upper deck.
Ordinary crossing streets remain on the lower level. Four covered
connections at the engineering buildings and United College interpolate
between the bridge landings and the next known approaches. These are
estimated profiles for the journey line. They do not specify the indoor
lifts, stairs or floors a visitor should use.

## Hillside paths and the main entrance

Runs marked `verge` follow existing links beside access roads. The renderer
samples the asphalt, paving and podium before placing a run. Paths share a
landing where they share a graph node. In particular, the stairs beside the
Chak Cheung Street flyover connect to the upper pavement, while the ferry
approach passes below it. Test the lower route with the preceding foot level.
Sampling the highest triangle alone reports a jump at the bridge edge.

The Four Pillars use the four [western outer](https://www.openstreetmap.org/node/5265896248),
[western inner](https://www.openstreetmap.org/node/5265896238),
[eastern inner](https://www.openstreetmap.org/node/5265896254) and
[eastern outer](https://www.openstreetmap.org/node/5265896231) artwork nodes.
The open centre and transverse arms follow [CUHK’s main entrance photograph](https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/1.jpg).
Pier dimensions and grades are estimated.

The [Lands Department imagery](https://www.hkmapservice.gov.hk/) helps locate
the paths in plan. CUHK photographs show the façades of
[Hang Seng Hall](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/98.jpg),
[Mong Man Wai](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/39.jpg)
and [Wen Lin Tang](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/78.jpg).
Trees and roofs obscure parts of these routes. The model uses estimated
levels for landings and covered passages. It does not establish public
access or step-free travel.
