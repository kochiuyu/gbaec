"""Outdoor approaches fitted to the CUHK building and street models.

Each record starts at an existing graph access point. The intermediate
vertices and last exterior landing are in east/south survey metres. Heights
are *scene* levels of the represented terraces, not surveyed elevations.
'steps' describes a modelled change of level, not an accessibility claim.
"""

from teaching_paths import DOORS
from ying_paths import COURT

# Place, kind, landing level (None follows grade), survey points to append.
APPROACHES = [
    # Outdoor landings at the building edge, including provisional arrivals.
    (21, 'steps', None, [(517.32, 1902.6)]),
    (29, 'steps', None, [(587.6, 1654.9), (588.38, 1651.10)]),
    (63, 'steps', None, [(328.9, 2041.02)]),
    (64, 'steps', None, [(358.77, 2007.91)]),
    ('99-south', 'path', None, [(34.4, 1475.7)]),
    (107, 'steps', None, [(-1.98, 1319.4)]),
    (116, 'steps', None, [(-133.66, 1535.03)]),
    (118, 'path', None, [(375.29, 1158.93)]),
    (122, 'path', None, [(281.90, 1232.04)]),
    (126, 'path', 0.38, [(916.35, 1418.79)]),
    (127, 'path', 0.38, [(931.88, 1365.9)]),
    (128, 'path', 0.38, [(1032.97, 1452.84)]),
    (131, 'steps', None, [(800.46, 2175.01)]),
    (147, 'steps', None, [(195.55, 2030.4)]),
    (151, 'steps', None, [(240.56, 1525.26)]),
    ('Charles Kuen Kao Building', 'steps', None, [(367.5, 1704.4)]),
    ('Ma Lin Building', 'path', None, [(366.3, 1774.6)]),
    ('Choi Kai Yau Residence', 'steps', None, [(-43.4, 1608.7)]),
    ('Mona Shaw Hall', 'steps', None, [(-291.0, 1286.36)]),
    ('mona-passage', 'steps', None, [(-281.41, 1292.84)]),
    ('huts-east', 'path', None, [(779.3, 1725.6)]),
    ('Morningside College Dining Hall', 'steps', None, [(635.99, 1790.3)]),
    # Court, canopy and roadside arrivals. A fitted landing only identifies
    # the outdoor frontage. See ENTRANCES.md for door confidence.
    (6, 'path', None, [(-9.05, 1740.4)]),
    # Keep the node numbering by using the former south stair slot for the
    # University Avenue crossing (Lands Dept PedestrianRouteID 150007730).
    (10, 'crossing', None, [(194.2, 1838.3)]),
    (23, 'steps', None, [(639.41, 1711.92)]),
    (26, 'steps', None, [(514.81, 1712.01)]),
    (27, 'steps', None, [(537.77, 1699.98)]),
    ('37-east', 'steps', 57.42, [(-168.0, 1695.5)]),
    (42, 'steps', None, [(357.9, 1786.7)]),
    (47, 'steps', None, [(267.5, 2223.26)]),
    (61, 'path', None, [(614.66, 2201.3)]),
    (62, 'path', None, [(289.02, 2036.82)]),
    (97, 'steps', None, [(86.83, 1317.41)]),
    (111, 'steps', None, [(47.83, 1218.71)]),
    (120, 'steps', None, [(255.88, 1196.29)]),
    (121, 'path', None, [(301.45, 1196.83)]),
    (123, 'steps', None, [(242.25, 1304.55)]),
    (130, 'path', None, [(805.05, 2137.9)]),
    (138, 'path', None, [(762.14, 1725.58)]),
    (160, 'steps', 47.61, [(574.29, 1677.73)]),
    (174, 'path', None, [(129.11, 990.86)]),
    (178, 'path', None, [(394.22, 1921.82)]),
    # Stop on the southwest landing just outside Wen Lin Tang's projecting bay.
    (78, 'steps', 39.44, [(325.22, 2425.46)]),
    (142, 'path', None, [(858.6, 1775.01)]),
    ('50-west', 'steps', 13.49, [(278.51, 2206.22)]),
    ('17-north', 'steps', 52.29, [(442.58, 1729.41)]),
    # Outdoor frontages. Where the door is uncertain, guidance keeps
    # the arrival approximate. Do not route through the building.
    (1, 'steps', 44.94, [(76.04, 1838.95)]),
    (3, 'path', None, [(90.7, 1785.4)]),
    ('3-south', 'steps', 48.43, [(76.52, 1799.0)]),
    (4, 'path', None, [(50.9, 1779.25)]),
    (18, 'path', None, [(472.6, 1764)]),
    (19, 'steps', 35.28, [(451, 1830.2), (460, 1835.2)]),
    (20, 'steps', 23.44, [(584.9, 1899.6)]),
    (35, 'path', None, [(-60.2, 1844.4)]),
    (41, 'path', None, [(282.3, 1978.8)]),
    (45, 'steps', None, [(434.6, 2336)]),
    (53, 'steps', None, [(199.4, 1979.1)]),
    (57, 'steps', None, [(317.6, 2126.4)]),
    (60, 'path', None, [(633.5, 2174.4)]),
    (70, 'path', None, [(695.22, 1966.48)]),
    (80, 'steps', 33.03, [(503.13, 1856.05)]),
    (87, 'path', None, [(436.61, 1480.91)]),
    (106, 'steps', None, [(-348.5, 1260.7)]),
    (108, 'steps', None, [(6, 1271.9)]),
    (109, 'steps', None, [(780.8, 1640.3)]),
    (112, 'steps', None, [(18, 1202.2)]),
    (129, 'path', .39, [(1014, 1849.8), (1018.5, 1849.7), (1018.5, 1846.7)]),
    (152, 'path', .25, [(-43.6, 863.2)]),
    (155, 'steps', 7.42, [(732.83, 2101.59)]),
    (156, 'steps', None, [(588.4, 1794.4)]),
    (173, 'path', None, [(199.5, 996.3)]),
    # Mall, science and west campus. Stop at Shaw Hall's western foyer
    # entrance on Central Avenue. Mong Man Wai already has a porch.
    (7, 'path', None, [(141.4, 1787.6)]),
    (12, 'steps', 53.1, [(211, 1704.8)]),
    (14, 'path', None, [(251.2, 1687.55)]),
    (15, 'path', None, [(324.7, 1774.6)]),
    (16, 'path', None, [(433.4, 1780)]),
    (17, 'path', None, [(429, 1754.6)]),
    (32, 'path', 54.45, [(-68.9, 1731.8)]),
    (36, 'path', None, [(-131.9, 1730.4)]),
    (37, 'path', 55.187, [(-180.8, 1690.65)]),
    (39, 'footway', 67.2925, [(468.62, 1637.74), (473.42, 1637.49)]),
    # Meet the existing steps on the east side of Lee Shau Kee and
    # the two canopies at John Fulton. Stay outside the portico columns.
    ('32-east', 'steps', 51.3975, [(-42.75, 1710.31)]),
    (38, 'path', None, [(17.5, 1863.8)]),
    ('38-south', 'path', None, [(8.5, 1899.7)]),
    # Short frontage paths from the pedestrian network. The photographs
    # establish these approaches better than the exact lobby thresholds.
    (24, 'path', None, [(631.9, 1689.8)]),
    (25, 'path', None, [(629.2, 1677.6)]),
    (30, 'path', None, [(667.4, 1861.1)]),
    (31, 'steps', 20.05, [(645.5, 1857.4)]),
    (51, 'path', None, [(276.6, 2160.8)]),
    (54, 'steps', None, [(427.9, 2245.7)]),
    (79, 'path', None, [(672, 2002.6)]),
    (88, 'path', None, [(525, 1518.1)]),
    (96, 'path', None, [(167.6, 1523.5)]),
    (102, 'path', None, [(-273.1, 1314)]),
    (110, 'path', None, [(48.4, 1260.5)]),
    (180, 'path', None, [(388.9, 1643.6)]),
    # Chung Chi academic buildings
    (48, 'path', None, [(332.62, 2281.27)]),
    (49, 'path', None, [(302.48, 2247.3)]),
    (55, 'steps', 6.55, [(365.55, 2211.67)]),
    # New Asia
    (85, 'steps', 70.94, [(485.6, 1609.5)]),
    (89, 'path', None, [(630, 1514.9)]),
    # Central campus and University Station
    (13, 'path', None, [(211, 1689.55)]),
    (141, 'path', None, [(194, 1753.5)]),
    (153, 'path', None, [(650.8, 2108.1)]),
    # Chung Chi
    (52, 'path', 16.61, [(245.68, 2137.98)]),
    (69, 'path', None, [(642.5, 2067)]),
    (71, 'path', None, [(733, 1975.4)]),
    # New Asia
    (82, 'steps', None, [(350.42, 1548.4)]),
    (83, 'steps', None, [(389.4, 1505.55)]),
    (84, 'path', None, [(398.2, 1522), (400.5, 1522)]),
    (86, 'path', None, [(565.35, 1555.28)]),
    (90, 'steps', None, [(644.5, 1570.4)]),
    # United
    (91, 'steps', 70.87, [(9.7, 1636.1)]),
    (93, 'steps', 71.47, [(7.8, 1552.6)]),
    (94, 'steps', 71.57, [(119.3, 1567.8)]),
    (99, 'path', None, [(39.4, 1465.0)]),
    # Shaw. From the end of the roundabout bridge, Ya Qun Lodge and
    # Huen Wing Ming have separate approaches on opposite sides.
    (100, 'path', 38.20, [(-358.78, 1417.36)]),
    # The low block faces the courtyard along the east wing return.
    # Stop outside the glazing rather than climbing through that wing.
    (101, 'steps', 36.46, [(-340.8, 1404.25), (-341.17, 1402.55)]),
    (103, 'steps', 33.35, [(-271.3, 1377), (-270, 1374.5)]),
    (105, 'steps', 30.53, [(-352, 1334), (-344, 1332.9)]),
    (161, 'path', None, [(-263.25, 1382.4)]),
    # Morningside and S.H. Ho
    (157, 'path', 27.42, [(595.2, 1804.5)]),
    (158, 'steps', 27.46, [(569.7, 1837.7)]),
    (159, 'steps', 26.32, [(542.7, 1873.9)]),
    # C.W. Chu. The last two flights meet the front edge of the plaza.
    (162, 'steps', 11.47, [(219.24, 1095.56)]),
    (163, 'steps', 12.04, [(195.1, 1093.6)]),
    (172, 'steps', 12.25, [(199.5, 1099.8), (198.4, 1105.1)]),
    ('Feng Yu Building', 'steps', 12.25, [(204, 1100.5), (204.5, 1106.4)]),
    # Wu Yee Sun. Approach all three from Residence Lane 1.
    (165, 'steps', 47.86, [(-214.1, 1469.45), (-219.04, 1468.25), (-218.68, 1466.65)]),
    (167, 'steps', 47.86, [(-166.5, 1480.4), (-173.33, 1478.2), (-172.8, 1476.2)]),
    (168, 'path', 47.86, [(-183.4, 1477.2), (-182.3, 1472.8)]),
    # Lee Woo Sing. The west landing continues at bridge level.
    (169, 'gallery', 55.85, [(-37.5, 1440.9)]),
    (170, 'gallery', 54.86, [(-1.5, 1403.7)]),
]


