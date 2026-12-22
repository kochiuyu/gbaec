#!/usr/bin/env python3
"""Bake a compact CUHK campus packet for the GBAEC explore-3d map.

Reads pre-baked harbour-dispatch assets (east/south Explorer metres) and writes
explore-3d/data/cuhk-campus.json in the same survey frame used by Rev 91:

    scene_x = (east - 636) * 0.55
    scene_z = 50 + (south - 2529) * 0.55

Hero-zone footprints (CYT, Hyatt, Medical Centre, University Station) are
clipped so the approved walkthrough models stay unique.
"""
from __future__ import annotations

import argparse
import base64
import json
import math
import struct
import subprocess
from pathlib import Path

CYT_ANCHOR = (636.0, 2529.0)
SURVEY_SCALE = 0.55
CYT_SCENE = (0.0, 50.0)

# Explorer-metre window covering CUHK hillside campus and nearby Tolo Harbour.
EAST0, EAST1 = -430.0, 1280.0
SOUTH0, SOUTH1 = 780.0, 2780.0

# Hero models already drawn by Rev 91. Survey rings from CUHKEast / walkthrough.
HERO_RINGS = [
    # Cheng Yu Tung Building blocks
    [[645.7, 2551.7], [649.7, 2563.4], [659.4, 2560.1], [653.6, 2543.4], [632.5, 2532.7],
     [623.9, 2518.7], [607.6, 2516.1], [612.1, 2529.4], [623.8, 2531.2], [627.1, 2530.3]],
    [[623.8, 2531.2], [608.9, 2529.7], [620.9, 2564.5], [623.3, 2563.7], [614.3, 2537.4], [622.7, 2534.5]],
    [[627.1, 2530.3], [625.2, 2535.3], [632.4, 2556.3], [645.7, 2551.7], [638.1, 2537.0], [630.0, 2531.4]],
    [[627.1, 2530.3], [614.5, 2537.3], [623.3, 2563.7], [627.1, 2574.9], [653.0, 2566.0],
     [645.7, 2551.7], [632.4, 2556.3], [625.2, 2535.3]],
    # Hyatt tower and podium
    [[678.9, 2641.6], [722.7, 2645.2], [715.0, 2613.5], [697.3, 2576.8], [677.3, 2556.6],
     [664.9, 2572.6], [657.9, 2592.1], [671.2, 2611.2], [669.4, 2612.2]],
    [[693.2, 2550.3], [677.3, 2556.6], [651.9, 2562.7], [627.1, 2574.9], [608.9, 2529.7],
     [623.4, 2576.2], [638.1, 2641.8], [658.0, 2691.3], [731.3, 2693.7], [747.6, 2585.5],
     [736.2, 2551.1], [697.7, 2537.3]],
    # CUHK Medical Centre podium and clinical block
    [[646.7, 2357.7], [628.2, 2420.7], [632.0, 2433.2], [749.3, 2462.6], [758.5, 2458.2],
     [774.6, 2394.7], [766.5, 2386.2], [721.6, 2361.0], [676.1, 2351.5], [649.1, 2357.1]],
    [[655.0, 2357.0], [639.5, 2421.4], [750.7, 2449.5], [766.9, 2384.8]],
]

# Extra station / interchange pad in survey metres, covering University Station.
HERO_BOXES = [
    (575.0, 2388.0, 790.0, 2720.0),  # eastern campus hero strip
]


def survey_to_scene(east: float, south: float) -> tuple[float, float]:
    return (
        CYT_SCENE[0] + (east - CYT_ANCHOR[0]) * SURVEY_SCALE,
        CYT_SCENE[1] + (south - CYT_ANCHOR[1]) * SURVEY_SCALE,
    )


def load_js_export(path: Path, export_stmt: str, name: str):
    script = (
        "const fs=require('fs');const vm=require('vm');const ctx={};"
        "vm.createContext(ctx);"
        f"vm.runInContext(fs.readFileSync({json.dumps(str(path))},'utf8')+'\\n{export_stmt}', ctx);"
        f"process.stdout.write(JSON.stringify(ctx.{name}));"
    )
    raw = subprocess.check_output(["node", "-e", script])
    return json.loads(raw)


