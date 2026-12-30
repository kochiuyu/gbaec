// West of Shaw College. OpenStreetMap contributors, checked against the
// Lands Department aerials. Coordinates are HK1980 east/south metres
// relative to the harbour origin. Negative half widths denote footways.
import * as THREE from 'three';
export { westernRelief } from './western-relief.js';
import { villageMedian } from './campus-highways.js';
import { paveSlab } from './campus-asphalt.js';

const network = [
  // Tai Po Road, Ma Liu Shui to Tai Po Kau (1049730773, 157735133, 101459410).
  ['tai-po', 6.1, [
    [-414,1759],[-419.6,1754.6],[-427.3,1749.1],[-434,1744.9],[-441.9,1740.4],[-453.1,1735.6],
    [-465.9,1732.1],[-471.4,1731],[-478.5,1730.2],[-487.7,1729.9],[-494.4,1730.5],[-501.5,1731.8],
    [-509.3,1733.4],[-528.2,1738.7],[-548.8,1744.7],[-559.7,1747.4],[-571.8,1749.3],[-583.5,1749.9],
    [-594.6,1749.3],[-608.1,1747.7],[-622,1745.5],[-630.8,1744],[-681.5,1735],[-698.8,1732.5],
    [-713.9,1730.8],[-730.2,1729],[-742.8,1727.4],[-755.5,1726.1],[-771.7,1724.2],[-787.2,1722.1],
    [-794.3,1720.8],[-803.5,1718.2],[-807.3,1716.9],[-821,1711],[-833.3,1704.3],[-843.7,1695.4],
    [-849.9,1688.1],[-854.9,1680.6],[-858.6,1673.3],[-861.2,1666.3],[-863.5,1659.2],[-864.9,1654.4],
    [-869.3,1637.6],[-869.8,1635.8],[-876.9,1607.7],[-879.4,1593.1],[-880.2,1580.5],[-880,1571.4],
    [-879,1563.2],[-877.5,1555.6],[-875.5,1548.1],[-872.9,1540.8],[-869.6,1532.2],[-865.9,1524.5],
    [-855.1,1505.8],[-843.1,1485.8],[-839.1,1478.3],[-835.1,1469.5],[-831.8,1460.8],[-828.1,1448.5],
    [-825.7,1435.8],[-824.6,1428],[-824,1420],[-824.1,1407],[-824.8,1395.1],[-833.3,1317.1],
    [-834.5,1294.8],[-834.9,1267.8],[-832.5,1200.6],[-831.4,1186.7],[-829.3,1174.2],[-827,1162.7],
    [-823.7,1151.5],[-820.7,1140],[-819.6,1134.1],[-818.6,1127.1],[-818.1,1116.6],[-818.4,1106.7],
    [-819.2,1099.8],[-820.3,1092.2],[-821.9,1085.2],[-824.7,1074.8],[-828,1061.4],[-828.9,1054],
    [-829.8,1046],[-830.4,1038],[-830.5,1030.6],[-830.8,1008.3],[-830.9,995.9],[-831,991.2],
    [-831.2,985.1],[-831.1,978.4],[-832.8,939.5],[-834.4,914.3],[-834.4,896.6],[-834.2,886.8],
    [-833.4,877.4],[-831.5,864.2],
  ]],
  // Chek Nai Ping (299581831, 527663054, 527853431).
  ['chek-nai', 2.3, [
    [-465.9,1732.1],[-458.4,1729.4],[-448.3,1730.2],[-441.9,1731.4],[-438.1,1732.6],[-426.6,1739],
  ]],
  ['chek-nai-village', 1.85, [
    [-478.5,1730.2],[-478.1,1723.9],[-478.1,1722.4],[-477.8,1714.3],[-473.4,1705.7],[-466.8,1689.2],
    [-459,1673.1],[-440.6,1659.8],[-438.5,1647.4],[-431.9,1632.5],[-429,1623],[-427,1613],
    [-425.7,1605],
  ]],
  ['chek-nai-garden', -0.9, [
    [-438.5,1647.4],[-457.4,1645.2],[-474.5,1651.8],[-499.8,1667.8],[-514.1,1676.7],[-521.2,1678.1],
    [-526.8,1676.4],
  ]],
  // Cheung Tai Road to Tai Po Mei (157735226, 914925542, 755004921).
  ['tai-po-mei', 2.6, [
    [-412.9,1211.1],[-430.4,1215.2],[-446.6,1218.4],[-461.5,1221.5],[-465.4,1223.6],[-466.2,1224.5],
    [-468.4,1226.8],[-470.1,1230.9],[-470.3,1235.3],[-467.5,1252.3],[-463.3,1281.3],[-462.6,1285.2],
    [-461.8,1296.4],[-462.4,1312],[-464.9,1324.9],[-468.2,1333.4],[-472.6,1340.3],[-478.9,1348.1],
    [-489.2,1357.7],[-496.4,1365],[-505.2,1378.6],[-509,1392.1],[-510.5,1403.4],[-510.1,1410.2],
    [-503.8,1441.4],[-503.9,1464],[-509.9,1480.9],[-519.3,1492.7],[-533.4,1502.4],[-561.3,1518],
    [-567.4,1521.4],[-622.4,1566.5],[-627.6,1571.9],
  ]],
  ['tai-po-mei-loop', 2.1, [
    [-467.5,1252.3],[-464,1251.6],[-460.7,1250.1],[-457.9,1247.8],[-455.8,1244.9],[-449.9,1228.3],
    [-446.6,1218.4],
  ]],
  ['tai-po-mei-west', 1.9, [
    [-480.6,1197.7],[-474.8,1207.6],[-467.5,1222.1],[-466.2,1224.5],
  ]],
  ['tai-po-mei-square', 1.8, [
    [-480.6,1197.7],[-499.5,1201.2],[-511.6,1203.5],[-519.3,1198.6],[-522.4,1182.4],[-503.8,1179],
    [-500.7,1178.4],[-484.9,1175.4],[-480.6,1197.7],
  ]],
  ['tai-po-mei-parking', 1.5, [
    [-499.5,1201.2],[-503.8,1179],
  ]],
  ['tai-po-mei-spur', 1.5, [
    [-503.4,1162.6],[-500.7,1178.4],
  ]],
  ['tai-po-mei-school', 1.9, [
    [-522.4,1182.4],[-526.4,1179.4],[-529.8,1176.7],[-532.8,1173.9],[-535.3,1170.6],[-537.4,1167.1],
    [-555.6,1124.1],
  ]],
  // Village footways (914925543–44, 527975234–35, 527975240).
  ['tai-po-mei-link', -0.63, [
    [-496.4,1365],[-498.2,1363.3],[-499.4,1358.9],[-500,1354.3],[-499.8,1349.7],[-499.2,1347.3],
    [-498.1,1345],[-496.4,1343.1],[-494.3,1341.7],[-494.5,1335],[-488.2,1325.1],[-482.6,1320],
    [-480.6,1312.3],[-475.6,1299.6],[-474.7,1297.3],[-468.6,1283.5],[-465.8,1281.7],[-463.3,1281.3],
  ]],
  ['tai-po-mei-court', -0.63, [
    [-475.6,1299.6],[-528,1280],[-527,1266.7],[-522,1253.2],[-469.7,1272.8],[-468.6,1283.5],
  ]],
  ['tai-po-mei-west-link', -0.65, [
    [-510.5,1403.4],[-514.2,1399.4],[-525,1401.6],[-536.3,1414.9],[-539.2,1418.7],[-542.8,1424.5],
    [-547.2,1427.8],[-551.9,1432.8],[-556.1,1438.1],[-559.1,1445.2],[-561.6,1451.9],[-571.9,1459.5],
    [-584.4,1467.8],[-590.5,1469.1],[-598.9,1476.5],[-599.3,1479.5],[-591.5,1483.6],[-590,1494.4],
    [-593.5,1499.1],[-596.4,1500.3],[-598.1,1508.9],[-596.7,1510.3],[-597.7,1515],[-598.9,1525.7],
    [-590.2,1518.5],[-576.8,1515.4],[-564.8,1514.3],[-561.3,1518],
  ]],
  ['tai-po-mei-west-fork', -0.64, [
    [-590.2,1518.5],[-585.7,1514.4],[-565,1503.3],[-559.9,1499.4],[-546.8,1494.2],[-541.5,1494],
  ]],
  ['tai-po-mei-west-return', -0.8, [
    [-565,1503.3],[-560,1504],[-542.7,1503.4],[-533.4,1502.4],
  ]],
  // Po Min Path and Tai Po Mei lanes (157735229, 157735320, 388185074).
  ['po-min', 2, [
    [-818.4,1106.7],[-811,1109.7],[-808.8,1111.3],[-806.1,1113.2],[-802.6,1117.5],[-796.2,1129.5],
    [-792.2,1137.8],[-783.3,1149.2],[-777.7,1154.7],[-767.3,1162.9],[-754.7,1167.4],[-740.4,1171],
    [-728,1171.9],[-678.2,1173.6],[-656.8,1174.5],[-650.6,1175.4],[-642.8,1177.9],[-635.6,1184.4],
    [-631.3,1192.4],[-623.1,1220],[-619,1228.5],[-615.1,1231.6],[-608.1,1233.4],[-603.9,1235],
    [-601.4,1238],[-575.7,1269.9],[-561.4,1289.1],[-559.1,1291.3],[-556.3,1292.9],[-553.3,1293.6],
    [-550.1,1293.5],[-540.8,1288.9],[-537.8,1287.8],[-534.6,1288.1],[-531.8,1289.6],[-529.8,1292.1],
    [-523,1324.3],
  ]],
  ['lower-village', 2.5, [
    [-858.6,1673.3],[-847.9,1672.1],[-845.6,1672],[-840.2,1673.9],[-835.7,1673.9],[-833.4,1673.5],
    [-831.3,1673],[-828.7,1672],[-826.8,1670.8],[-825,1669.2],[-823.7,1667.6],[-822,1665.2],
    [-819.9,1661.2],[-817.9,1657.2],[-815.5,1652.6],[-812.8,1647.8],[-809,1642.8],[-805.5,1639.1],
    [-802,1636.1],[-797.7,1632.6],[-795.6,1630],[-793.2,1625.4],[-791.6,1621.9],[-789.7,1618.7],
    [-786.8,1615.5],[-783.4,1613],[-779.5,1610.7],[-775.2,1609.2],[-768.6,1607.8],[-759.6,1606.4],
    [-752.4,1605.6],[-750,1605.6],[-746.8,1605.8],[-742,1606.5],[-739.3,1607.2],[-736.1,1608.4],
    [-731.6,1610.6],[-727,1613.1],[-723.4,1615.6],[-720.8,1617.6],[-718.8,1618.9],[-717.5,1619.8],
    [-716.3,1620.2],[-714.7,1620.1],[-713.5,1619.8],[-712.4,1618.8],[-711.8,1617.1],[-711.7,1615.4],
    [-711.9,1613.7],[-711.9,1612.4],[-711.6,1610.7],[-711,1609],[-708,1601.1],[-705.1,1594.7],
    [-702.9,1590.8],[-700.2,1587.6],
  ]],
  ['lower-village-link', -0.65, [
    [-700.2,1587.6],[-677.3,1567.9],[-671.8,1558.6],[-667.4,1557.4],[-651.1,1565.4],[-645,1566.5],
    [-642.2,1548.4],[-638.5,1547.6],[-635.1,1558.1],[-631.7,1555.3],[-629.7,1557.6],[-622.4,1566.5],
  ]],
  // Dragon Fountain access (299581675) and the paired roadside branches.
  ['dragon-fountain', 1.89, [
    [-824.1,1407],[-810,1408.6],[-784.2,1412.4],[-775.3,1416.4],[-761.1,1453.5],[-761.2,1456.4],
    [-764.3,1461.5],[-767.9,1466.4],[-771.1,1469.7],[-774.1,1472.2],[-777.6,1474.5],[-839.2,1509.4],
    [-842.3,1510.7],[-844.9,1511],[-848.3,1509.8],[-855.1,1505.8],
  ]],
  ['western-pull-in', 1.9, [
    [-849.9,1688.1],[-862,1682.1],[-868.2,1677.4],[-871.5,1669.4],[-872.6,1663.6],[-872.3,1652.2],
    [-869.3,1637.6],
  ]],
  ['eastern-pull-in', 1.9, [
    [-879.4,1593.1],[-873.1,1598.8],[-869.4,1603.3],[-866.6,1608.7],[-862.9,1620.1],[-861.3,1626.9],
    [-861.3,1633.2],[-863,1644],[-864.9,1654.4],
  ]],
  // Lai Ping Road turning head (157658057–58) and service road 198555629.
  ['lai-ping-road', 3, [
    [-410.5,2137.4],[-458,2109.7],[-506.3,2086.5],[-511.5,2084.7],[-515.3,2083.4],[-520.8,2092.4],
    [-522.7,2099.7],[-521.9,2104.4],[-519.7,2109.6],[-518,2115.6],[-518.4,2119.7],[-520.5,2123.9],
    [-534,2137],[-542.6,2145.1],[-548.6,2148.6],[-558.2,2151],[-567.6,2150.9],[-573.4,2149.7],
    [-577,2146.2],[-580.5,2140.9],
  ]],
  ['lai-ping-loop', 2.1, [
    [-458,2109.7],[-482.1,2103.7],[-495.4,2103.3],[-503.1,2100.9],[-507.9,2097.7],[-506.3,2086.5],
  ]],
  // Cheung Shue Tan Road (157734869, 299581546–47, 935023446),
  // its two branches and the drive around the circular building.
  ['cheung-shue-tan', 2.48, [
    [-832.8,939.5],[-822.6,939.4],[-817.1,940.4],[-813.2,943],[-807.4,947.6],[-799.8,952.5],
    [-790.8,957.6],[-780.8,960.9],[-770.8,962.4],[-761,962.1],[-752.1,960.8],[-747.5,960.9],
    [-742.9,961.6],[-738.7,963],[-734.5,965],[-730.3,967.8],[-725.9,971.4],[-721.2,976.1],
    [-717.5,980.1],[-713.6,982],[-709.4,982.1],[-705.6,980.9],[-690.3,973],[-686.5,971.5],
    [-681.4,970.7],[-676,971.2],[-670,972.5],[-657.7,977.7],[-651.3,981],[-645.3,984.1],
    [-639,987.7],[-634,989.9],[-627.8,991.8],[-621.5,992.8],[-615.3,992.7],[-582.8,986.8],
    [-578.3,986.1],[-573.8,985.3],[-569.7,985],[-565.7,985.1],[-560.7,985.6],[-554.5,986.7],
    [-549.3,987.7],[-544.5,988.8],[-539.4,990.5],[-537.9,991.1],[-535,992.1],[-531.4,993.9],
    [-527.9,995.7],[-521.8,999.8],[-495.2,1025.1],[-492.7,1027.5],[-489.9,1030],[-486.8,1032.4],
    [-481.8,1035.2],[-475.7,1037.2],[-469.8,1039.1],[-464.9,1041],[-443.7,1052.2],[-435.9,1056.8],
    [-425.6,1062.5],
  ]],
  ['cheung-shue-tan-north', 2.48, [
    [-521.8,999.8],[-515.3,990.6],[-511,982.2],[-508.2,973.6],[-501.4,951.3],[-497.7,941.4],
    [-494,934.1],[-489.2,925.6],[-482.7,918.3],[-476.7,912.8],[-469.6,908.1],[-423.2,881.5],
  ]],
  ['cheung-shue-tan-hill', 2.04, [
    [-713.6,982],[-709.4,986.6],[-703.5,989.9],[-696.5,992],[-689.3,993.9],[-678.7,996.5],
    [-667.7,999.7],[-658.9,1003.3],[-650.8,1007.7],[-644.5,1013],[-639.5,1018.5],[-634.8,1025.4],
    [-630.4,1033.4],[-619.7,1043.9],[-615.6,1046.2],[-589.9,1056.4],
  ]],
  ['college-drive', 1.85, [
    [-817.1,940.4],[-817.6,947.6],[-817.6,953.1],[-817.6,958.3],[-817.7,963.1],[-817.6,970.1],
    [-816.6,972.1],[-815.1,974.5],[-813.1,976.2],[-810.3,978],[-808.3,978.5],[-805.3,979.5],
    [-802.6,979.3],
  ]],
  ['college-turn', 1.84, [
    [-802.6,979.3],[-801,977.2],[-798.9,975.6],[-796.4,974.5],[-793.8,974.2],[-791.2,974.5],
    [-788.7,975.6],[-786.6,977.2],[-785,979.3],[-783.9,981.8],[-783.6,984.4],[-783.9,987],
    [-785,989.5],[-786.6,991.6],[-788.7,993.2],[-791.2,994.3],[-793.8,994.6],[-796.4,994.3],
    [-798.9,993.2],[-801,991.6],[-802.6,989.5],[-803.7,987],[-804,984.4],[-803.7,981.8],
    [-802.6,979.3],
  ]],
  ['college-east', 1.79, [
    [-770.9,978.5],[-781,1006],[-783.9,1010.6],[-786.4,1012.1],[-788.3,1011.7],[-789.6,1009.5],
    [-788.6,1005.1],[-786.2,998.4],[-785,989.5],
  ]],
  ['village-terrace', 1.8, [
    [-533.9,949.3],[-534.5,969.8],[-535.2,980.6],[-537.9,991.1],
  ]],
  ['village-entry', 1.84, [
    [-564.4,977.1],[-565.7,985.1],
  ]],
  ['cheung-shue-tan-path', -0.68, [
    [-435.9,1056.8],[-430.2,1051.9],[-426.6,1047.1],[-424.3,1040.9],[-419.5,1023.1],[-418.1,1013.9],
    [-416.9,1010.1],[-412.7,1002.9],[-406.7,990],[-404.5,986.2],[-396.5,977.4],[-391.8,968.9],
    [-390.2,964.6],[-389,959],[-385.7,951.4],[-381.8,945.8],[-379.5,943.3],[-369.7,944.9],
    [-363.3,944.6],[-358.7,946.2],[-347.8,951.3],
  ]],
  ['court-entry', -0.65, [
    [-404.5,986.2],[-406.6,984.7],[-409.4,974.7],[-405,969.3],[-405.5,968],[-412.7,970.2],
    [-414.9,968.8],[-415.25,963.5],
  ]],
];

