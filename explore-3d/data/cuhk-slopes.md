# Campus slopes and rock

The model uses the Hong Kong Civil Engineering and Development Department (CEDD) [Registered Man-made Slopes](https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1636517655915_91216) and [Boulder](https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1636520781735_27174) datasets. The simplified geometry and visual interpretation are for the campus map only.

## How to read the landscape

The 214 cut and combined cut/retaining-wall outlines constrain where rock can appear. Steepness alone does not show that a surface is bare. The bands in `campus-rocks.js` follow exposed stretches in six of the outlines. Positions are in survey metres. Terrain colour is clipped to each ring. Relief stops at paths, structures and narrow edges, leaving only the surface texture along C284. The existing terrain height field stays intact. Ground view tests the raised facets as solid surfaces.

Lands Department imagery of the southern boulder zones [S7_751](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428466/228638.png) and [S7_752](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428468/228636.png), and the [north](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428461/228628.png) and [south](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428461/228631.png) sections of S7_753 on the western hillside shows tree cover and deep shadow. The inventory gives size observations without coordinates for individual rocks, so these zones no longer generate scattered stones.

## Image checks

The links pair Lands Department imagery with ground panoramas on Google Maps. Viewpoints can change and the sources can differ in date. The ground views help distinguish stone, facing, soil and vegetation. They do not establish precise lengths, individual fractures or tree positions. In particular, some faces are obscured by fencing or foliage.