# Distance along each edge of the final 1.18 scene-unit wide strip,
# in survey metres, from the route stop to the building outline. Skew
# the sill to meet oblique walls without sending playback indoors.
# At projecting fins and glazing, stop outside the projection and
# extend both sides of the sill by the same setback to keep it flush.
SILLS = {
    29: (.61, .61), 122: (.64, .64),
    21: (0.61, 0.6), 63: (0.6, 0.6), 64: (0.6, 0.6),
    '99-south': (0.6, 0.6), 107: (1.94, 0.12), 116: (1.06, 0.14),
    118: (0.6, 0.6), 126: (0.51, 0.69), 127: (0.7, 0.5),
    128: (1.03, 0.18), 131: (0.61, 0.6), 147: (0.51, 0.7),
    151: (0.6, 0.6), 'Charles Kuen Kao Building': (0.6, 0.6), 'Ma Lin Building': (0.6, 0.6),
    'Choi Kai Yau Residence': (0.6, 0.6), 'Mona Shaw Hall': (0.6, 0.6), 'mona-passage': (1.1, 1.1), 'huts-east': (0.6, 0.6),
    'Morningside College Dining Hall': (0.6, 0.53),
    6: (0.6, 0.61), 23: (0.17, 1.02),
    26: (0.9, 0.3), 27: (0.97, 0.23), '37-east': (1.0, 1.0),
    42: (0.62, 0.62), 47: (0.64, 0.55), 61: (0.72, 0.48),
    62: (0.58, 0.62), 97: (0.82, 0.37), 111: (0.82, 0.38),
    120: (0.94, 0.27), 121: (0.52, 0.68), 123: (0.56, 0.65),
    130: (0.54, 0.67), 138: (0.85, 0.34), 160: (0.95, 0.26),
    174: (1.24, 0.55), 178: (0.6, 0.6), 78: (1.97, 1.33),
    142: (0.58, 0.62), '50-west': (0.77, 1.34), '17-north': (0.45, 0.75),
    1: (.91, 1.20), 3: (0.60, 0.60), '3-south': (1.07, 0.93), 4: (1.27, 1.16),
    18: (0.64, 0.56), 19: (.58, .58), 20: (.15, 1.10),
    35: (0.60, 0.60), 41: (0.60, 0.60),
    45: (0.41, 0.68), 53: (0.58, 0.58), 57: (0.62, 0.62),
    60: (0.57, 0.57), 70: (1.53, 1.49), 80: (1.01, 1.1),
    87: (0.64, 0.64), 106: (1.08, 0.24),
    108: (1.15, 0.23), 109: (0.59, 0.59), 112: (0.58, 0.58),
    129: (.70, .70), 152: (0.64, 0.64),
    156: (.15, 1.35), 173: (0.65, 0.65),
    7: (.65, .64), 12: (.69, .65), 14: (.69, .61), 15: (.60, .60),
    16: (.60, .60), 17: (.60, .60), 32: (.9, .9), 36: (.60, .60),
    '32-east': (.77, .77), 38: (1.2, 1.2), '38-south': (.31, 1.21),
    24: (1.47, .08), 25: (.12, 1.31), 30: (1.1, 1.1), 31: (0.83, 0.97),
    51: (.14, 1.30), 54: (.57, .58), 79: (1.10, .25),
    88: (.64, .61), 96: (.63, .61), 102: (.57, .58),
    110: (.66, .62), 180: (.58, .59),
    37: (.8, .8), 48: (1.76, 1.77), 49: (.63, .58),
    55: (.64, .65), 85: (.50, .50), 89: (1, .33),
    13: (.55, .55), 141: (.5, .5), 153: (.66, 1.37),
    52: (.60, .60), 69: (.55, .69), 71: (.57, .59),
    82: (1.4, 1.4), 83: (1.25, 1.25), 84: (.50, .50), 86: (.65, .65), 90: (.50, .50),
    91: (1.1, 1.1), 93: (.60, .60), 94: (.49, .48), 99: (.6, .6),
    100: (1.05, 1.08), 101: (1.39, 1.39), 103: (.67, .54), 105: (.68, .83),
    161: (.22, 1.55), 157: (.22, .89), 158: (.66, .28), 159: (.54, .58),
    162: (1.19, 1.23), 163: (.95, .49), 172: (1.55, 1.74), 'Feng Yu Building': (1.30, .87),
    165: (1.02, 1.01), 167: (.54, .63), 168: (.69, .65),
    169: (.81, 1.33), 170: (.61, .39),
}