// The foothills still use Hong Kong Principal Datum. Reconcile that
// grid with the 70 m campus apron, whose heights are relative to 12 m.
// Sample the actual CUHK edge at e=-420 and -490, s=860 in 30 m steps.
const eastRim = [
  2,2.8,3.1,5.4,5.4,4.3,
  3.3,1.5,0,.5,1.5,3.3,7.8,13.8,20.1,27,34.7,41.5,48,54.8,62.2,69.7,
  77.1,84.5,91.3,94.8,96.3,97.8,99,102.6,108.5,115.3,120,123.8,
  127.1,131.3,137.3,144.9,153.1,162,171.8,181.6,188.1,191,190.5,
  191.4,186.2,177,169.2,162,153.2,143.5,
];
const westRim = [
  9,9.8,9.2,8.8,9.5,9.5,
  8.5,6,1.5,2.3,1.5,-.8,-4.5,1.5,5.3,9.1,15.5,22.3,30.5,39,46.5,54,
  62.3,71.6,82.5,96,101.5,103.4,106,110.9,119,129.4,141,144.8,
  147.3,150.5,156.5,162.9,169.8,177.8,187.5,196.1,201.3,202.9,
  201,193.1,184.5,172.2,153.5,143.7,134,123.5,
];
const mix = (a,b,t) => a+(b-a)*t;
const clamp = n => Math.max(0,Math.min(1,n));
export function westernGrade(e,s,h) {
  if (s<860 || s>2390 || e>-420 || e<-630) return h;
  const row=(s-860)/30, i=Math.floor(row);
  const sample=table=>mix(table[i],table[Math.ceil(row)],row-i);
  const blend=clamp(Math.min((e+630)/120,(2390-s)/120));
  const rim=mix(sample(eastRim),sample(westRim),clamp((-420-e)/70));
  if(e===-420) return Math.max(.05,mix(h,rim-.5,blend));
  // The existing Cheung Shue Tan correction starts one column out.
  const correction=e<=-480 ? 12*clamp(Math.min((e+690)/150,(1190-s)/120,(s-800)/100)) : 0;
  let bank=h+correction-12;
  if(e===-450) bank=Math.min(bank,rim);
  if(e===-480 || e===-510) {
    // The outer grid crosses the campus apron between these columns.
    // Let the road grades continue across the edge without a sudden dip.
    bank=Math.max(bank,rim-(e===-480 ? .15 : 1.2));
  }
  if(s<=920 && e===-480) bank=Math.min(bank,rim+1);
  return Math.max(.05,mix(h,bank,blend));
}

