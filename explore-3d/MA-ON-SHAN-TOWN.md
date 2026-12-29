# Ma On Shan

Open **Places → Ma On Shan town** or the [town overview](?view=ma-on-shan-town).
Follow the Tuen Ma Line from [Tai Shui Hang](?view=tai-shui-hang-station)
through [Heng On](?view=heng-on-station) and [Ma On Shan](?view=ma-on-shan-station)
to [Wu Kai Sha](?view=wu-kai-sha-station). The same menu has nine estate views.
The original waterfront and its 20 estate shortcuts are still available.

In each view, **Ground view** offers a nearby outdoor starting point. Tap a
mapped path to select a different starting point. The footpaths and cycle
tracks are exploratory and may include private areas. Elevated pedestrian
bridges are shown for context. Ground view does not enter them, station
interiors or trains. Directions and shuttle planning still cover CUHK.

## Sources

* [Lands Department, HKSAR Government, Building](https://portal.csdi.gov.hk/csdi-webpage/dataset/landsd_rcd_1637211194312_35158)
  provides footprint rings and heights. The extension combines 806 additional
  building parts, including podiums, low-rise village buildings and 109 parts
  taller than 42 m, with the [existing waterfront](data/ma-on-shan.json).
* [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  ODbL, via the [Geofabrik Hong Kong extract](https://download.geofabrik.de/asia/hong-kong.html),
  provide road and path alignments, tracks, crossing spans, parks, sports
  pitches, school grounds and the inlet near Whitehead.
* The [Lands Department imagery service](https://mapapi.geodata.gov.hk/)
  was used to compare building outlines, street corridors and both tracks
  at zoom 17 around all four stations and zoom 18 in the town centre.
  The MTR street maps for [Tai Shui Hang](https://www.mtr.com.hk/archive/en/services/maps/tsh.pdf),
  [Heng On](https://www.mtr.com.hk/archive/en/services/maps/heo.pdf),
  [Ma On Shan](https://www.mtr.com.hk/archive/en/services/maps/mos.pdf) and
  [Wu Kai Sha](https://www.mtr.com.hk/archive/en/services/maps/wks.pdf)
  give the surrounding street and estate context.

## Geometry and limits

The [town data](data/ma-on-shan-town.json) uses east and south metres from
114.2045° E, 22.4352° N in HK1980 Grid. Each block stores height, an exterior
ring and, for tall buildings, the centre and radius of a roof screen. Heights
use TopHeight minus BaseHeight. Podiums and blocks share the waterfront's
level base. The mountain mesh eases down behind the development. Retaining
walls, sloping streets, grade-separated highways and podium levels are
simplified. The station roof forms, viaduct clearances, façades, road widths,
paint and tree positions are illustrative. Some paths stop at deck edges
or where the source continues inside a building.

## Rebuild

With Python, osmium, pyproj and Shapely 2.1, run
`python tools/bake_ma_on_shan_town.py hong-kong.osm.pbf /path/to/tiles`
from this directory. Inputs can change with source revisions.

For the tiles, save the JSON from [Building layer 0](https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/FeatureServer/0)
as `blockE_S` per 800 m square. Use E = 1600, 2400, 3200, 4000 and
S = 0, 800, 1600, 2400, 3200 where 2400 < E + S < 6650. Query a grid
envelope from (839112 + E, 832867 − S − 800) to (839112 + E + 800, 832867 − S)
with input and output SR 2326, geometry precision 1 and fields OBJECTID,
TopHeight, BaseHeight, BuildingNameEN and Status. Check for truncated tiles.
The baker deduplicates overlapping returns, excludes existing towers and
clips the walking surfaces around the exterior rings. Only the baked JSON
is loaded by the map.