def extend_graph(graph):
    # Follow the existing InnoPort drive and covered CYT apron. Only the
    # final link from the drive up to the InnoPort sill needs paving.
    paved = [
        (77, 'path', None, [(503.6, 2399.3), (504.5, 2405.2), (507.3, 2422),
                            (508.45, 2432), (510, 2441.8), (513.95, 2441.03)]),
        (135, 'path', None, [(639.05, 2520.82), (639.36, 2523.95)]),
    ]
    for place, kind, _, points in APPROACHES + paved:
        key = 'place-' + str(place)
        node = graph['access'][key]
        # Keep the original road splits in the through network. Branch
        # at the signed Leung entrance and the Lee lift-lobby crossing.
        if place == '37-east':
            node = 733
        elif place == '32-east':
            node = 151
        elif place == 37:
            graph['nodes'][node] = [-186.7, 1690.65]
        if place == 52:
            # Keep the original west road split (4043) and all later indices.
            # The covered south entrance branches off at the bend instead.
            node = 1080
        if kind == 'crossing':
            # Split the east arm of the street, keeping both halves on grade.
            street = next(edge for edge in graph['edges'] if edge[1] == node
                          and graph['names'][edge[2]] == 'University Avenue'
                          and graph['nodes'][edge[0]][0] > points[0][0])
            street[1] = len(graph['nodes'])
            graph['nodes'].append(points[0])
            graph['edges'].append([street[1], node, street[2]])
            continue
        label = graph['names'].index('Steps' if kind == 'steps' else '')
        for point in points:
            other = len(graph['nodes'])
            graph['nodes'].append(point)
            graph['edges'].append([node, other, label])
            node = other
        graph['access'][key] = node

    # Lo Kwee Seong Pavilion shares the outdoor Art Museum East Wing approach.
    graph['access']['place-10'] = graph['access']['place-141']
    # The PE Unit places the fitness room inside the University Sports Centre.
    graph['access']['place-University Fitness Room'] = graph['access']['place-30']


