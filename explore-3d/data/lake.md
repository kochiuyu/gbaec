# Lake Ad Excellentiam and Philosophy Path

[Open the lake](https://kochiuyu.github.io/gbaec/explore-3d/?view=lake). Ground view starts on the western leg of Crooked Bridge. The route towards the stadium runs along the bank to the Arched Bridge and Lions Pavilion. The north and west crossings also connect the island to the mainland.

## Survey and model heights

Coordinates in `lake-site.json` are metres east and south of the campus origin at HK1980 grid E839111.90 N832867.42. The shoreline follows the Lands Department [basemap](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/basemap/WGS84/20/856946/457264.png) and [aerial imagery](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856946/457264.png), with gaps closed under the crossings. The same outline controls the masonry, lake bed, vegetation clearance and open-water boundary. The western inlet and the long narrow reach beside Lingnan Stadium belong to this water body.

The 49 × 61 height grid samples CEDD 2020 bare-earth sheets [7-NE-22A](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22A%28e839n830%2Ce839n831%29.zip) and [7-NE-22C](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22C%28e839n830%2Ce839n830%29.zip) every five metres in both directions, rounded to decimetres. Compare the [surface model](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE22A%28e839n830%2Ce839n831%29.zip) for the bridge profiles. Open-water medians near 3.40 mPD in both rasters give a single reference level for the model. Actual levels vary.

The model adds 8.5 m to this local datum to meet the surrounding campus mesh. This translation applies to the lake, ground, pavilion and crossings together. The outer edge blends into existing terrain. Road approaches and stair pitches accommodate the existing paved surfaces. Use the source sheets for absolute elevations.

## Crossings and paths

The Lands Department [3D pedestrian network](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637222018065_52265) supplies horizontal alignments. Its interpolated heights can differ considerably from visible decks in the surface raster. The walking graph keeps its routing IDs. The fitted sections replace the coarse ground paths and the previous duplicate bridge geometry.

| Feature | Evidence and representation |
| --- | --- |
| Crooked Bridge | Links 150007515 and 150008048. Surface samples on the three straight spans are near 3.99 mPD. Use a 2.23 m wide, level deck with the grade changes at the two banks. [Walkway photo](https://commons.wikimedia.org/wiki/File:Gfp-china-hong-kong-walkway-at-cuhk.jpg) and [2026 lake photo](https://commons.wikimedia.org/wiki/File:Lake_Ad_Excellentiam_2026.jpg) show the white posts, dark open rails, brown handrail and aquatic planting. |
| Arched Bridge | Link 150006794 runs across the inlet near E474.7. The curved walking surface rises to approximately 6.15 mPD. Use a single arch, inset pale panels and post lamps. See [lake panorama](https://commons.wikimedia.org/wiki/File:Lake_Ad_Excellentiam_201602.jpg). |
| North and west island links | Follow 150007562 and 150007059. Let the railings end at the bank before the crossing paths. The tree canopy obscures parts of both decks. |
| Pond Crescent | Links 150007000 and 150007518 show the two staircases. Link 150007322 constrains the south pavement above the turns. The flights meet the modelled pavement and Philosophy Path, with a short connecting walk along 150007260. |
| East garden | The [3D building data](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637306559892_42396) places circular structure B39707306970106011 at E596.86 S2170.48 with a radius near 7.44 m and parapet at 8.65 mPD. Walk 150007104 wraps around it. The model splits the 3.67 m climb south of the structure into 11 and 10 rises with a landing. |

## Planting and pavilion

The [Chung Chi College lake guide](https://www.ccc.cuhk.edu.hk/en/content.php?wid=401) and [handbook](https://www.ccc.cuhk.edu.hk/attachment/upload/files/publication/handbook2627.pdf#page=20) identify the bridges, Philosophy Path and hillside motto. The four clipped characters 止於至善 read from right to left when seen from the water. The [fountain photograph](https://commons.wikimedia.org/wiki/File:Gfp-china-hong-kong-landscape-at-cuhk.jpg) and aerial view guide placement of the spray east of the island.

The [college newsletter](https://www.ccc.cuhk.edu.hk/attachment/publication/1789746182IsfJa.pdf#page=8), [pavilion approach](https://commons.wikimedia.org/wiki/File:CUHKRoundPavilion.JPG) and [roof detail](https://commons.wikimedia.org/wiki/File:CUHK_LionsPavilion_2.JPG) inform the roof, six columns, plaque and steps. The four paved approaches follow links 150007144, 150006870, 150007338 and 150007502.

Risers under tree cover, rail sizes, pavilion ornament, tree positions, colours and the obscured east garden facade are estimates. The photos are references only. Government spatial data © The Government of the Hong Kong Special Administrative Region.
