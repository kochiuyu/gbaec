/**
 * Silicon Lane, OSM relation 15728037. The campus extract (408)
 * includes its outer ring only. The service road runs under the
 * podium, opening to the sky at inner ways 1162853141 and 1162853142.
 */
export const SILICON_COURTS = [
  [[-266.1, 855.7], [-268.2, 857.2], [-274.6, 853.2], [-271.7, 847.2], [-264.9, 849.5]],
  [[-246.9, 869], [-244.2, 876.2], [-242.6, 877.6], [-231.4, 871.7],
    [-232.7, 869.3], [-242.6, 863.6], [-244.5, 864.2]],
];

// Estimated lower walls follow the podium perimeter outside a 4.3 m
// offset either side of the drive. Use these same rings for clearance.
export const SILICON_BASE = [
  [[-300, 851], [-306, 860], [-302, 870], [-285, 882], [-195, 931], [-191, 930],
    [-188, 928], [-204, 896], [-207, 891], [-209, 893], [-216.3, 876.7], [-220.4, 878.7],
    [-225.3, 879.9], [-230.4, 879.9], [-235.6, 878.6], [-264.7, 861.5], [-287.9, 845.7]],
  [[-236, 834], [-236, 832], [-254, 794], [-256, 794], [-258, 795], [-271, 813],
    [-258, 837], [-259, 839], [-267, 844], [-269, 844], [-275, 841], [-278.5, 841.7],
    [-260.2, 854.2], [-232.3, 870.6], [-226.3, 871.3], [-223.3, 870.6], [-220, 868.7]],
];

export const SILICON_PODIUM = 408;
export const GREENWOOD_TOWERS = [404, 405, 406, 407];
