# GBAEC 2027 directions video — Rev 91

**Approved and published.** Rev 91 is a continuous 90-second Three.js walkthrough from MTR University Station via Exit B to Room 928 in the Cheng Yu Tung Building (CYT), CUHK. It ends on the GBAEC 2027 welcome screen for the Greater Bay Area Economics Conference, 8–10 March 2027.

| Item | Location |
|---|---|
| Editable source | [directions-video-handoff](https://github.com/kochiuyu/gbaec/tree/directions-video-handoff/directions-video), scene commit [f5a204f](https://github.com/kochiuyu/gbaec/commit/f5a204f) |
| Published MP4 | [main commit 55ad9eb](https://github.com/kochiuyu/gbaec/commit/55ad9eb) at `assets/video/gbaec-2027-directions-station-to-928.mp4` |
| Website | [Directions](https://kochiuyu.github.io/gbaec/#direction) · [Video](https://kochiuyu.github.io/gbaec/assets/video/gbaec-2027-directions-station-to-928.mp4?rev=91) |
| Format | 1920 × 1080, 30 fps, 2,700 frames, H.264, yuv420p, silent |
| Published MP4 SHA-256 | `b7e809fdd9a89d3c25990e7dad040fb3d8d1c3d9e76e74f8d50013b97fdaac32` |

GitHub Pages reported a successful deployment. The file on main matched the approved render. The cloud network returned HTTP 403 for direct playback verification. To recover the exact release without rendering again, run these commands from the repository root.

```bash
git fetch origin main
mkdir -p directions-video/render
git show 55ad9eb:assets/video/gbaec-2027-directions-station-to-928.mp4 > directions-video/render/published-rev91.mp4
sha256sum directions-video/render/published-rev91.mp4
```

## Start here

Work on `directions-video-handoff`. Check `git status -sb` and `git log -5 --oneline` before editing. The website files on this branch may lag behind main. Keep the scene source and publication history separate. No further changes are pending for Rev 91.

- [three/walkthrough.js](three/walkthrough.js) contains the geometry, materials, signs, camera path, captions and review times. Start with `ensurePath()`, `cameraSample(t)`, `STEPS` and `REVIEW_KEYS`.
- [three/index.html](three/index.html) loads Three.js and [the CYT footprint](lae-cyt-footprint.json). It exposes `window.__ready`, `__meta`, `__frame(seconds)` and `__probe(position, look, fov, sceneKey)`. Probe views are for inspection only.
- Keep all five images in `three/`. The lift poster and closing slide use `gba-hero.svg`. The Business School mark comes from `cuhk-bschool-logo.jpg`. The original handoff reconstructed `mtr-oval.png`, `mc-crest.png` and `mc-facade-mark.png` from Rev 73 review stills. Missing artwork prevents initialization.
- Use `references/real-photos/`, `references/station-health-photos/` and `references/vehicles-66b-high.jpg` for the exterior. Use `references/youtube-route-selected/`, `references/cyt-interior-youtube/` and `references/floor-plans/` for the route and room. Older artwork is in `references/logo-refs/` and `references/gba-map-poster/`.
- The `review-v71-notes/`, `review-v72-notes/` and `review-v73/` folders are historical. In particular, the archived Rev 73 script and timing notes predate the approved route and ending.

## Approved changes and review points

| Revisions | Commit | What to preserve |
|---|---|---|
| 74–76 | `1eef6b1`, `bfdc89b`, `cb2df30` | Recessed stainless lifts, corrected panel, rebuilt buses and taxis, station canopy, recessed gates, silver and blue frontage, hillside, crossing and railings. Check the MTR oval, both station name bands and Exit B. |
| 77 | `9b3fc59` | Covered walk, paving and railings aligned with the approach to CYT. |
| 78–80 | `0984c54` | Compact ground-floor lobby with stairs on the right. Continuous lift entry and exit. Check the cabin alignment at 46.37–46.40 s. |
| 81–82 | `43577fd`, `112e2de` | Homepage artwork on the lift poster, refined ninth-floor lobby and narrower corridor with the Room 928 zoom intact. |
| 83–88 | `11c05ae` | Enter at the southeast corner. Keep two centered long tables, no short rows, 16 chairs along the east windows on the right, west blinds, north cupboard, screens on both end walls and the southwest lectern. |
| 89 | `459bdb4` | The badge and Step 3 caption switch when the ninth-floor lobby appears at 50.80 s. The camera crosses the threshold later. |
| 90–91 | `f5a204f` | The camera clears the blue wall near 22.5 s. After the original room view, the camera turns in place toward the south screen and holds on GBAEC 2027. |

### Timeline in seconds

- **0–31.20** — University Station at 0.70, Exit B at 10.60, bilingual CYT name at 17.40 (24° field of view), covered walk at 21.00, blue wall at 22.40–22.80, entrance approach at 26.60 and doors at 29.90.
- **31.20–50.80** — Lobby at 35.00, lift bank at 38.20, lift entry at 43.40, cabin at 46.00 and panel at 48.90. Only floor 9 lights pink. Keep 15 unlit without a pink ring, door-open on the left and door-close on the right. The green reflections in the photos are not painted bands.
- **50.80–80.80** — Exit onto 9/F, stop for the department plaque at 57.70 (50°), turn right through the glass doorway, follow the corridor at 62.00 and bend at 66.30. Room 928 is straight ahead. Preserve the sign zoom at 70.60 (30°), entry at 75.30 and window view at 79.20.
- **80.80–90.00** — Fade the directions over 0.8 s. Turn in place for six seconds, finishing at 50° with the screen and lectern in view. Hold from 86.80 to the end.

## Render from a fresh checkout

Use Node.js with npm, Python 3, Chrome or Chromium with WebGL, FFmpeg with libx264, ffprobe and a CJK font such as WenQuanYi Micro Hei. Run both terminals in `directions-video/`. The server defaults to port 8765. Set `PORT` in the second terminal if using another port.

```bash
# Terminal 1
npm ci
python3 -m http.server 8765 --bind 127.0.0.1
```

The tracked [renderer](render_frames.mjs) expects Google Chrome at `/usr/bin/google-chrome`. This Linux workspace used Chromium and longer timeouts for software rendering. The following commands create an ignored local copy for that environment. Adjust the browser path for other systems.

```bash
# Terminal 2
mkdir -p render
sed -e 's|/usr/bin/google-chrome|/usr/bin/chromium|' \
    -e '/headless:/a\  protocolTimeout: 1800000,' \
    -e 's/timeout: 120000/timeout: 600000/g' \
    render_frames.mjs > render/local.mjs

# Review keyframes first
node render/local.mjs render/review91 30 0.70,10.60,17.40,21.00,22.40,22.50,22.57,22.80,24.00,26.60,29.90,35.00,38.20,43.40,46.00,46.40,48.90,50.77,50.80,53.20,57.70,62.00,66.30,70.60,75.30,79.20,80.80,83.80,86.80,88.00
```

For an approved full render, use a new output directory. The renderer writes PNG data with legacy `.jpg` names, so specify PNG for FFmpeg input. Expect 2,700 frames numbered 00000 through 02699. Software rendering can take many hours.

```bash
node render/local.mjs render/rebuild91 30
ffmpeg -xerror -framerate 30 -c:v png -i render/rebuild91/f-%05d.jpg \
  -c:v libx264 -pix_fmt yuv420p -movflags +faststart -crf 20 -an render/rebuild91.mp4
ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames,duration render/rebuild91.mp4
```

### Partial renders

The published Rev 91 reused 2,321 unchanged Rev 89 frames. These are zero-based frame indices at 30 fps, inclusive.

| Frames | Rev 91 source |
|---|---|
| 0–616 and 720–2423 | Original Rev 89 frames |
| 617–719 | 103 replacement frames for the blue-wall correction |
| 2424–2604 | New turn through the first stationary welcome frame |
| 2605–2699 | Copies of frame 2604 for the rest of the still hold |

The tracked renderer renders the entire sequence by default. The partial render used local scripts and cached frames under ignored `render/`. A new checkout needs a full render to recreate that cache. For future partial renders, compare camera samples and visible scene changes, render at exact times `i / 30`, check both sides of each join and encode the complete sequence. Never overwrite the approved source frames.

## Future changes

Keep one continuous stylized shot. Look along the path while walking and stop for deliberate turns or zooms. Preserve the approved landmarks and timing unless Prof. Ko requests a change. Use **Room 928**, never Room 938. Do not add people, commercial signs, removed signs or University Health Centre.

Compare changed keyframes with the real references and check earlier landmarks before requesting approval. Render the full MP4 for review after approval. Publishing a new video, pushing to main or opening a PR requires an explicit request. Keep commits small and exclude dependencies, render outputs, frame dumps and large archives from this branch.
