# Greater Bay Area Economics Conference — website

One static website for all Greater Bay Area Economics Conference (GBAEC)
events: GBAEC 2027 (current), GBAEC 2026, the GBAESW 2025 summer workshop and GBAEC 2025.
It is plain HTML, CSS and a little JavaScript, generated from JSON data files by
`build.py` (Python standard library only, no packages to install).

## Folder layout

```
site/
  build.py                 generates the HTML pages from data/
  data/site.json           site-wide settings (name, current event, GBA Economists nav, purpose text)
  data/economists.json     Greater Bay Area Economists directory (purpose, people by region)
  data/events/2027.json    one file per event: date, venue, speakers, program, directions, map, ...
  data/events/2026.json
  data/events/2025-summer.json
  data/events/2025.json
  assets/css/style.css     design
  assets/js/main.js        mobile menu button
  assets/fonts/            locally served fonts (no Google Fonts or other CDN)
  assets/img/<event>/      posters, venue photo, maps, route diagram, logos
  assets/docs/             summer workshop program and flyer PDFs
  index.html               generated: home page = current event (GBAEC 2027)
  archive/index.html       generated: previous events listing
  economists/index.html    generated: Greater Bay Area Economists directory
  events/<slug>/index.html generated: one page per other event
  .nojekyll                tells GitHub Pages to serve the files as they are
```

Do not edit the generated `.html` files by hand; edit the JSON and rebuild.

## Preview locally

```bash
cd site
python3 build.py
cd ..
mkdir -p /tmp/gbaec-preview && ln -sfn "$PWD/site" /tmp/gbaec-preview/gbaec
cd /tmp/gbaec-preview && python3 -m http.server 8000 --bind 127.0.0.1
```

Then open http://127.0.0.1:8000/gbaec/ . Serving through a `gbaec` subfolder checks that the
site works as a GitHub Pages *project* site under a subpath. All links are relative, so the
pages also open directly from disk (double-click `index.html`), although a local server is
recommended so the embedded videos and map load normally.

## Edit content

- Open the event's file in `data/events/` and change the text. Keep the JSON syntax
  (double quotes, commas between items). Then run `python3 build.py`.
- To replace a "To be announced" placeholder, for example the 2027 organizing committee,
  change `"committee": { "heading": "Organizing Committee", "placeholder": "To be announced." }`
  to the same form as `2026.json`:
  `"committee": { "heading": "Organizing Committee", "groups": [ { "people": [ { "name": "...", "affiliation": "...", "url": "..." } ] } ] }`
  (`url` is optional). Speakers and sponsors placeholders work in the same way: copy the
  structure used in `2026.json`.
- 2027 program: Monday and Tuesday use `"items"` with `time`, `speaker`, `affiliation`,
  `title` (see `2026.json` for finished examples). Remove `"placeholder": true` from an
  item once it is confirmed.
- Images: put the file in `assets/img/<event>/` and refer to it by its path from the site
  root, e.g. `"assets/img/2027/program-poster.jpg"`, with `width` and `height` in pixels.
- GBA Economists directory: edit `data/economists.json` (grouped by region: Mainland, Macau,
  Hong Kong) and run `python3 build.py --no-review-notes`.

## Add a future year (example: 2028)

1. Copy the latest conference file: `cp data/events/2027.json data/events/2028.json`.
2. In `2028.json`, change `"id"`, `"slug"` (e.g. `"2028"`), `"year"`, `"startDate"`,
   `"endDate"`, `"navLabel"`, titles, dates, venue, speakers, program, and so on.
   The file name does not matter; `"slug"` sets the page address `events/2028/`.
3. Put any new images in `assets/img/2028/`.
4. Make 2028 the home page: in `data/site.json` set `"currentEvent": "2028"`.
5. Run `python3 build.py`.

The new event appears automatically in the top navigation, the footer, the previous-events
listing and the "Previous events" cards; 2027 moves to `events/2027/`. Events are ordered
by `startDate`, newest first. A summer workshop can be added the same way, following
`2025-summer.json`.

## Explore 3D build

The interactive campus map lives in `explore-3d/`. Source `.js` files stay the
single source of truth. GitHub Pages serves the committed `explore-3d/dist/`
bundle with no Actions setup.

Rebuild from the repository root after changing campus builders or data:

```bash
npm install
npm run build:explore
```

That runs `explore-3d/tools/build_explore.mjs`. Open `explore-3d/?src=1` to
debug the unbundled source modules.

## GitHub Pages

The site is published from this repository with GitHub Pages: *Deploy from a branch*,
branch `main`, folder `/ (root)`. The public address is
`https://kochiuyu.github.io/gbaec/`. Links are relative, so the same files also work at a
custom domain.

After editing the JSON, run `python3 build.py` and commit the generated pages.

## External content

The pages load only two kinds of third-party content, both kept at Prof. Ko's request:
embedded YouTube direction videos (`www.youtube.com`) and embedded Google Maps
(`maps-api-ssl.google.com`, `www.google.com`). Fonts, CSS, scripts and images are all
local. Other external addresses appear only as ordinary links (speaker and economist
pages, MTR, and archived original Google Sites pages).
