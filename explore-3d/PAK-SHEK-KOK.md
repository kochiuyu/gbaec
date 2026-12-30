# Pak Shek Kok waterfront

Open [Pak Shek Kok Waterfront](?view=pak-shek-kok-east) in Places. The
Ground view start is at the eastern end of Fo Chun Road. Head through the
turning circle approach to the promenade. The landing is on the seaward
side. Continue southeast to Fo Yin Road for the connection to Science Park.

## Coverage and references

* The north-bank survey ended partway through the reclaimed land. An
  extrapolated grass apron ran from the campus terrain to the cycle track.
  Its upper edge is now below the new public paths and housing terraces.
* The [Lands Department building layer](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/FeatureServer/0)
  supplies 109 more building sections and seven bases. The local grid
  uses EPSG 2326, with east measured from 839111.896 and south from
  832867.419. Check active polygons east of the original cut against
  both existing Tolo Harbour datasets and the Science Park outlines.
  The main query covers eastings 839112–839912 and northings
  832067–832867. The neighbouring western tile closes the edge.
* Compare [Mayfair By The Sea](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/18/214234/114304.png),
  [Fo Chun Road](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/18/214235/114304.png),
  [Ontolo and The Horizon](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/18/214235/114305.png)
  and the [Chong San Road approaches](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/18/214233/114306.png).
  Towers and gardens fill the gap through St Martin, Solaria, Centra
  Horizon and Mayfair by the Sea 8. The 675 trees are representative
  plantings inside mapped parcels and green areas. Their positions,
  roof plant, balcony details, paint and the pool surrounds are estimates.
* [Bak Shek Kok Landing](https://mapapi.geodata.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/18/214236/114304.png)
  uses OSM way 244419990, landing NP168, Lands Department roof 157710
  and three seats at OSM nodes 6309778016–18. The public walk passes
  under the shelter. Boarding steps are outside the walking surface.
* OpenStreetMap contributors (ODbL) supply Fo Chun Road 935023428,
  its turning circle 1463149547–49, crossing node 7158525986,
  pavements 766467401 and 766467405, connector 514911181 and
  promenade 224754472. Ways 766467396, 766467412 and 914973837
  connect the shoreline to the Fo Yin loop. The map also shows
  cycleways. The simulation does not establish pedestrian rights of
  way. The private estate drives, pools and play areas are scenery.

## Data and verification

In `data/pak-shek-kok.json`, outlines and routes are delta-coded pairs
in decimetres, starting at the survey origin. Tree pairs are absolute
metres. Each block stores its top, base, floor count, parcel index,
optional roof core and outline. A core stores the centre and radius
of the inscribed circle in decimetres and the main heading in hundredths
of a radian. Subtract 5.7 m from the Lands heights for this local
platform and support low bases down to the ground. Simplify the rings
at 0.65–1.1 m and inset the corner beside driveway 1213043953.
The grades at road joins follow the rendered surfaces.

Each walking row stores a way ID, half-width in decimetres, cycle flag
and path. The new paving feeds the same index for camera picking and
walking. The already-rendered Fo Yin and Chong San lanes only need
walking surfaces where they cross the old north cutoff. Check a trip
in both directions on Fo Chun Road and from the promenade through
the Fo Yin roundabout to the campus with `tools/verify_harbour_walks.py`.
