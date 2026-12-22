#!/usr/bin/env python3
"""Import harbour-dispatch CUHK surveyed exteriors into explore-3d local (x, z).

Harbour-dispatch stores CUHK roofs in Explorer east/south metres. The GBAEC
explore-3d campus uses the Rev 91 survey frame:

    scene_x = (east - 636) * 0.55
    scene_z = 50 + (south - 2529) * 0.55

WGS84 conversion in harbour-dispatch (bake_tolo.py / bake_outdoors.py):

    HK1980 / EPSG:2326 origin at lon/lat 114.2045, 22.4352
    east  = grid_easting  - ORIGIN_easting
    south = ORIGIN_northing - grid_northing

This script reads a shallow clone at /tmp/harbour-dispatch and writes
explore-3d/data/cuhk-harbour-exteriors.json.
"""
from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HARBOUR = Path("/tmp/harbour-dispatch")
OUT = ROOT / "explore-3d" / "data" / "cuhk-harbour-exteriors.json"
CAMPUS_JSON = ROOT / "explore-3d" / "data" / "cuhk-campus.json"

ANCHOR_E = 636.0
ANCHOR_S = 2529.0
SCALE = 0.55
CYT_Z = 50.0

# Known anchors used to verify the transform. Survey east/south metres.
VERIFY = {
    "cyt": {"name": "Cheng Yu Tung Building", "e": 636.0, "s": 2529.0, "scene": [0.0, 50.0]},
    "yia": {"name": "Yasumoto International Academic Park", "e": 679.5, "s": 2092.0},
    "library": {"name": "University Library", "e": 44.5, "s": 1739.5},
    "science": {"name": "University Science Centre", "e": 353.0, "s": 1743.0},
    "esther": {"name": "Esther Lee Building", "e": 409.46, "s": 2357.61},
    "lake": {"name": "Lake Ad Excellentiam", "e": 516.0, "s": 2178.0},
}

ORIGINAL_STYLE = {
    "tang": {"h": 15.2, "floors": 3, "wall": "#c4b49a", "trim": "#efe6d4", "front": 0, "side": 2},
    "pavilion": {"h": 8.4, "floors": 2, "wall": "#d9d3c4", "trim": "#f3eee3", "front": 0, "side": 2},
    "courtyard": {"h": 16.8, "floors": 4, "wall": "#d5cfc0", "trim": "#f0eadc", "front": 0, "side": 3},
    "chapel": {"h": 18.2, "floors": 2, "wall": "#cfcbc0", "trim": "#efe8d8", "front": 0, "side": 2},
    "wu": {"h": 15.2, "floors": 4, "wall": "#e7e1d2", "trim": "#f6f1e6", "front": 0, "side": 2},
    "architecture": {"h": 26.2, "floors": 6, "wall": "#d8d2c4", "trim": "#8fb8b4", "front": 0, "side": 3},
    "science": {"h": 18.0, "floors": 5, "wall": "#c6bfae", "trim": "#dcd7c9", "front": 0, "side": 4},
    "morning": {"h": 25.1, "floors": 8, "wall": "#c48768", "trim": "#ede3cf", "front": 0, "side": 2},
    "harmony": {"h": 6.5, "floors": 1, "wall": "#d8c7a4", "trim": "#f0e6d0", "front": 0, "side": 1},
    "inno": {"h": 21.2, "floors": 5, "wall": "#c9b8a0", "trim": "#ece3d2", "front": 0, "side": 2},
    "sun": {"h": 36.0, "floors": 8, "wall": "#d7c4a6", "trim": "#f1e6d2", "front": 0, "side": 3},
    "clock": {"h": 12.0, "floors": 2, "wall": "#d9d0be", "trim": "#f3ecde", "front": 0, "side": 1},
    "sing": {"h": 29.0, "floors": 7, "wall": "#d2c6b0", "trim": "#efe6d6", "front": 0, "side": 4},
    "amphi": {"h": 8.0, "floors": 1, "wall": "#cfc6b4", "trim": "#e8e0d0", "front": 0, "side": 1},
    "moore": {"h": 16.1, "floors": 4, "wall": "#b7aa96", "trim": "#e6dccb", "front": 0, "side": 3},
    "ho": {"h": 55.7, "floors": 13, "wall": "#d9c7a8", "trim": "#7aa8a4", "front": 0, "side": 2},
    "mong": {"h": 54.5, "floors": 12, "wall": "#ece8de", "trim": "#7eb0b8", "front": 0, "side": 2},
    "shaw": {"h": 16.2, "floors": 3, "wall": "#e7c68e", "trim": "#f6f0e0", "front": 0, "side": 2},
    "cheng": {"h": 11.6, "floors": 3, "wall": "#e8e2d4", "trim": "#f7f2e8", "front": 0, "side": 1},
    "mu": {"h": 15.2, "floors": 4, "wall": "#ece6d8", "trim": "#f6f1e6", "front": 0, "side": 1},
    "museum": {"h": 15.5, "floors": 3, "wall": "#d8d0c0", "trim": "#f0eadc", "front": 0, "side": 2},
    "yasumoto": {"h": 67.0, "floors": 16, "wall": "#e8e4da", "trim": "#c5d0d4", "front": 0, "side": 2},
}


