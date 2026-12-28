# CUHK building directory

The Places drawer and outdoor labels use the same records in
[cuhk-buildings.json](cuhk-buildings.json). The file is local to the map.
It includes 158 active building entries from the
[CUHK interactive map](https://www.cuhk.edu.hk/en/campus/cuhk-campus-map.html)
with H16 excluded, plus 20 named buildings and landmarks. A directory
entry can denote a wing, auditorium, hostel, sports facility or an entire
complex. Several entries can therefore share one 3D model.

## Sources and placement

- The [CUHK location database](https://www.cuhk.edu.hk/english/js/campus/cuhk_location_db.js?20161006)
  supplies record IDs, map codes, short names and bilingual names. Preserve
  the two H4 entries. A code alone cannot identify the building.
- The [print map](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf),
  the named models in `landmarks/` and the harbour survey provide additional
  locations. Keep former directory names searchable when a use or name changes.
  Examples include InnoPort, International Houses 4 and 5, and Mei Yun Tang.
- The [University Fitness Room](https://www.peu.cuhk.edu.hk/en/facilities/fitness-room/the-university-fitness-room/)
  and [annex](https://www.peu.cuhk.edu.hk/en/facilities/fitness-room/university-fitness-room-annex/)
  share the H21 sports centre roof and entrance. Keep University Gymnasium
  as a search alias. The trackside huts remain a separate meeting point.
- [CW Chu College](https://cwchu.cuhk.edu.hk/about-cw-chu-college/college-premises/)
  identifies Feng Yu as the central block. From the piazza looking south,
  the Ina Chan Ho wing is on the left and the Chu wing on the right.
- Match the directory pin to the constructed footprint. Use
  `cuhk-harbour-exteriors.json`, the individual wing rings in `landmarks/`
  and Lands Department imagery to distinguish offset copies in
  `cuhk-campus.json`. Keep the point out of courtyards and light wells.
- E13 uses OpenStreetMap way 744825499 (© OpenStreetMap contributors,
  [ODbL](https://www.openstreetmap.org/copyright)). H21a is approximate.
  CUHK's pin is on the verge beside the track. The model uses the nearest
  small roof visible in [Lands Department imagery](https://www.hkmapservice.gov.hk/).
  The image alone cannot establish the room number.

## Nine locations outside the interactive directory

These labels come from the sources below. Their presence on the 3D map does
not imply a separate CUHK directory ID or a verified public entrance.
Check Simplified characters after the CUHK pages finish rendering. The
initial HTML can contain Traditional text. The [Faculty of Science](https://www.sci.cuhk.edu.hk/zh-hans/faculty/contact-us/)
shows 高锟楼 and 马临楼. [C.W. Chu College](https://cwchu.cuhk.edu.hk/sc/about-cw-chu-college/college-premises/)
shows 风雩楼. The [residence announcement](https://www.cpr.cuhk.edu.hk/sc/press/newly-completed-cuhk-choi-kai-yau-residence-wins-hkia-medal-of-the-year-cuhk-honoured-for-the-second-consecutive-year-as-hillside-design-harmonises-with-nature/)
uses 蔡继有宿舍 and also confirms 罗桂祥阁 for H5. See the naming announcement
for 逸华楼 below. CUHK's [floral festival report](https://www.cpr.cuhk.edu.hk/sc/press/i%c2%b7care-floral-festival-flowers-to-be-grown/)
locates 狮子亭 at 未圆湖. Three labels still need a distinction between
CUHK's wording and the map's wording.

- **Science Centre Lecture Theatres** groups five AVSU rooms. CUHK uses
  [科学馆一号演讲厅](https://www.sci.cuhk.edu.hk/zh-hans/mec-events/inauguration-ceremony-for-undergraduates-2022-2/),
  [科学馆L2演讲厅](https://www.cpr.cuhk.edu.hk/sc/press/cuhk-to-host-6th-academia-sinica-academicians-lecture-seriesopen-for-online-registration/),
  [科学馆L3演讲厅](https://www.cpr.cuhk.edu.hk/sc/press/cuhk-to-host-the-8th-cas-academicians-visit-programme-cum-lecture-seriesfive-distinguished-scholars-to-share-latest-researchopen-for-online-registration/)
  and [科学馆L4室](https://www.cpr.cuhk.edu.hk/sc/press/cuhk-to-host-the-second-academia-sinica-academicians-visit-programme-cum-lecture-series-three-specialists-to-share-insights-in-life-sciences-developmentnow-open-for-online-registration/).
  The map uses the same room code and floor format across the group.
  科学馆演讲厅 is a descriptive heading. References to 香港科学馆演讲厅
  in Tsim Sha Tsui describe a different venue.
- **Block 2** follows the [2024–25 annual report, PDF page 65](https://www.iso.cuhk.edu.hk/images/publication/annual-report/2024-2025/pdf/2024-2025.pdf#page=65)
  and the project record. CUHK's [herbarium announcement](https://www.cpr.cuhk.edu.hk/sc/press/wu-jieh-yee-charitable-foundation-donates-hk8-million-to-cuhkin-support-of-the-development-of-shiu-ying-hu-herbarium/)
  uses 综合科研实验室大楼 without a block number. Index that spelling as an
  alias. The full Simplified building label is a local conversion.
- **Dangerous Goods Stores** uses the wording in the Campus Development
  Office project record. The [safety office](https://www.useo.cuhk.edu.hk/about/dangerous-goods-management)
  confirms the English service name. The Simplified label is a local conversion.

| Place | Traditional | Simplified | What CUHK confirms |
| --- | --- | --- | --- |
| Charles Kuen Kao Building | 高錕樓 | 高锟楼 | [Faculty of Science](https://www.sci.cuhk.edu.hk/faculty/contact-us/) office G43 in the north wing. See also the [Chinese campus plan](https://www.cuhk.edu.hk/chinese/images/campus/campus-map.pdf). |
| Ma Lin Building | 馬臨樓 | 马临楼 | [Faculty directory](https://www.sci.cuhk.edu.hk/zh-hant/faculty/contact-us/) lists Chemistry in G59. Both wings appear on the [English plan](https://www.cuhk.edu.hk/english/images/campus/campus-map.pdf). |
| Science Centre Lecture Theatres | 科學館演講廳 | 科学馆演讲厅 | A group label for the [five rooms](https://www.avsu.cuhk.edu.hk/en/classroom_service/middle_level_rooms/3/) under [科學館](https://www.avsu.cuhk.edu.hk/zh-hant/classroom_service/middle_level_rooms/3/). Keep the original route key and both approaches. |
| Choi Kai Yau Residence | 蔡繼有宿舍 | 蔡继有宿舍 | [United College hostel and north entrance](https://www.cpr.cuhk.edu.hk/en/press/newly-completed-cuhk-choi-kai-yau-residence-wins-hkia-medal-of-the-year-cuhk-honoured-for-the-second-consecutive-year-as-hillside-design-harmonises-with-nature/), also in the [Chinese release](https://www.cpr.cuhk.edu.hk/tc/press/newly-completed-cuhk-choi-kai-yau-residence-wins-hkia-medal-of-the-year-cuhk-honoured-for-the-second-consecutive-year-as-hillside-design-harmonises-with-nature/). |
| Mona Shaw Hall | 逸華樓 | 逸华楼 | The [Shaw College hostel directory](https://www.shaw.cuhk.edu.hk/zh/content/introduction) and [CUHK naming announcement](https://www.cpr.cuhk.edu.hk/sc/press/cuhk-shaw-college-holds-mona-shaw-hall-naming-and-groundbreaking-ceremony/) identify the hostel. Keep 逸夫堂 from the earlier listing as a search alias only. |
| Centralised General Research Laboratory Complex (Block 2) | 綜合科研實驗大樓（第2座） | 综合科研实验大楼（第2座） | [Bilingual project record](https://www.cdo.cuhk.edu.hk/portfolio/centralised-general-research-laboratory-complex-block-2/) lists work in progress. Its illustrations show the planned building. |
| Dangerous Goods Stores | 危險品貯存庫 | 危险品贮存库 | Descriptive name for the [restricted compound](https://www.cdo.cuhk.edu.hk/portfolio/construction-of-new-dg-stores-for-compressed-gases-on-campus/). CUHK calls the project “Construction of New DG Stores for Compressed Gases on Campus”. |
| Lions Pavilion | 獅子亭 | 狮子亭 | [Chung Chi Campus Newsletter, PDF page 8](https://www.ccc.cuhk.edu.hk/attachment/publication/1789746182IsfJa.pdf#page=8) confirms the lakeside site and 2026 refurbishment. The credited pavilion photo is the right-hand photograph on this page, encoded in sRGB for display. |
| Feng Yu Building | 風雩樓 | 风雩楼 | The [college](https://cwchu.cuhk.edu.hk/tc/about-cw-chu-college/college-premises/) identifies the central block and [explains the name](https://cwchu.cuhk.edu.hk/about-cw-chu-college/college-premises/feng-yu-building/). |

For H5, the [completed project](https://www.cdo.cuhk.edu.hk/portfolio/art-museum-of-the-chinese-university-of-hong-kong-lo-kwee-seong-pavilion/)
and CUHK's subsequent Chinese press release use 羅桂祥閣. Retain the
interactive directory's spelling 羅桂祥館 as a search alias.

For International Houses 4 and 5, use the [Student Affairs name](https://lces.osa.cuhk.edu.hk/tc/cultural-hubs/international-house/)
國際生堂 ([国际生堂](https://lces.osa.cuhk.edu.hk/sc/cultural-hubs/international-house/)).
The map directory still has former uses for these two blocks. Retain its
國際生舍堂 spelling on the other blocks and index both forms for all six.

## Place photographs

Photographs load on selection. Run `node tools/verify_place_photos.mjs`
to check coverage and credits. Use `--urls` for the remote image inventory.
[InnoPort](https://www.cdo.cuhk.edu.hk/portfolio/cuhk-innoport-at-inter-university-hall/)
shows the reception, and [Li Koon Chun Hall](https://www.avsu.cuhk.edu.hk/en/classroom_service/lower_level_rooms/6/)
shows its own third-floor theatre.

A place can have an ordered array of views. The first opens by default.
`focus` gives the horizontal percentage for the thumbnail. The enlarged
view always shows the entire image.

- International Houses 5 and 4 use stills at 00:24.94 and 00:26.83 respectively
  from the CUHK Office of Student Affairs [2025 walking guide](https://lces.osa.cuhk.edu.hk/wp-content/uploads/From-school-bus-station-to-I-House-blk-3-5.mp4).
  Along Village Path the two short blocks are on the right before the
  longer Block 3. Compare the bend and the building order with the aerials.
- [CUHK Physics](https://app.phy.cuhk.edu.hk/about/contact-us/) shows both
  Science Centre wings from the courtyard. Facing east, Charles Kuen Kao
  Building is on the left (north) and Ma Lin Building on the right (south).
  The department does not give a capture date.
- At Chan Chun Ha Hostel, open **View 360° street photo** to see the hostel
  across Residence Road. [Lee Woo Sing College](https://www.ws.cuhk.edu.hk/campus-introduction/)
  publishes the photo sphere under College Entrance. The Google label
  identifies the camera location at the Dorothy and Ti-Hua Koo Building.
  The initial view faces the white hostel across the road. Check the
  external stairs, window rows and raised base against the [2014 exterior](https://commons.wikimedia.org/wiki/File:Chan_Chun_Ha_Hostel_2014-01.jpg)
  and the bend in the aerial. The college gives no capture date for the
  panorama. The viewer loads only on request and closes with the dialog.
  The 2006 entrance is retained as a dated alternative.
- C29 remains searchable by the former Staff Quarters E name.
  [Chung Chi College](https://www.ccc.cuhk.edu.hk/en/content.php?wid=2239)
  confirms the old building was removed by November 2024. Its 2025 update
  shows excavation from above. The [earlier street photos](https://www.ccc.cuhk.edu.hk/en/content.php?wid=2281)
  show the demolished structure, so they are excluded from the gallery.
- Retain the aerials for Laboratory Block 2, Sports Field Annex 1 and
  Estates Management Office Headquarters. The [works notice](https://www.cdo.cuhk.edu.hk/construction-works-centralized-general-research-laboratory-complex-block-2-at-area-39/)
  locates the site. The [sports field page](https://www.peu.cuhk.edu.hk/en/facilities/outdoor-sports-facilities/sir-philip-haddon-cave-sports-field/)
  does not identify the annex door. A court-side gate cannot establish
  the location of an office entrance.

For each aerial photograph, `aerial` stores the
centre and square width in zoom-20 Web Mercator world pixels (256 pixel
tiles). To update it, convert the harbour origin to EPSG:2326, add survey
east and subtract survey south, then project the resulting point to XYZ.
Tiles load directly with [Lands Department attribution](https://api.portal.hkmapservice.gov.hk/disclaimer).
Acquisition dates may differ. The images show the site, without certifying
construction status, a door, the identity of the trackside room or the
exact office at the [Estates location](https://emo.cuhk.edu.hk/emo-frontdesk/).

## Updating the map

`survey` is east and south in metres in the local HK1980 grid used by
`surveyToScene`. Set `roofY` to the highest world Y of the roof mesh
before static batching. The label adds 0.75 scene units of clearance.
For a terrain-relative landmark, use `lift` above local ground instead.
Use `landmark` to reuse an existing overview label and its priority.
Each `areas` tuple holds the English name, Chinese name and search abbreviation.

Run `python tools/verify_shuttle_tours.py` with Chromium and Playwright
installed. The building checks exercise name and code lookup, browse,
camera targeting and label placement on desktop and touch viewports
before the shuttle, guided walk and Room 928 checks.