def point_in_ring(x, z, ring) -> bool:
    inside = False
    for i, (ax, az) in enumerate(ring):
        bx, bz = ring[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / ((bz - az) or 1e-12) + ax:
            inside = not inside
    return inside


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


def in_hero(east, south) -> bool:
    for x0, z0, x1, z1 in HERO_BOXES:
        if x0 <= east <= x1 and z0 <= south <= z1:
            return True
    return any(point_in_ring(east, south, ring) for ring in HERO_RINGS)


def decode_blocks(encoded: str):
    data = base64.b64decode(encoded or "")
    offset = 0
    while offset + 10 <= len(data):
        height, style, rings, points, indices = struct.unpack_from("<5h", data, offset)
        lengths = struct.unpack_from(f"<{rings}h", data, offset + 10)
        offset += 10 + rings * 2
        verts = list(struct.iter_unpack("<2h", data[offset:offset + 4 * points]))
        offset += 4 * points + 2 * indices
        if not lengths or lengths[0] < 3:
            continue
        ring = verts[: lengths[0]]
        yield {
            "h": height / 10.0,
            "style": style,
            "ring": [[float(x), float(z)] for x, z in ring],
        }


def simplify_ring(ring, tol=1.6):
    if len(ring) <= 4:
        return [[round(p[0], 1), round(p[1], 1)] for p in ring]
    out = [ring[0]]
    for p in ring[1:]:
        if math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) >= tol:
            out.append(p)
    if len(out) >= 3 and math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) < tol:
        out.pop()
    if len(out) < 3:
        return [[round(p[0], 1), round(p[1], 1)] for p in ring]
    return [[round(p[0], 1), round(p[1], 1)] for p in out]


def simplify_line(line, tol=4.0):
    if len(line) <= 2:
        return [[round(p[0], 1), round(p[1], 1)] for p in line]
    out = [line[0]]
    for p in line[1:-1]:
        if math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) >= tol:
            out.append(p)
    out.append(line[-1])
    return [[round(p[0], 1), round(p[1], 1)] for p in out]


def clip_line(line):
    kept = []
    current = []
    for p in line:
        if EAST0 - 40 <= p[0] <= EAST1 + 40 and SOUTH0 - 40 <= p[1] <= SOUTH1 + 40:
            current.append(p)
        elif current:
            if len(current) >= 2:
                kept.append(current)
            current = []
    if len(current) >= 2:
        kept.append(current)
    return kept


class Terrain:
    def __init__(self, terrain):
        self.meta = terrain
        self.cells = base64.b64decode(terrain["cells"])
        self.cols = terrain["cols"]
        self.rows = terrain["rows"]
        self.x0 = terrain["x0"]
        self.z0 = terrain["z0"]
        self.step = terrain["step"]

    def sample(self, east, south):
        u = (east * 0.022 - self.x0) / self.step
        v = (south * 0.022 - self.z0) / self.step
        col, row = math.floor(u), math.floor(v)
        fu, fv = u - col, v - row

        def at(dx, dz):
            i = col + dx
            j = row + dz
            if i < 0 or j < 0 or i >= self.cols or j >= self.rows:
                return 0.0, -128
            o = 4 * (j * self.cols + i)
            elev = (self.cells[o] + 256 * self.cells[o + 1]) * min(
                1.0, max(0.0, (self.cells[o + 2] - 128) / 16.0)
            )
            shore = self.cells[o + 2] - 128
            return elev, shore

        def mix(a, b, t):
            return a + (b - a) * t

        a, b, c, d = at(0, 0), at(1, 0), at(0, 1), at(1, 1)
        if fu + fv <= 1:
            elev = a[0] + (b[0] - a[0]) * fu + (c[0] - a[0]) * fv
            shore = a[1] + (b[1] - a[1]) * fu + (c[1] - a[1]) * fv
        else:
            elev = d[0] + (c[0] - d[0]) * (1 - fu) + (b[0] - d[0]) * (1 - fv)
            shore = d[1] + (c[1] - d[1]) * (1 - fu) + (b[1] - d[1]) * (1 - fv)
        return elev, shore