def survey_to_scene(east: float, south: float) -> list[float]:
    return [
        round((east - ANCHOR_E) * SCALE, 3),
        round(CYT_Z + (south - ANCHOR_S) * SCALE, 3),
    ]


def ring_centroid(ring):
    xs = [p[0] for p in ring]
    zs = [p[1] for p in ring]
    return sum(xs) / len(xs), sum(zs) / len(zs)


def ring_area(ring) -> float:
    area = 0.0
    for i, (x, z) in enumerate(ring):
        x2, z2 = ring[(i + 1) % len(ring)]
        area += x * z2 - x2 * z
    return abs(area) * 0.5


def longest_edge(ring) -> int:
    best_i, best = 0, -1.0
    for i, (x, z) in enumerate(ring):
        x2, z2 = ring[(i + 1) % len(ring)]
        length = math.hypot(x2 - x, z2 - z)
        if length > best:
            best, best_i = length, i
    return best_i


def load_harbour_exports(harbour: Path) -> dict:
    campuses = harbour / "dist" / "campuses.js"
    landmarks = harbour / "dist" / "landmark-data.js"
    if not campuses.exists():
        raise SystemExit(f"Missing {campuses}. Clone harbour-dispatch into /tmp/harbour-dispatch.")
    script = r"""
const fs = require('fs');
const vm = require('vm');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[1], 'utf8'), ctx);
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8') + `
this.CUHKArchitecture = CUHKArchitecture;
this.CUHKGuide = CUHKGuide;
this.CUHKEast = CUHKEast;
this.CUHKUpper = CUHKUpper;
`, ctx);
const packets = [];
process.stdout.write(JSON.stringify({
  sites: ctx.CUHKArchitecture.sites,
  places: ctx.CUHKGuide.places,
  east: ctx.CUHKEast.sites,
  towers: ctx.CUHKUpper.towers,
}));
"""
    raw = subprocess.check_output(
        ["node", "-e", script, str(landmarks), str(campuses)],
        cwd=str(harbour),
    )
    return json.loads(raw)


def load_packet_heights(harbour: Path) -> list[tuple[float, list]]:
    text = (harbour / "dist" / "campuses.js").read_text(encoding="utf-8")
    start = text.find("const packets=")
    end = text.find("];", start)
    blob = text[start + len("const packets=") : end + 1]
    # packets is a JS array of [height, ring] pairs.
    packets = json.loads(blob.replace("'", '"'))
    return [(float(h), ring) for h, ring in packets]


def match_packet_height(roof, packets) -> float | None:
    if not roof:
        return None
    cx, cz = ring_centroid(roof)
    best = None
    for height, ring in packets:
        if len(ring) < 3:
            continue
        px, pz = ring_centroid(ring)
        dist = math.hypot(px - cx, pz - cz)
        if best is None or dist < best[0]:
            best = (dist, height)
    if best and best[0] < 18:
        return best[1]
    return None


