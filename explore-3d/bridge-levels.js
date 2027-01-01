// LandsD 150007945 and 150008015. Both bridge entrances on Ho Sin-Hang
// 5/F meet this deck, including the passage to Mong 9/F.
export const ENGINEERING_LANDING = (87.6 - 12) * .55;

// Lady Shaw R/F roof garden. High enough for the north parking road
// clearance, and level with the University Mall footbridge landing.
export const LADY_SHAW_RF = 49.18;

// 7-NE-22A. Upper landing at Lee Shau Kee Building's east doors.
export const LEE_EAST_MPD = 105.45;

// The covered approach in the south return has a high stair bay and a
// lower side bay. Share the opening limits with the walkable model.
export const LEE_PORCH = {
  north:1767.75, divide:1771.22, south:1776.58, back:-54.96, front:-44.14,
  level:99, low:4.35, high:8.8,
};
