#!/usr/bin/env python3
"""Bake OSM vehicle roads into the explore-3d survey frame.

Survey metres match Rev 91 / campus.js:
    HK1980 / EPSG:2326 origin at lon/lat 114.2045, 22.4352
    east  = grid_easting  - ORIGIN_easting
    south = ORIGIN_northing - grid_northing
    scene_x = (east - 636) * 0.55
    scene_z = 50 + (south - 2529) * 0.55

Vehicle roads come from OpenStreetMap. Footways, steps, cycleways and the
pedestrian University Mall are omitted. Tolo Highway stays with
campus-highways.js. Tai Po Road stays with campus-highways.js.
"""
from __future__ import annotations

import argparse
import json
import math
import urllib.request
from pathlib import Path

from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "cuhk-osm-roads.json"

ORIGIN_LON, ORIGIN_LAT = 114.2045, 22.4352
EAST0, EAST1 = -430.0, 1100.0
SOUTH0, SOUTH1 = 720.0, 2780.0

VEHICLE = {
    "primary",
    "secondary",
    "tertiary",
    "unclassified",
    "residential",
    "living_street",
    "service",
    "primary_link",
    "secondary_link",
    "tertiary_link",
    "road",
}
SKIP_HIGHWAY = {
    "motorway",
    "motorway_link",
    "trunk",
    "trunk_link",
    "footway",
    "path",
    "steps",
    "pedestrian",
    "cycleway",
    "corridor",
    "construction",
    "track",
    "bridleway",
    "elevator",
    "platform",
    "proposed",
    "raceway",
    "escape",
    "bus_guideway",
}
HALF = {
    "primary": 3.2,
    "secondary": 3.1,
    "secondary_link": 2.4,
    "tertiary": 2.7,
    "tertiary_link": 2.3,
    "unclassified": 2.45,
    "residential": 2.2,
    "living_street": 2.05,
    "service": 1.85,
    "road": 2.1,
}

OVERPASS = "https://overpass-api.de/api/interpreter"
QUERY = """
[out:json][timeout:90];
(
  way["highway"](22.408,114.188,22.438,114.228);
);
out geom tags;
"""


def transformer():
    return Transformer.from_crs("EPSG:4326", "EPSG:2326", always_xy=True)


def origin_grid(tf):
    return tf.transform(ORIGIN_LON, ORIGIN_LAT)


def to_survey(tf, origin, lon, lat):
    easting, northing = tf.transform(lon, lat)
    return easting - origin[0], origin[1] - northing


def path_length(line):
    total = 0.0
    for a, b in zip(line, line[1:]):
        total += math.hypot(b[0] - a[0], b[1] - a[1])
    return total


def in_window(east, south, pad=8.0):
    return EAST0 - pad <= east <= EAST1 + pad and SOUTH0 - pad <= south <= SOUTH1 + pad


def clip_line(line):
    pieces = []
    cur = []
    for pt in line:
        if in_window(pt[0], pt[1], 0):
            cur.append(pt)
        else:
            if len(cur) >= 2:
                pieces.append(cur)
            cur = []
    if len(cur) >= 2:
        pieces.append(cur)
    return pieces


def simplify(line, tol=0.7):
    if len(line) < 3:
        return line
    closed = math.hypot(line[0][0] - line[-1][0], line[0][1] - line[-1][1]) < 1.2
    work = line[:-1] if closed else line
    if closed and len(work) < 4:
        return line

    def rec(pts):
        if len(pts) < 3:
            return pts
        ax, ay = pts[0]
        bx, by = pts[-1]
        dx, dy = bx - ax, by - ay
        span = math.hypot(dx, dy) or 1.0
        worst_i = 0
        worst = -1.0
        for i in range(1, len(pts) - 1):
            px, py = pts[i]
            dist = abs(dy * px - dx * py + bx * ay - by * ax) / span
            if dist > worst:
                worst = dist
                worst_i = i
        if worst <= tol:
            return [pts[0], pts[-1]]
        left = rec(pts[: worst_i + 1])
        right = rec(pts[worst_i:])
        return left[:-1] + right

    if not closed:
        return rec(work)
    # Split the ring at the vertex farthest from the start so each half has a real chord.
    far_i = max(range(len(work)), key=lambda i: math.hypot(work[i][0] - work[0][0], work[i][1] - work[0][1]))
    if far_i == 0:
        return line
    left = rec(work[: far_i + 1])
    right = rec(work[far_i:] + [work[0]])
    simplified = left[:-1] + right
    if simplified[0] != simplified[-1]:
        simplified.append(list(simplified[0]))
    if len(simplified) < 4:
        return line
    return simplified


def round_line(line):
    out = []
    for east, south in line:
        pt = [round(east, 1), round(south, 1)]
        if not out or pt != out[-1]:
            out.append(pt)
    return out


def name_of(tags):
    return tags.get("name:en") or tags.get("name") or ""