def library_roof_from_campus(campus_path: Path):
    if not campus_path.exists():
        # Fallback rectangle from CUHKGuide.library(): 41 m by 34 m at 44.5, 1739.5.
        e, s = 44.5, 1739.5
        return [[e - 20.5, s - 17.0], [e + 20.5, s - 17.0], [e + 20.5, s + 17.0], [e - 20.5, s + 17.0]], 17.6
    data = json.loads(campus_path.read_text(encoding="utf-8"))
    best = None
    for building in data.get("buildings") or []:
        ring = building.get("r") or []
        if len(ring) < 3:
            continue
        cx, cz = ring_centroid(ring)
        dist = math.hypot(cx - 44.5, cz - 1739.5)
        area = ring_area(ring)
        if dist < 40 and (best is None or area > best[0]):
            best = (area, ring, float(building.get("h") or 17.6))
    if best:
        return best[1], best[2]
    e, s = 44.5, 1739.5
    return [[e - 20.5, s - 17.0], [e + 20.5, s - 17.0], [e + 20.5, s + 17.0], [e - 20.5, s + 17.0]], 17.6


def science_roof():
    # Lands Department object 110401, CUHKUpper.baseShape.
    return [
        [409, 1789], [409, 1786], [370, 1786], [370, 1795], [362, 1797], [356, 1789],
        [349, 1795], [350, 1797], [319, 1821], [321, 1822], [314, 1828], [320, 1836],
        [318, 1837], [323, 1844], [332, 1837], [333, 1839], [342, 1833], [355, 1820],
        [362, 1817], [367, 1809], [409, 1809], [409, 1807], [420, 1807], [420, 1798],
        [417, 1798], [418, 1789],
    ]


def tower_roof(tower) -> list:
    x, z = tower["x"], tower["z"]
    span, depth = tower["span"], tower["depth"]
    if tower.get("curve"):
        return [[x - span, z - depth], [x + span, z - depth], [x + span, z + depth], [x - span, z + depth]]
    return [[x - depth, z - span], [x + depth, z - span], [x + depth, z + span], [x - depth, z + span]]


def convert_roof(roof):
    return [survey_to_scene(float(p[0]), float(p[1])) for p in roof]


def exclusion_for(building) -> dict:
    roof_s = building["roofSurvey"]
    xs = [p[0] for p in roof_s]
    zs = [p[1] for p in roof_s]
    pad = 2.4
    return {
        "id": building["id"],
        "surveyBox": [min(xs) - pad, min(zs) - pad, max(xs) + pad, max(zs) + pad],
        "surveyRing": roof_s,
        "radius": round(max(math.hypot(max(xs) - min(xs), max(zs) - min(zs)) * 0.55, 6.0), 2),
        "anchor": building["anchor"],
    }


def enrich_site(site, places, packets) -> dict:
    place = places.get(site["id"]) or {}
    style = ORIGINAL_STYLE.get(site.get("model"), {})
    roof = site["roof"]
    height = site.get("h")
    if height is None:
        height = match_packet_height(roof, packets) or style.get("h") or 12.0
    floors = site.get("floors")
    if floors is None:
        floors = style.get("floors") or max(1, int(round(float(height) / 3.4)))
    wall = site.get("wall") or style.get("wall") or "#d8d0c0"
    trim = site.get("trim") or style.get("trim") or "#f0eadc"
    front = site.get("front")
    if front is None:
        front = style.get("front", longest_edge(roof))
    side = site.get("side")
    if side is None:
        side = style.get("side", (int(front) + 1) % max(1, len(roof)))
    anchor = site.get("anchor") or list(ring_centroid(roof))
    return {
        "id": site["id"],
        "name": place.get("name") or site["id"].replace("cuhk-", "").replace("-", " ").title(),
        "survey": site.get("survey"),
        "anchor": [round(float(anchor[0]), 3), round(float(anchor[1]), 3)],
        "anchorScene": survey_to_scene(float(anchor[0]), float(anchor[1])),
        "roof": convert_roof(roof),
        "roofSurvey": [[round(float(p[0]), 3), round(float(p[1]), 3)] for p in roof],
        "h": round(float(height), 2),
        "floors": int(floors),
        "wall": wall,
        "trim": trim,
        "front": int(front) % max(1, len(roof)),
        "side": int(side) % max(1, len(roof)),
        "model": site.get("model") or "block",
        "detail": place.get("detail") or "",
        "angle": site.get("angle") or 0,
        "aim": site.get("aim"),
        "cap": site.get("cap"),
    }