// Retire only the superseded strips. Retain the branch heading
// out of the district at -830.5, and the private Le Cap drives.
export function replacesWestRoad([width,path]) {
  const [e,s] = path[0];
  return width===9 && e>=-890 && e<=-490 && s>=900 && s<=1760
    || e>=-890 && e<=-490 && s>=925 && s<=1700 && e!==-830.5
    || e>=-510 && e<=-490 && s>=2080 && s<=2105;
}

const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);

// Use the same margins for crowns, retaining walls and kerb cuts.
const segments = new Map();
for (const [road,half,line] of network) {
  const radius = road==='tai-po' ? 8.4 : Math.abs(half)+.45;
  for (let i=1;i<line.length;i++) {
    const [x,z]=line[i-1], [u,v]=line[i], dx=u-x, dz=v-z;
    const segment={road,x,z,dx,dz,len:dx*dx+dz*dz,radius};
    for(let j=Math.floor(Math.min(x,u)/32); j<=Math.floor(Math.max(x,u)/32); j++)
      for(let k=Math.floor(Math.min(z,v)/32); k<=Math.floor(Math.max(z,v)/32); k++) {
        const id=j*1024+k;
        if(!segments.has(id)) segments.set(id,[]);
        segments.get(id).push(segment);
      }
  }
}

