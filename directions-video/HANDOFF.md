# GBAEC 2027 directions video: handoff at Revision 73

This folder holds the working files for the GBAEC 2027 directions video, saved at
**Revision 73** so another agent can continue the work. It lives on the branch
`directions-video-handoff` of https://github.com/kochiuyu/gbaec. It is **not** on
`main`, and nothing here has been published to the live site.

## 1. Project overview

- A stylized 3D walkthrough made in Three.js (cartoon style) for the
  **2027 Greater Bay Area Economics Conference (GBAEC 2027), 8–10 March 2027**.
- Route: from **MTR University Station** (station front, Exit B, the bus/minibus/taxi
  interchange) along the covered walk to **Cheng Yu Tung Building (CYT), CUHK**,
  through the ground-floor entrance and lobby, up the lift to 9/F, then along the
  9/F corridor to **Room 928**.
- Output format: 1920×1080, 30 fps, 80.8 s, one continuous shot, with step badges and a
  bottom caption bar (Step 1 / Step 2 / Step 3).
- The live site video on `main`, `assets/video/gbaec-2027-directions-station-to-928.mp4`,
  is **Revision 66b**. Revisions 67–73 are later working revisions that have not been published.

## 2. Files

| Path | What it is |
|---|---|
| `three/walkthrough.js` | The scene and camera code, Revision 73 (same file as `review-v73/walkthrough.js`). All modelling lives here. |
| `three/index.html` | Page wrapper. Loads Three.js through an import map, fetches `lae-cyt-footprint.json`, calls `init()`, and exposes `window.__frame(t)`, `window.__meta`, `window.__ready`. |
| `three/cuhk-bschool-logo.jpg` | Texture that `walkthrough.js` loads (CUHK Business School press artwork; the phoenix mark is cut out of it). Copied from `logo-refs/press-4e93c75fa0f57.jpg`. |
| `three/mtr-oval.png`, `three/mc-crest.png`, `three/mc-facade-mark.png` | Textures that `walkthrough.js` loads (MTR oval, Jockey Club roof crest, CUHK Medical Centre facade mark). **See the note in section 3.** |
| `lae-cyt-footprint.json` | CYT plan footprint rings, loaded by `index.html`. |
| `render_frames.mjs` | Headless Chrome (puppeteer-core) renderer. Writes JPEG frames. |
| `package.json`, `package-lock.json` | Dependencies: `puppeteer-core` and `three@0.170`. `three` was added here because the original `package.json` did not list it. |
| `review-v73/` | Revision 73 notes: `timeline-rev73.txt`, `astra-review-rev73.txt`, `astra-usage-rev73.json`, the Revision 73 `walkthrough.js`, and `keyframes-jpeg/` (38 JPEG keyframes, comparisons and zoom stills, unpacked from `review-v73-jpeg.zip`). |
| `review-v71-notes/`, `review-v72-notes/` | Review notes for the vehicle revision (71) and the station-front revision (72). |
| `references/real-photos/` | Real photos of the station, the interchange (`pti.jpg`), CYT, the Hyatt and CUHK Medical Centre. |
| `references/station-health-photos/` | Station exterior, logo and name-band photos, plus the `send/` set used for the station checks. Includes University Health Centre photos, kept only as reference (see rules). |
| `references/vehicles-66b-high.jpg` | High view of the interchange used to check the vehicles. |
| `references/cyt-interior-youtube/` | Real CYT interior keyframes from the YouTube route videos (entrance to lift, lift interior, 9/F to Room 928), the set used for Revision 73. |
| `references/youtube-route-selected/` | Selected keyframes from all three YouTube route videos. |
| `references/floor-plans/` | CYT Level 9 plans and the Room 928 drawing supplied by Prof. Ko (converted to JPEG). |
| `references/gba-map-poster/` | Greater Bay Area map used on the lift poster (gold on maroon). |
| `references/logo-refs/` | CUHK Business School logo source artwork. |

Large reference images were recompressed or converted to JPEG to keep the branch small.
The content is the same.

