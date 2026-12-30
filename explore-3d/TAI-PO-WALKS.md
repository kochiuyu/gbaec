# Western Tai Po in Ground view

Open a view from **Places**, then select **Ground view**.

* [Tai Po Sports Ground](?view=tai-po-sports-ground) starts between the
  north stand and the running track. Walk towards the pitch to follow
  the oval. On the east side, a short apron connects to the service
  road. Following the road around the north bend leads to Tai Po Tau
  Road and the pedestrian paths by the tennis courts.
* [Lam Tsuen River Footbridge](?view=lam-tsuen-bridge) faces the south
  bank. To reach the lower riverside walk, turn back, cross to the
  Ting Kok Road side and take the stairs just east of the landing.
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
  The central profile interpolates over missing returns above water.
* At [Shan Tong Road](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/19/428416/228590.png),
  ways 246072009 and 962854331 locate the footbridges and 99859796 the
  road. The exposed northern end rises gently in CEDD tile 7NW9D.
  Much of the opposite bank is obscured by trees and the highway.
  The model uses a shared estimated grade tied to its 4 m riverbanks.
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