export function onWestRoad(e,s,pad=0,ignore) {
  if(e<-900-pad || e>-340+pad || s<850-pad || s>2170+pad) return false;
  const r=pad+8.4;
  for(let x=Math.floor((e-r)/32);x<=Math.floor((e+r)/32);x++) {
    for(let z=Math.floor((s-r)/32);z<=Math.floor((s+r)/32);z++) {
      const list=segments.get(x*1024+z);
      if (!list) continue;
      for(const p of list) {
        if(p.road===ignore) continue;
        const u=e-p.x,v=s-p.z,t=clamp((u*p.dx+v*p.dz)/p.len);
        if((u-p.dx*t)**2+(v-p.dz*t)**2<(pad+p.radius)**2) return true;
      }
    }
  }
  return false;
}

// Match the existing asphalt sections at the edge of the CUHK grid.
// Vertical control values are sampled on the actual rendered decks.
const joints = new Map([
  ['-425.6,1062.5',2.78], ['-423.2,881.5',3.45],
  ['-414,1759',110.08], ['-426.6,1739',108.49],
  ['-412.9,1211.1',9.14], ['-410.5,2137.4',190.84],
]);

function dimensions(road,width,d) {
  // The uphill footway follows the east side towards Tai Po Kau.
  if (road==='tai-po') {
    const half=mix(6.09,4.5,clamp(d/88));
    return [half,mix(2.28,.24,clamp(d/110)),2.28-.55*clamp(d/76)];
  }
  if (road==='lai-ping-road') return [mix(4.45,width,clamp(d/45)),1.32-.99*clamp((d-78)/20),.26];
  if (road==='tai-po-mei') return [mix(4.45,width,clamp(d/25)),.18,1.32];
  if (road==='chek-nai') return [width+1.7*clamp((d-25)/15),.12,.14];
  return width<0 ? [-width,0,0] : [width,.16,.16];
}