def skip_way(tags):
    highway = tags.get("highway")
    if highway in SKIP_HIGHWAY or highway not in VEHICLE:
        return True
    if tags.get("area") == "yes":
        return True
    name = name_of(tags)
    if "Tai Po Road" in name:
        return True
    if tags.get("service") == "parking_aisle":
        return True
    # Closed parking throats stay out; keep the gated Pond Crescent spur
    # that joins Station Road to the University Station forecourt.
    if tags.get("access") == "no" and tags.get("service") == "parking_aisle":
        return True
    return False


def fetch_osm(cache: Path | None):
    if cache and cache.exists():
        return json.loads(cache.read_text())
    req = urllib.request.Request(
        OVERPASS,
        data=QUERY.encode(),
        headers={"User-Agent": "gbaec-explore-3d-osm-roads/1.0"},
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        raw = resp.read()
    if cache:
        cache.write_bytes(raw)
    return json.loads(raw)


def key_pt(pt, grid=0.6):
    return (round(pt[0] / grid), round(pt[1] / grid))


def stitch(roads):
    """Join degree-2 continuations that share a name and highway class."""
    unused = {i: road for i, road in enumerate(roads)}

    def rebuild_index():
        index = {}
        for i, road in unused.items():
            for end in (0, -1):
                index.setdefault(key_pt(road["points"][end]), []).append((i, end))
        return index

    chains = []
    while unused:
        i, road = next(iter(unused.items()))
        del unused[i]
        pts = [list(p) for p in road["points"]]
        meta = road

        def extend(forward):
            nonlocal pts
            while True:
                index = rebuild_index()
                # Count the chain tip plus remaining unused endpoints.
                tip = pts[-1] if forward else pts[0]
                hits = index.get(key_pt(tip), [])
                if len(hits) != 1:
                    break
                j, end = hits[0]
                other = unused[j]
                if other["name"] != meta["name"] or other["highway"] != meta["highway"]:
                    break
                del unused[j]
                add = [list(p) for p in other["points"]]
                if end == -1:
                    add.reverse()
                if forward:
                    if math.hypot(add[0][0] - pts[-1][0], add[0][1] - pts[-1][1]) < 1.2:
                        pts.extend(add[1:])
                    else:
                        pts.extend(add)
                else:
                    add.reverse()
                    if math.hypot(add[-1][0] - pts[0][0], add[-1][1] - pts[0][1]) < 1.2:
                        pts = add[:-1] + pts
                    else:
                        pts = add + pts

        extend(True)
        extend(False)
        chains.append(
            {
                "id": meta["id"],
                "name": meta["name"],
                "highway": meta["highway"],
                "half": meta["half"],
                "points": round_line(simplify(pts)),
            }
        )
    return [c for c in chains if len(c["points"]) >= 2 and path_length(c["points"]) >= 6]


def bake(osm):
    tf = transformer()
    origin = origin_grid(tf)
    roads = []
    omitted = []
    for way in osm.get("elements") or []:
        if way.get("type") != "way":
            continue
        tags = way.get("tags") or {}
        geom = way.get("geometry") or []
        if len(geom) < 2:
            continue
        line = [to_survey(tf, origin, p["lon"], p["lat"]) for p in geom]
        if not any(in_window(p[0], p[1], 0) for p in line):
            continue
        if skip_way(tags):
            highway = tags.get("highway")
            if highway in VEHICLE or highway in {"motorway", "motorway_link"}:
                omitted.append(
                    {
                        "id": way["id"],
                        "highway": highway,
                        "name": name_of(tags),
                        "reason": (
                            "tolo-or-tai-po"
                            if highway in {"motorway", "motorway_link"} or "Tai Po Road" in name_of(tags)
                            else tags.get("service") or tags.get("access") or highway
                        ),
                    }
                )
            continue
        for piece in clip_line(line):
            if path_length(piece) < 6:
                continue
            highway = tags["highway"]
            roads.append(
                {
                    "id": way["id"],
                    "name": name_of(tags),
                    "highway": highway,
                    "half": HALF.get(highway, 2.1),
                    "points": round_line(piece),
                }
            )
    stitched = stitch(roads)
    names = sorted({r["name"] for r in stitched if r["name"]})
    return {
        "source": {
            "osm": "OpenStreetMap contributors, ODbL",
            "overpass": OVERPASS,
            "note": "Vehicle highways only. Footways, steps, cycleways and University Mall are excluded.",
        },
        "frame": {
            "originLonLat": [ORIGIN_LON, ORIGIN_LAT],
            "crs": "EPSG:2326 HK1980 Grid, then east/south metres from origin",
            "anchor": [636.0, 2529.0],
            "scale": 0.55,
            "window": {"east": [EAST0, EAST1], "south": [SOUTH0, SOUTH1]},
        },
        "count": len(stitched),
        "names": names,
        "roads": stitched,
        "omittedVehicleWays": omitted,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, default=Path("/tmp/osm/cuhk-highways.json"))
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    osm = fetch_osm(args.cache)
    packet = bake(osm)
    args.out.write_text(json.dumps(packet, separators=(",", ":")))
    print(f"wrote {args.out} roads {packet['count']} names {len(packet['names'])}")
    for name in packet["names"]:
        print(" ", name)


if __name__ == "__main__":
    main()
