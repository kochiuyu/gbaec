# CUHK outdoor detail and the Sha Tin skyline

All layers use local files. The first campus frame can appear before these
assets finish loading. District scenery is built in stages. The innermost
details, including narrow roof dividers, individual trunks and harbour street
furniture, are culled by distance. [Tai Po and the islands](../TOLO.md) and
[Ma On Shan](../MA-ON-SHAN-TOWN.md) have their own source notes.

Coordinates are local metres east and south from 114.2045° E, 22.4352° N in
the Hong Kong 1980 grid, scaled by 0.55 for the scene. The model uses separate
vertical datums for the campus and the harbour. The scenery beyond the
existing map boundary is for views from within the map. It doesn't extend the
Ground view, transit or routing network into Sha Tin.

## Places to compare

* At University Mall, look through the Gate of Wisdom along the granite
  paving in this [CUHK photograph](https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/3.jpg).
  The Forum (惠園) is north of the gate. The garden, pergola, basins, seats,
  stepping stones and circular platform use OpenStreetMap ways 230088369,
  437403496–8 and 1072300313–6. The curved seating and stone joints are
  simplified. The two ground-level walks through the Forum and along the
  Mall are exercised by the browser test.
* Near Sir Philip Haddon-Cave Sports Field, the upper tennis court sits
  over the Estates Management Office. Compare ways 198965339, 772869174
  and 955764583–4 and the CUHK directory entry for the office. Enter the
  office on the lower level or take the north flight to the tennis court.
  The strip south of the track follows the open practice field (230088370).
* On Residence Lane 3, check the three courts (174133745, 174133751,
  174133756), separate basketball court (696387726) and the access from
  the turning head. The raised platforms and adjoining road use local
  terrain patches. The two smaller practice surfaces (230131247 and
  1316872000) retain the existing hillside. The two play areas use the
  clear parts of 783554780–1. Their equipment is illustrative. The
  tree-covered site on way 136637852 remains unconfirmed.
* Check the two wings and courtyard of CUHK Medical Centre, the roof of
  the Hyatt, the Science Park lakefront and the adjoining pedestrian
  bridges. References for Hong Kong Science Park are in the
  [district module](../landmarks/science-park.js). Shading, planting,
  plant room heights and bridge clearances are visual estimates.

## Local survey files

### Woodland

[prepare_woodland.py](../tools/prepare_woodland.py) samples Lands Department
aerial imagery at zoom 19. Use the [registered slope tile cache](cuhk-slopes.md)
and run `python tools/prepare_woodland.py /path/to/tiles19` from
`explore-3d` with Chromium, Playwright, PyProj, NumPy, Shapely and Pillow.
The tool loads the scene without this extra layer. It rejects open lawn,
water, existing canopy bins, roofs, roads, walk surfaces, rail corridors,
court masks, bus stops and rock faces. Each remaining sample encodes a
crown class and position in three bytes, in base64 rows. The high 11 bits
are east + 430, the next 11 are south − 800 and the low two bits are the
class. These are samples of canopy cover, not a survey of individual trees.

### Rooftops

Each [roof record](cuhk-roofs.json) gives east, south, roof elevation in
hundredths of a scene unit, bearing in degrees towards south, length,
depth and a treatment. The three treatments represent a dark glazed
panel, a grille bank and a short headhouse.

To review placements, extract the horizontal top triangles of the rendered
buildings in world coordinates before batching. Union triangles at the
same height in each part, subtract higher shapes and rotate the remaining
flat sections to align with their longest edge. Compare against local
orthophotos in that frame. The sampled placements use a 0.4 m grid and
leave at least 1.2 m to the outline and openings. Colour and texture give
a visual approximation of roof character. Exact equipment types, heights
and counts cannot be read reliably from nadir imagery. The Medical Centre,
Hyatt and Science Park have their own fitted models.

### Outer relief

The [foothills file](cuhk-foothills.json) covers the western ridge, Kau To,
Fo Tan and the river valley. The `grid` and `back` arrays start with east,
south, spacing and vertical increment, followed by base64 rows of
unsigned height samples. Source elevations use the
[Lands Department 5 m terrain grid](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-5m-grid-dtm)
in HK1980. The near grid uses 25 m blocks at 30 m spacing. The more distant
horizon uses a 100 m grid. Heights are quantised, blended at the edges
and graded at the river, racecourse and road links to meet the scene.

The [Lands Department building layer](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637211194312_35158)
supplies active footprints and top minus base heights, with storeys as
a fallback. The `blocks` array approximates footprints by oriented volumes
and splits irregular outlines. Le Cap has separate outlines at the campus
seam in [campus-west.js](../campus-west.js). The `roads`, `rail`, `tracks`
and `works` arrays follow mapped alignments and shapes. The river walls,
Tate’s Cairn approaches, Twin Bridges and more distant crossings use
simplified widths and estimated grades. Compare the
[riverfront](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/17/107119/57162.png)
with the basin groups and the racecourse behind them.

Across the Twin Bridges, the A Kung Kok village uses 69 simplified
building sections. The lanes follow OpenStreetMap ways 145662392–4,
145662397, 145667248, 145667253–4 and 1230092784. The land below these
houses meets the Ma On Shan platform at 4 m. The road and forest edge
follow the village slope, with small adjustments for the coarse grid.
Check the height and colour at the join with the Tai Shui Hang viaducts.

Survey sources include the Hong Kong Lands Department and ©
[OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
[Geofabrik Hong Kong extract](https://download.geofabrik.de/asia/china/hong-kong.html).
OSM-derived data is available under the
[Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/).

## Verification

Run `python tools/verify_progressive.py` to hold the valley and harbour
downloads while using the preview. Run `python tools/verify_shuttle_tours.py`
for the desktop and touch geometry, camera, navigation, room and transit
checks. Inspect close and wide views after changes to the terrain. A road
can have the right plan coordinates and still be hidden by the edge of
one of the neighbouring meshes.