def architecture_doors(graph):
    # Split Station Road across from each door. Append the new junctions
    # after all the fixed walk indices, including the last fitted turns.
    nodes, edges, access = graph['nodes'], graph['edges'], graph['access']
    low = nodes.index((706.8, 2110.1))
    high = nodes.index((736.4, 2079.2))
    street = next(edge for edge in edges if edge[:2] == [low, high])
    steps, lobby, door = range(len(nodes), len(nodes)+3)
    nodes.extend([(723.76, 2092.4), (732.06, 2083.73), (737.26, 2088.99)])
    street[1] = steps
    edges.extend([[steps, lobby, street[2]], [lobby, high, street[2]],
                  [lobby, door, graph['names'].index('')]])
    approach = next(edge for edge in edges if edge[1] == access['place-155'])
    approach[0] = steps
    access['place-155-uphill'] = door


# The raised walk behind the front guard is reached at its north end.
# Append these bends last, preserving the shared lobby and door indices.
LEUNG_TURNS = [[-159.6, 1691.45], [-165.86, 1691.45], [-165.86, 1695.5]]


def fit_central_entrances(graph):
    nodes, edges = graph['nodes'], graph['edges']
    # Centre both the through route and the stair approach between
    # the two middle grips at the Lee Shau Kee lift.
    nodes[1471] = [-44.2, 1710.42]
    end = graph['access']['place-37-east']
    door, = [edge for edge in edges if edge[:2] == [733, end]]
    previous = 733
    for i, point in enumerate(LEUNG_TURNS):
        index = len(nodes)
        nodes.append(point)
        edges.append([previous, index, door[2] if i == 2 else graph['names'].index('')])
        previous = index
    door[0] = previous