function normal([x,z],[u,v]) {
  const len=Math.hypot(u-x,v-z);
  return [(z-v)/len,(u-x)/len];
}

// Interpolate the corner bisectors instead of offsetting each short
// strip independently. Inside edges then stay in order on tight turns.
function frames(road,width,line,grade) {
  const loop=distance(line[0],line.at(-1))<.01;
  const normals=line.map((p,i)=>{
    if(!i && !loop) return normal(p,line[1]);
    if(i===line.length-1 && !loop) return normal(line[i-1],p);
    const [a,b]=normal(line[i-1]||line.at(-2),p);
    const [u,v]=normal(p,line[i+1]||line[1]);
    const r=Math.max(.9,1+a*u+b*v);
    return [(a+u)/r,(b+v)/r];
  });
  const result=[];
  let length=0;
  for(let j=1;j<line.length;j++) {
    const a=line[j-1], b=line[j], n=normals[j-1], m=normals[j];
    const len=distance(a,b), count=Math.ceil(len/2);
    for(let i=j>1?1:0;i<=count;i++) {
      const t=i/count, x=mix(a[0],b[0],t), z=mix(a[1],b[1],t), d=length+len*t;
      const nx=mix(n[0],m[0],t), nz=mix(n[1],m[1],t);
      const [half,left,right]=dimensions(road,width,d);
      const level=k=>grade(x+nx*k,z+nz*k);
      const y=.26+Math.max(level(-half-left),level(-half),level(0),level(half),level(half+right));
      const knot=i===0?a:i===count?b:null;
      result.push({x,z,d,nx,nz,y,bed:y-.06,half,left,right,id:knot?.join(',')});
    }
    length+=len;
  }
  if(!loop) for(const [p,sign] of [[result[0],-1],[result.at(-1),1]]) {
    const step=sign*(joints.has(p.id) ? .72 : .10);
    p.step=step;
    p.x+=step*p.nz;
    p.z-=step*p.nx;
  }
  // On the steepest banks a 10 m terrain diagonal can cut a shoulder
  // between adjacent sections. Check the crossing itself and keep a
  // small clearance through the subsequent profile smoothing.
  for(let i=1;i<result.length;i++) {
    const a=result[i-1], b=result[i];
    if (Math.max(a.x,b.x)>-490) continue;
    for(const edge of [p=>-p.half-p.left,p=>p.half+p.right]) {
      const [x,,z]=at(a,edge(a)), [u,,v]=at(b,edge(b));
      const s=x+z, end=u+v;
      const cut=Math.ceil(Math.min(s,end)/10)*10;
      if(cut>=Math.max(s,end)) continue;
      const t=(cut-s)/(end-s);
      const lift=grade(mix(x,u,t),mix(z,v,t))+.08-mix(a.bed,b.bed,t);
      if(lift>0) {
        a.y+=lift; a.bed+=lift;
        b.y+=lift; b.bed+=lift;
      }
    }
  }
  return result;
}

