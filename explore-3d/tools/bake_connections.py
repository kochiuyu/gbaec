"""Prepare pedestrian geometry from the same OSM extract as the walk planner.

Run python tools/bake_connections.py campus.osm. The source and dependencies
are documented in bake_walking_network.py. Link indices refer to the baked
nodes, so split edges at building and bus-stop approaches remain connected.
"""
from collections import defaultdict
import json
import math
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

from bake_walking_network import DATA, network, attach
from college_approaches import approaches
from ying_paths import HILL, CROSSING
from museum_paths import RUNS as MUSEUM_RUNS
from teaching_paths import RUNS as TEACHING_RUNS


# The fitted library and museum turns move away from their original
# OSM coordinates. Keep the same connected node runs as the planner.
LIBRARY_RUNS = {
    136991777: [*range(713, 729), 4497],
    192060068: [539, 1203, 534],
    218318692: [1471, 151, 156],
    230240340: [532, 1617],
    955764572: [3226, 3225, 3227, 3228, 1617],
}
RUNS = {
    923320395: [1413,2904,2905,2906,2907,2908,1663,2909,2910,2911,2912,2913,
                2914,2915,2916,2917,1976,2918,1305,2919,4046,2920,2921,2922,2923,
                2924],
    1426728928: [1356, *range(3736, 3754), 1281],
    1426728933: HILL, 1426728934: [1356,3755],
    **LIBRARY_RUNS, **MUSEUM_RUNS, **TEACHING_RUNS,
    1492178657: [4254, 4033, 4326, 3880, 3881, 4532, 3826],
    333976465: [1845, 1846],
    # Keep both the bridge to the fitted roof door and the stair turning
    # north from the lower walkway at Lady Shaw Building.
    230238510: [1612, 1613],
    188010211: [757, 4531, 1056, 1057, 1058, 1059, 525],
}


def bake(path, output):
    osm = ET.parse(path)
    positions, graph = network(osm)
    directory = json.loads((DATA / 'cuhk-walks.json').read_text())
    nodes = directory['nodes']
    retained = {tuple(p): i for i, p in enumerate(nodes)}
    pairs = {tuple(sorted([a, b])) for a, b, _ in directory['edges']}
    for a, b in graph.edges:
        graph.edges[a, b]['original'] = a, b
    attach(positions, graph)
    cuts = defaultdict(set)
    for a, b, original in graph.edges(data='original'):
        # Fitted junctions on existing pavement have no source OSM segment.
        if original is not None:
            cuts[frozenset(original)].update([a, b])

    links = []
    for way in osm.findall('way'):
        # Re-surveyed nodes are no longer coincident with the OSM points.
        # The hostel paths use their own walkable meshes in na-steps.js.
        if way.get('id') in ('213511172', '230286876', '230286884', '1568032424', '1021573536'):
            continue
        # Only the crossing spans the lower approach. Its deck and
        # steps are built in na-centre.js. Mark the span for directions.
        if way.get('id') == '230182605':
            links.append(dict(id=230182605, kind='footway', bridge='yes', nodes=[1608, 4425]))
            continue
        if way.get('id') == '213510395':
            links.append(dict(id=213510395, kind='footway', nodes=[4124, 1436, 1437, 773]))
            continue
        tags = {t.get('k'): t.get('v') for t in way.findall('tag')}
        kind = tags.get('highway')
        if kind not in {'footway', 'path', 'steps', 'pedestrian'}:
            continue
        if tags.get('foot', tags.get('access')) not in {None, 'yes', 'permissive', 'designated'}:
            continue
        if tags.get('indoor') == 'yes' or tags.get('area') == 'yes':
            continue
        refs = [node.get('ref') for node in way.findall('nd')]
        # Si Yuan Stairs lead to a dead end in the public route graph.
        # Draw the flight but do not create an unverified through route.
        if way.get('id') == '746662490' and all(i in positions for i in refs):
            links.append({'id': 746662490, 'kind': 'steps', 'points': [positions[i] for i in refs]})
            continue
        if int(way.get('id')) in RUNS:
            tags_to_keep = {k: tags[k] for k in ('bridge', 'layer', 'footway', 'step_count', 'incline') if k in tags}
            links.append(dict(id=int(way.get('id')), kind=kind, nodes=RUNS[int(way.get('id'))], **tags_to_keep))
            continue
        # Keep surface identity at grade-separated crossings. A shared XZ
        # alone cannot establish a link. Match endpoints to an actual edge.
        runs = []
        for a, b in zip(refs, refs[1:]):
            ids = cuts.get(frozenset((a, b)))
            if not ids:
                continue
            ordered = sorted(ids, key=lambda n: math.dist(positions[a], positions[n]))
            for x, y in zip(ordered, ordered[1:]):
                i, j = retained.get(positions[x]), retained.get(positions[y])
                if i is None or j is None or tuple(sorted((i, j))) not in pairs:
                    continue
                if not runs or runs[-1][-1] != i:
                    runs.append([i])
                runs[-1].append(j)
        for run in runs:
            link = {'id': int(way.get('id')), 'kind': kind, 'nodes': run}
            for key in ('bridge', 'layer', 'tunnel', 'covered', 'footway', 'step_count', 'incline', 'width'):
                if key in tags:
                    link[key] = tags[key]
            links.append(link)
    links.extend(approaches(directory))
    links.append(dict(id='ying-ramp',kind='footway',nodes=[2924,2925,4573]))
    links.append(dict(id=923320395,kind='footway',footway='sidewalk',
                      nodes=[2926,2927,2928,2609,2929,2930,2931,2932,2933,2934,2935,2936,2903]))
    links.append(dict(id='ying-crossing',kind='steps',nodes=CROSSING))
    result = {'source': directory['source'], 'links': links}
    output.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':'))+'\n')
    print(len(links), 'pedestrian runs')


if __name__ == '__main__':
    bake(Path(sys.argv[1]), DATA / 'cuhk-pedestrian.json')