def approaches(graph):
    # Replace the provisional links after all shared indices are assigned.
    for suffix, (kind, run, details) in DOORS.items():
        yield dict(id='place-' + suffix, kind=kind, nodes=run, approach=True, **details)
    for place, kind, level, points in APPROACHES:
        if kind == 'crossing':
            continue  # Road surface, no building sill.
        # Custom Architecture and New Asia stairs already extend to the sills.
        if place in (82, 83, 84, 85, 86, 87, 155) or str(place) in DOORS:
            continue
        key = 'place-' + str(place)
        end = graph['access'][key]
        start = end - len(points) + 1
        assert graph['nodes'][start:end + 1] == [list(p) for p in points]
        origin, = [a for a, b, _ in graph['edges'] if b == start]
        if place == '37-east':
            turns = [graph['nodes'].index(p) for p in LEUNG_TURNS]
            assert origin == turns[-1]
            yield dict(id=key, kind=kind, nodes=[733, *turns, end],
                       approach=True, landing=level, sill=SILLS[place])
            continue
        if place == 39:
            # The 7/F landing continues into an open corridor.
            yield dict(id=key, kind=kind, nodes=[origin, *range(start, end + 1)],
                       approach=True, landing=level)
            continue
        link = dict(id=key, kind=kind, nodes=[origin, *range(start, end + 1)],
                    approach=True, landing=level, sill=SILLS[place])
        if kind == 'gallery':
            link['bridge'] = 'yes'
        yield link

    end = graph['access']['place-77']
    assert graph['nodes'][end - 1:end + 1] == [[510, 2441.8], [513.95, 2441.03]]
    yield dict(id='place-77', kind='path', nodes=[end - 1, end], approach=True, sill=[.51, .68])

    # At-grade walks on access lanes. Use graph segments so the ends
    # of the paving follow the same turns as route playback. The road
    # renderer owns the portions that are already on asphalt.
    for area, runs in {
        'north': [[2713,2714]],
        'residence': [[487,4076], [500,4080,499,498,2086,3911,3910]],
        'new-asia': [[710,4462,762], [772,773,774], [297,298], [464,465]],
        'clinic': [[455,456,457], [3199,3200], [1407,1408,4104]],
        'central': [[158,534], [532,533], [524,525], [732,733,734], [2079,2080]],
        'sports': [[186,244,245,4122,246]],
        'engineering': [list(range(575, 587))],
        'chung-chi': [[83,84,85,86,87,88,89], [98,99], [4056,1204,1205,1206]],
        'west': [[1560,1561,1562,1563,1564], [2471,2472]],
        'park': [[603,604], [638,651], [674,675,676,677], [682,683,684],
                 [696,697,698,699,700], [701,702], [1717,1718,3182], [1718,3183],
                 [1830,3534,3533,1834], [3516,3517,3518,3519]],
        'biotech': [list(range(3318, 3325))],
    }.items():
        for run in runs:
            yield dict(id=f'{area}-walk-{run[0]}-{run[-1]}', kind='path', nodes=run, verge=True)

    # The north car park has a short pedestrian return to the sidewalk.
    court = [graph['nodes'].index(p) for p in [[-235.1, 947.4], [-279.6, 922.2], [-272.6, 909.9]]]
    yield dict(id='north-car-park', kind='path', nodes=court)

    # These service lanes have pedestrian ends beyond the rendered
    # carriageway. Continue the graph all the way to the next pavement.
    for name, kind, level, survey in [
        ('morningside-court', 'steps', 27.84, [[588.4, 1800.8], [595.2, 1799.9]]),
        ('ying-lin-court', 'path', None, [graph['nodes'][i] for i in COURT]),
    ]:
        nodes = [graph['nodes'].index(p) for p in survey]
        for u, v in zip(nodes, nodes[1:]):
            assert any({a, b} == {u, v} for a, b, _ in graph['edges'])
        yield dict(id=name, kind=kind, nodes=nodes, approach=True, landing=level)