function profiles(grade) {
  const routes=network.map(([road,width,line])=>({
    road,width,points:frames(road,width,line,grade),
    slope:road==='tai-po' ? .085 : width<0 || road==='cheung-shue-tan' ? .32
      : road==='po-min' || road==='lower-village' ? .25
      : road==='chek-nai-village' || road==='lai-ping-road' ? .15
      : road==='tai-po-mei' ? .165 : .19,
  }));
  for(const route of routes) {
    // Round short crests and dips in the terrain samples before the
    // grade and landing constraints. Never lower a cut through its bed.
    const {points}=route;
    for(let pass=0;pass<8;pass++) {
      let prev=points[0].y;
      for(let i=1;i<points.length-1;i++) {
        const a=points[i-1], p=points[i], b=points[i+1];
        const y=mix(prev,b.y,(p.d-a.d)/(b.d-a.d));
        prev=p.y;
        p.y=Math.max(p.bed,mix(p.y,y,.65));
      }
    }
    const x=route.points.map(p=>p.x), z=route.points.map(p=>p.z);
    route.box=[Math.min(...x)-10,Math.max(...x)+10,Math.min(...z)-10,Math.max(...z)+10];
  }
  // Carry the higher of both shoulders over grid depressions and share
  // each junction level with every branch, including the village footways.
  // Constrain the adjoining lane for the entire width of the road
  // mouth. A single shared knot at the centre would let the lane drop
  // away before it cleared the outer pavement on the steeper bends.
  const entries=[];
  for(const {points} of routes) {
    for(const p of points) for(const other of routes) {
      if(other.points===points) continue;
      const [west,east,north,south]=other.box;
      if(p.x<west || p.x>east || p.z<north || p.z>south) continue;
      const f=other.points;
      let limit=10**2,nearest;
      for(let j=1;j<f.length;j++) {
        const a=f[j-1], b=f[j];
        const dx=p.x-a.x, dz=p.z-a.z;
        if(Math.abs(dx)>12 || Math.abs(dz)>12) continue;
        const u=b.x-a.x, v=b.z-a.z;
        const t=clamp((dx*u+dz*v)/(u*u+v*v));
        const d=(dx-u*t)**2+(dz-v*t)**2;
        if(d>=limit) continue;
        limit=d;
        const edge=a.half+(dz*u<dx*v ? a.left : a.right);
        nearest=d<(edge+1.1)**2 ? {p,a,b,t} : null;
      }
      if(nearest) entries.push(nearest);
    }
  }
  const levels=new Map(joints);
  for(let pass=0;pass<5;pass++) {
    for(const {p,a,b,t} of entries) p.y=Math.max(p.y,mix(a.y,b.y,t)-.08);
    for(const {points,slope} of routes) {
      const lift=(p,q)=> {
        p.y=Math.max(p.y,q.y-slope*Math.abs(q.d-p.d));
        if(p.id) {
          p.y=Math.max(p.y,levels.get(p.id)??0);
          levels.set(p.id,p.y);
        }
      };
      for(let i=1;i<points.length;i++) lift(points[i],points[i-1]);
      for(let i=points.length-2;i>=0;i--) lift(points[i],points[i+1]);
    }
  }
  // Where two decks converge, the higher shoulder can introduce
  // a tiny dip between adjacent contact points. Fill those hollows
  // without cutting below the terrain, shifting a landing or extending
  // the pavement into an adjoining lane.
  for(const {points,width} of routes) {
    if (width<0) continue;
    for(let pass=0;pass<6;pass++) {
      for(let i=1;i<points.length-1;i++) {
        const a=points[i-1], p=points[i], b=points[i+1];
        const chord=mix(a.y,b.y,(p.d-a.d)/(b.d-a.d));
        p.y=Math.max(p.y,chord-.012);
      }
    }
  }
  // Ease down from the elevated shoulder of Tai Po Road to the
  // separate service road at the eastern end of Chek Nai Ping.
  const approach=routes.find(r=>r.road==='chek-nai').points;
  const end=approach.at(-1);
  for(const p of approach) {
    const y=joints.get(end.id)+.08*(end.d-p.d);
    p.y=Math.max(p.bed,Math.min(p.y,y));
  }
  return routes;
}