| Area and slope ID | Views | Interpretation |
| --- | --- | --- |
| Satellite receiving station, C275 | [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428469/228624.png), [roadside](https://www.google.com/maps/@22.4209083,114.2068138,0a,73.7y,4h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0eWf5AE!2e10), [looking west](https://www.google.com/maps/@22.4209469,114.2069189,0a,73.7y,283h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0eXXpgE!2e10), [west end](https://www.google.com/maps/@22.4210447,114.2062813,0a,73.7y,78h,90t/data=!3m4!1e1!3m2!1scVPuoEDu04hyKkmo8oeExQ!2e0) | Two darker rock runs below the crest. The stone-faced supports are approximated by the same cliff material. Leave the wooded return clear. |
| Central Avenue below United College, C45 | [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428467/228625.png), [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428469/228624.png), [west face](https://www.google.com/maps/@22.4198522,114.2047477,0a,73.7y,340h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0a3xQA!2e10), [east face](https://www.google.com/maps/@22.419888,114.205118,0a,73.7y,3.64h,90t/data=!3m4!1e1!3m2!1sm0yqwZIb3EjOJPyv0RjJeg!2e0), [wooded bank](https://www.google.com/maps/@22.4198619,114.2036712,0a,73.7y,310.08h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0cW-Zg!2e10) | Broken exposed stretches along the road. The upper bend is estimated from the aerial view. |
| Science Centre, C14 | [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428471/228625.png), [rock detail](https://www.google.com/maps/@22.4198941,114.2078713,0a,73.7y,6h,90t/data=!3m4!1e1!3m2!1s7aJtP3EZ2uYowvuwW5p-sA!2e0), [fence](https://www.google.com/maps/@22.4198857,114.2083121,0a,73.7y,321h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0a28Lg!2e10) | Light fissured stone along the road, limited by the wooded bank. |
| Residence Road, C2 | [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428466/228622.png), [road bend](https://www.google.com/maps/@22.4219588,114.2044631,0a,73.7y,203h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0dXtTA!2e10), [vines](https://www.google.com/maps/@22.421959,114.2042034,0a,73.7y,167h,90t/data=!3m4!1e1!3m2!1s6SeEvp8LHsx-n8d8S9A9vw!2e0) | Short dark outcrop partly obscured by vegetation. |
| Campus Circuit East, C284 | [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428478/228624.png), [north](https://www.google.com/maps/@22.4208048,114.2127189,0a,73.7y,254h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0fWgbw!2e10), [south](https://www.google.com/maps/@22.4205035,114.212786,0a,73.7y,312h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0fWYYw!2e10) | Narrow strip of exposed material. |
| Hang Seng Hall, C59 | [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428467/228620.png), [shelter](https://www.google.com/maps/@22.4233027,114.2051155,0a,73.7y,182h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0dWHOQ!2e10) | Earth tone behind the shelter. |
| Eastern wooded bank, C38 | [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428474/228625.png), [sports field](https://www.google.com/maps/@22.4193763,114.2116991,0a,73.7y,340h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgICcgv6agAE!2e10), [eastern road](https://www.google.com/maps/@22.4224551,114.2120281,0a,73.7y,231h,90t/data=!3m4!1e1!3m2!1sDa2UkCEGKP7knWo-R-Rlmg!2e0) | Canopy or obstructed views. Omit speculative ledges. |
| Village Path, C147 | [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856947/457251.png), [street and survey checks](#village-path-below-mong-man-wai-building) | Dark exposed rock below the west terraces. Scrub and trees cover much of the upper and eastern slopes. |
| Southern approach | [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428464/228636.png), [Lai Ping Road](https://www.google.com/maps/@22.4112154,114.2092127,0a,73.7y,321h,90t/data=!3m4!1e1!3m2!1sWJVs5eTni1cxUEMm-p3qjQ!2e0), [bank](https://www.google.com/maps/@22.4130785,114.2031029,0a,73.7y,355h,90t/data=!3m4!1e1!3m2!1secDaBe-CsEhurghw4E2Bjw!2e0) | Vegetated banks with low walls. |

## Rebuilding the extract

Download the [Slopes query](https://portal.csdi.gov.hk/server/rest/services/common/cedd_rcd_1636517655915_91216/MapServer/0/query?where=1%3D1&geometry=838681,830087,840031,832087&geometryType=esriGeometryEnvelope&inSR=2326&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=true&outSR=2326&f=json) and [Boulder query](https://portal.csdi.gov.hk/server/rest/services/common/cedd_rcd_1636520781735_27174/MapServer/0/query?where=1%3D1&geometry=838681,830087,840031,832087&geometryType=esriGeometryEnvelope&inSR=2326&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=true&outSR=2326&f=json). From the `explore-3d` directory with Shapely installed, run `python tools/prepare_slopes.py slopes.json boulders.json`. The map reads the local extract and needs no survey service at runtime.

Each row contains a feature ID, the first slope angle in degrees (null for boulder zones) and a ring in east/south metres from the harbour origin. The export uses map sheet 7NE-C, parts of at least 90 m², a minimum first slope height of 3 m and an angle of at least 30°. It simplifies cuts within 1.1 m and boulder zones within 4 m before rounding. The rendering thresholds are visual choices. Run `python tools/verify_shuttle_tours.py` to check Ground view clearance, paths, road surfaces and building footprints on desktop and touch layouts.

## Rebuilding the vegetation samples

Use the Lands Department WGS84 XYZ imagery layer linked above. Cache the 560 zoom-19 tiles covering columns 428460–428479 and rows 228613–228640 as `19-{column}-{row}.png`. From `explore-3d`, run `python tools/prepare_slope_cover.py /path/to/tiles` with NumPy, Pillow, pyproj and Shapely installed.

The script transforms a jittered nine-metre grid inside the registered polygons to tile pixels. A textured, predominantly green 24 × 24 pixel neighbourhood (about 6.6 m across) suggests canopy. Grass and deep shadow can be misclassified. The current extract contains 3,789 candidate positions in 203 registered areas. Only the survey coordinates and area keys ship in `cuhk-slope-cover.json`. The renderer rejects conflicts with exposed runs, existing stands, roads, walking links, stops and buildings, then varies the height and colour of the remaining plantings. Tree and shrub sizes are artistic estimates.

## Village Path below Mong Man Wai Building

[View the cut in the map](https://kochiuyu.github.io/gbaec/explore-3d/?view=village-path).
CEDD feature 37539, 7NE-C/C147, records a cut about 140 m long and 40 m
high with a first slope angle of 75°. The inventory gives the extent of
the cut. The surface varies substantially within it. The retaining wall
on CR148 belongs to the separate slope down to Clinic Road.

The Lands Department [3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261)
covers the bank in tiles 20 on 7-NE-17C and 5 on 7-NE-22A. The textured
model shows narrow ledges around 99–102, 110–112 and 121–122 mPD.
The [aerial photograph](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856947/457251.png)
shows the crowns above them. The shadow east of the laboratory obscures
the lowest face. Use the Lands Department Streetscape views from
28 July 2023 (NTEFG/20230728AFPD) to see below the canopy.

| Street view and direction | Visible detail |
| --- | --- |
| [West end](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4198224715,114.2095361301), 8° | A gate closes the narrow stair at about E516.5 S1697.7. The two-bar handrail rises on the right. |
| [Lower cut](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4198475945,114.2095879861), 324° and 11° | Dark jointed rock, an open stepped drain near E522.7 S1695.4, silver guards, patchy grass and trees above. |
| [Pipes](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4198919875,114.2097250361), 1° | A short concrete facing, a downpipe and five blue valve wheels near E542 S1688.6. Parallel bays run along the uphill edge of the road. |
| [East bend](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4201370065,114.2100912191), 261° | Dense scrub and tree cover towards International House 3. |
| [Near Panacea Lodge](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4202961685,114.2101702321), 270° | A smaller outcrop below another guard breaks through the trees. |
| [Gate and planter](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4198224715,114.2095361301), 339° | Two mesh panels, a raised sill, a drain grate and bamboo in a block planter. |
| [Side view of treads](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4198475945,114.2095879861), 287° | Count tread intervals along the right edge. A vehicle obscures the foot. |
| [Oblique rail view](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4198666595,114.2096428261), 286° | Match posts against the west view. The lower rail changes direction above the rock. |
| [Valve bank and netting](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4199192425,114.2098329521), 311° and 350° | Five blue wheels in two rows. Wire mesh covers the crag to the east, with vines at the edges. |

### Gated slope stair

The maintenance stair on Village Path is separate from the public side
stair on New Asia Circle. The gate stays closed in Ground view. The
model has **34 rises to the first ledge, a short rest and 8 more rises**
to the upper ledge. This is an estimate. The sill and kerb are excluded.

We matched the gate corners and post tops in the street views above,
using the panorama camera positions and perspective rays through each
image point. The first two full posts above the gate are about 1.74 m
apart in plan. The side view shows eight tread intervals between them.
The head-on view gives a similar spacing. This suggests a rise near
0.20–0.21 m with about 0.22 m of horizontal travel on the lower run.
The gate, parked vehicles and branches hide other treads. The slope
inventory and terrain samples cannot resolve individual steps.

| Model section | Height in mPD | Fitted rises | Basis |
| --- | --- | ---: | --- |
| Pavement to gate sill | 91.96–92.19 | Separate sill | Bottom of gate frame and pavement |
| Sill to first full post | 92.19–93.82 | 8 | Partly hidden by gate |
| First to second post | 93.82–95.49 | 8 | Visible tread spacing in two views |
| Second to third post | 95.49–97.11 | 8 | Similar spacing, plants obscure edges |
| Third post to first ledge | 97.11–99.13 | 6 + 4 | Estimated at changes of gradient |
| Short rest to upper ledge | 99.13–100.84 | 5 + 3 | Least certain under vegetation |

The heights above are model coordinates. For 14 observations of the
first five posts from three camera positions, the median height from
the apparent post foot to the top rail was 0.95 m. The median vertical
distance between the rail centres was 0.44 m. Spreads across observations
were about 0.07 m and 0.04 m respectively. For example, at a horizontal
camera depth of 8.11 m the second post in the west view spans 63 pixels
in a 960 × 640 perspective image with a focal length near 555 pixels.
This gives about 0.93 m after correcting for pitch. Allow at least
0.1 m for uncertain post feet, occlusion and panorama stitching.

The model uses 0.95 m and 0.51 m rails, about 1.7–1.8 m post spacing
on the lower stair and about 1.9 m on straight benches. The 52 mm tubes
and 60 mm uprights represent widths of only a few pixels. The estimated
gate post centres are 0.68 m apart with a roughly 0.54 m wide leaf.
The two outer crossbar centres are about 1.07 m apart vertically.
The gate turns about 24° from east and sits on the raised sill.

### Exposed rock and woodland

The lower western rock face uses cross-sections through the toe, 94 m,
96 m and lip of the cut, fitted to CEDD terrain sheet 7NE22A and checked
against the Lands Department textured surface. The profile retreats
behind the uphill parking bays. The rainwater channel ends at a catchpit.
The dark outcrop projecting beside the downpipe is distinct from the
netted face east of the concrete panel. Fissures, net spacing, vines
and small rock edges are illustrative.

The aerial surface includes crowns, wires and railings. The lower bank
uses the street views to separate low vegetation from trees. An isolated
crown at E531 S1688 rises about 6 m above the shelf. Tree trunks towards
the bend are placed on the verge, including one near E573 S1658.5 whose
crown projects over the road. Shorter growth leaves the pipe crossing
clear. Exact tree positions and individual crown shapes are estimates.

### Terrain and vegetation samples

CEDD 2020 terrain sheets [7NE17C](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE17C%28e839n831%2Ce839n831%29.zip)
and [7NE22A](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22A%28e839n830%2Ce839n831%29.zip)
place the roadway at about 91.7 mPD opposite House 5 and 92.3 mPD as it
reaches House 3. The model blends a 2 m grid into the existing terrain
and holds a level cross-section across the drive and parking. Both meshes
share the edge at south 1640. Entrance and parking levels are fitted.
The street turns away from the wall before the larger rise up the hill.

Subtract those bare-earth samples from the matching surface sheets
[7NE17C](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE17C%28e839n831%2Ce839n831%29.zip)
and [7NE22A](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE22A%28e839n830%2Ce839n831%29.zip)
to estimate vegetation heights. The sampler skips the adjacent buildings,
prefers high returns within each patch and discards overlapping candidates.
The renderer checks clearances again. Low plants at the ledges are illustrative.

To regenerate `data/village-path.json` from the extracted GeoTIFFs,
install NumPy, Pillow and Shapely and run this from `explore-3d`.

```sh
python tools/bake_village_path.py DTM7NE17C.tif DTM7NE22A.tif DSM7NE17C.tif DSM7NE22A.tif
```
