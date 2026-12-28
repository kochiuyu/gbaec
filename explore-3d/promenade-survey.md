# Ma On Shan promenade roof survey

Sites follow the order of `SHELTERS` in `ma-on-shan.js`, north to south.
The map uses a common waterfront level. Each centre height is relative to
the paving at that site. Adding the absolute survey level to the model would
lift the roofs twice.

## Evidence

- [Lands Department 3D Visualisation Map](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1671677054006_62261) tiles 7-NE-18D-1, 7-NE-18C-10, 7-NE-23A-4, 7-NE-23A-14, 7-NE-23A-19 and 7-NE-23C-13 supply the oblique aerial mesh. The highest surface often follows branches over the roof.
- [CEDD LiDAR](https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1629267205233_87895) supplies half-metre digital surface models from 2010–11 and 2019–20, plus the later terrain model. Comparing both surveys helps separate persistent roof surfaces from changing tree cover.
- [LCSD facility photos](https://www.lcsd.gov.hk/en/parks/mospd/fac.html) show the fitness corner, pavilion and garden. The [garden facing north](https://commons.wikimedia.org/wiki/File:Ma_On_Shan_Waterfront_Promenade_View1_2010.jpg) shows the bench on the inland side. The Lands Department basemap places two square beds between two U-shaped beds. The seat and bin sit along the inland edge to keep the seaward aisle open.
- The [pavilion](https://www.lcsd.gov.hk/en/parks/mospd/common/graphics/fac/fac06.jpg) has seating in front of the columns under a lower awning. The [fitness corner](https://www.lcsd.gov.hk/en/parks/mospd/common/graphics/fac/fac02.jpg) has seating along the sheltered side. These are references for similar structures. The aerial models cannot resolve furniture beneath opaque roofs. Individual seat counts and offsets remain estimates.

## Measurements

All elevations use metres above Hong Kong Principal Datum (mPD). Paving and roof levels are from the later survey. Both height columns subtract nearby paving in the same survey. The last column counts cells retained in the later fit out of all interior cells. Counts measure coverage, not independent observations or accuracy.

| Site | Roof | Paving (mPD) | Centre (mPD) | 2010–11 (m) | 2019–20 (m) | Model (m) | Cells |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | Twin taper | 5.40 | 9.44 | 3.99 | 4.04 | 4.05 | 97/231 |
| 02 | Single taper | 5.42 | 8.66 | 3.24 | 3.24 | 3.25 | 61/107 |
| 03 | Square | 5.40 | 9.01 | 3.58 | 3.61 | 3.60 | 65/104 |
| 04 | Twin taper | 5.41 | 9.43 | 3.99 | 4.01 | 4.00 | 113/268 |
| 05 | Trellis | 5.46 | 8.38 | 2.87 | 2.92 | 2.90 | 23/33 |
| 07 | Square | 5.45 | 9.06 | 3.60 | 3.61 | 3.60 | 31/104 |
| 08 | Square | 5.40 | 8.57 | 3.14 | 3.17 | 3.15 | 65/104 |
| 09 | Single taper | 5.38 | 8.66 | 3.24 | 3.29 | 3.30 | 48/107 |
| 10 | Square | 5.42 | 8.60 | 3.16 | 3.18 | 3.20 | 89/104 |
| 11 | Single taper | 5.38 | 8.60 | 3.21 | 3.22 | 3.20 | 48/109 |
| 12 | Single taper | 5.95 | 9.17 | 3.16 | 3.22 | 3.20 | 60/106 |

Site 06 retains its 4.40 m parapet from Lands Department building B40998307790106011. Both LiDAR surveys put the main roof surface about 4.35 m above the adjacent paving.

## Reading the profiles

1. Transform each grid cell centre from HK1980 to the local along-shore and inland axes of the footprint. Use the 20th percentile of low returns (4.9–6.6 mPD) in a band 0.5–4 m outside the outline to estimate the paving. The bare terrain model can interpolate across raised beds.
2. Use a 0.45 m interior margin. Identify the dense, continuous roof band across the width, then fit a level median or a line across the main slope. Reject residuals beyond 0.20, 0.16 and 0.12 m in successive fits. This excludes many returns from trees, edges and openings. Heights are rounded to 0.05 m for rendering. Survey differences and interpolation limit the precision.
3. On tapered roofs, the trough lies roughly one metre inland of the centre. Approximate the shorter return beyond it with a rise of 0.26 m per metre on the two long pavilions and 0.20 on the four short ones. These profiles simplify the curved edges and ribs. The earlier survey gives a clearer view of the inland lip at sites 09, 11 and 12.
4. At site 07, the Lands Department mesh includes crowns over 15 mPD. The earlier survey gives 103 of 104 interior samples near the roof, compared with 31 in the later survey. The independent centre height estimates agree within 0.02 m. This supports the height even though the seats are hidden.

Survey data and mapping © Hong Kong SAR Government. The map ships only the derived geometry.