function buffer() {
  const xyz=[],colors=[],indices=[],palette=new Map();
  function quad(a,b,c,d,tint) {
    const k=xyz.length/3;
    if(tint && !palette.has(tint)) palette.set(tint,new THREE.Color(tint));
    for(const p of [a,b,c,d]) {
      xyz.push(...p);
      if(tint) palette.get(tint).toArray(colors,colors.length);
    }
    indices.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  function finish(site,name,material) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    if(colors.length) g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,material || paveSlab(THREE,g));
    mesh.name=name;
    mesh.receiveShadow=true;
    site.add(mesh);
    return g;
  }
  return {quad,finish};
}

const at = (p,k,y=0)=>[p.x+k*p.nx,p.y+y,p.z+k*p.nz];

// Cut stripes by chainage so bends and irregular sample spacing
// do not shorten the centre dashes. Match the existing Tai Po Road
// pattern of 2.6 scene units of paint and a 2.2 unit gap.
function dash(batch,a,b,highway) {
  const period=4.8/.55, start=(Math.floor(a.d/period)+1)*period;
  const lo=Math.max(a.d,start-2.6/.55), hi=Math.min(b.d,start);
  if(lo>=hi) return;
  const corner=(d,k)=>{
    const t=(d-a.d)/(b.d-a.d), end=at(b,k,.068);
    return at(a,k,.068).map((n,i)=>mix(n,end[i],t));
  };
  batch.quad(corner(lo,-.11),corner(lo,.11),corner(hi,-.11),corner(hi,.11),
    highway ? 0xe0b423 : 0xf8fafb);
}