## 3. Note on the texture files

`walkthrough.js` loads four images from its own folder: `cuhk-bschool-logo.jpg`,
`mtr-oval.png`, `mc-facade-mark.png` and `mc-crest.png`. If any of them is missing,
`init()` fails with "Could not load ...".

- `cuhk-bschool-logo.jpg`: the original file was not on the box. The background-colour
  model in `phoenixMarkCanvas()` matches `logo-refs/press-4e93c75fa0f57.jpg`, so that file
  was copied under this name.
- `mtr-oval.png`, `mc-crest.png`, `mc-facade-mark.png`: the originals were not found
  anywhere on the box. They were **rebuilt by cutting the logos out of the Revision 73
  review stills** (`16-station-logo`, `21-medical-centre-roof`, `20-medical-centre-facade-mark`)
  and making the background transparent.

Check: 10 Revision 73 keyframe times were re-rendered from this folder and compared with
the saved Revision 73 PNGs. They match visually. The mean pixel difference is 2–5 out of
255, and it sits mostly on text edges, which is consistent with JPEG/PNG and font differences.
If the original texture files turn up, compare them with these copies.

Two small setup fixes were also needed to make the folder run:
- `three/index.html` gained the import-map entry `"three/addons/": "../node_modules/three/examples/jsm/"`,
  because `walkthrough.js` imports `three/addons/geometries/RoundedBoxGeometry.js`.
- `render_frames.mjs` reads an optional `PORT` environment variable (default 8765).

## 4. How to run and render

Requirements: Node.js, Google Chrome at `/usr/bin/google-chrome` (change
`executablePath` in `render_frames.mjs` if yours is elsewhere), `ffmpeg`, Python 3 for the
static server, and a CJK font. The code asks for "WenQuanYi Micro Hei" and falls back to
"Noto Sans CJK HK" and others.

```bash
cd directions-video
npm install

# terminal 1: serve this folder
python3 -m http.server 8765 --bind 127.0.0.1
# (or use another port and set PORT=<port> for the renderer)

# terminal 2: review keyframes at chosen times (seconds)
node render_frames.mjs review-v74/keyframes 30 0.70,10.60,17.40,21.00,26.60,29.90,35.00,38.20,46.00,48.90,57.70,62.00,66.30,70.60,79.20

# full video: every frame at 30 fps (about 2424 frames), then encode
node render_frames.mjs render/v74-frames 30
ffmpeg -y -framerate 30 -i render/v74-frames/f-%05d.jpg -c:v libx264 -pix_fmt yuv420p -movflags +faststart -crf 20 -an render/gbaec-2027-directions-rev74.mp4
```

Revision 73 keyframe times (`review-v73/timeline-rev73.txt`):
0.70 University Station · 10.60 Exit B · 17.40 CYT building name (FOV 24) · 21.00 covered walk ·
26.60 CYT entrance · 29.90 entrance doors · 35.00 lobby · 38.20 four lifts · 46.00 inside lift ·
48.90 lift panel · 57.70 Business School plaque (FOV 50) · 62.00 corridor · 66.30 curved corridor ·
70.60 Room 928 (FOV 30) · 79.20 seminar room.

Extra review stills (not walkthrough camera positions) are listed in the timeline file:
station wall oval, entrance name band, ticket-gate name band, and lift bank close view.

Always look at the rendered frames next to the reference photos before calling a change an improvement.

## 5. Current state (Revision 73)

**Station front (Revision 72).** The left-to-right grouping matches the real road photo:
far-left silver-grey and pale-blue frontage, white wall with the maroon oval, taller stair
block right beside it, long canopy mainly to the right, and the signed entrance under the
right-hand canopy. Astra still **failed overall photographic likeness**. The remaining gaps
are the canopy construction, entrance depth, stair-block mass and proportions, the road,
and the hillside.

