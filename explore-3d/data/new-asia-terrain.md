# Pavilion of Harmony and the New Asia hillside

Elevations here are metres above Hong Kong Principal Datum (mPD). The map uses 0.55 scene units per metre and a 12 mPD origin. The previous 128.64 mPD walking level came from fitting the slab to the coarse hillside. The 12.16 m correction is local to the pavilion.

## Height checks

| Feature | Evidence | Result |
| --- | --- | --- |
| Pavilion | [Lands Department 3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261), sheet 7-NE-17C, 27 March 2025, tiles 15 and 20. [Aerial imagery](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856948/457246.png) and [CUHK photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/16.jpg) | The 3D surface reaches about 144 mPD on the glass roof and 141 mPD on the open terrace. The 2020 LiDAR gives 140.7–140.9 mPD along the sheltered aisle. Use 140.8 mPD for the finished floor, camera and paved apron. |
| Eastern stairs | [Lands Department 3D Pedestrian Network](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/FeatureServer/0), links 150001301, 150001297 and 150001045 | Follow the mapped landings from 139.95 to 128.84 mPD. The six descending links use an estimated 18, 15, 5, 17, 11 and 2 risers. Two of them contain intermediate landings. Under the trees the total of 68 remains an estimate. The last mapped link is a footpath. |
| Chih Hsing Hall | Building B396903132001063A0 on the same 3D sheet, [CUHK entrance photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/86.jpg) and [New Asia campus map](https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/campus-map/) | Model the two west bridges separately over the sunken garden. Their approximate widths are 1.4 and 4 m. The top of the solid mesh is about 141.3 mPD. Six steps and a ramp are visible at the main entrance. |

