"""Shared walk planner and pavement alignments at the Chung Chi teaching blocks."""

# These two OSM runs pass through relocated points, so the connection
# baker cannot recover them by matching the original coordinates.
RUNS = {
    1442185682: [3810, 3811, 3812, 3813, 3814, 3815, 4041, 3816, 3817, 3818],
    696387734: [63, 4562, 4563, 4564, 4327, 4328, 4565, 437],
}

DOORS = {
    '47': ('path', [4037, 4199], {}),
    '50-west': ('path', [4037, 4214], dict(landing=11.09, sill=[.77, 1.34])),
    '51-north': ('path', [4042, 4262], dict(landing=None, sill=[.14, 1.30])),
    '48': ('path', [2948, 4539, 4540, 4541], {}),
    '49-west': ('path', [4040, 4271], dict(landing=None, sill=[.63, .58])),
    '48-west': ('path', [4039, 4270, 4542, 4543], {}),
    '49': ('steps', [3816, 4544], {}),
    '51': ('steps', [3814, 4545], {}),
    '47-bank': ('steps', [436, *range(4546, 4562)], {}),
}


def fit_teaching_paths(graph):
    nodes, edges, access = graph['nodes'], graph['edges'], graph['access']
    assert len(nodes) == 4539
    nodes[3814:3818] = [[304.96, 2177.5], [312.06, 2189.8], [325.48, 2213.05], [332.03, 2224.69]]
    nodes[4199] = [270.54, 2208.87]
    nodes[4327:4329] = [[325.9, 2252.8], [314.6, 2259.5]]
    nodes.extend([
        # Hui forecourt and ramp, Wong Foo Yuan and Sino lobbies.
        [352, 2272.62], [350.1, 2270.43], [348.09, 2271.59], [329.8, 2276.25],
        [324.8, 2268.06], [312.45, 2220.57], [291.92, 2185.02],
        # LandsD 150008551 and returns. verify_connections compares
        # this alignment with the fitted heights in li-stair-line.js.
        [315.1, 2270.5], [312.5, 2272], [310.6, 2273.2], [309.1, 2270.4],
        [307.8, 2271.2], [309.1, 2273.7], [307.4, 2274.6], [306, 2272],
        [304.5, 2272.9], [305.5, 2274.8], [305.8, 2275.5], [304.5, 2276.2],
        [303.6, 2276.7], [300.4, 2270.7], [299.7, 2269.4], [298.8, 2269.9],
        # Foot, brick apron and upper walk of 150007173 / 150007001.
        [342.7, 2244.45], [338.85, 2246.9], [332.88, 2248.75], [311.94, 2260.97],
    ])
    steps = graph['names'].index('Steps')
    for a, b in [(4036, 4199), (4037, 4214), (63, 4327), (4327, 4328), (437, 4328)]:
        edges.remove([a, b, steps])
    edges.remove([4039, 4270, 0])
    # Preserve directory order for the two former default approaches.
    renamed = {'place-51': 'place-51-north', 'place-49': 'place-49-west'}
    graph['access'] = {renamed.get(k, k): v for k, v in access.items()}
    for suffix, (_, run, _) in DOORS.items():
        graph['access']['place-' + suffix] = run[-1]

    def connect(run, label):
        for a, b in zip(run, run[1:]):
            edges.append([min(a, b), max(a, b), label])

    # The north and west approaches to Sino and Wong Foo Yuan are
    # already connected. Append the relocated doors and both hill stairs.
    for suffix in ('47', '50-west', '48', '48-west', '49', '51'):
        kind, run, _ = DOORS[suffix]
        connect(run, steps if kind == 'steps' else 0)
    connect(RUNS[696387734], steps)
    connect(DOORS['47-bank'][1], steps)
