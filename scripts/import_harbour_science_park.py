#!/usr/bin/env python3
"""Extract surveyed Hong Kong Science Park exteriors from harbour-dispatch.

Reads TechTour sites in dist/campuses.js (Lands Department footprints, heights,
podium bases and facade styles) and writes explore-3d/data/science-park-exteriors.json
in the CUHK explore-3d survey frame:

    scene_x = (east - 636) * 0.55
    scene_z = 50 + (south - 2529) * 0.55
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

ANCHOR = (636.0, 2529.0)
SCALE = 0.55
CYT_SCENE = (0.0, 50.0)

# Core HKSTP campus. West of this ring, Pak Shek Kok housing stays as OSM blocks.
PARK_FOOTPRINT = [
    [470.0, 650.0],
    [560.0, 650.0],
    [640.0, 740.0],
    [720.0, 790.0],
    [800.0, 830.0],
    [860.0, 860.0],
    [930.0, 910.0],
    [980.0, 980.0],
    [1020.0, 1060.0],
    [1055.0, 1160.0],
    [1060.0, 1260.0],
    [1035.0, 1340.0],
    [980.0, 1370.0],
    [860.0, 1360.0],
    [800.0, 1280.0],
    [740.0, 1220.0],
    [680.0, 1160.0],
    [620.0, 1120.0],
    [540.0, 1100.0],
    [470.0, 1040.0],
    [430.0, 980.0],
    [400.0, 940.0],
    [330.0, 900.0],
    [320.0, 820.0],
    [400.0, 740.0],
    [430.0, 700.0],
]

# Central lake / reflection water inferred from the open court between
# Lakeside 1, Lakeside 2, the Golden Egg and Harbour View 1.
CENTRAL_LAKE = [
    [678.0, 908.0],
    [742.0, 902.0],
    [778.0, 928.0],
    [786.0, 968.0],
    [762.0, 1004.0],
    [718.0, 1012.0],
    [682.0, 986.0],
    [668.0, 948.0],
]

EGG_POOL = [
    [658.0, 942.0],
    [712.0, 940.0],
    [724.0, 968.0],
    [708.0, 996.0],
    [662.0, 998.0],
    [648.0, 970.0],
]

NAMES = {
    "tech-egg": "Charles K. Kao Auditorium",
    "tech-link": "Atrium Link",
    "tech-base8w": "8W podium",
    "tech-8w": "8W · Lakeside 1",
    "tech-base10w": "10W podium",
    "tech-10w": "10W · Lakeside 2",
    "tech-1e": "1E · Core Building 1",
    "tech-2e": "Building 2E",
    "tech-3e": "Building 3E",
    "tech-5e": "Building 5E",
    "tech-6e": "6E · SAE Technology Centre",
    "tech-base12e": "12E podium",
    "tech-12e": "12E · Harbour View 1",
    "tech-base16e": "16E podium",
    "tech-16e": "16E · Harbour View 2",
    "tech-18e": "18E · Green 18",
    "tech-20e": "Building 20E",
    "tech-22e": "Building 22E",
    "tech-1w": "1W · Core Building 2",
    "tech-2w": "2W · Bio-Informatics Centre",
    "tech-3w": "3W · Multi-storey Car Park",
    "tech-5w": "5W · Enterprise Place",
    "tech-6w": "6W · IC Development Centre",
    "tech-9w": "9W · Biotech Centre 1",
    "tech-11w": "11W · Biotech Centre 2",
    "tech-base12w": "12W / 16W podium",
    "tech-12w": "Building 12W",
    "tech-base15w": "15W podium",
    "tech-15w": "Building 15W",
    "tech-16w": "Building 16W",
    "tech-17w": "Building 17W",
    "tech-base18w": "18W podium",
    "tech-18w": "Building 18W",
    "tech-19w": "Building 19W",
    "tech-innocell": "InnoCell",
    "tech-energy1": "7W · Energy Tower 1",
    "tech-energy2": "13W · Energy Tower 2",
    "tech-plaza": "Grand Plaza",
}


def survey_to_scene(east: float, south: float) -> list[float]:
    return [
        CYT_SCENE[0] + (east - ANCHOR[0]) * SCALE,
        CYT_SCENE[1] + (south - ANCHOR[1]) * SCALE,
    ]


def extract_sites(campuses_js: Path) -> list[dict]:
    text = campuses_js.read_text(encoding="utf-8")
    start = text.find("const TechTour=")
    if start < 0:
        raise SystemExit("TechTour was not found in campuses.js")
    chunk = text[start:]
    match = re.search(r"sites=(\[.*?\]),sections=", chunk)
    if not match:
        raise SystemExit("TechTour sites array was not found")
    sites = json.loads(match.group(1))
    if len(sites) < 30:
        raise SystemExit(f"Expected the surveyed Science Park set, found {len(sites)}")
    return sites


def compact_site(site: dict) -> dict:
    ring = [[round(float(p[0]), 2), round(float(p[1]), 2)] for p in site["r"]]
    holes = [
        [[round(float(p[0]), 2), round(float(p[1]), 2)] for p in hole]
        for hole in (site.get("holes") or [])
    ]
    east, south = site["a"]
    return {
        "id": site["id"],
        "name": NAMES.get(site["id"], site["id"]),
        "kind": site["k"],
        "style": site.get("style") or "glass",
        "east": east,
        "south": south,
        "anchor": site.get("anchor") or site["a"],
        "heightM": site["h"],
        "baseM": site.get("b") or 0,
        "surveyId": site.get("i") or 0,
        "podium": bool(site.get("back")),
        "ring": ring,
        "holes": holes,
        "scene": survey_to_scene(east, south),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--harbour", default="/tmp/harbour-dispatch")
    parser.add_argument(
        "--out",
        default=str(Path(__file__).resolve().parents[1] / "explore-3d" / "data" / "science-park-exteriors.json"),
    )
    args = parser.parse_args()
    root = Path(args.harbour)
    sites = [compact_site(site) for site in extract_sites(root / "dist" / "campuses.js")]
    payload = {
        "source": {
            "repo": "https://github.com/kochiuyu/harbour-dispatch",
            "files": [
                "dist/campuses.js TechTour.sites",
                "dist/parks/Inventory.csv",
            ],
            "credit": "Lands Department building survey via CSDI; HKSTP park directory.",
        },
        "frame": {
            "anchor": list(ANCHOR),
            "scale": SCALE,
            "cytScene": list(CYT_SCENE),
            "note": "LAE/Explorer east-south metres. +X east, +Z south. Same transform as Rev 91 surveyToScene.",
        },
        "podiumElevM": 7.0,
        "footprint": PARK_FOOTPRINT,
        "centralLake": CENTRAL_LAKE,
        "eggPool": EGG_POOL,
        "sites": sites,
        "buildingCount": sum(1 for site in sites if site["kind"] not in {"link", "plaza"}),
    }
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {out} sites={len(sites)} buildings={payload['buildingCount']}")


if __name__ == "__main__":
    main()