The map estimates the finished bridge levels from the top of the solid slabs. The [2016 Chih Hsing Hall photograph](https://commons.wikimedia.org/wiki/File:New_Asia_College_Chih_Hsing_Hall_2016.jpg) and links 150001123 and 150001231 place a straight ramp alongside the main steps. The [closer entrance view](https://commons.wikimedia.org/wiki/File:Chih_Hsing_Hall.JPG) supports six main steps and the wider bottom treads. The model allows a 15.2 m run and 1.54 m width, with a 1.36 m rest between inclines and a 0.94 m handrail. The solid model gives slab depths of 0.66 m at the north door and 0.68 m at the main door. The five north steps, eastern stair counts, supporting piers and handrail dimensions remain estimates. Secondary entrances are selectable manually. Outdoor routes end at the thresholds and do not imply public access to hostel interiors.

## Pavilion hillside steps

[Open the landing in the map](https://kochiuyu.github.io/gbaec/explore-3d/?view=harmony-steps).
The Lands Department 3D Pedestrian Network records a drop of 11.116 m
on route 150001297 (object 180774). It gives ten vertices. It has no
riser count or railing dimensions. Its heights come from CEDD, so the
match with the CEDD terrain at the vertices is expected.

The table numbers vertices from zero at the upper end. Distances are
horizontal metres along each segment, measured from its first vertex.
The terrain indicates two short rests inside the longer lower runs.

| Segment | Fitted descent in metres | Fitted risers | Landing level in mPD |
| --- | --- | --- | --- |
| 0–1 | 0.31–5.32 | 18 | 137.06 |
| 3–4 | 0.77–4.18 | 15 | 134.65 |
| 4–5 | 0.89–2.44 | 5 | 133.82 |
| 6–7 | 0–2.20 and 3.22–5.91 | 8 + 9 | 132.44 and 130.95 |
| 7–8 | 0–0.41 and 1.46–4.17 | 1 + 10 | 130.78 and 129.12 |
| 8–9 | 0–0.77 | 2 | 128.84 |

Compare CEDD 7-NE-17C [2020 terrain](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE17C%28e839n831%2Ce839n831%29.zip)
and [2020 surface](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE17C%28e839n831%2Ce839n831%29.zip)
with e839n831 [2010 terrain](https://bulkdata.csdi.gov.hk/cedd/lidar/2010dtm/e839n831_DTM.zip)
and [2010 surface](https://bulkdata.csdi.gov.hk/cedd/lidar/2010dsm/e839n831_DSM.zip).
At 2.35, 2.77 and 3.05 m along segment 6–7, the 2020 terrain is
132.421, 132.443 and 132.450 mPD. At 0.41, 0.77 and 1.12 m along 7–8
it reads 130.773, 130.791 and 130.813 mPD. The older survey also
shows a pause in the descent at each location.

For the surface check, project the 0.5 m terrain cell centres onto the six
segments, allowing 0.08 m beyond their ends and 0.50 m on either side.
There are 98 observations at 94 distinct points. Sampling the finished
treads once at each distinct point gives median absolute differences
of 0.037 m against 2020 and 0.071 m against 2010, down from 0.108 m
and 0.093 m before the landing changes. The spacing is coarser than a
tread. **68 is a fitted total**, even where both surveys agree.

The [Grace Tien Hall photograph](https://commons.wikimedia.org/wiki/File:Grace_Tien_Hall.JPG)
from August 2006 shows a pale tubular guard with a mid-bar about halfway
up, and two globe lamps. The model uses rail centrelines 0.52 and 1.04 m
above the grade, 50 mm tubes and typical post spacing up to 1.42 m.
The rail heights, tube sizes, lamp positions and present-day finishes
under the trees are estimates. The single rail on the bridge is a
separate structure with the dimensions given above.

## New Asia bus stop, courtyard and amphitheatre

Compare the [college plan](https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/campus-map/), Lands Department 3D Visualisation Map sheet 7-NE-17C tiles 13, 14, 18 and 19, pedestrian links 150001227, 150001230, 150001169 and 150001060, and CEDD 2020 LiDAR. The bare-earth grid describes the garden below the upper Humanities entrance. Use the surface returns for that landing.

| Approach | Modelled levels (mPD) | Evidence and limits |
| --- | --- | --- |
| Bus stop to library | 140.10 → 143.60 | The two broad flights and middle landing are at the bus stop. Allow 11 + 11 risers. The paths along both sides of the lawn are level. The [library photo](https://www.na.cuhk.edu.hk/wp-content/uploads/2022/07/%E9%8C%A2%E7%A9%86%E5%9C%96%E6%9B%B8%E9%A4%A8-1-scaled.jpg) shows a shallow threshold with a ramp on the left. Model two shallow risers to 143.88 at the doors. |
| [Cheng Ming](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/82.jpg) | 140.30 → 143.60 west, 140.52 → 142.90 south | Separate the west court approach (14 + 7) from the south door (15). |
| [Humanities](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/83.jpg) | 143.62 → 144.65 | Seven steps and a parallel sloping approach. |
| [Amphitheatre](https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/12.jpg) | 140.60 → 142.84 → 143.65 | Seven rows of seating. Each side aisle climbs 14 steps to the cross aisle, then five to the upper garden. Use the curved car park outline from the aerial view. Individual bay divisions are estimates. |
| [Water tower](https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/14.jpg) | 143.92 → 147.11 | The steps follow pedestrian link 150001095. Allow 20 risers and a graded return to the apron. Keep the lawn open between the tower and the stage. |

These are model counts fitted to the available rise, run and photos. The imagery does not resolve every tread under the trees. Forecourt rail heights of 0.58 and 1.01 m and post spacing around 1.4 m are estimates. Ground view tests count the rises on the walking faces and check the continuous ramp options.

## New Asia Circle and Humanities Building

Compare Lands Department sheet 7-NE-17C tiles 13 and 14 with the 2020 LiDAR and [parking aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856942/457246.png). The model sets the central stretch of road at 137.75 mPD and the pavement behind the four bays and loading apron at 137.90 mPD. Pedestrian links 150001140 and 150001027 reach the two lower doors of B394853136901063A0. The [upper entrance](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/83.jpg) faces the courtyard at 144.65 mPD.

| Stair | Modelled levels (mPD) | Evidence and limits |
| --- | --- | --- |
| [West stair](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856941/457246.png), 150001093 | 138.25 → 139.50 → 141.20 → 142.95 → 143.40 | The 2.02 m wide stair uses 8 + 10 + 10 + 3 risers. Trees obscure the middle flights. The last three steps extend beyond the mapped stair, followed by a gentle rise to 143.60. |
| Return stair on the eastern lecture wing | 137.90 → 139.60 → 141.76 → 143.83 → 145.99 | The north façade has stacked landings within a 7.12 × 2.20 m footprint. Allow 10 + 13 + 12 + 13 risers based on the height differences. |

At the centre of the western stair, the bare-earth raster gives 138.3, 139.5, 141.2, 142.9 and 143.4 mPD at southings 1497.55, 1499.65, 1504.70, 1507.50 and 1511.15. At e325.3 s1501 the surface raster reports 149.7 mPD and the ground raster reports 139.6 mPD. Under those crowns the grids constrain total rise, not the count of individual treads.

The west stair has two rails each side at 0.58 and 1.01 m above the flight with posts at most 1.4 m apart. These are estimates. The 3D data resolves the eastern stair landings and cheeks but does not resolve each individual tread.

The [Friendship Lodge crossing](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856944/457246.png) follows link 150001432. Trees obscure the paint, so the two crossing limits are approximate. Model B395553139201063A0 gives a 7.58 × 2.78 m bridge with a 138.065 mPD deck, 137.385 mPD soffit and side rails at 139.417 mPD. The model blends the first metre into the kerb at 138.024 mPD, 0.318 m below the surveyed abutment. The [CUHK photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/87.jpg) shows the canopy over the landing and two bars along the outside of the bend. The canopy footprint (2.72 × 2.84 m), pier positions, road rail heights (0.49 and 0.99 m) and post spacing are estimates. The bridge extends to the simplified wall, with an extra 0.86 m at the sill.

The west lane of the New Asia bus loop straddles the terrain seam at e290. The [bare-earth raster](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE17C%28e839n831%2Ce839n831%29.zip) and [surface raster](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE17C%28e839n831%2Ce839n831%29.zip) agree at about 140.2 mPD on the straight. Both ground meshes now share the bank beneath the parking row. The curve eases to 140.0 mPD at the cross lane. The model retains the existing 138.09 mPD United Road junction to the south, with an estimated 16.9% transition over 13 m.

## Grace Tien Hall west bridge

On sheet 7-NE-17C tile 20, Lands Department object I397123133907063A0 spans 14.94 m. Its section measures 2.75 m across, 2.29 m clear between parapets, 0.58 m to the masonry cap and about 0.85 m to the top of the single rail. The [Grace Tien Hall photo](https://commons.wikimedia.org/wiki/File:Grace_Tien_Hall.JPG) supports nine regular bays and a shorter end bay. Post spacing and tube diameters are approximate. The modelled hall wall trims 0.52 m off the span.

The solid slab elevation of 129.39 mPD conflicts with link 150001045 at 128.03 mPD. The latter would put the approach underground. The 2020 CEDD surface samples and the hall-side pedestrian endpoint at 128.86 mPD support a gentle grade from 128.68 to 128.87 mPD. The map uses that grade for the deck, rails and threshold. A short paved apron joins the final tread at 128.84 mPD. There is no evidence for five additional steps at the bridge.

## Cheng Ming Link footbridge

On sheet 7-NE-17C tile 20, I397313132507063A0 spans about 14.68 m across Cheng Ming Link. The enclosed bridge is 2.77 m wide with a roof at 132.04 mPD. Pedestrian links 150001302, 150001495 and 150001195 give 128.03 mPD, 0.21 m below the 3D soffit. The floor level remains unresolved. Ground view keeps the road beneath the bridge open and the hostel doors closed.

## Staff Student Centre, Leung Hung Kee Building

Compare the [CUHK entrance photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/85.jpg), [2006 frontal view](https://commons.wikimedia.org/wiki/File:Staff_Student_Centre_Leung_Hung_Kee_Building.JPG), [Lands Department parking aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856946/457247.png) and [building aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856946/457248.png). The pedestrian network locates the flights but smooths over the raised entrance. Use the surface returns on sheet 7-NE-17C and 3D tiles 14, 15, 19 and 20 to set the levels. The three thresholds are separate destinations. Directions default to the north doors.

| Route | Modelled levels (mPD) | Evidence and limits |
| --- | --- | --- |
| Parking to clock court, 150001304 | 139.75 → 140.45 | Four estimated risers of 175 mm. The square has about 4 cm of crossfall over 39 m. Keep the two pedestrian openings clear among the 48 modelled parking bays. Spacing beneath the western trees is approximate. |
| Court to north doors, 150001223 and 150001279 | 140.50 → 141.72 and 141.75 → 143.45 | Eight risers below the middle landing and twelve up to the canopy based on the two photos. Use 0.91 m rails and 0.93 m side walls as visual estimates. The ramp turns beside the upper flight. |
| Upper walk from the amphitheatre, 150001146 | 143.65 → 142.90 → 142.17 → 141.72 | Allow 4, 5 and 3 risers. The bridge has a 0.32 m slab and 1.05 m guard, both estimated. |
| Lower door, 150001026 and 150000966 | 140.10 → 140.35 → 139.86 → 140.15 | Interpolate beneath the deck from the exposed approaches. The model leaves about 2.72 m clear beneath the soffit. There is no turn between levels at the crossing. |
| New Asia Circle to south door, 150001074 and 150001376 | 134.20 → 135.78 → 137.45 → 138.60 → 139.92 | The [street view looking north](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4204754945,114.2091383371) suggests 11 lower risers and two pale rails on each side. The model fits another 10, 7 and 8 to the turns. The terrain gives 136.76 and 137.41 mPD at the two middle bends. Upper counts and rail heights of 0.58 and 1.01 m remain estimates. |

## Pavilion of Harmony and the pool edge

The [New Asia College campus tour](https://www.na.cuhk.edu.hk/social_media_columns/【campus-tour-the-pavilion-of-harmony】/),
the [college grounds gallery](https://www.na.cuhk.edu.hk/college-life/campus-environment/)
and the CUHK photograph above show a glass cantilever, an inscribed
wall, brick paving, a curved pool edge and a mature tree on the right
when facing Tolo Harbour. The model cuts the water and tree bed out of
the walkable terrace. Ground view starts under the canopy
at 142.42 mPD, 1.62 m above the paving. The tree, crescent edge, lettering and seal are simplified.
The reflections use an approximation of the tree, canopy and sky.

The [Lands Department panorama looking east](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4213965805,114.2096860821)
on 26 July 2023 shows the red brick approach, tactile paving, two silver bollards and a white picket fence. The Streetscape point cloud reads about 139.7 mPD at the kerb and 140.5 mPD near the bend of the roadside guard. The model places the bollards at the path centreline with 1.60 m clear between them. Their 1.10 m height and the lawn boundary are fitted to the picture. The separate roadside guard is outside this reconstruction.

## New Asia Circle and the Mong Man Wai hillside

The CEDD 7-NE-17C samples at east 479 m fall from 139.68 mPD near the
Staff Student Centre to 134.04 mPD on the road at south 1629 m. The foot
of the south staircase now meets this pavement at about 134.2 mPD.
The fitted stair returns to the original entrance level of 139.92 mPD.
The count in the table above is a reconstruction under tree cover.

The [7-NE-22A bare-earth sheet](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22A%28e839n830%2Ce839n831%29.zip)
continues the slope down to [Central Avenue](campus-detail.md#mong-man-wai-building).
A 37 × 33 grid covers east 390–570 m and south 1610–1770 m. At south
1640 m the 1 m mesh takes its northern edge from the 5 m New Asia
triangles. Along the Central Avenue bend the road cuts into the bank.
The transition back to the lower-resolution terrain to the west is fitted.

## Rebuilding the terrain

The [Lands Department 5 m grid](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-5m-grid-dtm) and 3D mesh provide regional context. For the steep bank use the Civil Engineering and Development Department's 2020 bare-earth LiDAR sheets [7NE17C](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE17C%28e839n831%2Ce839n831%29.zip) and [7NE17D](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE17D%28e839n831%2Ce840n831%29.zip). The [surface sheet](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE17C%28e839n831%2Ce839n831%29.zip) is a separate check on structures and trees. Data and imagery © HKSAR Government.

From explore-3d, run the following with NumPy and Pillow and the extracted TIFF files.

```sh
python tools/bake_new_asia_terrain.py DTM7NE17C.tif DTM7NE17D.tif DTM7NE22A.tif
node tools/verify_connections.mjs
```

The generator takes a 3 × 3 pixel median every 5 m and stores decimetres in rows from north to south. The 81 × 41 grid covers survey east 290–690 m and south 1440–1640 m relative to HK1980 (839111.8957, 832867.4188). The runtime blends into the original triangles at the boundary and cuts the bank beneath the terrace and stairs. The same triangles support terrain queries, road building and Ground view. The pedestrian mesh supplies the walking surface above them.