def nearest_height(east, south, catalog, default):
    best = None
    best_d = 28.0
    for item in catalog:
        d = math.hypot(item["e"] - east, item["s"] - south)
        if d < best_d:
            best_d = d
            best = item["h"]
    return best if best is not None else default


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--harbour", default="/tmp/harbour-dispatch")
    parser.add_argument(
        "--out",
        default=str(Path(__file__).resolve().parents[1] / "data" / "cuhk-campus.json"),
    )
    args = parser.parse_args()
    root = Path(args.harbour)

    campus = load_js_export(
        root / "dist" / "landmark-data.js",
        "this.CampusGeometry=CampusGeometry;",
        "CampusGeometry",
    )["cuhk"]
    outdoor = load_js_export(
        root / "dist" / "outdoor-data.js",
        "this.HarbourOutdoorData=HarbourOutdoorData;",
        "HarbourOutdoorData",
    )
    terrain_json = json.loads((root / "dist" / "terrain-data.json").read_text())
    terrain = Terrain(terrain_json)

    # Surveyed heights from the Science Park / Tolo building packet and Pak Shek Kok tiles.
    height_catalog = []
    for block in decode_blocks(terrain_json["buildings"]):
        e, s = ring_centroid(block["ring"])
        if EAST0 <= e <= EAST1 and SOUTH0 <= s <= SOUTH1:
            height_catalog.append({"e": e, "s": s, "h": block["h"], "ring": block["ring"]})
    for tile in terrain_json.get("pakShekKok") or []:
        for key in ("detail", "skyline"):
            if not tile.get(key):
                continue
            for block in decode_blocks(tile[key]):
                e, s = ring_centroid(block["ring"])
                if EAST0 <= e <= EAST1 and SOUTH0 <= s <= SOUTH1:
                    height_catalog.append({"e": e, "s": s, "h": block["h"], "ring": block["ring"]})

    buildings = []
    seen = set()
    for ring in campus["buildings"]:
        if len(ring) < 3:
            continue
        e, s = ring_centroid(ring)
        if not (EAST0 <= e <= EAST1 and SOUTH0 <= s <= SOUTH1):
            continue
        if in_hero(e, s):
            continue
        area = ring_area(ring)
        if area < 28:
            continue
        key = (round(e, 0), round(s, 0), round(area, 0))
        if key in seen:
            continue
        seen.add(key)
        ground, _ = terrain.sample(e, s)
        height = nearest_height(e, s, height_catalog, default=max(8.0, min(28.0, math.sqrt(area) * 0.55)))
        buildings.append({
            "r": simplify_ring(ring),
            "h": round(float(height), 1),
            "g": round(float(ground), 1),
        })

    # Extra surveyed roofs around the campus edge that the estate overlay missed.
    for item in height_catalog:
        e, s = item["e"], item["s"]
        if in_hero(e, s):
            continue
        area = ring_area(item["ring"])
        if area < 40:
            continue
        key = (round(e, 0), round(s, 0), round(area, 0))
        if key in seen:
            continue
        # Keep only buildings close to the campus estate or the station approach.
        if e < -400 or e > 1100 or s < 820 or s > 2680:
            continue
        seen.add(key)
        ground, _ = terrain.sample(e, s)
        buildings.append({
            "r": simplify_ring(item["ring"]),
            "h": round(float(item["h"]), 1),
            "g": round(float(ground), 1),
        })

    lake = None
    for area in outdoor["shores"]["areas"]:
        if area[0] == "water":
            lake = [simplify_ring(area[1][0], tol=1.2)]
            break

    paths = []
    for path in campus.get("paths") or []:
        if len(path) >= 2:
            paths.append(simplify_line(path, tol=2.5))
    for item in outdoor["shores"]["paths"]:
        line = item[1] if isinstance(item[0], str) else item
        for piece in clip_line(line):
            if len(piece) >= 2:
                paths.append(simplify_line(piece, tol=5.0))

    # Compact terrain grid in explorer metres, 40 m spacing.
    step = 40.0
    cols = int(math.ceil((EAST1 - EAST0) / step)) + 1
    rows = int(math.ceil((SOUTH1 - SOUTH0) / step)) + 1
    elev = []
    water = []
    for j in range(rows):
        south = SOUTH0 + j * step
        for i in range(cols):
            east = EAST0 + i * step
            h, shore = terrain.sample(east, south)
            elev.append(int(round(h)))
            water.append(1 if shore < 0 else 0)

    landmarks = [
        {"id": "yia", "name": "Yasumoto International Academic Park", "e": 679.5, "s": 2092.0},
        {"id": "lake", "name": "Lake Ad Excellentiam · 未圓湖", "e": 516.0, "s": 2178.0},
        {"id": "chungchi", "name": "Chung Chi College", "e": 376.0, "s": 2140.0},
        {"id": "mall", "name": "University Mall", "e": 191.0, "s": 1738.0},
        {"id": "library", "name": "University Library", "e": 44.5, "s": 1739.5},
        {"id": "science", "name": "University Science Centre", "e": 353.0, "s": 1743.0},
        {"id": "lsk", "name": "Lee Shau Kee Building", "e": -56.9, "s": 1734.2},
        {"id": "newasia", "name": "New Asia College", "e": 427.0, "s": 1604.5},
        {"id": "united", "name": "United College", "e": 77.5, "s": 1591.5},
        {"id": "shaw", "name": "Shaw College", "e": -190.5, "s": 1445.0},
        {"id": "chapel", "name": "Chung Chi College Chapel", "e": 259.0, "s": 2128.5},
        {"id": "tolo", "name": "Tolo Harbour", "e": 1180.0, "s": 2360.0},
    ]

    packet = {
        "source": {
            "repo": "https://github.com/kochiuyu/harbour-dispatch",
            "files": [
                "dist/landmark-data.js CampusGeometry.cuhk",
                "dist/terrain-data.json cells/buildings/pakShekKok",
                "dist/outdoor-data.js shores water and paths",
                "dist/campuses.js CUHKEast / CUHKGuide anchors",
                "dist/cuhk-lakeside.js lake bridges",
            ],
            "credit": "OpenStreetMap contributors, ODbL; Lands Department building survey via CSDI; Lands Department terrain survey.",
        },
        "frame": {
            "anchor": list(CYT_ANCHOR),
            "scale": SURVEY_SCALE,
            "cytScene": list(CYT_SCENE),
            "note": "LAE/Explorer east-south metres. +X east, +Z south. Same transform as Rev 91 surveyToScene.",
        },
        "hero": {
            "datumElevM": 12.0,
            "flatten": {"east": [575, 790], "south": [2388, 2720]},
        },
        "terrain": {
            "east0": EAST0,
            "south0": SOUTH0,
            "step": step,
            "cols": cols,
            "rows": rows,
            "elev": elev,
            "water": water,
        },
        "lake": lake,
        "buildings": buildings,
        "paths": paths,
        "landmarks": landmarks,
        "lakeside": {
            "arch": [[474, 2133], [474, 2150]],
            "crooked": [[551, 2168], [569, 2162], [573, 2141], [595, 2133]],
            "pavilion": [496.62, 2120.83],
        },
        "towers": [
            {"id": "new-asia", "e": 427.0, "s": 1604.5, "h": 34.7},
            {"id": "united", "e": 77.5, "s": 1591.5, "h": 32.8},
        ],
    }

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(packet, separators=(",", ":"), ensure_ascii=False)
    out.write_text(text)
    print(f"wrote {out} ({len(text)} bytes)")
    print(f"buildings {len(buildings)} paths {len(paths)} terrain {cols}x{rows}")
    print(f"elev range {min(elev)}..{max(elev)} water cells {sum(water)}")


if __name__ == "__main__":
    main()
