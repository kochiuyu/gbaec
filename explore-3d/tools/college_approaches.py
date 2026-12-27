"""Outdoor approaches fitted to the CUHK building and street models.

Each record starts at an existing graph access point. The intermediate
vertices and last exterior landing are in east/south survey metres. Heights
are *scene* levels of the represented terraces, not surveyed elevations.
'steps' describes a modelled change of level, not an accessibility claim.
"""

# Place, kind, landing level (None follows grade), survey points to append.
APPROACHES = [
    # Mall, science and west campus. Stop at the foot of Shaw Hall's
    # existing recessed foyer steps. Mong Man Wai already has a porch.
    (7, 'path', None, [(141.4, 1787.6)]),
    (12, 'steps', 53.1, [(211, 1704.8)]),
    (14, 'path', None, [(272, 1687.65)]),
    (15, 'path', None, [(324.7, 1774.6)]),
    (16, 'path', None, [(433.4, 1780)]),
    (17, 'path', None, [(429, 1754.6)]),
    (32, 'path', None, [(-68.6, 1731.8)]),
    (36, 'path', None, [(-131.9, 1730.4)]),
    (37, 'path', None, [(-180.6, 1684.8)]),
    (39, 'steps', 65.85, [(465.6, 1688.35), (469.5, 1687.375)]),
    # Meet the existing steps on the east side of Lee Shau Kee and
    # the two canopies at John Fulton. Stay outside the portico columns.
    ('32-east', 'path', None, [(-41.1, 1731.5)]),
    (38, 'path', None, [(17.5, 1864.3)]),
    ('38-south', 'path', None, [(8.5, 1899.7)]),
    # Short frontage paths from the pedestrian network. The photographs
    # establish these approaches better than the exact lobby thresholds.
    (24, 'path', None, [(631.9, 1689.8)]),
    (25, 'path', None, [(629.2, 1677.6)]),
    (30, 'path', None, [(667.4, 1860.6)]),
    (31, 'path', None, [(638, 1857.6)]),
    (51, 'path', None, [(276.6, 2160.8)]),
    (54, 'steps', None, [(427.9, 2245.7)]),
    (79, 'path', None, [(672, 2002.6)]),
    (88, 'path', 66.57, [(525, 1518.1)]),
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
    (52, 'steps', 17.90, [(238.5, 2134)]),
    (69, 'path', None, [(634, 2064.9)]),
    (71, 'path', None, [(733, 1975.4)]),
    # New Asia
    (82, 'steps', 71.04, [(349, 1547.55)]),
    (83, 'steps', 67.90, [(381, 1504.8)]),
    (84, 'steps', 71.17, [(396, 1522), (400.5, 1522)]),
    (86, 'path', None, [(563.6, 1546.7)]),
    (90, 'steps', None, [(644.5, 1570.4)]),
    # United
    (91, 'steps', 70.87, [(9.7, 1635.4)]),
    (93, 'steps', 71.47, [(7.8, 1552.4)]),
    (94, 'steps', 71.57, [(119.3, 1567.8)]),
    (99, 'path', None, [(34.5, 1460.6)]),
    # Shaw. From the end of the roundabout bridge, Ya Qun Lodge and
    # Huen Wing Ming have separate approaches on opposite sides.
    (100, 'path', 38.20, [(-359.2, 1417.1)]),
    (101, 'steps', 35.66, [(-341, 1403), (-345.5, 1395.1)]),
    (103, 'steps', 33.35, [(-271.3, 1377), (-270, 1374.5)]),
    (105, 'steps', 30.53, [(-352, 1334), (-344, 1332.9)]),
    (161, 'path', None, [(-263.25, 1382.4)]),
    # Morningside and S.H. Ho
    (157, 'path', 27.42, [(595.2, 1804.5)]),
    (158, 'steps', 27.46, [(569.7, 1837.7)]),
    (159, 'steps', 26.32, [(542.7, 1873.9)]),
    # C.W. Chu. The last two flights meet the front edge of the plaza.
    (162, 'steps', 11.47, [(219.6, 1096.1)]),
    (163, 'steps', 12.04, [(195.1, 1093.6)]),
    (172, 'steps', 12.25, [(199.5, 1099.8), (198.4, 1105.1)]),
    ('Feng Yu Building', 'steps', 12.25, [(204, 1100.5), (204.5, 1106.4)]),
    # Wu Yee Sun. Approach all three from Residence Lane 1.
    (165, 'steps', 47.86, [(-214.1, 1469.45), (-219.04, 1468.25), (-218.6, 1466.3)]),
    (167, 'steps', 47.86, [(-166.5, 1480.4), (-173.33, 1478.2), (-172.8, 1476.2)]),
    (168, 'path', 47.86, [(-183.4, 1477.2), (-182.3, 1472.8)]),
    # Lee Woo Sing. The west landing continues at bridge level.
    (169, 'gallery', 55.85, [(-37.5, 1440.9)]),
    (170, 'gallery', 54.86, [(-1.5, 1403.7)]),
]


