"""Build local directions data from a CUHK OSM XML extract.

Requires networkx, pyproj and shapely >= 2. Download the input separately from
https://api.openstreetmap.org/api/0.6/map?bbox=114.2001,22.4106,114.215,22.4281
then run python tools/bake_walking_network.py campus.osm from explore-3d.
"""
from collections import defaultdict, deque
from college_approaches import extend_graph
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

import networkx as nx
from pyproj import Transformer
from shapely import LineString, Point, STRtree

DATA = Path(__file__).resolve().parents[1] / 'data'
WAYS = {'footway', 'path', 'steps', 'pedestrian', 'residential', 'unclassified',
        'living_street', 'service', 'track'}
grid = Transformer.from_crs(4326, 2326, always_xy=True)
east, north = grid.transform(114.2045, 22.4352)


def network(osm):
    positions = {}
    for node in osm.findall('node'):
        x, y = grid.transform(float(node.get('lon')), float(node.get('lat')))
        if -445 < x-east < 1115 and 796 < north-y < 2700:
            positions[node.get('id')] = (round(x-east, 1), round(north-y, 1))
    # New Asia Stairs. The centreline grazed two corners of the surveyed
    # Mei Yun Tang shell. Fit the upper flight and the landing to the open
    # strip north and west of that wall, retaining the original junctions.
    fitted = {'6912850120': (389.4, 1622.6), '6912850142': (382.0, 1634.4),
              '2023442300': (372.4, 1646.7)}
    # Clip the two engineering spans to the actual surveyed facades.
    # Endpoints inside the buildings would leave vertical jumps outdoors.
    fitted.update({'2389077297': (311.7, 1889.8), '1502845935': (334, 1889.8),
                   '2389077301': (291.3, 1881.2), '2389077295': (360.8, 1876.6)})
    # Stop the Kunkle span at the facade instead of inside the hall.
    fitted['10215123654'] = (418.6, 1967.1)
    # Follow the open north side of the Chung Chi pavilion, preserving
    # the stair connection at the west and the road landing at the east.
    fitted.update({'13096567613': (492, 2026.6), '13096567614': (507, 2027.4),
                   '8571189095': (533.9, 2036.6)})
    for ref, point in fitted.items():
        if ref in positions:
            positions[ref] = point
    graph = nx.Graph()
    for way in osm.findall('way'):
        tags = {t.get('k'): t.get('v') for t in way.findall('tag')}
        kind = tags.get('highway')
        if kind not in WAYS or tags.get('area') == 'yes' or tags.get('indoor') == 'yes':
            continue
        if tags.get('foot', tags.get('access')) not in {None, 'yes', 'permissive', 'designated'}:
            continue
        label = 'Steps' if kind == 'steps' else tags.get('name:en', tags.get('name', ''))
        refs = [n.get('ref') for n in way.findall('nd')]
        # Join only at shared node IDs, never at apparent crossings of bridges.
        for a, b in zip(refs, refs[1:]):
            if a in positions and b in positions and a != b:
                graph.add_edge(a, b, label=label)
    return positions, graph.subgraph(max(nx.connected_components(graph), key=len)).copy()


def attach(positions, graph):
    places = json.loads((DATA / 'cuhk-buildings.json').read_text())['places']
    stops = json.loads((DATA / 'cuhk-routes.json').read_text())['stops']
    targets = {'place-' + str(p.get('id', p['name'])): p['survey'] for p in places}
    targets.update({s['id']: s['survey'] for s in stops if s['kind'] == 'shuttle'})
    # Stop outside the private High View Road driveway. Reach the WYS
    # wings from Residence Lane 1 rather than crossing the hillside.
    targets.update({'place-113': [-249.4, 1895.3], 'place-165': [-215, 1472],
                    'place-167': [-164, 1485], 'place-168': [-185, 1480]})
    # Keep the specific public node, including its level at a bridge.
    # Nearest-to-centroid sometimes selected a back wall or another floor.
    # See ENTRANCES.md for sources and limits of the approach survey.
    doors = {
        5: '7491673520', 8: '13097351617', 40: '1502845935',
        44: '1484572797', 56: '14239553036', 58: '14206752329',
        81: '4426450236', 95: '6987406354', 98: '14241213745',
        136: '1958106247', 140: '13097351618', 145: '13096567675',
        154: '8571189380', 177: '7215835154',
    }
    # First point of each short frontage walk or public entrance spur.
    approaches = {
        13: [211, 1696], 52: [234.6, 2134], 77: [500.9, 2384],
        82: [349, 1558], 83: [381, 1528.9], 84: [389.6, 1528.9],
        92: [19.7, 1583], 135: [638.2, 2498.2], 139: [-74.7, 1749.5],
        141: [194, 1738.5], 153: [649.7, 2124.6],
    }
    targets.update({'place-' + str(k): xy for k, xy in approaches.items()})
    edges = list(graph.edges)
    lines = [LineString([positions[a], positions[b]]) for a, b in edges]
    tree = STRtree(lines)
    splits = defaultdict(list)
    terminals = {}
    for place, ref in doors.items():
        if ref not in graph:
            raise ValueError(f'Review entrance {ref} for building {place}')
        key = 'place-' + str(place)
        targets.pop(key)
        terminals[key] = ref
    for key, xy in targets.items():
        point = Point(xy)
        i = tree.nearest(point)
        line = lines[i]
        d = line.project(point)
        a, b = edges[i]
        if min(d, line.length - d) < .2:
            terminals[key] = a if d < line.length/2 else b
        else:
            splits[i].append((d, key))
    # Split once in order even when several stops share one frontage.
    for i, cuts in splits.items():
        a, b = edges[i]
        attributes = graph.edges[a, b].copy()
        graph.remove_edge(a, b)
        for d, key in sorted(cuts):
            xy = tuple(round(v, 1) for v in lines[i].interpolate(d).coords[0])
            if xy != positions[a]:
                positions[key] = xy
                graph.add_edge(a, key, **attributes)
                a = key
            terminals[key] = a
        graph.add_edge(a, b, **attributes)
    return terminals


def bake(path):
    positions, graph = network(ET.parse(path))
    terminals = attach(positions, graph)
    keep = set(terminals.values())
    queue = deque(n for n in graph if graph.degree(n) == 1 and n not in keep)
    while queue:
        n = queue.popleft()
        for other in graph[n]:
            if graph.degree(other) == 2 and other not in keep:
                queue.append(other)
        graph.remove_node(n)
    assert nx.is_connected(graph)
    ids = {n: i for i, n in enumerate(graph)}
    names = sorted({label for _, _, label in graph.edges(data='label')})
    result = {
        'source': '© OpenStreetMap contributors · ODbL · https://www.openstreetmap.org/copyright',
        'names': names,
        'nodes': [positions[n] for n in graph],
        'edges': [[ids[a], ids[b], names.index(label)] for a, b, label in graph.edges(data='label')],
        'access': {key: ids[n] for key, n in terminals.items()},
    }
    extend_graph(result)
    (DATA / 'cuhk-walks.json').write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':'))+'\n')
    print(len(result['nodes']), 'nodes,', len(result['edges']), 'edges,', len(terminals), 'approaches')


if __name__ == '__main__':
    bake(sys.argv[1])
