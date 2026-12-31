# Pavilion of Harmony and the New Asia hillside

Elevations here are metres above Hong Kong Principal Datum (mPD). The map uses 0.55 scene units per metre and a 12 mPD origin. The previous 128.64 mPD walking level came from fitting the slab to the coarse hillside. The 12.16 m correction is local to the pavilion.

## Height checks

| Feature | Evidence | Result |
| --- | --- | --- |
| Pavilion | [Lands Department 3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261), sheet 7-NE-17C, 27 March 2025, tiles 15 and 20. [Aerial imagery](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856948/457246.png) and [CUHK photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/landmarks/16.jpg) | The 3D surface reaches about 144 mPD on the glass roof and 141 mPD on the open terrace. The 2020 LiDAR gives 140.7–140.9 mPD along the sheltered aisle. Use 140.8 mPD for the finished floor, camera and paved apron. |
| Eastern stairs | [Lands Department 3D Pedestrian Network](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/FeatureServer/0), links 150001301, 150001297 and 150001045 | Follow the mapped landings from 139.95 to 128.84 mPD, ending on a raised approach at 128.03 mPD. The 3D route stays level as the hillside falls below the approach to Grace Tien Hall. |
| Chih Hsing Hall | Building B396903132001063A0 on the same 3D sheet, [CUHK entrance photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/86.jpg) and [New Asia campus map](https://www.na.cuhk.edu.hk/college-life/facilities-and-hostels/campus-map/) | Model the two west bridges separately over the sunken garden. Their approximate widths are 1.4 and 4 m. The top of the solid mesh is about 141.3 mPD. Six steps and a ramp are visible at the main entrance. |

The map estimates the finished bridge levels from the top of the solid slabs. The north flight, eastern tread counts, ramp bends, supporting piers and handrail dimensions are inferred. Secondary entrances are selectable manually. Outdoor routes end at the thresholds and do not imply public access to hostel interiors.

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

## Grace Tien Hall west bridge

Lands Department model I397123133907063A0 (tile 20) gives a 14.94 m span, 2.75 m overall width, 2.29 m clear opening, 0.687 m slab depth, 0.584 m parapets and guard tops about 0.85 m above the deck. The rail infill spacing is approximate. The modelled hall wall trims 0.52 m off the span. The 3D deck lies at 129.39 mPD, while the walk uses pedestrian link 150001045 at 128.03 mPD to meet the existing hall threshold. The absolute height remains unresolved.

## Rebuilding the terrain

The [Lands Department 5 m grid](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-5m-grid-dtm) and 3D mesh provide regional context. For the steep bank use the Civil Engineering and Development Department's 2020 bare-earth LiDAR sheets [7NE17C](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE17C%28e839n831%2Ce839n831%29.zip) and [7NE17D](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE17D%28e839n831%2Ce840n831%29.zip). The [surface sheet](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE17C%28e839n831%2Ce839n831%29.zip) is a separate check on structures and trees. Data and imagery © HKSAR Government.

From explore-3d, run the following with NumPy and Pillow and the extracted TIFF files.

```sh
python tools/bake_new_asia_terrain.py DTM7NE17C.tif DTM7NE17D.tif
node tools/verify_connections.mjs
```

The generator takes a 3 × 3 pixel median every 5 m and stores decimetres in rows from north to south. The 81 × 41 grid covers survey east 290–690 m and south 1440–1640 m relative to HK1980 (839111.8957, 832867.4188). The runtime blends into the original triangles at the boundary and cuts the bank beneath the terrace and stairs. The same triangles support terrain queries, road building and Ground view. The pedestrian mesh supplies the walking surface above them.
