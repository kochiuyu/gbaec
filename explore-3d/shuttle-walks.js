// Short, bidirectional connections in the campus survey frame (east/south m).
// Follow the approaches in cuhk-campus.json and the stop frontages checked
// against Lands Department imagery. Intermediate points describe the corridor,
// not exact kerbs or crossing locations. Never join stops just by proximity:
// e.g. the University Library and United College are on different levels.
const corridors = [
  ['piazza', 'paid-station', 'piazza-end', [550, 2345], [577, 2305], 'rail'],
  ['sports', [615, 1914], [580, 1906], [568, 1900], [548, 1897], 'shho'],
  ['yiap', 'paid-yiap'],
  ['wong', 'hotim'],
  ['academic', [264, 1970], [258, 1958], 'engineer'],
  ['hall', [254, 1694], 'paid-hall', [290, 1694], 'science'],
  ['admin', 'paid-admin', 'admin-east'],
  ['na', [310, 1555], [317, 1556], 'circle'],
  ['uc-up', 'uc-down'],
  ['wys-down', 'wys-up', 'res3'],
  ['shaw-up', 'shaw-down', [-348, 1416], [-353, 1425], [-351, 1440],
    [-332, 1440], 'shaw-east', 'shaw-west'],
  ['chan', [24, 1478], [28, 1468], 'paid-chan', [27, 1422], [19, 1388], 'lws'],
  ['usr', [79, 1323], [105, 1336], [123, 1343], 'paid-usr'],
  ['cwc', 'cwc-up', 'north'],
  ['pgh1', 'pgh1-back'],
  ['east', 'east-down'],
  ['area', [-13.9,841], [-13.4,846], [-12.9,852], 'area-down'],
];

export function walkingLinks(stops) {
  const positions = new Map(stops.map(s => [s.id, s.survey]));
  const links = new Map();
  function add(from, to, metres, via) {
    if (!links.has(from)) links.set(from, []);
    links.get(from).push({ from, to, metres, via });
  }
  for (const path of corridors) {
    const points = path.map(p => typeof p === 'string' ? positions.get('bus-' + p) : p);
    for (let i = 0; i < path.length; i++) {
      if (typeof path[i] !== 'string') continue;
      let distance = 0;
      for (let j = i + 1; j < path.length; j++) {
        const [x, z] = points[j], [u, v] = points[j - 1];
        distance += Math.hypot(x - u, z - v);
        if (typeof path[j] !== 'string') continue;
        // Opposite bays can share a road centreline in the shuttle data.
        const metres = Math.max(10, Math.round(distance / 5) * 5);
        const from = 'bus-' + path[i], to = 'bus-' + path[j];
        const via = points.slice(i + 1, j);
        add(from, to, metres, via);
        add(to, from, metres, via.slice().reverse());
      }
    }
  }
  return links;
}
