// Midpoints of the East Rail track pair, from south of University
// Station to the Racecourse junction. Coordinates in survey metres.
// The last column is ballast height above the map datum. This is a
// continuous model grade, tied to the station and Sha Tin terrain.
// OSM ways 458959994 / 1442742849 and 315893591 / 1442603920.
export const SOUTH_RAIL = [
  [607,2629,4.64], [622.3,2665.6,4.34], [641,2709.2,4.02],
  [654.8,2742,3.73], [665.5,2769,3.53], [673.7,2795.2,3.38],
  [680.2,2822.4,3.24], [683.9,2843.9,3.16], [686.1,2866.7,3.1],
  [686.7,2891.2,3.06], [685.9,2912.6,3.17], [684.3,2930.1,3.43],
  [681.9,2947.1,3.76], [677.7,2968.9,4.19], [670.2,2995.5,4.85],
  [664.3,3012.2,5.27], [657.3,3029.7,5.74], [648.2,3048.9,6.26],
  [640,3064,6.7], [631,3078.7,7.12], [620.6,3094.1,7.58],
  [608.6,3109.7,8.05], [590.9,3129.6,8.74], [574.4,3145.8,9.35],
  [551.1,3165.5,10.13], [525.4,3184.1,10.98], [502.5,3197.9,11.68],
  [478,3211.4,12.28], [303.2,3304,13.64], [273.3,3320.5,13.78],
  [254,3332.4,13.8], [231,3347.8,13.8],
];

// Tie the local datum into the existing station platform. LandsD 3D
// Visualisation Map 7-NE-22D-16 / 7-SE-2B-1 gives ballast at 9.05 mPD
// (s2720) falling to 8.2 mPD (s2880). South of the cutting the grade
// blends into the district relief at the Racecourse junction.
export function southernBallast(south) {
  let s = 2517, h = 5.82;
  for (const [, next, height] of SOUTH_RAIL) {
    if (south <= next) return h + (height-h)*(south-s)/(next-s);
    s=next;
    h=height;
  }
  return h;
}

// Centre of the overhead line portals in the same survey frame. The
// long span between 2851 and 2910 clears the pedestrian overbridge.
export const SOUTH_PORTALS = [2605,2646,2691,2720,2764,2803,2851,2910,
  2965,2993,3022,3057,3087,3118,3146];

// OSM 1365978944 down to the inlet of culvert 1456644293.
export const CHANNEL = [[586.1,2708.7,1.1],[601.4,2694.7,.65],[639,2667.4,-.1]];