# Distance along each edge of the final 1.18 scene-unit wide strip,
# in survey metres, from the route stop to the building outline. Skew
# the sill to meet oblique walls without sending playback indoors.
SILLS = {
    7: (.65, .64), 12: (.69, .65), 14: (.69, .61), 15: (.60, .60),
    16: (.60, .60), 17: (.60, .60), 32: (.60, .60), 36: (.60, .60),
    '32-east': (.26, .26), 38: (.70, .70), '38-south': (.31, 1.21),
    24: (1.47, .08), 25: (.12, 1.31), 30: (.60, .60), 31: (.60, .60),
    51: (.14, 1.30), 54: (.57, .58), 79: (1.10, .25),
    88: (.64, .61), 96: (.63, .61), 102: (.57, .58),
    110: (.66, .62), 180: (.58, .59),
    37: (.60, .60), 39: (1.55, 1.55), 48: (1.76, 1.77), 49: (.63, .58),
    55: (.64, .65), 85: (.50, .50), 89: (1, .33),
    13: (.55, .55), 141: (.5, .5), 153: (.66, 1.37),
    52: (.64, .38), 69: (.55, .69), 71: (.57, .59),
    82: (.55, .55), 83: (.80, .80), 84: (.50, .50), 86: (.40, .40), 90: (.50, .50),
    91: (.40, .40), 93: (.40, .40), 94: (.49, .48), 99: (.88, .17),
    100: (.55, .58), 101: (.99, .42), 103: (.67, .54), 105: (.68, .83),
    161: (.22, 1.55), 157: (.22, .89), 158: (.66, .28), 159: (.54, .58),
    162: (.54, .58), 163: (.95, .49), 172: (1.55, 1.74), 'Feng Yu Building': (1.30, .87),
    165: (.66, .65), 167: (.54, .63), 168: (.69, .65),
    169: (.81, 1.33), 170: (.61, .39),
}


def extend_graph(graph):
    # Already paved. Follow the Exit A side of the station and the
    # covered CYT apron without drawing a second surface on either.
    paved = [
        (77, 'path', None, [(503.6, 2399.3), (504.5, 2405.2), (507.3, 2422),
                            (508.45, 2432), (510, 2441.8), (514.1, 2441)]),
        (135, 'path', None, [(638.2, 2499.2), (638.2, 2501.9)]),
    ]
    for place, kind, _, points in APPROACHES + paved:
        key = 'place-' + str(place)
        node = graph['access'][key]
        label = graph['names'].index('Steps' if kind == 'steps' else '')
        for point in points:
            other = len(graph['nodes'])
            graph['nodes'].append(point)
            graph['edges'].append([node, other, label])
            node = other
        graph['access'][key] = node


def approaches(graph):
    for place, kind, level, points in APPROACHES:
        key = 'place-' + str(place)
        end = graph['access'][key]
        start = end - len(points) + 1
        assert graph['nodes'][start:end + 1] == [list(p) for p in points]
        origin, = [a for a, b, _ in graph['edges'] if b == start]
        link = dict(id=key, kind=kind, nodes=[origin, *range(start, end + 1)],
                    approach=True, landing=level, sill=SILLS[place])
        if kind == 'gallery':
            link['bridge'] = 'yes'
        yield link

    # These service lanes have pedestrian ends beyond the rendered
    # carriageway. Continue the graph all the way to the next pavement.
    for name, kind, level, survey in [
        ('morningside-court', 'steps', 27.84, [[588.4, 1800.8], [595.2, 1799.9]]),
        ('ying-lin-court', 'path', None, [[621.3, 2069.6], [630.5, 2066],
                                         [633.6, 2066.5], [640.2, 2067.6], [645.9, 2068.6]]),
    ]:
        nodes = [graph['nodes'].index(p) for p in survey]
        for u, v in zip(nodes, nodes[1:]):
            assert any({a, b} == {u, v} for a, b, _ in graph['edges'])
        yield dict(id=name, kind=kind, nodes=nodes, approach=True, landing=level)