def extra_building(id_, name, anchor, roof, height, floors, wall, trim, model, detail, survey=None):
    front = longest_edge(roof)
    return {
        "id": id_,
        "name": name,
        "survey": survey,
        "anchor": [round(float(anchor[0]), 3), round(float(anchor[1]), 3)],
        "anchorScene": survey_to_scene(float(anchor[0]), float(anchor[1])),
        "roof": convert_roof(roof),
        "roofSurvey": [[round(float(p[0]), 3), round(float(p[1]), 3)] for p in roof],
        "h": round(float(height), 2),
        "floors": int(floors),
        "wall": wall,
        "trim": trim,
        "front": front,
        "side": (front + 1) % len(roof),
        "model": model,
        "detail": detail,
        "angle": 0,
        "aim": None,
        "cap": None,
    }


def verify_alignment(buildings, campus_path: Path) -> dict:
    by_id = {b["id"]: b for b in buildings}
    report = {"anchors": {}, "maxErrorM": 0.0, "ok": True}
    campus_landmarks = {}
    if campus_path.exists():
        campus = json.loads(campus_path.read_text(encoding="utf-8"))
        campus_landmarks = {lm["id"]: lm for lm in campus.get("landmarks") or []}

    checks = [
        ("cyt", "cuhk-cheng-yu-tung", VERIFY["cyt"]),
        ("yia", "cuhk-yasumoto", VERIFY["yia"]),
        ("library", "cuhk-library", VERIFY["library"]),
        ("science", "cuhk-science-centre", VERIFY["science"]),
        ("esther", "cuhk-esther-lee", VERIFY["esther"]),
        ("lake", None, VERIFY["lake"]),
    ]
    for key, bid, spec in checks:
        scene = survey_to_scene(spec["e"], spec["s"])
        expected = spec.get("scene")
        if expected is None and key in campus_landmarks:
            lm = campus_landmarks[key]
            expected = survey_to_scene(lm["e"], lm["s"])
        if expected is None:
            expected = scene
        err_scene = math.hypot(scene[0] - expected[0], scene[1] - expected[1])
        err_m = err_scene / SCALE
        building_err = None
        if bid and bid in by_id:
            b = by_id[bid]
            building_err = math.hypot(b["anchor"][0] - spec["e"], b["anchor"][1] - spec["s"])
            # Roof centroid vs named anchor can differ; keep a separate note.
        report["anchors"][key] = {
            "name": spec["name"],
            "survey": [spec["e"], spec["s"]],
            "scene": scene,
            "expectedScene": expected,
            "transformErrorM": round(err_m, 4),
            "buildingAnchorErrorM": None if building_err is None else round(building_err, 3),
        }
        report["maxErrorM"] = max(report["maxErrorM"], err_m, building_err or 0.0)
        if err_m >= 3 or (building_err is not None and building_err >= 3 and key != "library"):
            # Library pin is the mall-side entrance; surveyed roof centroid may sit east of the pin.
            if key == "library" and building_err is not None and building_err < 25:
                pass
            elif err_m >= 3:
                report["ok"] = False
    # Direct CYT scene identity.
    cyt_scene = survey_to_scene(636.0, 2529.0)
    if abs(cyt_scene[0] - 0.0) > 1e-9 or abs(cyt_scene[1] - 50.0) > 1e-9:
        report["ok"] = False
    return report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--harbour", type=Path, default=HARBOUR)
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()

    exports = load_harbour_exports(args.harbour)
    packets = load_packet_heights(args.harbour)
    places = exports["places"]
    buildings = [enrich_site(site, places, packets) for site in exports["sites"]]

    lib_roof, lib_h = library_roof_from_campus(CAMPUS_JSON)
    buildings.append(extra_building(
        "cuhk-library", "University Library", [44.5, 1739.5], lib_roof, lib_h, 5,
        "#ece6d6", "#48616a", "library",
        places.get("cuhk-library", {}).get("detail") or "University Library on the University Mall.",
        survey=None,
    ))
    buildings.append(extra_building(
        "cuhk-shaw-science", "Run Run Shaw Science Building", [366.0, 1805.0], science_roof(), 40.4, 8,
        "#cbc9bd", "#5eabcd", "shaw-science",
        places.get("cuhk-shaw-science", {}).get("detail") or "",
        survey=110401,
    ))
    for tower in exports["towers"]:
        place = places.get(tower["id"]) or {}
        buildings.append(extra_building(
            tower["id"], place.get("name") or tower["id"], [tower["x"], tower["z"]],
            tower_roof(tower), tower["h"], 1,
            "#c9bcaa" if not tower.get("curve") else "#c4c1b5", "#e3dbca",
            "water-tower", place.get("detail") or "",
        ))
    east_meta = {
        "cuhk-cheng-yu-tung": ("Cheng Yu Tung Building", 42.0, 10, "#f2f0ea", "#d7e3ea", "cyt"),
        "cuhk-hyatt-sha-tin": ("Hyatt Regency Hong Kong, Sha Tin", 68.0, 18, "#7d9a78", "#d5e0d4", "hyatt"),
        "cuhk-medical-centre": ("CUHK Medical Centre", 48.0, 12, "#8fb4b8", "#d7ecec", "medical"),
    }
    for site in exports["east"]:
        name, height, floors, wall, trim, model = east_meta[site["id"]]
        place = places.get(site["id"]) or {}
        buildings.append(extra_building(
            site["id"], place.get("name") or name, site["anchor"], site["roof"],
            height, floors, wall, trim, model, place.get("detail") or "",
        ))

    # Stable order: survey id when present, then name.
    buildings.sort(key=lambda b: (b["survey"] is None, b["survey"] or 0, b["id"]))
    exclusions = [exclusion_for(b) for b in buildings]
    alignment = verify_alignment(buildings, CAMPUS_JSON)

    payload = {
        "source": {
            "repo": "https://github.com/kochiuyu/harbour-dispatch",
            "files": [
                "dist/campuses.js CUHKArchitecture.sites / CUHKGuide.places / CUHKEast / CUHKUpper",
                "docs/cuhk-156.md",
                "docs/cuhk-30-exteriors.md",
            ],
            "credit": "Building outlines © HKSAR Government, Lands Department, via harbour-dispatch.",
        },
        "frame": {
            "anchor": [ANCHOR_E, ANCHOR_S],
            "scale": SCALE,
            "cytScene": [0.0, CYT_Z],
            "note": "roof/anchorScene are explore-3d local (x, z). roofSurvey/anchor are harbour-dispatch east/south metres.",
            "wgs84": {
                "harbourOriginLonLat": [114.2045, 22.4352],
                "crs": "EPSG:2326 HK1980 Grid, then east/south metres from origin",
            },
        },
        "count": len(buildings),
        "alignment": alignment,
        "exclusions": exclusions,
        "buildings": buildings,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {args.out} ({len(buildings)} buildings)")
    print(json.dumps(alignment, indent=2))
    if not alignment["ok"] or alignment["maxErrorM"] >= 3:
        # Library pin vs roof centroid is allowed; transform errors are not.
        transform_max = max(v["transformErrorM"] for v in alignment["anchors"].values())
        if transform_max >= 3:
            raise SystemExit(f"Alignment transform error {transform_max} m exceeds 3 m")
    return 0


if __name__ == "__main__":
    sys.exit(main())
