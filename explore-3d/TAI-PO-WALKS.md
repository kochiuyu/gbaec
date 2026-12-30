# Western Tai Po in Ground view

Open a view from **Places**, then select **Ground view**.

* [Tai Po Sports Ground](?view=tai-po-sports-ground) starts between the
  north stand and the running track. Walk towards the pitch to follow
  the oval. On the east side, a short apron connects to the service
  road. Following the road around the north bend leads to Tai Po Tau
  Road and the pedestrian paths by the tennis courts.
* [Lam Tsuen River Footbridge](?view=lam-tsuen-bridge) faces the south
  bank on Kwong Fuk Bridge. Walk across the open side, or turn into
  the covered middle passage from either landing. To reach the lower
  riverside walk, return to the Ting Kok Road side and take the stairs
  just east of the landing.
  Both banks have paths that continue beneath the bridge.
* [Shan Tong Road Footbridge](?view=shan-tong-bridge) opens beside the
  vehicle crossing. The two footbridges follow opposite sides of the
  road. The southern approaches meet the paths under Tolo Highway.

These are outdoor walking surfaces for exploring the model. Check site
access and restrictions locally, especially at sports facilities, on
private roads and on the separately coloured cycling tracks. The new
paths do not establish a public right of way or an accessible itinerary.

## Survey and modelling

Positions in [the district data](data/tolo-districts.json) use the
[harbour frame and sources](TOLO.md). The new `footways` rows contain
a path class, an absolute coordinate and successive east/south offsets
in quarter metres. Class 0 is a footway and class 1 a cycleway. The
924 sections cover about 33 km, including short approaches and junction
links. The rendered road decks and walking surfaces share their vertices.
The district wall index uses the same building rings as the façades.

* The centre lines come from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
  under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/).
  Clip the western network to land, clear building outlines and railway
  piers, and join the older town survey near east coordinate −3925.
  Motorways, unmapped interiors, tunnel interiors and unverified elevated
  links remain outside this addition.
* At the [Lam Tsuen crossing](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428408/228578.png),
  ways 217322497 and 244067229 locate the paired footbridge and cycle
  deck. Ways 207663815 and 733042229 follow the lower banks. The north
  stair follows 243807080 and its landing. The south approaches follow
  243742441–3 and 244067228. The exposed ends of the bridges are about
  6–7 mPD in [CEDD surface tile 7NW9A](https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1629267205233_87895).
  The [Lands Department 3D Pedestrian Network](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637222018065_52265/FeatureServer/0)
  names route 160017624 Kwong Fuk Bridge. Its heights around 4.1–4.4
  mPD follow the lower terrain and conflict with the visible overpass.
  [LandsD 3D-BIT00](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637306559892_42396)
  object I35016345110206010 on sheet 7-NW-9A has an upper surface at
  6.44–6.45 mPD and is 0.30 m thick. Use that depth, the exposed deck
  levels and a shallow crown to clear both modelled towpaths at 4.12 m.
  The main deck stays near 6.8 m on this local datum.
* Compare the [three parallel passages](https://commons.wikimedia.org/wiki/File:3rd_Generation_Kwong_Fok_Bridge_201401.jpg),
  [covered walkway and seats](https://commons.wikimedia.org/wiki/File:HK_KwongFukBrdge_RoofedPart.JPG)
  and [adjacent cycle lane](https://commons.wikimedia.org/wiki/File:HK_KwongFukBridge_BicycleLane.JPG).
  The higher roof returns between the two open decks reach approximately
  10–11 mPD near both ends. The model interpolates the three green
  hipped roofs, column spacing and overhead lights over the missing
  returns in midstream. Water beneath the sampans extends upstream to
  the surveyed bend west of the bridge at about 4654 m west of the
  survey origin.
* At [Shan Tong Road](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428416/228590.png),
  ways 246072009 and 962854331 locate the footbridges and 99859796 the
  road. The exposed northern end rises gently in CEDD tile 7NW9D.
  LandsD 3D-BIT00 object I35575336640206010 resolves the structure
  underneath Tolo Highway. The road surface rises from 8.13–8.25 to
  9.23–9.28 mPD, consistent with route 160022801 rising from 7.91 to
  9.34 mPD. Subtract the 1.4 mPD harbour datum and grade the modelled
  road from 6.80 to 7.86 m. Both footways share the rise with a 63 mm
  lip. The approach lengths, kerb offset and sections hidden by trees
  remain estimates. No ground photograph resolved the southern landing.
* For the [athletics ground](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/18/214203/114285.png)
  use the painted track edges, adjacent service lane and open sections
  of the paved apron. The two short links to the track are approximate.
  Walking access ends before the stands and pool basins.
* Compare the [western estates](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/17/107101/57144.png)
  with Lands Department imagery at zooms 17–19. Planting uses 1,012
  additional samples from foliage-coloured areas with elevated CEDD
  returns, clear of mapped paths and buildings. Individual trees,
  moored boats, lights, handrails, tread counts, pier spacing and path
  widths are illustrative. Imagery and survey data © Government of
  the Hong Kong SAR. No external imagery is fetched by the app.
