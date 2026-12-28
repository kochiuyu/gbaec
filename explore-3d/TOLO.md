# Tolo Harbour and Tai Po Waterfront Park

Choose **Places → Tolo Harbour** or **Places → Tai Po Waterfront Park**.
**More harbour views** includes the tower, the Lam Tsuen River and the islands.
The same views open with `?view=tolo-harbour`, `?view=tai-po` and the other
IDs in [harbour-views.js](harbour-views.js).

Ground view uses the path triangles, the cycleway and the tower ramp. Where
there is no mapped walk, including on the islands, the suggested start is
explicitly Tai Po Waterfront Park. The visualisation does not establish
public access, current closures or permission to walk on cycle tracks.
Building directions and shuttle planning remain limited to CUHK.

## Sources and processing

The map reads [local data](data/tolo-harbour.json). No tile service or
geocoding request is needed when viewing it.

* Coastline, river polygons, footways, cycleway, piers, roads and rail
  alignment use © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  [Hong Kong extract](https://download.geofabrik.de/asia/china/hong-kong.html).
  The database of OSM-derived features is available under the
  [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/).
  Cut the river polygons out of the mainland before triangulation. Keep
  the first cycle vertex at the end of the existing Science Park track.
* [Lands Department buildings](https://portal.csdi.gov.hk/geoportal/?datasetId=landsd_rcd_1637211194312_35158)
  from FeatureServer layer 0 supply the 492 selected footprints. Use the
  difference between top and base heights, or 3.1 m per storey when those
  heights are unavailable. Omit overlapping duplicate shells and simplify
  the outline by roughly 1–2 m. The façades, colours and rooftop details
  are illustrative. The park and rail station have additional custom geometry.
* [CEDD 2019–20 LiDAR](https://portal.csdi.gov.hk/geoportal/?datasetId=cedd_rcd_1629267205233_87895)
  supplies park ground levels (7NW10A), surface profiles (7NW10A/B and
  7NE6A), the Tai Po Kau tunnel hill (7NE11A) and island elevations
  (7NE13A, 7NE7B/D, 7NE8A/B, 7NE2D and 7NE3B/C/D). The tower peak is
  about 39.8 mPD. The ramp rise, turns and structural details are estimated
  from the profiles and photographs. Canopy peaks guide the park planting.
  Other trees and boats are scenic. Wider hills use
  [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)
  (Terrarium, zoom 12), smoothed into the coastal platform.
* Checked park features against the LCSD [map](https://www.lcsd.gov.hk/en/parks/tpwp/map.html),
  [photos](https://www.lcsd.gov.hk/en/parks/tpwp/gallery.html) and
  [outdoor facilities](https://www.lcsd.gov.hk/en/parks/tpwp/facilities/outdoor.html).
  Compare the shoreline, tower, terrace, piers and bridge against
  [Lands Department imagery](https://www.map.gov.hk/) at zooms 17–19.
  Government data and imagery © Government of the Hong Kong SAR.
  Road grades, bridge profiles and trains are visual approximations.

## Geometry and checks

Coordinates are HK1980 Grid (EPSG:2326) in metres, relative to the campus
origin. Use `east = E − 839111.896` and `south = 832867.419 − N`. The
northern group uses the same 0.55 scale as CUHK. Vertical values use local
levels, with the main waterfront platform around 4 m.

* `terrain` holds a flat array of east, south, height triples in decimetres
  and triangle indices. `relief` and `bore` store decimetres above the
  platform on 8 m and 12 m grids. Use the same triangle diagonal for
  walking and rendering.
* `blocks` stores height, façade class and footprint. `roads` stores width,
  bridge flag and centreline. `paths` stores bridge flag and centreline.
  `rail` is the **promenade railing**. East Rail is in
  [campus-railway.js](campus-railway.js).
* Run `python tools/verify_shuttle_tours.py` with Playwright and Chromium.
  The harbour checks cover the water and land masks, track joins, road
  clearances, ramp ascent and descent, language switching, camera limits,
  Ground view starts and return to map.
