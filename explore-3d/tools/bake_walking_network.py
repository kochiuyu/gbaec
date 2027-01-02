"""Build local directions data from a CUHK OSM XML extract.

Requires networkx, pyproj and shapely >= 2. Download the input separately from
https://api.openstreetmap.org/api/0.6/map?bbox=114.2001,22.4106,114.215,22.4281
then run python tools/bake_walking_network.py campus.osm from explore-3d.
"""
from collections import defaultdict, deque
from college_approaches import architecture_doors, extend_graph, fit_central_entrances
from museum_paths import fit_museum
from teaching_paths import fit_teaching_paths
from ying_paths import fit_ying
import json
import math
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
    # Follow the paved edge of New Asia Circle past Xuesi. The old line
    # dropped off the retaining edge immediately east of the hostel.
    fitted['1491774803'] = (527.6, 1521.5)
    # Keep both arms of the Ho Tim fork on the raised carriageway.
    # The raw inside corners cut across the space between the lanes.
    fitted.update({'12770348266': (374.9, 2238.7), '12770348267': (372.1, 2237.6),
                   '12770348268': (368.9, 2237.3), '12770348269': (365.6, 2231.8),
                   '12770348270': (369.6, 2228.6), '12770348271': (373, 2225)})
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
    # Match the walk around Grace Tien to the turning circle rendered in
    # campus-roads.js. Keep the original junctions and direction of travel.
    circle = osm.find("way[@id='191906086']")
    if circle is not None:
        for node in circle.findall('nd')[:-1]:
            key = node.get('ref')
            if key in positions:
                x, z = positions[key]
                angle = math.atan2(z - 1515.25, x - 635.4)
                fitted[key] = (round(639.5 + 6.36 * math.cos(angle), 1),
                               round(1520.5 + 6.36 * math.sin(angle), 1))
    fitted['546629890'] = (623, 1534)
    # Use the bearings and radii in campus-roads.js. Split at the feeder
    # nodes so the Shaw shuttle and both walking loops share junctions.
    # OSM node IDs keep the bearings stable if a way is split or reversed.
    def fit_arc(e, s, radius, start, end, refs):
        # The next arc supplies the final node.
        for i, ref in enumerate(refs):
            angle = math.radians(start + (end - start) * i / len(refs))
            fitted[ref] = (round(e + radius * math.cos(angle), 2),
                           round(s + radius * math.sin(angle), 2))

    fit_arc(-295.7, 1383, 9.1, 148, 377, [
        '1486181227', '1486181365', '1486181298', '1486181213', '1486181413', '1486181316',
        '1486181312', '1486181327', '1486181394', '1486181224', '1486181357', '1486181371',
    ])
    fit_arc(-295.7, 1383, 9.1, 17, 148, [
        '1486181308', '1486181331', '1486181292', '1486181352', '1486181221',
    ])
    fitted['14241436917'] = (-283.5, 1385.9)  # Shaw bridge landing
    fit_arc(915.8, 1368.3, 8.45, 158, 307, [
        '1490080869', '1492208144', '12351508417', '1492208130', '1490080871',
        '1492208146', '1490080873', '1492208158', '1490080872',
    ])
    fit_arc(915.8, 1368.3, 8.45, 307, 518, [
        '9381880827', '1492208066', '8431458522', '1490080870', '1492208115', '1490080868',
        '1492208087', '1490080867', '1492208111', '1492208091', '1490080866', '1492208151',
    ])
    # Preserve the split order used by the approach and crossing IDs.
    # fit_mong_man_wai places these nodes on the two final levels.
    fitted.update({'13674323070': (458.9, 1641.5), '13674323068': (472.2, 1718),
                   '13674323069': (481.2, 1717.9)})
    # Trim the final flights at the outside of the surveyed walls.
    fitted.update({'5745351926': (533, 2003.2), '5274682109': (-290.2, 1443.1)})
    # Keep the outdoor stops in front of the facade and its trim.
    # Both Adam Schall doors, University Station D and the hotel drop-off.
    fitted.update({'6987406354': (111.3, 1500.6), '6987406353': (126.4, 1500.2),
                   '2118748432': (635.4, 2222.6), '1958106247': (701.4, 2576.7)})
    for ref, point in fitted.items():
        if ref in positions:
            positions[ref] = point
    # The single 118 m segment beside the sports field cuts through
    # Annex 1. Fit two corners around its west (field-facing) door.
    # Both bakers consume this same way, including the inserted bends.
    path = osm.find("way[@id='772869178']")
    if path is not None:
        for i, node in enumerate(path.findall('nd')):
            if node.get('ref') == '7215977852' and i and path[i-1].get('ref') == '7215977853':
                positions['annex-north'] = (819.4, 1812)
                positions['annex-south'] = (819.4, 1822)
                path.insert(i, ET.Element('nd', ref='annex-north'))
                path.insert(i + 1, ET.Element('nd', ref='annex-south'))
                break
    # The stair between Hui Yeung Shing and Wong Foo Yuan clips the
    # former's north wall if drawn as a single straight segment.
    stairs = osm.find("way[@id='696387734']")
    if stairs is not None:
        positions['hui-east'] = (330, 2249.6)
        positions['hui-west'] = (318, 2256.8)
        stairs.insert(1, ET.Element('nd', ref='hui-east'))
        stairs.insert(2, ET.Element('nd', ref='hui-west'))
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
    targets = {'place-' + str(p.get('id', p.get('routeKey', p['name']))): p['survey'] for p in places}
    # Append H16 at its own landing after the shared pedestrian indices.
    targets.pop('place-22', None)
    # Preserve original OSM splits and IDs shared by the landing meshes.
    # fit_new_asia replaces the three stops after the network is indexed.
    targets.update({'place-New Asia College Clock Tower': [518, 1557],
                    'place-New Asia Amphitheatre': [382, 1574],
                    'place-Pavilion of Harmony': [564, 1518]})
    targets.update({s['id']: s['survey'] for s in stops if s['kind'] == 'shuttle'})
    # Keep YIA boarding access on the pavement beside the new bus centreline.
    targets['bus-yiap'] = [645.28, 2132.03]
    # Stop outside the private High View Road driveway. Reach the WYS
    # wings from Residence Lane 1 rather than crossing the hillside.
    targets.update({'place-113': [-249.4, 1895.3], 'place-165': [-215, 1472],
                    'place-167': [-164, 1485], 'place-168': [-185, 1480]})
    # Keep the specific public node, including its level at a bridge.
    # Nearest-to-centroid sometimes selected a back wall or another floor.
    # See ENTRANCES.md for sources and limits of the approach survey.
    doors = {
        34: '2389077301', 46: '8571189290', 67: '5745351926',
        104: '5274682109',
        5: '7491673520', 8: '13097351617', 40: '1502845935',
        44: '1484572797', 56: '14239553036', 58: '14206752329',
        81: '4426450236', 95: '6987406354', 98: '14241213745',
        136: '1958106247', 140: '13097351618', 145: '13096567675',
        154: '8571189380', 177: '7215835154',
        # Alternate outdoor thresholds. Keep separate nodes for independent
        # approaches even where both doors serve the same lobby.
        '5-side': '7491673519', '34-east': '2389077297',
        '40-north': '2389077295', '46-north': '8571189291',
        '55-north': '14239553032', '81-west': '2231893464',
        '95-east': '6987406353', '145-west': '13096567668',
        '154-north': '8571189379',
    }
    # First point of each short frontage walk or public entrance spur.
    approaches = {
        88: [524.9, 1521.3], 11: [135, 1724.7], '12-mall': [186.5, 1724.4], '32-east': [-25.6, 1731.6],
        38: [17.5, 1859.4], '38-south': [4.9, 1908.3],
        1: [78.4, 1821.4], '3-south': [78, 1821.4], 4: [50.9, 1778], 70: [694.4, 1970.3],
        18: [481.2, 1763.7], 19: [449.3, 1818.9],
        20: [582.9, 1907.4], 31: [645.5, 1866.3], 80: [505.9, 1886.3],
        129: [1003.9, 1849.8], '129-drive': [1008.1, 1839], 156: [588.4, 1800.8],
        106: [-346.6, 1252.9], 108: [18, 1276.7],
        # Shared college arrivals. End on the existing public approach
        # before any internal continuation to a particular wing.
        'shho-drive': [556, 1840], 'morningside-drive': [573, 1824.5],
        'cw-drive': [220.8, 1087.1],
        'lee-lobby': [0, 1420.5],
        'ih-fork': [8.5, 1319.3],
        # Start on the turnout below Panacea, at the west recess of
        # Chan Chun Ha and opposite the angled wing of Residence 14.
        29: [577.3, 1654.9], 99: [29.6, 1465.0], 122: [285.0, 1230.8],
        # The CUHK directory places the shuttle-side frontage at south 1475.7.
        '99-south': [29.8, 1475.7],
        # Separate the glazed frontage from the covered passage at Mona Shaw.
        'Mona Shaw Hall': [-296.2, 1294.8], 'mona-passage': [-286.3, 1300.8],
        'choi-court': [-30.8, 1608.7],
        # Stay on mapped walks beside the field, receiver and parking area.
        'field-verge': [821.7, 1834.4], 149: [1017.3, 1748.8],
        'res-16-17': [403.5, 1268.0],
        'huts-east': [779.3, 1727.0],
        107: [8.5, 1319.3],
        126: [918.0, 1428.3],
        127: [923.84, 1365.71],
        128: [1039.2, 1465.2],
        147: [196.0, 2020.0],
        'Charles Kuen Kao Building': [367.5, 1697.5],
        # University Avenue split only. extend_graph assigns the museum entrance.
        10: [189.4, 1838.0],
        23: [625.0, 1715.0],
        '37-east': [-155.2, 1668.0],
        42: [355.2, 1779.0],
        61: [618.0, 2203.0],
        97: [82.0, 1327.0],
        111: [48.0, 1236.0],
        160: [565.0, 1675.0],
        174: [112.0, 988.0],
        '50-west': [273.5, 2207.8],
        '17-north': [442.5, 1718.0],
        # Keep the historic Central Avenue split (4017) for indexed walks.
        12: [211, 1696], 14: [272.0, 1697.0], 39: [464.8, 1675.5],
        '39-south': [488.7, 1724.7], '39-north': [479.0, 1629.0],
        48: [328.5, 2283.8], 49: [299, 2249.4], 55: [373, 2207.2],
        85: [485.6, 1617.6], 89: [634, 1517], 133: [819.4, 1817], 178: [396, 1920.4],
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
        if isinstance(place, int):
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
    # Preserve the intermediate OSM split IDs for fit_mong_man_wai.
    start = terminals['place-39']
    positions[start] = (462.4, 1677.5)
    # The two bends become sections of the covered corridor.
    bottom = '13674323068'
    attrs = graph.edges[start, bottom].copy()
    graph.remove_edge(start, bottom)
    positions['west-turn'] = (459.8, 1686.4)
    graph.add_edge(start, 'west-turn', **attrs)
    graph.add_edge('west-turn', bottom, **attrs)
    positions[terminals['place-98']] = (47.1, 1373.6)
    # Follow the drive beneath Morningside's north wing around the
    # high block foundations. Keep the steps to the lobby on the court.
    positions.update({'8571188923': (618, 1794), '8571188924': (596, 1794.5)})
    # Stay on the pavement clear of the Science Park building corners.
    positions.update({'14008720647': (693.3, 875.4),
                      '14008720601': (776.2, 1092.6), '8674200873': (998.1, 1397.7)})
    # Clear the projecting southeast corner of Daisy Li Hall on the
    # way to the entrance steps. Keep the surveyed wall end of the flight.
    positions[terminals['place-90']] = (649.9, 1570.4)
    # Preserve the lobby stop inserted above. Route the two western
    # corners through the open court between the surveyed hostel wings.
    # Keep the vehicle loop on the fitted drive in campus-roads.js.
    positions.update({'6539622944': (-4.1, 1435.3), '6539622945': (0.1, 1430.8)})
    lee_drive = {
        '6951311453': (1.7, 1444.6), '6955498530': (0.9, 1443.5),
        '6951311452': (0.4, 1442.4), '6955498531': (0.1, 1441.1),
        '6951311451': (0.2, 1439.8), '6955498532': (0.4, 1438.5),
        '6951311467': (0.6, 1437.3), '6951311466': (2.2, 1432.5),
        '6955498533': (2.5, 1430.1), '6951311465': (2.9, 1427.7),
        '6955498536': (3.6, 1426), '6951311464': (4.5, 1424.4),
        '6955498535': (6, 1423.2), '6951311463': (7.7, 1422.3),
        '6955498534': (9.4, 1422.1), '6951311462': (11.2, 1422.1),
        '6955498538': (14.1, 1423.6),
    }
    positions.update(lee_drive)
    # Fit the outdoor approaches after attaching entrances to the original
    # ways. This keeps shared junctions and the graph indices stable.
    # Wu Chung Library west pavement and the turn at the New Asia terraces.
    positions[terminals['place-92']] = (16.8, 1583)
    positions.update({
        '6987406310': (17.2, 1567.9), '6987406312': (20.7, 1560.9),
        '6987406311': (16.8, 1603.4), '9421878405': (369, 1578),
        '1848547452': (372.1, 1582.2),
    })
    # University Mall colonnade, Library doors and Art Museum entrance.
    positions.update({
        '13097351622': (135, 1725.3), '13097351627': (169.3, 1725.2),
        '13097351629': (216.7, 1725.1), '13097351623': (251.9, 1725),
        '13097351618': (173.5, 1752.8), '7491673519': (67.2, 1730.7),
        '9838760100': (78.5, 1740.6), '12876260996': (77.2, 1740.3),
        '7491673520': (76.1, 1740.2),
    })
    # Lee Quo Wei Hall forecourt.
    positions.update({
        '13233200425': (543, 1898.5),
    })
    # Ming Hua Tang service lane wraps around the southwest corner.
    positions.update({
        '10026041309': (604, 1974.4), '10026041306': (602.7, 1974.7),
        '2119182404': (597.2, 1976.2), '2119182364': (583.6, 1980),
        '10026041304': (582.8, 1980.2), '10026041303': (582, 1980.3),
        '10026041305': (581.1, 1980.1), '2119182431': (580.2, 1979.6),
    })
    # Clear the staff residence and both Wu Ho Man Yuen door reveals.
    positions.update({
        '13115311788': (713.8, 2013.6), '8571189379': (748.3, 2023.4),
        '8571189380': (731.1, 2072.2),
    })
    # Outside the chapel railings and the ELM Library stair head.
    positions.update({
        '2385966443': (273, 2103.3),
        '2385966474': (286.7, 2116.5), '12771243644': (287, 2125.9),
        '13233153867': (287.5, 2135.7), '14206752329': (431.4, 2081.2),
    })
    # Chen Kou Bun corner, Wong Foo Yuan and the concert hall stair landing.
    positions[terminals['place-50']] = (313.2, 2193)
    positions.update({
        '13233153880': (331, 2225.6), '13233153881': (333.6, 2228.1),
        '8571189260': (411, 2315.9), '9393734539': (405.5, 2312.4),
        '8571189262': (401.7, 2312.3), '1484572797': (400, 2313.5),
    })
    # Medical Centre podium edge by the forecourt.
    positions.update({
        '7215835154': (690, 2448),
    })
    # Science Park west and east podium frontages.
    positions.update({
        '12448771058': (652.4, 822.5), '12448771060': (648.4, 819.5),
        '13121321458': (341.5, 875.7), '13121321459': (336.3, 884),
        '13121321460': (335.5, 890.8), '14008720648': (704, 879.4),
        '14008720646': (710.5, 874.9), '6864369445': (720.5, 875.2),
        '14008720640': (759.6, 918.5), '14008720639': (777.5, 937.6),
        '14008712668': (477, 947.8), '14008712665': (468, 957.4),
        '14008712666': (452.1, 978.8), '11888586103': (875.5, 1312.1),
        '14017630855': (844.8, 1159.5), '14017630856': (862.9, 1163.1),
    })
    # University residence frontage by the bus stop.
    positions[terminals['bus-res10']] = (381.3, 1186.8)
    positions[terminals['place-119']] = (376.1, 1211.7)
    positions.update({
        '5265944649': (391.6, 1182.6), '13992494169': (383.1, 1186.1),
        '2023177241': (372.6, 1200.6),
    })
    # Follow the outside of the Golden Egg reflecting pool.
    positions.update({
        '2531469774': (689.6, 938.6), '14008712684': (702.8, 943.9),
        '12448770923': (711.7, 955.8), '12448770922': (714, 956.6),
    })
    # Keep the split on the original OSM way. Once the junctions are
    # known, fit the forecourt and covered walk to the rendered kerbs.
    fit_interchange(positions, graph)

    graph.add_edge('7056694187', terminals['place-136'], label='')
    # Reuse the real platform nodes, including the correct side of the road.
    for meeting, stop in [('99-shuttle', 'chan'), ('99-minibus', 'paid-chan'),
                          ('76-piazza', 'piazza'), ('142-east', 'east')]:
        terminals['place-' + meeting] = terminals['bus-' + stop]
    return terminals


def fit_interchange(positions, graph):
    # Scene metres, north at negative z. The station model compresses the
    # west end, so the covered walk follows the same curve as the guide.
    def survey(x, z):
        return round(636 + x/.55, 2), round(2529 + (z-50)/.55, 2)

    def rank(x, v):
        return x, v + .24*x

    positions.update({
        '1958278811': (609.2, 2456.1), '7523272042': (610.6, 2451.4),
        '2616048367': (604.6, 2424.5), '11830263547': (605.2, 2421.5),
        '11830294171': (605.4, 2417.3), '4614615020': (604, 2426.3),
        '11830294181': (605.2, 2434.5), '6769203045': (605.15, 2436.5),
        '11830263549': (606.9, 2437.5), '11830294180': (606.9, 2449),
        '11830263548': (609.5, 2426.2), '6893579486': (609.3, 2432.1),
        '7523272046': (609.1, 2433.3), '6769203043': (606.3, 2435.3),
        '12628677788': (610.5, 2443.6), '11412812870': (604.4, 2460.2),
    })
    fitted = {
        # OSM 562054444, beneath the canopy from Exit B to the porch.
        '5418802858': (-17.02, 10.95), '5418802859': (-18.15, 13.65),
        '12600164787': (-18.7, 15.18), '7213871807': (-19.45, 16.95),
        '5418802860': (-19.5, 19.7), '6769203078': (-18.9, 22.6),
        '5418802861': (-17.96, 27), '5418802862': (-17.31, 29.54),
        '7752000781': (-17, 31), '5418802863': (-16, 33),
        '5418802864': (-13.15, 36), '5418802865': (-10.2, 38.8),
        '12600190007': (-7.8, 41), 'place-135': (1.2, 43.6),
        # LandsD 150008527, 586, 713 and the staggered crossings between
        # islands (688, 673, 686, 658, 515). Stop on each island in turn.
        '12600164789': (-17.1, 16.1), '12600164790': (-13.1, 17.5),
        '12600190001': (-10.8, 20.7), '12600164791': (31.4, 30.6),
        '12600190002': (-11.6, 24.5), '6553095459': (-11, 28),
        '12600190003': (-8.5, 31.8), '12600190004': (-6.1, 35.6),
        '12600190005': (-6.2, 36.1), '12600190006': (-7.2, 40.2),
        # Boarding paths 150008590, 572, 463 and 554. Align the long
        # segments with the shelter centrelines and use the end openings.
        '11412760168': rank(-.4, 27.1), '1958278784': rank(1.2, 27.1),
        '14400895701': rank(13.9, 27.1), '1958278769': (23.2, 33.1),
        '1958278777': rank(2.3, 30.45), '14400858600': rank(19.5, 30.45),
        '11412760142': rank(4, 33.85), '1958278774': rank(17, 33.85),
        '11412760141': rank(-4, 37.05), '1958278770': rank(2, 37.05),
        'cyt-drive-turn': rank(11.9, 37.05),
        # The planted splitter and two taxi queues. Retain the OSM fan
        # junctions but follow the outer edge and both shelter rows.
        '7523272044': (4.65, 6.95), '4614615023': (3.15, 13.18),
        '1958278793': rank(-6.4, 16.94), '12628677795': rank(-4.5, 15.6),
        '12628677796': rank(-2, 15.6), '1958278801': rank(3.1, 16.18),
        '14400895702': rank(-8.4, 15.6), '1958278794': rank(-9.84, 15.6),
        '12600164795': rank(7.1, 13.2), '12600164798': rank(4.1, 13.2),
        '12600164794': rank(5, 16.18), '1958278792': rank(20.5, 13.2),
        '1958278788': rank(22.9, 16.18),
        # West turning apron and outer approach below the hotel driveway.
        '12628677794': (-15.84, 25.69), '1958278782': (-16.4, 24.81),
        '7231973809': (-18.65, 21.84), '12628677787': (-19.25, 19.97),
        '13705311324': (-18.35, 22.6), '1958278779': (-17.94, 25),
        '1958278775': (-16.2, 28.2), '11412812869': (-15.5, 29.1),
        '1958278773': (-13.55, 31), '11412760165': (-14.8, 30.2),
        '1958278768': (-9, 38.24), '12628677786': (-10.8, 36.2),
        '378021490': (-12.21, 34.57), '378021485': (18.5, 41.5),
        '11862396539': (18.1, 43), '4356090205': (17.3, 44.8),
        '11412760140': (16.8, 46), '6769203067': (16.8, 47.4),
        '1958278764': (24.5, 46.1), 'cyt-door-turn': (13, 44.5),
    }
    positions.update({ref: survey(*point) for ref, point in fitted.items()})
    for turn, a, b in [
        ('cyt-door-turn', '1958278764', 'place-135'),
        ('cyt-drive-turn', '1958278770', '1958278761'),
    ]:
        attrs = graph.edges[a, b].copy()
        graph.remove_edge(a, b)
        graph.add_edge(a, turn, **attrs)
        graph.add_edge(turn, b, **attrs)

    # Keep a continuous covered route to the doors. The former diagonal
    # from the bus lane cut across the last two bays and their shelters.
    graph.remove_edge('1958278774', 'place-135')
    graph.add_edge('12600190007', 'place-135', label='')
    graph.add_edge('1958278774', '378021485', label='')
    graph.remove_edge('378021485', '12600190006')
    graph.add_edge('378021485', 'cyt-drive-turn', label='')
    graph.remove_edge('12600190007', '6769203067')
    graph.add_edge('6769203067', '11412760140', label='')


def fit_exit_b(result):
    # Route past the stair banks and planters on the upper B pavement.
    # LandsD 150008629 is 4.7 metres out from the lower forecourt.
    nodes = result['nodes']
    for i, u, v in [
        # Centre of the 3.04 m opening between UNI 4 and UNI 5.
        (3362, .17, -32.61),
        (1291, 3.55, -15.3), (1290, 3.05, -10.95), (1289, 4.12, .05),
        (3395, 4.44, .32), (1288, 4.63, 4.31), (1287, 4.57, 7.37),
        (2497, 4.36, 8.03), (1982, 4.68, 9.26),
    ]:
        nodes[i] = [round(603.1324 + .97133*u - .23773*v, 2),
                    round(2416.5522 + .23773*u + .97133*v, 2)]


def fit_hyatt(result):
    # Preserve the graph indices shared with the architectural landings.
    # Way 804319426 is a lower service tunnel. The two portals cannot
    # connect directly to the upper walk. Join the latter on the ramp.
    edges = result['edges']
    portals = {(2793, 2796), (2788, 2809)}
    edges[:] = [e for e in edges if tuple(sorted(e[:2])) not in portals]
    def point(x, z):
        return [round(636 + x/.55, 2), round(2529 + (z-50)/.55, 2)]

    # Keep the public walk just inside the kerb on the surveyed ramp.
    nodes = result['nodes']
    for i, (x, z) in {
        2796: (54.42, 68.95), 2797: (55.94, 73.31), 2798: (56.09, 77.3),
        2799: (55.43, 81.12), 2800: (53.76, 84.49), 2801: (51.9, 85.94),
        2802: (49.2, 85.86), 2781: (45.65, 83.58), 2803: (42.3, 80.35),
        2804: (39.38, 77.12), 2805: (36.15, 72.81), 2806: (33, 69.53),
        2807: (30, 66.85), 2808: (28, 65.9), 2809: (27.92, 63.95),
    }.items():
        nodes[i] = point(x, z)

    # 150008836, 150042027 and 150008863 branch from the station path
    # at street level. The covered meeting point is under the upper drive.
    def route(start, *via):
        for item in via:
            if isinstance(item, int):
                target = item
            else:
                target = len(nodes)
                nodes.append(point(*item))
            edges.append([start, target, 0])
            start = target
        return start

    fork = route(874, (25.24, 51.09), (25.51, 52.91), (26.81, 60.01))
    turn = route(
        fork, (25.71, 62.03), 2788, (23.42, 64.37), (20.73, 65.13))
    # 150008864 is the separate climb. Neither end of the service tunnel
    # is a vertical connection to it.
    route(fork, (32.4, 60.21), (40.7, 60.99), (43.71, 61.36), (46.7, 62.4),
          (49.28, 63.93), (52.04, 66.68), 2796)

    # University Station Exit B is a walking origin separate from the
    # shuttle stop on the other side of the railway. LandsD 150008690
    # and 150008900 follow the CYT frontage. Bend around the G/F lift.
    result['access']['place-station-b'] = 2494
    corner = route(4324, (3.22, 47.15), (7.63, 51.43), (10.64, 56.94),
                   (12.11, 59.69), (12.52, 62.6))
    # Fit the west end of 150008836 to the shared apron beside CYT.
    west = route(corner, (14.71, 62.71))
    route(west, (18.76, 65.09), turn)
    route(west, (13.26, 58.52), (13.61, 53.41), (16.97, 50.92),
          (21.99, 51.51), 4335)
    # Stop under the canopy, clear of both piers and the garage.
    landing = route(turn, (20.55, 67.53))
    route(corner, (13.84, 66.75), (15.3, 67.64), landing)
    result['access']['place-136-station'] = route(landing, (20.55, 68.08))


def fit_new_asia(result):
    # The college's overview pins are on the slope. Use the Xuesi-side
    # canopy, clock apron and west entrance to the stage as destinations.
    nodes, edges, access = result['nodes'], result['edges'], result['access']
    nodes[1436] = [553.6, 1516]
    nodes[access['place-Pavilion of Harmony']] = [554.3, 1513.3]

    def approach(start, *points):
        for xy in points:
            edges.append([start, len(nodes), 0])
            start = len(nodes)
            nodes.append(list(xy))
        return start

    access['place-New Asia College Clock Tower'] = approach(775, (529.8, 1538.8))
    access['place-New Asia Amphitheatre'] = approach(712, (384, 1557.6), (389.4, 1559.7), (392.5, 1562.7))

    fit_harmony_paths(result)
    fit_new_asia_court(result)
    fit_staff_centre(result)


def fit_new_asia_court(graph):
    # LandsD 3D Pedestrian Network. Keep the original road, stop and door
    # indices shared with other layers. Upper and lower walks meet by steps.
    nodes, edges = graph['nodes'], graph['edges']
    assert len(nodes) == 4391
    steps = graph['names'].index('Steps')

    def connect(a, b, *points, flights=(), replace=False):
        if replace:
            old, = [edge for edge in edges if set(edge[:2]) == {a, b}]
            edges.remove(old)
        run = [a, *range(len(nodes), len(nodes) + len(points)), b]
        nodes.extend([list(p) for p in points])
        edges.extend([x, y, steps if i in flights else 0]
                     for i, (x, y) in enumerate(zip(run, run[1:])))

    # Bus stop to the top of the two broad flights (150001227). The
    # south return beside Cheng Ming is a separate stair (150001060).
    nodes[1625] = [329.6, 1520.4]
    nodes[4060] = [389.35, 1520.45]
    nodes[1600] = [389.2, 1531.8]
    connect(1221, 1625, (311.4, 1538.1), (311.4, 1528), (311.9, 1520.4),
            (313.6, 1520.4), (317, 1520.4), (318.45, 1520.4), (321.95, 1520.4),
            flights=(4, 6))
    connect(711, 1625, (321.1, 1554.2), (329.5, 1554.2), (329.5, 1553.3),
            (329.55, 1543.5), (329.6, 1531.8), flights=(3,), replace=True)
    connect(4402, 1600)
    nodes[4059] = [350.42, 1558.1]
    connect(4059, 4281, (350.42, 1554.1), (350.42, 1553.18), flights=(2,), replace=True)
    connect(4399, 4403)

    # Library doors face the paved east side of the quadrangle. No
    # hillside stair on the forecourt. Both short ramps have a return.
    edges.remove([1600, 4283, 0])
    connect(4060, 4283, (393.72, 1522))
    connect(4405, 4284, (393.72, 1517.5), (399.81, 1517.5), (399.81, 1522))
    connect(4060, 4282, (389.4, 1515), (389.4, 1512.05), (389.4, 1506.35),
            flights=(1,), replace=True)
    connect(4060, 4411, (392.16, 1516.8), (392.16, 1506.35))

    # Ascend either aisle from the stage, joining the upper circular
    # walk. Keep the cross-aisle landing in each route.
    connect(4363, 1601, (389.07, 1553.88), (389.09, 1553.1),
            (389.12, 1548.47), (389.1, 1546.7), flights=(2, 4))
    connect(4364, 3261, (395.56, 1564.31), (400.81, 1564.12), (401.55, 1564.14),
            (406.55, 1564.22), (408.3, 1564.2), flights=(3, 5))
    connect(4403, 4414, (366.5, 1554))
    # Follow the parking aisle around the curved planting beds.
    nodes[824:827] = [[369.9, 1570.3], [372.4, 1575.3], [375.6, 1579.1]]
    nodes[4125] = [378, 1582]
    nodes[3265:3268] = [[409.3, 1587.1], [414.3, 1592.3], [421.5, 1601.2]]
    connect(3266, 3267, (419.3, 1598.2), flights=(0,), replace=True)


def fit_staff_centre(graph):
    """LandsD 7-NE-17C. The two paths at the west bridge cross on different levels."""
    nodes, edges, access = graph['nodes'], graph['edges'], graph['access']
    steps = graph['names'].index('Steps')
    assert len(nodes) == 4425

    def path(start, *points, flights=()):
        for i, p in enumerate(points):
            if isinstance(p, int):
                end = p
            else:
                end = len(nodes)
                nodes.append(list(p))
            edges.append([start, end, steps if i in flights else 0])
            start = end
        return start

    # Across the bank from the amphitheatre, over the lower path. The
    # landing on the far side is also the top of the garden ramp.
    nodes[1607:1609] = [[468.5,1553.38], [470,1553.38]]
    edges.remove([1607,1608,0])
    edges.append([1607,1608,steps])
    junction = path(1608, (478.5,1553.38), (480,1553.38), (485.05,1553.38), flights=(1,))
    middle = path(junction, (487.25,1553.38), (488.5,1553.38), (492.35,1553.4), flights=(1,))
    porch = path(middle, (493.45,1555.1), (493.45,1558.66), (493.45,1562.5), flights=(1,))
    south = access['place-85']
    access['place-85-south'] = south
    access['place-85'] = path(porch, (493.45,1563.39))
    # Ramp around the west side of the upper entrance flight.
    path(junction, (485.05,1562.5), porch)

    # New Asia Circle to the four steps beside the parking bays. The
    # paved forecourt runs east from the top of that stair to the clock.
    lane = path(770, (495,1524.8), (487.5,1522.6))
    foot = path(lane, (489.55,1524.95), (489.55,1529.36))
    lower = path(foot, (489.55,1530.6), (489.55,1532), flights=(0,))
    court = path(lower, (489.62,1539.54))
    path(court, (489.68,1545.4), (489.62,1547.8), middle, flights=(1,))
    path(court, (526.92,1539.61), (528.48,1539.61),
         access['place-New Asia College Clock Tower'], flights=(1,))
    path(lower, (486.6,1532), (486.6,1540), (486.6,1551.5), junction)

    # Separate lower entrance, reached through the marked gap in the
    # parking row and the underpass, never through the upper landing.
    access['place-85-west'] = path(lane, (475.85,1522.8), (475.85,1530),
        (475.85,1537), (475.85,1546), (476,1551.5), (476,1555.5),
        (476,1562.55), (474.18,1564.4), (474.18,1566.45))
    # South hillside approach (150001074, 150001376).
    nodes[south] = [476.71,1609.55]
    nodes[1619] = [476.73,1618.33]
    edges.remove([1618,1619,steps])
    path(1618, (478.65,1624.96), (479.84,1621.63), (477.52,1619.48), 1619, flights=(1,2,3))

    fit_north_pavement(graph, path)


def fit_north_pavement(graph, path):
    nodes, edges, access = graph["nodes"], graph["edges"], graph["access"]
    # Keep existing road and stop indices. The surveyed western stair
    # (150001093) links the New Asia Circle pavement to the upper court.
    assert len(nodes) == 4462
    nodes[762:768] = [[325.6,1491.15],[353.4,1483.93],[389,1479.8],
                      [418.1,1481.35],[424.7,1485.9],[442.9,1499]]
    nodes[4061] = [429.535,1489.96]
    road = graph['names'].index('New Asia Circle')
    for a, b, bends in [
        (710,762,[(317,1494.6)]), (762,763,[(336,1487.7),(345,1485.55)]),
        (763,764,[(365,1482),(380,1480.1)]), (764,765,[(408,1479.8)]),
    ]:
        edges.remove([a,b,road])
        for point in bends:
            edges.append([a,len(nodes),road])
            a = len(nodes)
            nodes.append(list(point))
        edges.append([a,b,road])

    corner = path(4393,(311.4,1514.4),(311.1,1504.7),(311.65,1501.75),(317,1499),
                  (324.95,1495.71))
    path(corner,(325.84,1497.55),(325.84,1499.65),(325.84,1501),(325.84,1503.75),
         (325.84,1504.7),(325.84,1507.5),(325.84,1510.3),(325.84,1511.15),
         (325.84,1520.4),1625,flights=(1,3,5,7))
    # New Asia Circle 150001149, 150001072, and lower door spurs
    # 150001140 and 150001027. Do not route through the building.
    west = path(corner,(336,1491.9),(344.86,1489.74))
    access['place-83-west'] = path(west,(344.82,1495.35))
    east = path(west,(358.15,1487.84),(358.62,1490.98))
    access['place-83-east'] = path(east,(358.62,1491.72))
    path(east,(386.36,1490.98),(386.36,1484.44),(389.35,1484.44),(406.25,1484.45),
         (411.67,1484.5),(414.8,1485.03),(417.86,1486.3),(427.01,1493.09),4061)
    # The approach from crossing 150001432 is a level span on the
    # building model B395553139201063A0. Its threshold is above the bank.
    lodge = access['place-87']
    edges.remove([4061,lodge,0])
    nodes[lodge] = [436.61,1480.91]
    path(4061,(432.366,1486.621),lodge)


def fit_harmony_paths(result):
    # Preserve the indices shared with roads and building approaches.
    # LandsD pedestrian network 150001231 and 150001324 and both upper bridges
    # visible on 3D building B396903132001063A0.
    nodes, edges, access = result['nodes'], result['edges'], result['access']
    assert len(nodes) == 4365
    nodes[776] = [536.73, 1554.24]
    nodes[1438:1440] = [[544.11, 1555.65], [557.71, 1556]]
    nodes.extend([[557.82, 1534.23], [563.35, 1534.23], [557.85, 1528.6],
                  [543, 1528.65], [557.8, 1525.1]])
    access['place-86-north'] = 4366
    for run in ([4365, 4367, 4368, 774], [4367, 4369, 1437]):
        edges.extend([a, b, 0] for a, b in zip(run, run[1:]))

    # Pass south of the banyan and follow every turn on the staircase
    # to the west facade of Grace Tien. See landmarks/na-steps.js.
    start = 4369
    steps = result['names'].index('Steps')
    for e, s in [(567.2, 1524.35), (571.4, 1523.75), (572.4, 1521.8),
                 (573.42, 1521.25), (578.31, 1518.63), (583.7, 1517.31),
                 (583.86, 1518.62), (583.3, 1519.65), (587.35, 1521.2),
                 (588.38, 1518.78), (589.4, 1518.85), (594.36, 1522.07),
                 (597.25, 1525.08), (597.49, 1525.81), (598.46, 1526.6),
                 (613.4, 1526.9)]:
        edges.append([start, len(nodes), steps if 583 <= e < 600 else 0])
        start = len(nodes)
        nodes.append([e, s])
    access['place-89-west'] = start

    # The Chih Hsing ramp goes straight east next to the stair. The
    # northern approach branches off at the foot, outside both rails.
    assert len(nodes) == 4386
    nodes.extend([[557.72,1552.28], [543.98,1551.92], [545.20,1554.04],
                  [560.40,1554.04], [561.58,1555.28]])
    edges.remove([1439, 4285, 0])
    edges.extend([[1438,4387,0], [4387,4386,0], [4386,4365,0], [4365,4366,steps],
                  [1438,4388,0], [4388,4389,0], [4389,4390,0],
                  [1439,4390,steps], [4390,4285,0]])


def fit_library(graph):
    """Retain the surveyed Library Boulevard and Central Avenue junctions."""
    nodes, edges = graph['nodes'], graph['edges']
    assert len(nodes) == 4497
    avenue = graph['names'].index('Central Avenue')
    boulevard = graph['names'].index('Library Boulevard')
    steps = graph['names'].index('Steps')
    path = graph['names'].index('')
    nodes[146:154] = [[-39, 1791.7], [-34, 1783], [-30, 1773.6], [-29, 1767.3],
                      [-28, 1759.5], [-28, 1709.5], [-28.3, 1704.1], [-29.8, 1700.6]]
    nodes[156:159] = [[-17, 1709.5], [-17, 1762.5], [-17, 1776.5]]
    nodes[531:535] = [[48, 1762.5], [51, 1768.3], [50.9, 1776.5], [36.2, 1776.5]]
    nodes[726] = [-30.73, 1683.66]
    nodes[1203] = [33.4, 1787.7]
    nodes[1617] = [61.5, 1768.3]
    nodes[2687] = [-25, 1763]
    nodes[4012] = [-17, 1740.4]
    nodes[4160] = [-28, 1731.6]
    # The stairs end on the upper footway. Follow the crossing to the
    # boulevard rather than cutting straight across the retaining wall.
    nodes.extend([[-42.82, 1691.48], [-38, 1691.71], [-32, 1692.15],
                  [-15.1, 1691.9], [5.4, 1691.9], [5.55, 1697.3], [5.7, 1702.5],
                  [-10.9, 1702.45], [-11.5, 1709.5], [-28, 1754.7], [-17, 1754.7]])
    edges[edges.index([728, 729, steps])][1] = 4497
    i = edges.index([155, 4113, avenue])
    edges[i:i+1] = [[155, 4502, avenue], [4113, 4502, avenue]]
    edges.extend([a, a+1, avenue] for a in range(4497, 4505))
    edges.append([156, 4505, boulevard])
    # Link the two arms of Library Boulevard at the median.
    for a, b, split in [(150, 4160, 4506), (157, 4012, 4507)]:
        edges.remove([a, b, boulevard])
        edges.extend([[a, split, boulevard], [b, split, boulevard]])
    edges.append([4506, 4507, path])


def fit_avenue_and_clinic(result):
    nodes, edges, access = result['nodes'], result['edges'], result['access']
    assert len(nodes) == 4527
    # Shaw Hall moved to the west side of the original split.
    edges.remove([4017, 4246, 0])
    edges.append([138, 4246, 0])
    # Lady Shaw roof, main entrance and Exit D on the west arm of the bridge.
    nodes[1613] = [245.7, 1778.4]
    nodes.extend([[253.2, 1773.4], [278.8, 1830.3], [253.2, 1775.6]])
    access.update({'place-33': 4527, 'place-33-roof': 1613, 'place-33-exit-d': 4528})
    edges.extend([[4527, 4529, 0], [4527, 523, 0], [4528, 757, 0]])
    # H16 is immediately south of the Clinic Road roundabout.
    nodes.append([594.2, 1744.6])
    access['place-22'] = 4530
    edges.append([3349, 4530, 0])
    # Branch north from the level deck and turn at the landing.
    nodes[1056:1060] = [[288.6, 1815.1], [287.8, 1783.6], [287.7, 1773.8], [288.4, 1771.8]]
    nodes.append([287.3, 1821.6])
    i = edges.index([757, 1056, 0])
    steps = result['names'].index('Steps')
    edges[i:i+1] = [[757, 4531, steps], [4531, 1056, steps]]
    edges[edges.index([1057, 1058, 0])][2] = steps


def fit_mong_man_wai(graph):
    # Preserve graph IDs for the two doorways and shared lift landing.
    # 333976465 is the short approach from New Asia Circle. 1492178657
    # follows the building footway (LandsD 150006963 and 150007639).
    # Keep the split nodes from the intermediate graph as indoor bends.
    nodes, edges = graph['nodes'], graph['edges']
    nodes[1845] = [465.92, 1639.09]
    nodes[4033] = [477, 1650]
    nodes[4326] = [485, 1700]
    nodes[3880] = [487, 1709.5]
    nodes[3881] = [485.3, 1710.5]
    edges[edges.index([1845, 4033, 0])] = [1845, 4253, 0]
    edges[edges.index([4033, 4253, 0])] = [4254, 4033, 0]
    connect_mong_doors(graph)


def connect_mong_doors(graph):
    # Route via each door, keeping the north and south pavement connections
    # available independently. Both indoor arms lead to the same lift.
    nodes, edges = graph['nodes'], graph['edges']
    assert len(nodes) == 4532
    nodes.extend([[486.2, 1715.6], [473.0, 1634], [486.6, 1718]])
    edges[edges.index([3826, 3881, 0])] = [3826, 4532, 0]
    edges.extend([[4532, 3881, 0], [1618, 4533, 0], [4533, 4254, 0],
                  [121, 4534, 0], [4534, 4532, 0]])
    lift = len(graph['names'])
    graph['names'].append('Mong Man Wai Building lift')
    edges[edges.index([3880, 3881, 0])][2] = lift
    edges[edges.index([3880, 4326, 0])][2] = lift


def fit_chung_chi_court(graph):
    # The two flights off Pond Crescent rise to the Pommerenke deck.
    # Follow the corners of bridges 150007597, 596, 570, 150006997
    # and 957, with a separate ground route past the garage ramp.
    p = graph['nodes']
    p[1514:1519] = [[476.2,2025], [479.5,2020.1], [488.9,2029.9],
                    [505.8,2031.8], [534.6,2034.5]]
    p[1519] = [536.2,2023.4]
    # Stair fork beyond the lower bend, 150006876 and 150007112.
    p[2457:2462] = [[556.1,1995], [549,2003.2], [546,2009.2],
                    [540.2,2020.7], [536.6,2010]]
    p[2945] = [481.7,2030.55]
    p[1973:1976] = [[487.2,2036.1], [488.2,2039.4], [492.6,2056.1]]
    p[3709] = [475.3,2035.6]
    # CCL entrance porch on the south side of the stacks.
    p[3998:4000] = [[426.6,2091.8], [423.35,2085.15]]


def fit_lake(result):
    # Lands Department links 150006794, 150007515, 150007059 and the
    # lakeside walk 150006900, retaining the existing junction indices.
    nodes = result['nodes']
    nodes[798:800] = [[474.6, 2128.6], [474.6, 2132.6]]
    nodes[3187] = [474.6, 2148.8]
    nodes[1985] = [474.6, 2150.8]
    nodes[804:807] = [[476.6, 2128.2], [470.3, 2129.5], [458.6, 2132.1]]
    nodes[807] = [444.7, 2122.9]
    nodes[808:813] = [[551.7, 2170.1], [570.3, 2163.4], [574.3, 2141], [597.7, 2132.4], [602.5, 2130.6]]
    nodes[2026:2033] = [[493.6, 2150.3], [507.2, 2150], [522, 2152.5], [535.6, 2158.8],
                        [547.4, 2171.6], [553.2, 2180.7], [555.3, 2193.3]]
    nodes[801] = [492, 2093.8]
    nodes[2937] = [494.6, 2106.3]
    # Pond Crescent landings (150007518, 150007000), the west inlet
    # return (150007523/287/392) and the foot of 150006868. Keep the
    # campus routing IDs shared by the approaches, bridges and steps.
    nodes[1467:1471] = [[469.2, 2080.3], [471.6, 2087.2], [474.4, 2085.8], [476.3, 2090.9]]
    nodes[1977:1982] = [[515, 2074.1], [515, 2077.5], [513.4, 2077.5], [513.4, 2080.0], [514.6, 2080.3]]
    nodes[820] = [514.6, 2086.6]
    nodes[1986:1990] = [[454.8, 2152.9], [436.3, 2153.8], [433, 2152.4], [422.2, 2149.1]]
    nodes[1990:1995] = [[420.7, 2119], [417.1, 2124.1], [414, 2132.3], [411.9, 2139.6], [410.6, 2144.3]]
    nodes[1995:2001] = [[416.7, 2145.7], [416.1, 2147.7], [399.6, 2137.4],
                        [404.5, 2140.3], [403.5, 2142.2], [428.1, 2120.7]]
    nodes[2001:2006] = [[432.6, 2150], [431.1, 2148.1], [428.5, 2146.8], [425.6, 2146.8], [423.5, 2147.9]]
    # Below the steps, 150007561 is a gently graded path to the island.
    for edge in result['edges']:
        if edge[:2] == [807, 2000]:
            edge[2] = 0


def fit_circle_steps(graph):
    # Retain the bends in 150001074, including the short first turn.
    nodes, edges = graph['nodes'], graph['edges']
    steps = graph['names'].index('Steps')
    for lo, hi, bend in [(4459, 4460, [[479.71, 1623.72], [479.87, 1622.72]]),
                         (4460, 4461, [[479.11, 1620.74], [478.12, 1620.08]])]:
        i = len(nodes)
        nodes.extend(bend)
        edges.remove([lo, hi, steps])
        edges.extend([[lo, i, steps], [i, i+1, steps], [i+1, hi, steps]])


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
    # Append new turns after the doors to preserve the node indices
    # shared with indoor passages and fitted landings.
    turns = ('west-turn', 'hui-east', 'hui-west', 'cyt-door-turn', 'cyt-drive-turn')
    ids = {n: i for i, n in enumerate(n for n in graph if n not in turns)}
    names = sorted({label for _, _, label in graph.edges(data='label')})
    result = {
        'source': '© OpenStreetMap contributors · ODbL · https://www.openstreetmap.org/copyright',
        'names': names,
        'nodes': [positions[n] for n in ids],
        'edges': [[ids[a], ids[b], names.index(label)] for a, b, label in graph.edges(data='label')
                  if a in ids and b in ids],
        'access': {key: ids[n] for key, n in terminals.items()},
    }
    extend_graph(result)
    for turn in turns:
        if turn not in graph:
            continue
        ids[turn] = len(result['nodes'])
        result['nodes'].append(positions[turn])
        for n, data in graph[turn].items():
            if n in ids:
                result['edges'].append([ids[n], ids[turn], names.index(data['label'])])
    # Preserve the existing fit of the Biotechnology drive between the
    # two rows of bays when rebuilding this shared graph from the extract.
    result['nodes'][4087] = [918.0, 1432.4]
    result['nodes'][625:628] = [[929.2, 1429.3], [933.0, 1428.4], [936.3, 1428.4]]
    architecture_doors(result)
    fit_exit_b(result)
    fit_hyatt(result)
    fit_new_asia(result)
    fit_library(result)
    fit_museum(result)
    fit_avenue_and_clinic(result)
    fit_mong_man_wai(result)
    fit_circle_steps(result)
    fit_lake(result)
    fit_chung_chi_court(result)
    fit_teaching_paths(result)
    fit_ying(result)
    fit_central_entrances(result)
    (DATA / 'cuhk-walks.json').write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':'))+'\n')
    print(len(result['nodes']), 'nodes,', len(result['edges']), 'edges,', len(terminals), 'approaches')


if __name__ == '__main__':
    bake(sys.argv[1])
