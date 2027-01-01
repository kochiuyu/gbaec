# Pond Crescent, Ying Lin Tang and Yasumoto

[Open the hillside](https://kochiuyu.github.io/gbaec/explore-3d/?view=ying-lin) to see the two road levels. Ground view starts at the bottom of the long stair facing the hostel. On the opposite side of the lower road, two short flights lead down to Pond Crescent. Turn at the half-landing for the brick ramp.

## Position and height references

The [Lands Department basemap](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/basemap/WGS84/20/856950/457263.png), [orthophoto](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856950/457263.png) and [3D pedestrian network](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637222018065_52265) locate the junctions, building edges and changes of level. Heights below are metres above Hong Kong Principal Datum.

* The upper drive follows link 150007479 from the north to the hostel court at 25.5 m. The entrance to the court and the return on links 150006777 and 150007530 lie on opposite sides of a bank. The centrelines allow for the kerbs, hostel wall and retaining wall beside the ramp.
* Link 150006877 climbs from 12.40 to 25.31 m, passing 20.69, 23.48 and 23.54 m at the upper turns. The flat intervals in the half-metre terrain profile suggest nine flights. The model uses **78 rises**, grouped 8, 8, 8, 9, 9, 8, 9, 8 and 11. Tree cover hides several runs. These counts and the intermediate landing lengths remain estimates.
* The [roadside photograph](https://www.google.com/maps/@22.416413,114.210232,0a,73.7y,118h,98t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0Y3tWw!2e10) shows the ramp, pale rails, whitewashed bank and brick footway. The [stair view](https://www.google.com/maps/@22.4163079,114.2104331,0a,41.1y,317h,79t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0Y390wE!2e10) suggests four rises either side of the landing. The almost level Z values on ramp 150006988 conflict with the visible slope and the adjacent road levels. The model interpolates a rise from 10.37 to 11.03 m. The two rail centres at 0.45 and 0.90 m above the tread noses and the 1.86 m stair width are estimates.
* Links 150008180, 150008236 and 150008242 give the upper walk a common 25.47 m level. The YIA stairs (150008127) and escalator (150008098) start separately at 10.40 m and arrive at 15.32 m. The [plaza view](https://www.google.com/maps/@22.416058,114.2108949,0a,73.7y,22h,103t/data=!3m4!1e1!3m2!1siUBphT0zz_W1Hh6Etdzkjw!2e0) guides the stair layout. Three flights of ten and the escalator tread count are modelling estimates. The escalator is walkable and stationary.

## Checking the hillside stair

The [Lands Department 3D route](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/FeatureServer/0/query?geometry=839651,830720,839810,830840&geometryType=esriGeometryEnvelope&outFields=*&returnZ=true&f=json) gives five heights on link 150006877. From the foot uphill they are 12.4033, 20.6922, 23.4811, 23.5351 and 25.3133 mPD. The middle pair at the turn shows a gently sloping landing. Excluding that landing, the three groups of 50, 17 and 11 modelled risers average 166, 164 and 162 mm respectively.

The table compares the model with [2010 terrain](https://bulkdata.csdi.gov.hk/cedd/lidar/2010dtm/e839n830_DTM.zip) and the 2020 grids linked below. Distances follow the surveyed centreline from the foot. Each terrain entry is the median of five bilinear samples across a metre, spaced 0.25 m apart.

| Distance (m) | Model (mPD) | 2010 terrain | 2020 terrain |
| ---: | ---: | ---: | ---: |
| 0.00 | 12.40 | 12.27 | 12.30 |
| 2.93 | 13.62 | 13.19 | 13.63 |
| 6.66 | 14.91 | 14.66 | 14.91 |
| 10.48 | 16.23 | 16.23 | 16.21 |
| 14.46 | 17.77 | 17.78 | 17.78 |
| 18.39 | 19.32 | 19.41 | 19.36 |
| 21.98 | 20.69 | 20.68 | 20.73 |
| 26.00 | 22.20 | 22.24 | 22.21 |
| 29.32 | 23.48 | 23.48 | 23.51 |
| 30.61 | 23.54 | 23.56 | 23.57 |
| 35.65 | 25.31 | 25.37 | 25.32 |

The profiles support nine flights. The largest difference is at the first landing under trees, where the [2010 surface grid](https://bulkdata.csdi.gov.hk/cedd/lidar/2010dsm/e839n830_DSM.zip) records 28.63 mPD. The 0.5 m grid cannot resolve each roughly 0.3 m tread. The **78 steps remain an estimate**.

The [Lands Department street panorama](https://hc2105.github.io/landsd-streetscape-360-lite/#22.4163361515,114.2103137331) (NTEFG, 28 July 2023, looking northeast at 46°) shows the lower U-shaped return and the centre post on each of the first two flights. [Two](https://www.google.com/maps/@22.416297,114.21045,0a,41.1y,3h,108t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0Y39swE!2e10) [side views](https://www.google.com/maps/@22.4162891,114.2104617,0a,41.1y,3h,108t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0Y39cw!2e10) by William Wong show paired pale tubes levelling out over successive landings. In the side views their centres appear about 32 pixels apart against a 100–104 pixel rise between landings. With a rise near 1.3 m and allowance for perspective, this is consistent with a gap of roughly 0.4–0.5 m.

The model keeps the tube centres 0.45 and 0.90 m above the nosing line, with 38 and 48 mm diameters, and extends the lower return about 0.24 m past the upright. These dimensions are approximate. The photos leave the tread edges and upper flights partly hidden. The geometry test measures both sides of the rendered landings independently of the walking surface.

## Buildings and landscape

The [college hostel photo](https://www.ccc.cuhk.edu.hk/attachment/upload/files/Student%20Development/Hostels/ylt.JPG) and [CUHK building photo](https://www.cuhk.edu.hk/english/images/campus/photos/large/buildings/69.jpg) show the pink wings, entrance awnings, dark doors and raised bicycle terrace. The two roof planes are near 35.5 and 37.1 m. Nine rises are estimated for the 1.5 m difference at the side entrance.

The [Campus Development Office gallery](https://www.cdo.cuhk.edu.hk/portfolio/yasumoto-international-academic-park-and-wu-ho-man-yuen-building/) and [west entrance](https://www.google.com/maps/@22.416185,114.2105974,0a,73.7y,82h,109t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0Y29Jw!2e10) inform the fins, red theatre shell, roof planting and covered doors. The low roofs are near 26.3 m, the tower slab near 77.3 m and the plant enclosure near 81.7 m. Individual trunks, hedge gaps and furniture positions are approximate.

The source grids are CEDD's 2020 half-metre terrain sheets [7NE22A](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22A%28e839n830%2Ce839n831%29.zip) and [7NE22B](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dtm/7NE22B%28e839n830%2Ce840n831%29.zip) and the corresponding surface sheets [A](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE22A%28e839n830%2Ce839n831%29.zip) and [B](https://bulkdata.csdi.gov.hk/cedd/lidar/2020dsm/7NE22B%28e839n830%2Ce840n831%29.zip). The local ground file stores decimetres on a 2.5 m grid from survey (560, 2000) to (730, 2240), east across rows and south down columns. The renderer cuts the stair beds and road edges into that surface.
