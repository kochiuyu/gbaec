# CUHK shuttle shelters

The audit covers the 49 shuttle stop IDs in `cuhk-routes.json`, including the paid services. Some share a platform. A stop coordinate is on the driving line. It does not give the roof position.

The review compared the boarding sides against [Lands Department aerial tiles](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856949/457268.png) at zoom 20, street photographs where available and [OpenStreetMap contributors’](https://www.openstreetmap.org/copyright) platform records. Photos can predate works. The dimensions, materials and number of supports are visual estimates.

## Modelled platforms

Stop IDs below omit the `bus-` prefix. In the shelter data, `from` and `to` are signed metres along the road from the projected stop. Side +1 is the normal (−southward tangent, eastward tangent) in east/south coordinates. The renderer uses the road surface for post heights. Temporary diversions do not move permanent structures.

| Stops | Observation and modelling decision |
| --- | --- |
| rail | [University Station from the roundabout](https://www.google.com/maps/@22.414432,114.2101076,0a,73.7y,60h,90t/data=!3m4!1e1!3m2!1s2EuGv4XuEuQikGvjnmLfnw!2e0), [platform 1716519472](https://www.openstreetmap.org/node/1716519472). A long metal canopy follows the railway side of the separate boarding lane. Leave the traffic island and turning mouth open. |
| uc-down | [United Road](https://www.google.com/maps/@22.420349,114.2053565,0a,73.7y,165h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0ZXQ8AE!2e10), [1716519514](https://www.openstreetmap.org/node/1716519514). Open frame on the downhill side. The opposite stop has a separate platform record. |
| na | [New Asia College platform 1502822176](https://www.openstreetmap.org/node/1502822176). Three adjoining pale peaks are visible in the [aerial](https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/856941/457247.png) along the eastern edge of the lay-by. |
| admin, paid-admin | [Administration Building](https://www.google.com/maps/@22.4187826,114.2052959,0a,73.7y,345h,90t/data=!3m4!1e1!3m2!1sdngD_cG8Vk3tSB6ZrLZFcA!2e0) and [view from the east](https://www.google.com/maps/@22.4187601,114.2055435,0a,73.7y,312h,90t/data=!3m4!1e1!3m2!1sFRFoDTDChKmaEH4srY_LZg!2e0), [1716519519](https://www.openstreetmap.org/node/1716519519). One continuous canopy along the building side, with a gap between posts for the stairs. |
| usr | [United College Staff Residence](https://www.google.com/maps/@22.4233045,114.205153,0a,73.7y,168h,90t/data=!3m4!1e1!3m2!1s7m3BONjnjAHaLzrASqYJpQ!2e0), [2035204920](https://www.openstreetmap.org/node/2035204920). Short open shelter backed by the bank. The paid stop is farther east. |
| shaw-down | [Shaw College](https://www.google.com/maps/@22.4225381,114.2012994,0a,73.7y,146h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0ZWfswE!2e10), [1716519477](https://www.openstreetmap.org/node/1716519477). Glazed canopy beside the steps. |
| piazza, paid-station | [Station Piazza](https://www.google.com/maps/@22.4138936,114.2094523,0a,73.7y,142h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDL0vWVhQE!2e10). The Pond Crescent roof is already modelled in `landmarks/lower-campus.js`. |
| sports | [University Sports Centre](https://www.google.com/maps/@22.4178339,114.2104902,0a,73.7y,180h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0c3O2gE!2e10). Keep the existing shelter beside the stair landing. |

## Other stops

- **library** — The [University Library / Art Museum stop](https://www.google.com/maps/@22.4198547,114.2049847,0a,73.7y,225h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0a2ZcQ!2e10) sits by the building overhang. The photo shows no separate roadside roof. Retire the generic freestanding shelter entry.
- **admin-east** — [5413637589](https://www.openstreetmap.org/node/5413637589) records cover. The [eastern stair landing](https://www.google.com/maps/@22.4187601,114.2055435,0a,73.7y,6h,90t/data=!3m4!1e1!3m2!1sFRFoDTDChKmaEH4srY_LZg!2e0) is next to the projecting building and the long canopy to the west. No second freestanding roof is visible.
- **piazza-end, uc-up, shho, yiap, science, chan, cwc, cwc-up, east, north, r15, res10, wys-down, wys-up** — At these mapped platforms the OSM shelter tag is negative. No separate roof was identified to override it.
- **cc, staff, shaw-west, shaw-east, paid-usr, hey** — Examples of street checks include [Chung Chi Teaching Blocks](https://www.google.com/maps/@22.4159327,114.2083276,0a,73.7y,18h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDaxZu-zgE!2e10), [Chung Chi Road](https://www.google.com/maps/@22.4173066,114.2081687,0a,73.7y,104h,90t/data=!3m4!1e1!3m2!1sp81CmWihOv7ioGJFXC3OAQ!2e0), [Shaw](https://www.google.com/maps/@22.4221416,114.2014581,0a,73.7y,162h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0ZXTdw!2e10) and [Residence Road](https://www.google.com/maps/@22.4231066,114.2058297,0a,73.7y,190h,90t/data=!3m4!1e1!3m2!1sCIHM0ogKEICAgIDm0dWv3AE!2e10). A roof on one side of a road is insufficient evidence for the opposite side.
- **hall, pgh1, pgh1-back, shaw-up, east-down, area, area-down, circle, wong, hotim, academic, engineer, res3, lws, paid-hall, paid-yiap, paid-chan** — The imagery did not establish a separate shelter. Trees, shadows, works and incomplete street coverage limit this assessment. Leave these sites unchanged until a platform-specific view is available.

## Checks

Run `python tools/verify_shuttles.py` for the shelter posts, overhead clearance and all 18 service paths. Run `python tools/verify_shuttle_tours.py` for the desktop and touch interactions.