export function westernRoads(site,grade,surfaces,project,scale) {
  const roadbed=buffer(), verges=buffer(), sides=buffer();
  const routes=profiles(grade);
  for(const {road,width,points} of routes) {
    if (road==='tai-po') {
      villageMedian(points.filter(p=>p.d<=52),1,(a,b,c,d)=>sides.quad(a,b,c,d,0xf8fafb));
    }
    for(let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i];
      if(width>0) roadbed.quad(at(a,-a.half),at(a,a.half),at(b,-b.half),at(b,b.half));
      else verges.quad(at(a,-a.half),at(a,a.half),at(b,-b.half),at(b,b.half),0xcfc4b0);
      const main=road==='tai-po';
      const arm=(road==='lai-ping-road' && b.d<48) || (road==='tai-po-mei' && b.d<26);
      if((main && b.d>52) || arm) dash(sides,a,b,main);
      for(const sign of [-1,1]) {
        const u=sign<0?a.left:a.right, v=sign<0?b.left:b.right;
        const e=sign*(a.half+u), f=sign*(b.half+v);
        const p=at(a,e), q=at(b,f);
        if(onWestRoad((p[0]+q[0])/2,(p[2]+q[2])/2,.45,road)) continue;
        // The Chek Nai Ping arm shares the first part of the merge.
        if(main && sign===1 && a.d<21) continue;
        if(main || arm) {
          const stripe=(inset,thickness,tint)=>{
            const x=sign*(a.half-inset), z=sign*(b.half-inset);
            sides.quad(at(a,x-thickness,.07),at(a,x+thickness,.07),
              at(b,z-thickness,.07),at(b,z+thickness,.07),tint);
          };
          if(main) stripe(.31,.17,0xf8fafb);
          else for(const inset of [.16,.39]) stripe(inset,.06,0xe0b423);
        }
        if(width>0) {
          const high=u>.5 ? .13 : .055;
          const l=at(a,sign*a.half), r=at(b,sign*b.half);
          const left=at(a,sign*a.half,high), right=at(b,sign*b.half,high);
          p[1]+=high;
          q[1]+=high;
          sides.quad(l,left,r,right,0xb1a794);
          if(sign<0) verges.quad(p,left,q,right,0xccc7b9);
          else verges.quad(left,p,right,q,0xccc7b9);
        }
        const base=([x,y,z])=>[x,Math.min(y,grade(x,z))-.45,z];
        sides.quad(p,base(p),q,base(q),0x9d9181);
      }
    }
  }
  const stone=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,roughness:.95});
  sides.finish(site,'western-retaining-walls',stone);
  const decks=[roadbed.finish(site,'western-asphalt'),verges.finish(site,'western-paving',stone)];
  // The spatial index accepts scene coordinates independently of rendering.
  const [x,z]=project(0,0);
  for(const g of decks) {
    const pos=g.getAttribute('position').clone();
    for(let i=0;i<pos.count;i++) pos.setXYZ(i,x+scale*pos.getX(i),scale*pos.getY(i),z+scale*pos.getZ(i));
    surfaces?.add({attributes:{position:pos},index:g.index},'path');
  }
  return routes.map(({points})=>points.map(({x,z,step=0,nx,nz})=>[x-step*nz,z+step*nx]));
}
