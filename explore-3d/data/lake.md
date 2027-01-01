# Lake Ad Excellentiam and Philosophy Path

[Open the lake](https://kochiuyu.github.io/gbaec/explore-3d/?view=lake). Ground view starts on the western leg of Crooked Bridge. The route towards the stadium runs along the bank to the Arched Bridge and Lions Pavilion. The north and west crossings also connect the island to the mainland.

## Survey and model heights

Coordinates in `lake-site.json` are metres east and south of the campus origin at HK1980 grid E839111.90 N832867.42. The shoreline follows the Lands Department [basemap](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/basemap/WGS84/20/856946/457264.png) and [aerial imagery](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856946/457264.png), with gaps closed under the crossings. The same outline controls the masonry, lake bed, vegetation clearance and open-water boundary. The western inlet and the long narrow reach beside Lingnan Stadium belong to this water body.

The 53 × 81 height grid samples CEDD 2020 bare-earth sheets [7-NE-22A](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22A%28e839n830%2Ce839n831%29.zip), [7-NE-22B](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22B%28e839n830%2Ce840n831%29.zip), [7-NE-22C](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22C%28e839n830%2Ce839n830%29.zip) and [7-NE-22D](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22D%28e839n830%2Ce840n830%29.zip) every five metres in both directions, rounded to decimetres. Compare the [surface model](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE22A%28e839n830%2Ce839n831%29.zip) for the bridge profiles. Open-water medians near 3.40 mPD in both rasters give a single reference level for the model. Actual levels vary.

The lake now shares the campus height reference. The old model lifted water, crossings and island by 8.5 m. The local terrain extends from E390 to E650 and S1980 to S2380, including Lingnan Stadium. Its 1.25 m mesh blends to the older campus surface at the edges. Levels between samples, the bank cuts and the tie-ins to existing pavements are interpolated. The model uses Hong Kong Principal Datum (mPD) for water, decks, stair landings and building roofs.

## Crossings and paths

The Lands Department [3D pedestrian network](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637222018065_52265) supplies horizontal alignments. Its interpolated heights can differ considerably from visible decks in the surface raster. The walking graph keeps its routing IDs. The fitted sections replace the coarse ground paths and the previous duplicate bridge geometry.

| Feature | Evidence and representation |
| --- | --- |
| Crooked Bridge | Links 150007515 and 150008048. Surface samples on the three straight spans are near 3.99 mPD. Use a 2.23 m wide, level deck with the grade changes at the two banks. [Walkway photo](https://commons.wikimedia.org/wiki/File:Gfp-china-hong-kong-walkway-at-cuhk.jpg) and [2026 lake photo](https://commons.wikimedia.org/wiki/File:Lake_Ad_Excellentiam_2026.jpg) show the white posts, dark open rails, brown handrail and aquatic planting. |
| Arched Bridge | Link 150006794 runs across the inlet near E474.7. The curved walking surface rises to approximately 6.15 mPD. Use a single arch, inset pale panels and post lamps. See [lake panorama](https://commons.wikimedia.org/wiki/File:Lake_Ad_Excellentiam_201602.jpg). |
| North and west island links | Follow 150007562 and 150007059. Let the railings end at the bank before the crossing paths. The tree canopy obscures parts of both decks. |
| Pond Crescent | Links 150007000 and 150007518 show the two staircases. Link 150007322 constrains the south pavement above the turns. The flights meet the modelled pavement and Philosophy Path, with a short connecting walk along 150007260. |
| East garden | The [3D building data](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637306559892_42396) places circular structure B39707306970106011 at E596.86 S2170.48 with a radius near 7.44 m and parapet at 8.65 mPD. Walk 150007104 wraps around it. A gently rising approach leads to two flights on link 150006847. |

The [college aerial view](https://www.ccc.cuhk.edu.hk/attachment/upload/files/Current%20Students/Facilities/Landmarks/LakeAdExcellentiam2.jpg) and basemap show viewing bays at both bends of Crooked Bridge. The [bridge photo](https://www.ccc.cuhk.edu.hk/attachment/upload/files/about/College%20Ethos/College%20Lake/college-lake-2.png) and [lake view](https://www.ccc.cuhk.edu.hk/attachment/upload/files/about/College%20Ethos/College%20Lake/college-lake-3.png) help distinguish the parapets. Crooked Bridge has two short supports between lantern piers along the long spans. Model heights above the deck are about 0.63 m for the white supports, 0.72–0.91 m for the three dark rails, 1.03 m at the timber grip and 1.10 m at the pier cap. The Arched Bridge has five stone panels either side of the crown along each parapet. At S2140–2140.5 the surface model gives about 6.12–6.14 mPD over the deck and 7.21–7.26 mPD at the edge. That supports an overall barrier height around 1.1 m. The individual sections are estimated from photos.

## Stairs and handrails

Flight counts are in route order. The Lands Department lines give positions and turns. Network heights can disagree even at the same crossing. At E515 S2074.1 links 150007322 and 150007000 give about 9.84 and 8.65 mPD respectively. The model uses the pavement and terrain profiles to fit these approaches. The 0.5 m LiDAR grid cannot resolve every tread. Where foliage obscures a flight, the model divides the estimated rise into roughly equal steps.

| Route and Lands Department link | Modelled rises | Width in model | Evidence |
| --- | --- | --- | --- |
| Pond Crescent west 150007518 | 21 + 13 down | 1.64 m | [Both stairways](https://commons.wikimedia.org/wiki/File:Lake_Ad_Excellentiam_tree_view_201602.jpg). Counts estimated. |
| Pond Crescent east 150007000 | 11 + 6 + 16 down | 1.48 m | [Frontal photo](https://www.google.com/maps/@22.416338,114.2094803,0a,73.7y,22h,83t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDq7Z709QE!2e10) shows 16 discernible edges on the lower flight. The [college photo](https://www.ccc.cuhk.edu.hk/attachment/upload/files/about/College%20Ethos/College%20Lake/college-lake-1.png) obscures the foot. Upper two counts estimated. |
| West bank upper 150007287 | 18 + 12 down | 1.22 m | [Tree-covered turn](https://www.google.com/maps/@22.4158309,114.2084701,0a,73.7y,298h,98t/data=!3m4!1e1!3m2!1sM-ZaO8jWI8I8K0P3s4fNwA!2e0). Counts estimated. |
| West bank lower 150007392 | 9 + 11 down | 1.22 m | [Bottom view](https://www.google.com/maps/@22.4158482,114.2086855,0a,73.7y,264h,93t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDqxfafYA!2e10) shows 11 edges and a separate paving lip. Upper count estimated. The path onward to the Arched Bridge is level. |
| North inlet 150006868 | 13 down | 1.22 m | [Looking uphill](https://www.google.com/maps/@22.4160365,114.2086524,0a,73.7y,282h,78t/data=!3m4!1e1!3m2!1sOwhZfpuHSeLP5H00U7P9EA!2e0) shows 13 rises and two railing spans. Link 150007561 continues as a path. |
| East garden 150006847 | 5 + 14 up | 1.94 m | Estimated from the landing and local ground profile. |
| Chung Chi Tang and Fong Shu Chuen Building entrances | 6 up at each | — | Fitted to building recesses and pavement levels. The upper thresholds are estimates. |

The [east side](https://www.google.com/maps/@22.416346,114.209571,0a,73.7y,295h,85t/data=!3m4!1e1!3m2!1s6PmbXfxlJHPzBhq-krs3tA!2e0) and [west side](https://www.google.com/maps/@22.4163452,114.2094442,0a,73.7y,39h,93t/data=!3m4!1e1!3m2!1s7lGq63tfKQv43YUxtXZ-zQ!2e0) views of the lower eastern flight show three uprights per side and a single midrail. Comparing post height with mapped stair width suggests a grip near 0.90 m and a midrail at 0.45 m. The model uses silver tubes of 48 mm and 38 mm diameter on 50 mm posts. Widths from the basemap are approximate to about 0.2 m. No dimensioned handrail drawings were available.

## Planting and pavilion

The [Chung Chi College lake guide](https://www.ccc.cuhk.edu.hk/en/content.php?wid=401) and [handbook](https://www.ccc.cuhk.edu.hk/attachment/upload/files/publication/handbook2627.pdf#page=20) identify the bridges, Philosophy Path and hillside motto. The four clipped characters 止於至善 read from right to left when seen from the water. The [fountain photograph](https://commons.wikimedia.org/wiki/File:Gfp-china-hong-kong-landscape-at-cuhk.jpg) and aerial view guide placement of the spray east of the island.

The [college newsletter](https://www.ccc.cuhk.edu.hk/attachment/publication/1789746182IsfJa.pdf#page=8), [pavilion approach](https://commons.wikimedia.org/wiki/File:CUHKRoundPavilion.JPG) and [roof detail](https://commons.wikimedia.org/wiki/File:CUHK_LionsPavilion_2.JPG) inform the roof, six columns, plaque and steps. The four paved approaches follow links 150007144, 150006870, 150007338 and 150007502.

Risers under tree cover, rail sizes, pavilion ornament, tree positions, colours and the obscured east garden facade are estimates. The photos are references only. Government spatial data © The Government of the Hong Kong Special Administrative Region.
