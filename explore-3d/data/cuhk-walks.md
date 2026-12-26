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
closure information. The 3D walking trace uses the map terrain for height.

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