**Interchange vehicles (Revision 71).** `makeDeckBus`, `makeSingleBus`, `makeMinibus` and
`makeTaxi(isGreen)` got better colours, roof curves and window bands, but Astra still
**failed** them: the fronts and proportions look strange or blocky compared with the real
double-decker, single-decker, green minibus and red/green taxis. They need another rebuild.
See `review-v71-notes/`.

**CYT interior (Revision 73).** A big improvement:
- ground-floor lobby floor is light grey polished stone with large square tiles;
- the four lifts read as a wood and brushed-stainless bank;
- the lift cabin has vertical wood, a pale floor, a stainless handrail, small posters and the
  maroon GBAEC 2027 Greater Bay Area map poster (the bench and cartoon pictures are gone);
- the lift panel is brushed stainless with two columns of round buttons, floor 15 unlit with a
  pink ring, a yellow alarm beside 15, only floor 9 lit pink, and door buttons at the bottom;
- the 9/F corridors have dark charcoal carpet, off-white walls, wood door surrounds, closed
  flush doors and no waist-high handrails;
- Room 928 is the doorway at the end of the curved corridor, and the seminar room windows are on the right.

Astra passed the lobby floor, lift cabin and Room 928, but **failed overall interior
photographic likeness**. Remaining gaps:
- the lift bank is simpler than the real recessed stainless bank;
- the lift panel still looks tapered because the panel camera is fixed, and the open/close
  door icons at the bottom are swapped;
- the corridor is wider than the real one (the width was kept so the Room 928 zoom still works);
- the seminar room furniture is simpler than the real room.

Astra suggestions that were **not** followed, because they conflict with the photos or the rules:
do not paint the green door bands (they are reflections), do not light floor 15, do not remove
the lectern, do not add people, signs or room numbers, and do not change the camera, zooms or station exterior.

## 6. Standing rules (must follow)

1. The conference room is **Room 928**, never Room 938. Room 938 is Prof. Ko's office.
2. Do not restore signs that were removed with Prof. Ko's agreement, and do not add the
   University Health Centre. Do not add people.
3. Camera rules:
   - one continuous shot with no cuts;
   - while moving, walk straight and look straight ahead;
   - stop before turning the head to look around or zooming;
   - turn only where the route itself turns.
   Keep the existing zooms: CYT name, 9/F plaque, and Room 928.
4. The route, as given by Prof. Ko: start at University Station, pass the bus station, enter
   the glass entrance (staircase on the right, lobby on the left), go to the lift, exit the
   lift and see the department plaque, turn right past the glass door ahead to another door,
   follow the corridor, and reach Room 928 straight ahead at the end of the corridor.
   The Room 928 windows are on the right-hand side.
5. Keep the cartoon style, but match the real landmarks as closely as possible. Distances do
   not need to be real.
6. Do not replace or publish over the live video on `main`
   (`assets/video/gbaec-2027-directions-station-to-928.mp4`, Revision 66b), do not push to
   `main`, and do not open a pull request, unless Prof. Ko explicitly asks.
7. Work on this branch (or a new branch). Keep commits small and leave out `node_modules`,
   full-frame dumps and large archives.

## 7. Remaining tasks

1. **CYT interior:** make the lift bank look like the real recessed stainless bank; fix the
   swapped open/close door icons on the lift panel and reduce the tapered look of the panel;
   bring the corridor proportions, ceiling and door details closer to the photos (check with
   Prof. Ko before narrowing the corridor, because the Room 928 zoom depends on the width);
   make the seminar room furniture, arrangement and ceiling closer to the real room.
2. **Station front:** improve the canopy construction, entrance depth, stair-block mass and
   proportions, the road and the hillside, while keeping the Revision 72 grouping.
3. **Vehicles:** rebuild the double-decker, single-decker, minibus and taxi models so they
   read as the real vehicles in cartoon style.
4. After each revision, render the keyframes, compare them side by side with the references,
   and check that earlier passes (logos, Exit B, covered walk, zooms, Room 928) are unchanged.
5. Only when Prof. Ko approves a revision: render the full MP4 for his review. Publishing to
   the live site needs his explicit request.
