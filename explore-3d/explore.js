import { onExitBFloor, recessExitBPad } from './scene/university-exit-b.js';
import { stationDrop, stationPoint } from './landmarks/station-datum.js';
import { placeStationLayers } from './landmarks/station-placement.js';
import { inLake, shore } from './landmarks/lake-site.js';
import { lakeWalls } from './landmarks/lake.js';
/**
 * Interactive explorer for the approved Rev 91 GBAEC 2027 walkthrough world.
 * Reuses the Rev 91 walkthrough scene in ./scene/walkthrough.js; video rendering stays on renderAt().
 */
import * as THREE from 'three';
import { inBackground, yieldMap } from './progressive.js';
import { firstView } from './first-view.js';
import { bindMapControls, mapHint } from './map-controls.js';
import { bindGroundControls } from './ground-controls.js';
import { bindDaylight, daylight } from './daylight.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  init,
  getMeta,
  getExploreRuntime,
  applyExploreScene,
  prepareCorridor,
  cameraPose as authoredPose,
  renderExplore,
} from './scene/walkthrough.js?station=14';
import { addConnectionsSteps, hillsideWalks, indexLandings, journeySurface } from './campus-links.js';
import { createSurfaces } from './campus-surfaces.js?bridges=3';
import { belowChungChiBank } from './landmarks/chung-chi-stream.js';
import { buildCampus, clearHaddonCaveSceneIntrusions, campusExtent, surveyToScene, sceneToSurvey } from './campus.js';
import { addStopCanopies } from './landmarks/stop-canopies.js';
import { LINGNAN_SIGNATURE } from './landmarks/lingnan-statue.js';
import { createLowerCampusLandmarks } from './landmarks/lower-campus.js';
import { createCentralUpperLandmarks } from './landmarks/central-upper.js';
import { buildClinic } from './landmarks/clinic.js';
import { createChungChiAcademicLandmarks, gradeHoSinHangEntrance } from './landmarks/chung-chi-academic.js';
import { createOutdoorArt, isOutdoorArt } from './landmarks/outdoor-art.js?art=8';
import { UNITED_CASCADE, createNaUcLandmarks, NA_UC_EXCLUSIONS, NEW_ASIA_BUILDINGS, humanitiesBlocked, humanitiesRecess } from './landmarks/na-uc-colleges.js';
import { mongStairPoint } from './landmarks/mong-hillside.js';
import { newAsiaStepsBlocked } from './landmarks/na-steps.js';
import { centreBlocked } from './landmarks/na-centre.js';
import { southStepsBlocked } from './landmarks/na-south.js';
import { forecourtBlocked } from './landmarks/na-forecourt.js';
import { naGroundsBlocked } from './landmarks/na-grounds.js';
import { HARMONY_Y } from './landmarks/na-terrain.js';
import { naPavilionBlocked } from './landmarks/na-pavilion.js';
import { createShawWestLandmarks, gradeShawHallForecourt } from './landmarks/shaw-west.js';
import { WATER_LANDING } from './landmarks/east-campus.js';
import { createShuttleTour } from './shuttle-tour.js';
import { createCampusRoutesLayer } from './routes-layer.js?ground=2';
import { applyCampusEnvironment, finishCampusEnvironment, updateCampusAtmosphere } from './campus-environment.js?rocks=33';
import { createCampusRoadsSteps, makeBuildingClearance, roadSurfaceClearance } from './campus-roads.js?roads=55';
import { createRedBridge, RED_BRIDGE_WALLS, RED_BRIDGE_PATHS, redBridgeClearance } from './red-bridge.js';
import { createCampusRailway } from './campus-railway.js?station=9';
import { createCampusHighways, onTolo, pierFootprints } from './campus-highways.js';
import {
  createHarbourCuhkExteriors,
  harbourIdsCoveredByExclusions,
  HARBOUR_EXTERIOR_DATA,
} from './landmarks/harbour-exteriors.js';
import { LOWER_CAMPUS_EXCLUSIONS, YIA_WEST_BASE, ARCHITECTURE_BASE } from './landmarks/lower-campus.js';
import { CENTRAL_UPPER_EXCLUSIONS } from './landmarks/central-upper.js';
import { CHUNG_CHI_ACADEMIC_EXCLUSIONS } from './landmarks/chung-chi-academic.js';
import {
  SHAW_WEST_EXCLUSIONS,
  MORNINGSIDE_BASES,
  LWS_BASES,
  HYATT_SHA_TIN, HYATT_BASE,
  CUHK_MEDICAL_CENTRE,
} from './landmarks/shaw-west.js';
import { createScienceParkLandmarks } from './landmarks/science-park.js';
import * as ScienceParkModule from './landmarks/science-park.js';
import { stations, stationLift } from './station-walks.js';
import { createCampusCycleTrack } from './campus-cycle-track.js';
import * as CycleTrackModule from './campus-cycle-track.js';
import { batchStaticGroup, batchStaticRootsSteps } from './static-batch.js';
import { addFleetDetail } from './campus-motion.js?station=6';
import { createPlaceCard } from './place-card.js';
import { pickPath, nearestPath } from './map-walk.js?walk=3';
import { buildPassages } from './bridge-passages.js?indoor=13';
import { createWalkWalls } from './walk-walls.js?bridges=1';
import { placeId, walkingStart } from './building-planner.js';
import { buildings, buildingName, bindBuildingSearch } from './building-directory.js';
import { carParks } from './car-parks.js';
import scienceParkExteriors from './data/science-park-exteriors.json' with { type: 'json' };
import { attribute, initLanguage, onLanguageChange, t, translated, write } from './language.js';

initLanguage();
const SCIENCE_PARK_EXCLUSIONS = ScienceParkModule.SCIENCE_PARK_EXCLUSIONS || [];
const CYCLE_TRACK_EXCLUSIONS = CycleTrackModule.CYCLE_TRACK_EXCLUSIONS || [];

/** Survey rings that roads must not enter once OSM footprints are replaced by landmarks. */
const ROAD_CLEARANCE_SKIP_IDS = new Set([
  'hong-kong-science-park',
  'hkstp-phase-1',
  'hkstp-phase-2',
  'hkstp-phase-3',
  'hkstp-golden-egg-plaza',
  'hkstp-central-lake',
  'hkstp-atrium-link',
  'hkstp-waterfront-pavilion',
  'hkstp-grand-plaza',
  'haddon-cave-field',
  // The old east canopy box lies 150 m from YIA, across Station Road.
  'yia-canopy-east',
  // College exclusion polygons are larger than the surveyed halls and would
  // clip University Avenue and the west service road. Hall rings still clear.
  'sh-ho-college',
  'morningside-college',
]);

function ringAreaM2(ring) {
  if (!ring || ring.length < 3) return 0;
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) * 0.5;
}

const newAsiaSites = new Set(['cuhk-harmony', 'cuhk-amphitheatre', 'cuhk-new-asia-clock', 'cuhk-new-asia-water-tower']);

function collectRoadClearanceRings() {
  const rings = [];
  const push = (id, ring, opts = {}) => {
    if (!ring || ring.length < 3) return;
    if (id && ROAD_CLEARANCE_SKIP_IDS.has(id)) return;
    // Skip park-scale / sports-field boxes that would wipe legitimate roads.
    // Explicit landmark build rings (Hyatt, CUHKMC) may exceed the soft cap.
    if (!opts.force && ringAreaM2(ring) > 12000) return;
    rings.push({ id: id || 'clearance', r: ring, replaces: opts.replaces, blocksWalks: opts.blocksWalks });
  };

  // Use the constructed outlines for the research centre and residences.
  // Offset copies reach into the surrounding service lanes.
  const surveyCopies = {
    'cuhk-shanghai-fraternity-association-research-services-centre': [160, 341],
    'cuhk-u-c-staff-residence': [159, 295],
    'cuhk-chan-chun-ha-hostel': [37, 43, 290],
    'cuhk-university-residence-no-10': [44, 303],
    'cuhk-university-residence-no-11': [84, 304],
    'cuhk-university-residence-no-12': [50, 302],
    'cuhk-university-residence-no-13': [74, 300],
    'cuhk-university-residence-no-14': [92, 157, 309],
    'cuhk-university-residence-no-15': [95, 301],
  };
  for (const b of HARBOUR_EXTERIOR_DATA.buildings || []) {
    // The New Asia points of interest have approximate selection boxes,
    // not building walls. The actual pool, clock and stands block walking.
    if (newAsiaSites.has(b.id)) continue;
    // The custom gallery at Lee Woo Sing spans the entrance drive.
    if (b.id === 'cuhk-lee-woo-sing') continue;
    // Use the fitted annex outline below. The rounded roof corners
    // otherwise extend into the southern stair at S1708 and S1713.
    if (b.id === 'cuhk-leung-kau-kui-building') continue;
    // Use the roofs and raised terraces for pedestrian clearance. A
    // selection box can include public walkways and open courtyards.
    // The medical teaching wing is already drawn from the survey. Its
    // offset campus copy reaches north into Central Avenue at the bend.
    const medicalWing = b.id === 'cuhk-choh-ming-li-basic-medical-sciences-building';
    push(b.id, b.roofSurvey, {
      // The chapel roof also spans two open stairs. As at the other recessed entrances,
      // use the actual walls and columns for collisions.
      blocksWalks: !['cuhk-chapel', 'cuhk-health-centre', 'cuhk-yasumoto', 'cuhk-architecture', 'cuhk-hyatt-sha-tin'].includes(b.id),
      replaces: medicalWing ? [173, 274] : surveyCopies[b.id],
    });
  }
  // 391 contains both offset west towers. Keep the two surveyed
  // envelopes active along Chong San Road instead of the combined copy.
  const parkCopies = {
    'tech-base12e': [316], 'tech-12e': [317],
    'tech-base16e': [318], 'tech-16e': [319],
    'tech-2w': [323], 'tech-3w': [329], 'tech-6w': [330],
    'tech-8w': [349],
    'tech-9w': [324], 'tech-11w': [325],
    'tech-base12w': [371], 'tech-12w': [374],
    'tech-2e': [332], 'tech-19w': [389, 391], 'tech-17w': [390],
  };
  for (const s of scienceParkExteriors.sites || []) {
    if (s.kind === 'plaza') {
      push(s.id, ScienceParkModule.GRAND_PLAZA, { blocksWalks: true });
      continue;
    }
    if (s.kind === 'egg') {
      push(s.id, ScienceParkModule.EGG_PLAZA, { blocksWalks: true });
      push('egg-annex', ScienceParkModule.EGG_ANNEX, { blocksWalks: true });
      continue;
    }
    if (s.kind === 'link') {
      push(s.id, ScienceParkModule.atriumRoof(s.ring), { blocksWalks: true });
      continue;
    }
    if (s.id === 'tech-17w') {
      for (const ring of ScienceParkModule.WEST_ARCADE_BASES) {
        push(s.id, ring, { replaces: parkCopies[s.id], blocksWalks: true });
      }
      continue;
    }
    // East and west offices and their solid podiums occupy the
    // full footprint at grade. Leave elevated links and public plazas open.
    push(s.id, s.ring, {
      // The surveyed 12W podium is larger than the default area cap.
      force: s.id === 'tech-base12w',
      blocksWalks: /^tech-(base)?[0-9]+[ew]$/.test(s.id),
      replaces: parkCopies[s.id],
    });
  }

  // Keep the high block mask. The other two wings span a covered
  // service road, so only their footings obstruct ground-level travel.
  for (const { id, ring, replaces } of MORNINGSIDE_BASES) {
    push(id, ring, { replaces, blocksWalks: true });
  }
  push('hkstp-amphitheatre', ScienceParkModule.AMPHITHEATRE_ROOF, { replaces: [392] });
  push('hyatt-sha-tin', HYATT_SHA_TIN?.ring, { force: true });
  push('cuhk-medical-centre', CUHK_MEDICAL_CENTRE?.ring, { force: true });

  for (const item of [
    ...LOWER_CAMPUS_EXCLUSIONS,
    ...CENTRAL_UPPER_EXCLUSIONS,
    ...CHUNG_CHI_ACADEMIC_EXCLUSIONS,
    ...NA_UC_EXCLUSIONS,
    ...SHAW_WEST_EXCLUSIONS,
  ]) {
    if (!item) continue;
    // The rectangular label exclusion cuts the CYT east loop in two.
    // The curved hotel and harbour survey masks above remain active.
    if (item.id === 'hyatt-sha-tin' && HYATT_SHA_TIN?.ring) continue;
    if (item.id === 'lee-woo-sing-college') {
      for (const base of LWS_BASES) push(item.id, base, { replaces: item.buildingIds, blocksWalks: true });
      continue;
    }
    const ring = item.roadRing || item.surveyRing || item.ring;
    if (ring) push(item.id, ring, {
      replaces: item.replacesRoadMask ? item.buildingIds : undefined,
      blocksWalks: item.blocksWalks,
    });
    else if (item.surveyBox && item.surveyBox.length === 4) {
      const [e0, s0, e1, s1] = item.surveyBox;
      push(item.id, [[e0, s0], [e1, s0], [e1, s1], [e0, s1]]);
    }
  }
  return rings;
}

const EYE = 1.62;
const GUIDE_END = 90;
const LIFT_SWITCH_T = 46.4;

const WAYPOINTS = [
  {
    id: 'overview',
    kicker: 'Map',
    title: 'University Station overview',
    help: mapHint(),
    scene: 'route',
    t: 0.7,
    orbit: { pos: [92, 108, -48], look: [-4, 2, 16], fov: 50 },
    walk: { t: 0.7 },
  },
  {
    id: 'station',
    kicker: 'Step 1',
    title: 'University Station & Exit B',
    help: 'Ground view starts at the top of the Exit B steps, facing the fare gates. The ramp is to the left.',
    scene: 'route',
    t: 10.6,
    orbit: { pos: [-4.4, 5.3, -5.2], look: [-18.7, 1.3, -10.2], fov: 54 },
    // Keep the entry lane heading. The nearest path runs across the steps.
    walk: { pos: [-14.85, 1.06, -11.05], look: [-20.78, .77, -12.5], fov: 65, onDeck: true },
  },
  {
    id: 'interchange',
    kicker: 'Step 1',
    title: 'Bus / Minibus / Taxi Interchange',
    help: 'Covered interchange between Exit B and the walk to Cheng Yu Tung Building.',
    scene: 'route',
    t: 12.4,
    orbit: { pos: [7, 54, 47], look: [10, 0, 22], fov: 52 },
    walk: { t: 12.4 },
  },
  {
    id: 'walk',
    kicker: 'Step 1',
    title: 'Covered Walk to Cheng Yu Tung Building',
    help: 'Covered walk from the interchange toward the Cheng Yu Tung Building entrance.',
    scene: 'route',
    t: 21.0,
    orbit: { pos: [-33, 19, 24], look: [-5, 5, 29], fov: 52 },
    walk: { t: 21.0 },
  },
  {
    id: 'lobby',
    kicker: 'Step 2',
    title: 'Cheng Yu Tung Building Entrance & Ground-Floor Lobby',
    help: 'Cheng Yu Tung Building entrance and compact ground-floor lobby.',
    scene: 'route',
    t: 35.0,
    orbit: { t: 35.0 },
    walk: { t: 35.0 },
  },
  {
    id: 'lift',
    kicker: 'Step 2',
    title: 'Lift Lobby & Cabin',
    help: 'Lift lobby and cabin. The lift goes to 9/F; only floor 9 is lit.',
    scene: 'route',
    t: 46.0,
    orbit: { t: 46.0 },
    walk: { t: 46.0 },
  },
  {
    id: 'floor9',
    kicker: 'Step 3',
    title: '9/F Lobby & Corridor',
    help: 'Ninth-floor lobby, department plaque, and corridor toward Room 928.',
    scene: 'corridor',
    t: 53.2,
    orbit: { t: 53.2 },
    walk: { t: 53.2 },
  },
  {
    id: 'room928',
    kicker: '9/F',
    title: 'Room 928',
    help: 'Room 928, Cheng Yu Tung Building · 9/F',
    scene: 'corridor',
    t: 79.2,
    orbit: { t: 79.2 },
    walk: { t: 79.2 },
  },
];

const SCENIC_PRESET_IDS = [
  'cuhk-overview',
  'station-cyt',
  'chungchi',
  'mall',
  'new-asia',
  'harmony',
  'sports',
  'science-park',
  'tolo-cycle',
  'ma-on-shan',
  'tolo-harbour',
  'tai-po',
];

// The hillside links open directly on the approach. Ground view starts on
// the surveyed walking surface, clear of the rails on either side.
function surveyPose([east,south], height, [toEast,toSouth], lookHeight, fov) {
  const [x,z]=surveyToScene(east,south), [u,v]=surveyToScene(toEast,toSouth);
  return {pos:[x,(height-12)*.55,z],look:[u,(lookHeight-12)*.55,v],fov,onDeck:true};
}
// These survey controls straddle the edge of the station datum. Supply
// local camera points so jumpTo can place them with the other route views.
function stationSurveyPose(from,h,to,y,fov) {
  const local=(p,level)=>level+stationDrop(...surveyToScene(...p))/.55;
  return surveyPose(from,local(from,h),to,local(to,y),fov);
}
const CAMPUS_WAYPOINTS = [
  {
    id: 'cuhk-overview',
    kicker: 'Scenic',
    title: 'CUHK campus overview',
    help: mapHint(),
    scene: 'route',
    t: 0.7,
    campus: true,
    scenic: true,
    orbit: { pos: [425, 398, 205], look: [-65, 42, -326], fov: 47 },
    walk: { pos: [210, 18, 40], look: [-80, 22, -180] },
  },
  {
    id: 'station-cyt',
    kicker: 'Scenic',
    title: 'University Station and Cheng Yu Tung Building',
    help: 'University Station, Exit B and Cheng Yu Tung Building.',
    scene: 'route',
    t: 0.7,
    campus: true,
    scenic: true,
    orbit: { pos: [58, 62, -18], look: [-10, 6, 14], fov: 46 },
    walk: { t: 10.6 },
  },
  {
    id: 'hyatt',
    kicker: 'Campus',
    title: 'Hyatt Regency Hong Kong, Sha Tin',
    help: 'Hotel driveway, upper drop-off and covered approach from University Station.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [130, 60, 43], look: [55, 3, 76], fov: 51 },
    walk: { pos: [32.4, 1.82, 60.21], look: [44, 2.94, 61.38], fov: 66 },
  },
  {
    id: 'red-bridge',
    kicker: 'Scenic',
    title: 'Lai Ping Road roundabout',
    help: 'The bungalows below Lai Ping Road, near the junction with Tai Po Road.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-41, 100, 249], look: [-101, 12, 153], fov: 46 },
    walk: { pos: [-93, 9, 142], look: [-99, 9, 146] },
  },
  {
    id: 'chek-nai-ping',
    kicker: 'Scenic',
    title: 'Chek Nai Ping Village',
    help: 'Tai Po Road and the village lanes west of Shaw College.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-511, 218, -239], look: [-560, 76, -398], fov: 50 },
    walk: { pos: [-613, 83, -389], look: [-615, 83, -396] },
  },
  {
    id: 'tai-po-mei',
    kicker: 'Scenic',
    title: 'Tai Po Mei',
    help: 'The hillside between Cheung Shue Tan and Chek Nai Ping.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-421, 220, -479], look: [-643, 66, -622], fov: 49 },
    walk: { pos: [-613, 60, -602], look: [-615, 60, -609] },
  },
  {
    id: 'yia',
    kicker: 'Campus',
    title: 'Yasumoto International Academic Park',
    help: 'Yasumoto International Academic Park on the lower campus above University Station.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [-19, 34, -121], look: [24, 23, -190], fov: 46 },
    walk: { pos: [9, 5.3, -171], look: [17, 9, -182] },
  },
  {
    id: 'pommerenke',
    kicker: 'Chung Chi College',
    title: 'Pommerenke Student Centre',
    help: 'Cross the courtyard or climb the glass-sided stairs to the footbridge.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([509,2121],78,[467,2038],14,51),
    walk: surveyPose([489.7,2044],12.74,[468,2027],14,69),
  },
  {
    id: 'university-station',
    kicker: 'University Station',
    title: 'University Station · Exits A and C',
    help: 'Take the stairs to Platform 1 or follow the passage beside Exit A to the bus interchange.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([523,2402],44,[567,2358],15,49),
    walk: surveyPose([560.36,2368.5],13.9,[563.06,2360.25],14.26,70),
  },
  {
    id: 'exit-d',
    kicker: 'University Station',
    title: 'University Station · Exit D',
    help: 'Take the five steps or the ramp on the right to reach Platform 1.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([611,2197],29,[636,2222],12,46),
    walk: surveyPose([628.8,2216.9],12.12,[641.01,2226.58],12.94,70),
  },
  {
    id: 'station-piazza',
    kicker: 'University Station',
    title: 'Station Piazza',
    help: 'Walk from the shuttle stops across Station Piazza to the covered path at University Station.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([509,2405],48,[544,2356],12.2,49),
    walk: surveyPose([538.5,2356.75],13.85,[551.5,2357.5],13.1,67),
  },
  {
    id: 'station-outlook',
    kicker: 'University Station',
    title: 'Station Piazza lookout',
    help: 'The lookout rises from the west end of Station Piazza. Follow the ramp down to the shuttle stops.',
    scene: 'route', t: .7, campus: true,
    orbit: stationSurveyPose([546,2410],29,[525,2386],7,47),
    walk: stationSurveyPose([540.8,2388.96],9.47,[517.5,2390.36],7.97,72),
  },
  {
    id: 'lingnan',
    kicker: 'Chung Chi College',
    title: 'Lingnan Stadium',
    help: 'Ground view faces the stone characters 崇基. The entrance to the courts is to the right along Station Road.',
    scene: 'route', t: .7, campus: true,
    orbit: stationSurveyPose([519,2364],15.7,[508,2340],5.7,52),
    walk: stationSurveyPose([510.6,2355.4],6.95,[509.1,2347.92],6.38,66),
  },
  {
    id: 'innoport',
    kicker: 'Chung Chi College',
    title: 'InnoPort and Project E',
    help: 'Ground view faces InnoPort reception. The Project E construction site is behind the building.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([614,2453],74,[514,2427],20,39),
    walk: surveyPose([538.5,2444.7],13.68,[527.7,2447.8],14.65,73),
  },
  {
    id: 'ying-lin',
    kicker: 'Chung Chi College',
    title: 'Ying Lin Tang',
    help: 'Climb the wooded steps from Pond Crescent to Ying Lin Tang or follow the pavement to Yasumoto.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([573,2191],87,[626,2080],18,52),
    walk: surveyPose([603.1,2079.18],14.02,[615,2079.46],17.7,66),
  },
  {
    id: 'hui-yeung-shing',
    kicker: 'Chung Chi College',
    title: 'Hui Yeung Shing Building',
    help: 'Approach the glass doors from Chung Chi Road or climb the steps beside Wong Foo Yuan Building.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([406,2305],93,[330,2255],51,54),
    walk: surveyPose([353.6,2266.1],37.53,[346.9,2273.05],38.9,70),
  },
  {
    id: 'sino',
    kicker: 'Chung Chi College',
    title: 'Sino Building',
    help: 'Follow the courtyard steps to Sino Building. The passage to Li Wai Chun Building is on 3/F.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([367,2157],99,[294,2205],51,54),
    walk: surveyPose([307,2176.33],36.06,[291.92,2185.02],41.3,70),
  },
  {
    id: 'moore',
    kicker: 'Chung Chi College',
    title: 'Elisabeth Luce Moore Library',
    help: 'Climb the entrance steps from Pond Crescent or follow the terrace around the library.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([457,2137],54,[433,2066],18,51),
    walk: surveyPose([427.2,2092.9],13.55,[423.35,2085.15],16,69),
  },
  {
    id: 'chungchi',
    kicker: 'Scenic',
    title: 'Lake Ad Excellentiam & Chung Chi',
    help: 'Ground view starts on Crooked Bridge. Follow Philosophy Path to the Arched Bridge and Lions Pavilion.',
    scene: 'route',
    t: 0.7,
    campus: true,
    scenic: true,
    orbit: surveyPose([582,2270],118.5,[517,2130],4.5,48),
    walk: surveyPose([554.5,2169.09],5.61,[570.3,2163.4],5.2,69),
  },
  {
    id: 'sports',
    kicker: 'Scenic',
    title: 'Haddon-Cave & Lingnan Sports Fields',
    help: 'Lingnan Stadium and Sir Philip Haddon-Cave Sports Field on the lower campus.',
    scene: 'route',
    t: 0.7,
    campus: true,
    scenic: true,
    orbit: { pos: [48, 132, 18], look: [-24, 10, -196], fov: 47 },
    walk: { pos: [-48, 12, -96], look: [-72, 10, -118] },
  },
  {
    id: 'mall',
    kicker: 'Scenic',
    title: 'University Mall & Gate of Wisdom',
    help: 'University Mall running west through the Gate of Wisdom to the University Library.',
    scene: 'route',
    t: 0.7,
    campus: true,
    scenic: true,
    orbit: { pos: [-168, 92, -400], look: [-300, 52, -384], fov: 46 },
    walk: { pos: [-220, 58, -350], look: [-280, 52, -386] },
  },
  {
    id: 'science-eng',
    kicker: 'Campus',
    title: 'Science Centre & Engineering',
    help: 'Science Centre courtyard with Ho Sin-Hang and William M.W. Mong Engineering.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [-48, 132, -228], look: [-168, 54, -338], fov: 48 },
    walk: { pos: [-150, 56, -300], look: [-168, 52, -338] },
  },
  {
    id: 'new-asia',
    kicker: 'Scenic',
    title: 'New Asia College',
    help: 'Climb either side of the amphitheatre to reach the library courtyard.',
    scene: 'route',
    t: 0.7,
    campus: true,
    scenic: true,
    orbit: { pos: [-178.2, 109, -443.9], look: [-132, 72.3, -485.7], fov: 46 },
    walk: { pos: [-135.8, 72.35, -483.5], look: [-135.8, 74.45, -491.3], fov: 62, onDeck: true },
  },
  {
    id: 'harmony',
    kicker: 'Scenic',
    title: 'Pavilion of Harmony',
    help: 'Look across the reflecting pool towards Tolo Harbour.',
    scene: 'route', t: .7, campus: true, scenic: true,
    // Stay west of Chih Hsing Hall. Its north wing rises above the pool.
    orbit: { pos: [-43.45,HARMONY_Y+12.6,-496.7], look: [-41,HARMONY_Y+.05,-506.6], fov: 47 },
  },
  {
    id: 'mong-man-wai',
    kicker: 'Campus',
    title: 'Mong Man Wai Building',
    help: 'Approach the yellow towers from Central Avenue.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-58.8,75,-354.5], look: [-81,60,-402], fov: 51 },
    walk: { pos: [-81.015,45.64,-392.365], look: [-82.5,47.42,-398], fov: 68, onDeck: true },
  },
  {
    id: 'village-path', kicker: 'Campus', title: 'Village Path',
    help: 'Walk beside the rock cutting below Mong Man Wai Building. The maintenance stair is gated.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([593,1782],149,[522,1672],115,51),
    walk: surveyPose([526,1699.2],93.48,[516.5,1696.4],96,70),
  },
  {
    id: 'harmony-steps', kicker: 'Campus', title: 'Pavilion of Harmony hillside steps',
    help: 'Ground view starts on the landing between Grace Tien Hall and the Pavilion of Harmony.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([593.56,1521.55],133.82,[589.22,1518.73],134.28,64),
    walk: surveyPose([591.70,1520.34],134.06,[589.40,1518.85],134.62,68),
  },
  {
    id: 'mong-man-wai-steps', kicker: 'Campus', title: 'Mong Man Wai Building side stair',
    help: 'Ground view starts beside the centre rail on New Asia Circle.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose(mongStairPoint(-1.34,6.25),136.65,mongStairPoint(0,-1),136.32,57),
    walk: surveyPose(mongStairPoint(.55,1.15),135.97,mongStairPoint(.55,-2.52),136.69,68),
  },
  {
    id: 'leung-kau-kui', kicker: 'Campus', title: 'Leung Kau Kui Building',
    help: 'Ground view faces the main entrance steps at the bend in Central Avenue.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([-105,1647],161,[-170,1687],120,49),
    walk: surveyPose([-165.5,1695.5],117.22,[-168.6,1695.5],116.94,94),
  },
  {
    id: 'lee-shau-kee', kicker: 'Campus', title: 'Lee Shau Kee Building',
    help: 'Climb the steps from Library Boulevard to the lift lobby for the United College bridge.',
    scene: 'route', t: .7, campus: true,
    orbit: surveyPose([0,1790],191,[-56,1739],124,49),
    walk: surveyPose([-32.8,1710.31],105.74,[-43.52,1710.31],107.75,66),
  },
  {
    id: 'central-avenue',
    kicker: 'Campus',
    title: 'Central Avenue',
    help: 'The rock cutting and stairs up to United Road. Ground view starts at the foot of the stairs.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-356.4,112,-383.95], look: [-352,60,-419.15], fov: 56 },
    walk: { pos: [-373.34,52.70,-411.505], look: [-367.4,55.31,-411.605], fov: 66, onDeck: true },
  },
  {
    id: 'health-centre',
    kicker: 'Campus',
    title: 'University Health Centre',
    help: 'Walk from the Clinic Road roundabout to the covered entrance.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-21,57.16,-410.9], look: [-29.7,35.16,-378.45], fov: 51 },
    walk: { pos: [-23.32,34.33,-385.93], look: [-22.99,34.62,-381.2], fov: 66, onDeck: true },
  },
  {
    id: 'clinic-steps',
    kicker: 'Campus',
    title: 'University Health Centre steps',
    help: 'Descend the west steps and follow the lower path around the clinic to return to Clinic Road.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-58.3,56.4,-368.2], look: [-44.6,33.6,-372.2], fov: 51 },
    walk: { pos: [-49.51,34.44,-376.525], look: [-47.33,33.61,-373.72], fov: 66, onDeck: true },
  },
  {
    id: 'engineering-bridge',
    kicker: 'Campus',
    title: 'Engineering Bridge',
    help: 'Cross the bridge to Lady Shaw Building or take the stairs up to the Science Centre.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-174,57.23,-322], look: [-192,41.53,-335], fov: 55 },
    walk: { pos: [-188.925,42.471,-326.2], look: [-188.925,42.35,-334.285], fov: 66, onDeck: true },
  },
  {
    id: 'museum-steps',
    kicker: 'Campus',
    title: 'Art Museum steps',
    help: 'Climb the steps beside Lady Shaw Building from University Avenue.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-273,73,-301], look: [-244.2,41,-336], fov: 52 },
    walk: { pos: [-231.979,40.799,-330.9025], look: [-231.561,41.39,-334.4], fov: 66, onDeck: true },
  },
  {
    id: 'museum-avenue',
    kicker: 'Campus',
    title: 'University Avenue at the Art Museum',
    help: 'Ground view starts on the pavement opposite Lo Kwee Seong Pavilion. Follow the steps down to Alumni Trail.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-256.85,111,-270.65], look: [-261.8,42,-329.5], fov: 45 },
    walk: { pos: [-235.73,41.94,-326.255], look: [-240.13,46.9,-332.9], fov: 66, onDeck: true },
  },
  {
    id: 'chung-chi-stream',
    kicker: 'Campus',
    title: 'Little Bridge and the Chung Chi stream',
    help: 'Ground view starts on Little Bridge facing the cascade. The stream runs beneath Chung Chi Road to the water-lily pond.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-109.45,113,-207.95], look: [-183.70,12,-189.25], fov: 48 },
    walk: { pos: [-211.48,19.30,-204.375], look: [-215.55,16.77,-206.13], fov: 66, onDeck: true },
  },
  {
    id: 'chapel',
    kicker: 'Campus',
    title: 'Chung Chi College Chapel',
    help: 'Ground view starts below the lawn steps. The main chapel entrance is under the canopy on the uphill side of Chapel Road.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-180.95, 29.7, -157.95], look: [-202.95, 16.5, -169.45], fov: 48 },
    walk: { pos: [-188.49, 12.9008, -168.6302], look: [-196.7721, 16.225, -169.5943], fov: 72, onDeck: true },
  },
  {
    id: 'chung-chi-pond',
    kicker: 'Campus',
    title: 'Chung Chi water-lily pond',
    help: 'Climb the three short flights to the lawn. Follow the path across the lawn and turn left down the steps to the pond.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-143,30,-146], look: [-152,6,-166], fov: 53 },
    walk: { pos: [-156.552,6.33,-158.0925], look: [-152.14,6.91,-159.97], fov: 66, onDeck: true },
  },
  {
    id: 'alumni-steps',
    kicker: 'Campus',
    title: 'Alumni Trail steps',
    help: 'Ground view starts at the Alumni Trail junction facing uphill towards University Avenue.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-224,69,-301], look: [-253,34,-315], fov: 51 },
    walk: { pos: [-251.416,35.706,-316.6905], look: [-257.13,37.15,-318.51], fov: 66, onDeck: true },
  },
  {
    id: 'library-boulevard',
    kicker: 'Campus',
    title: 'Library Boulevard',
    help: 'Follow Library Boulevard past Tin Ka Ping Building to Central Avenue.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-355.3,85,-312.45], look: [-361.9,48,-381.2], fov: 39 },
    walk: { pos: [-367.125,48.79,-375.0125], look: [-365.475,49.99,-385.05], fov: 66, onDeck: true },
  },
  {
    id: 'library-court',
    kicker: 'Campus',
    title: 'University Library steps',
    help: 'Climb the two flights beside University Library to the gardens on University Mall.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-376.2,105,-365.25], look: [-325.6,47,-368.55], fov: 40 },
    walk: { pos: [-323.125,47.935,-368.385], look: [-313.125,48.935,-368.385], fov: 66, onDeck: true },
  },
  {
    id: 'united-road',
    kicker: 'Campus',
    title: 'United Road',
    help: 'The shuttle stop, hillside walk and steps above Central Avenue.',
    scene: 'route', t: .7, campus: true,
    orbit: { pos: [-233.75,125,-449.4], look: [-296.45,69.4,-448.3], fov: 49 },
    walk: { pos: [-293.7,70.8,-434.11], look: [-303,70.65,-433.4], fov: 66, onDeck: true },
  },
  {
    id: 'united-shaw',
    kicker: 'Campus',
    title: 'United & Shaw Colleges',
    help: 'United College and Shaw College on the western hilltops.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [-248, 172, -392], look: [-418, 76, -538], fov: 50 },
    walk: { pos: [-320, 78, -500], look: [-400, 74, -540] },
  },
  {
    id: 'colleges',
    kicker: 'Campus',
    title: 'New Asia / United / Shaw viewpoints',
    help: 'Hilltop colleges: New Asia, United College and Shaw College.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [-210, 176, -390], look: [-360, 72, -560], fov: 50 },
    walk: { pos: [-300, 78, -520], look: [-360, 74, -588] },
  },
  {
    id: 'science-park',
    kicker: 'Scenic',
    title: 'Science Park & Golden Egg',
    help: 'Hong Kong Science Park waterfront and the Golden Egg auditorium.',
    scene: 'route',
    t: 0.7,
    campus: true,
    scenic: true,
    orbit: { pos: [88, 58, -860], look: [27.5, 11, -810], fov: 44 },
    walk: { pos: [70, 10, -760], look: [28, 12, -810] },
  },
  {
    id: 'ma-on-shan',
    kicker: 'Scenic',
    title: 'Ma On Shan waterfront',
    help: 'Ma On Shan Promenade across Tolo Harbour from CUHK.',
    scene: 'route',
    t: 0.7,
    campus: true,
    scenic: true,
    orbit: { pos: [279, 192, -196], look: [803, 29, -520], fov: 47 },
    harbour: { start: [1983.7,1675], walkName: 'Ma On Shan Promenade' },
  },
  {
    id: 'tolo-cycle',
    kicker: 'Scenic',
    title: 'Tolo Harbour Cycling Track & Ma On Shan',
    help: 'Tolo Harbour cycling track looking across the water to Ma On Shan.',
    scene: 'route',
    t: 0.7,
    campus: true,
    scenic: true,
    orbit: { pos: [175, 20, -275], look: [255, 5, -345], fov: 54 },
    walk: { pos: [188, 6, -292], look: [248, 4, -338] },
  },
];

const ALL_WAYPOINTS = WAYPOINTS.concat(CAMPUS_WAYPOINTS);
const northViews = [];
let waterfront, rail, destinations;

const WATERFRONT_VIEW_IDS = new Set([
  'science-park', 'golden-egg', 'grand-plaza', 'cwc',
  'ma-on-shan', 'tolo-cycle', 'cycle-track',
  'tolo-harbour', 'tolo', 'tai-po',
]);
let harbourReady = false;
let harbourStream = null;
let pendingHarbourJump = null;
let campusCoast = null;
let bindHarbourPlaces = () => {};

function campusHasView(id) {
  return ALL_WAYPOINTS.some(wp => wp.id === id);
}

function needsHarbourView(id) {
  if (!id || isOutdoorArt(id)) return false;
  if (WATERFRONT_VIEW_IDS.has(id)) return true;
  return !campusHasView(id);
}

// Keep the large harbour and town surveys out of the initial module graph.
// Waterfront deep links still pull them before the first camera is set.
async function loadCampusCoast() {
  campusCoast ??= await import('./campus-coastline.js?shore=7');
  return campusCoast;
}

async function loadWaterfront() {
  const [coast, views, walks, trains] = await Promise.all([
    loadCampusCoast(), import('./harbour-views.js'),
    import('./tolo-harbour.js'), import('./mtr-ride.js'),
  ]);
  destinations = views;
  waterfront = walks;
  rail = trains;
  if (!northViews.length) {
    northViews.push(...views.harbourViews, ...views.districtViews, ...views.taiPoEstates, ...views.maOnShanViews);
    CAMPUS_WAYPOINTS.push(...northViews);
    ALL_WAYPOINTS.push(...northViews);
  }
  return coast;
}

const LABELS = {
  route: [
    // Anchors follow the Rev 91 structures in walkthrough.js.
    { id: 'station', text: 'Exit B', pos: [-18.1, 3.3, -10.5], aerial: true, priority: 3 },
    { id: 'interchange', text: 'Bus / minibus / taxi', pos: [1.2, 6.2, 23.4], aerial: true, priority: 4 },
    { id: 'walk', text: 'Covered walk', pos: [-18.4, 5.2, 22.2], aerial: true, priority: 5 },
    { id: 'lobby', text: 'Cheng Yu Tung Building entrance', pos: [1.85, 7.6, 47.65], aerial: true, priority: 6 },
    { id: 'lobby', text: 'G/F lobby', pos: [2.4, 4.6, 48.9], interior: true, priority: 8 },
    { id: 'lift', text: 'Lift lobby', pos: [5.1, 4.4, 58.3], interior: true, priority: 9 },
  ],
  corridor: [
    { id: 'floor9', text: '9/F lobby', pos: [0, 3.1, -2.4], interior: true, priority: 2 },
    { id: 'floor9', text: 'Corridor', pos: [-14, 2.8, -1.2], interior: true, priority: 3 },
    { id: 'room928', text: 'Room 928', pos: null, fromT: 70.6, interior: true, priority: 1 },
  ],
};

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let live = !motionPreference.matches;
try {
  const saved = localStorage.getItem('cuhk-motion');
  if (saved !== null) live = saved === 'on';
} catch { /* Private browsing can restrict storage. */ }

const state = {
  mode: 'orbit',
  sceneKey: 'route',
  sceneT: 0.7,
  waypointId: 'overview',
  labelsOn: true,
  routeOn: false,
  shuttleOn: false,
  playing: false,
  guideT: 0,
  flying: false,
  yaw: 0,
  pitch: 0,
  keys: new Set(),
  stick: {x:0, z:0, run:false},
  lastTs: 0,
};

let runtime = null;
let preview = null;
let controls = null;
let routeLine = null;
let corridorLine = null;
let routeRibbon = null;
let corridorRibbon = null;
let campusRoot = null;
let campusSampler = null;
let sunlight = daylight.morning;
let passages, surfaces, solidWall, pathHeight, nearWall;
let landmarkRoot = null;
let staticBatchRoot = null;
let campusRoutes = null;
let shuttleTour = null;
let harbourRoot = null;
let campusRoads = null;
let campusRailway = null;
let stationBackdrop = null;
let medicalCentre = null;
let highwayRoot = null;
let coastlineRoot = null;
let relief = null;
const hillsideStreets = [...RED_BRIDGE_PATHS];
const [VILLAGE_WEST,VILLAGE_NORTH] = surveyToScene(-925,845);
const [VILLAGE_EAST,VILLAGE_SOUTH] = surveyToScene(-420,2230);
const [CAMPUS_RIM] = surveyToScene(-490,0);
const hasVillage = () => hillsideStreets.length > RED_BRIDGE_PATHS.length;
const westernSlope = z => hasVillage() && z >= VILLAGE_NORTH && z <= VILLAGE_SOUTH;
let cycleTrackRoot = null;
let fly = null;
const EXTENT = campusExtent();
const [HARBOUR_WEST,HARBOUR_NORTH] = surveyToScene(-4700,-3330);
const [HARBOUR_EAST,PAK_SOUTH] = surveyToScene(4650,700);
const [SHATIN_WEST,SHATIN_SOUTH] = surveyToScene(-870,5210);
const [,TOWN_SOUTH] = surveyToScene(0,3790);
const [,RIVER_NORTH] = surveyToScene(0,3000);
const [CUT_WEST,CUT_NORTH] = surveyToScene(420,2840);
const [CUT_EAST] = surveyToScene(780,2840);
const offshore = (x,z) => z>RIVER_NORTH || x > EXTENT.maxX || z < PAK_SOUTH || (x < EXTENT.minX && z < EXTENT.minZ);
const northGround = (x,z) => waterfront ? .55*waterfront.harbourHeight(...sceneToSurvey(x,z)) : 0;
// Beyond the old campus boundary, constrain steps to the actual waterfront
// surfaces. Choose by position so a walker can cross the seam both ways.
// The harbour districts use the same scale for vertical and horizontal
// distances. Ease the eye height into the older campus promenade at the join.
// The staff centre underpass is 2.7 survey metres high. Ease into the
// same scale as the measured steps and guard rails before going under it.
const [centreX,centreZ] = surveyToScene(487,1547);
// The stacked fire escape and recessed lower doors also need the
// 1.62 m eye height, including the approach from the bus stop.
const [humanitiesX,humanitiesZ] = surveyToScene(375,1499);
// These private drives pass under a low solar canopy and a podium.
// Keep a 1.62 m eye in the same survey scale as their clearances.
const [driveX,driveZ] = surveyToScene(381,2712);
const [unitedX,unitedZ] = surveyToScene(99,1625);
const [avenueX,avenueZ] = surveyToScene(60,1677);
const [centralX,centralZ] = surveyToScene(-107,1706);
const [libraryX,libraryZ] = surveyToScene(37,1745);
const [alumniX,alumniZ] = surveyToScene(172,1872);
const [valleyX,valleyZ] = surveyToScene(309,2093);
const [poolStairX,poolStairZ] = surveyToScene(127.48,1872);
const [museumX,museumZ] = surveyToScene(190,1814);
const [engineeringX,engineeringZ] = surveyToScene(298,1807);
const [clinicX,clinicZ] = surveyToScene(594.2,1744.6);
const [harmonyX,harmonyZ] = surveyToScene(562,1517);
const [mongX,mongZ] = surveyToScene(482,1676);
const [courtX,courtZ] = surveyToScene(469,2041);
const [piazzaX,piazzaZ] = surveyToScene(532,2358);
const [portX,portZ] = surveyToScene(523,2418);
const [yingX,yingZ] = surveyToScene(641,2085);
const [lingnanX,lingnanZ] = surveyToScene(505,2250);
const [lakeX,lakeZ] = surveyToScene(514,2178);
const [villageX,villageZ] = surveyToScene(548,1676);
const [teachingX,teachingZ] = surveyToScene(299,2223);
const walkEye = (x,z) => {
  const margin = Math.min(Math.max(Math.abs(x-driveX)-92, Math.abs(z-driveZ)-30),
    2*Math.max(teachingX-x-37, x-teachingX-32, Math.abs(z-teachingZ)-44),
    Math.max(Math.abs(x-courtX)-44, Math.abs(z-courtZ)-33),
    // The west entrances, the unpaid passage and the northern platform
    // share the campus scale with the surveyed Exit B hall and steps.
    Math.max(Math.abs(x+19)-7,Math.abs(z+11)-11),
    // The tunnel turns south through a low lintel between the shops.
    // Cover the gap between the A-side plaza and the lower B forecourt.
    Math.max(Math.abs(x+25)-18,Math.abs(z+27)-7),
    // Keep the survey-scale eye all the way to both InnoPort doors.
    Math.max(Math.abs(x-portX)-19,Math.abs(z-portZ)-30),
    Math.max(piazzaX-x-15, x-piazzaX-49, piazzaZ-z-29, 2*(z-piazzaZ-12)),
    Math.max(Math.abs(x-1)-24, -140-z, z+66),
    Math.max(Math.abs(x+19)-17, -90-z, z+45),
    Math.max(Math.abs(x-yingX)-31,Math.abs(z-yingZ)-31),
    Math.max(Math.abs(x-lingnanX)-32,Math.abs(z-lingnanZ)-67),
    // The lake footways, bridge rails and pavilion share the survey scale.
    Math.max(lakeX-x-68,x-lakeX-56,Math.abs(z-lakeZ)-62),
    // Keep a 1.62 m eye through the trees all the way to Grace Tien Hall.
    Math.max(harmonyX-x-11, x-harmonyX-30, Math.abs(z-harmonyZ)-9),
    Math.max(Math.abs(x-mongX)-17, Math.abs(z-mongZ)-31),
    // Follow Village Path as it turns north around the cut.
    Math.max(Math.abs(x-villageX)-26, Math.abs(z-villageZ)-24,
      Math.abs(x-villageX+z-villageZ)-14),
    // Match the handrails on both sides of University Avenue. Blend
    // back to the indoor camera before the Ho Sin-Hang passage.
    Math.max(Math.abs(x-museumX)-16, Math.abs(z-museumZ)-14),
    Math.max(Math.abs(x-engineeringX)-13, Math.abs(z-engineeringZ)-24),
    Math.max(Math.abs(x-clinicX)-31, Math.abs(z-clinicZ)-18),
    Math.max(Math.abs(x-unitedX)-39, Math.abs(z-unitedZ)-29),
    // Use the real-scale eye down the full Central Avenue stair.
    2*Math.max(Math.abs(x-avenueX)-57.5, Math.abs(z-avenueZ)-12),
    // Keep a 1.62 m eye beneath the Leung canopies, Lee west
    // gallery and both floors of the east lift and bridge.
    Math.max(Math.abs(x-centralX)-48,Math.abs(z-centralZ)-39),
    Math.max(2*(libraryX-x-39), x-libraryX-45, Math.abs(z-libraryZ)-28),
    // The wooded stairs and their handrails use survey metres too.
    Math.max(Math.abs(x-alumniX)-16, Math.abs(z-alumniZ)-20),
    // Keep the full lawn approach inside the survey-scale eye region,
    // including the low turning point beside the catchpit.
    Math.max(Math.abs(x-valleyX)-45, valleyZ-z-31, z-valleyZ-33.5),
    Math.max(Math.abs(x-poolStairX)-4, Math.abs(z-poolStairZ)-8),
    Math.max(Math.abs(x-centreX)-13, Math.abs(z-centreZ)-11),
    Math.max(Math.abs(x-humanitiesX)-37, Math.abs(z-humanitiesZ)-12));
  if (margin < 8) return EYE*(.55+.45*THREE.MathUtils.smoothstep(margin,0,8));
  if (x>EXTENT.maxX || z>RIVER_NORTH) return .55*EYE;
  if (z>RIVER_NORTH-40) return EYE*(.55+.45*(RIVER_NORTH-z)/40);
  return EYE*(1-.45*THREE.MathUtils.clamp((EXTENT.minZ-z)/45,0,1));
};
// The original Yau King Lane mesh continues past the campus walking
// bounds. Keep its exact kerbs and footways available across the join.
const [LANE_WEST,LANE_NORTH] = surveyToScene(-428,776);
const [LANE_EAST,LANE_SOUTH] = surveyToScene(-390,806);
function yauKingFloor(x,z) {
  if (x<LANE_WEST || x>LANE_EAST || z<LANE_NORTH || z>LANE_SOUTH) return -Infinity;
  return Math.max(surfaces.height(x,z,Infinity,'campus-roads'),
    surfaces.height(x,z,Infinity,'campus-sidewalks'),surfaces.height(x,z,Infinity,'campus-curbs'));
}
const harbourWalk = (x,z) => x>EXTENT.maxX || z<EXTENT.minZ+8 || z>RIVER_NORTH;
const raycaster = new THREE.Raycaster();
const down = new THREE.Vector3(0, -1, 0);
const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();

const els = {
  viewport: document.getElementById('viewport'),
  labels: document.getElementById('label-layer'),
  loading: document.getElementById('loading'),
  drawer: document.getElementById('control-drawer'),
  drawerToggle: document.getElementById('drawer-toggle'),
  drawerClose: document.getElementById('drawer-close'),
  list: document.getElementById('waypoint-list'),
  help: document.getElementById('mode-help'),
  labelsBtn: document.getElementById('toggle-labels'),
  shuttleBtn: document.getElementById('toggle-shuttle'),
  directions: document.getElementById('directions'),
  guideBar: document.getElementById('guide-bar'),
  playBtn: document.getElementById('guide-play'),
  scrub: document.getElementById('guide-time'),
  clock: document.getElementById('guide-clock'),
  walkPad: document.getElementById('walk-pad'),
  modeSwitch: document.querySelector('.mode-switch'),
  mapButton: document.querySelector('[data-mode="orbit"]'),
  walkButton: document.querySelector('[data-mode="walk"]'),
  advance: document.getElementById('walk-advance'),
  status: document.getElementById('status-line'),
  fullCampus: document.getElementById('full-campus'),
};

function waypointById(id) {
  return ALL_WAYPOINTS.find((w) => w.id === id) || WAYPOINTS[0];
}

function cameraPose(t) {
  const p = authoredPose(t);
  return p.key === 'route' ? {...p, pos:stationPoint(p.pos), look:stationPoint(p.look)} : p;
}

function poseFromSpec(spec, fallbackT, sceneHint) {
  if (spec && spec.pos && spec.look) {
    return {
      key: spec.scene || sceneHint || state.sceneKey,
      fov: spec.fov || 55,
      pos: spec.pos.slice(),
      look: spec.look.slice(),
    };
  }
  const sample = cameraPose(spec && spec.t != null ? spec.t : fallbackT);
  return { key: sample.key, fov: sample.fov, pos: sample.pos, look: sample.look };
}

function setStatus(text) {
  write(els.status, text);
}

function formatClock(t) {
  const s = Math.max(0, Math.min(GUIDE_END, t));
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return m + ':' + String(r).padStart(2, '0');
}

function currentHelp() {
  if (state.mode === 'orbit') return mapHint();
  if (state.mode === 'walk') return matchMedia('(pointer: coarse)').matches
    ? 'Drag the stick to walk or push past the ring to run. Swipe the map to look around.'
    : 'WASD or arrows to move. Hold Shift to run. Drag to look, or use Mouse look (M). Esc releases the mouse.';
  return 'Follow the walk from University Station to Room 928. Use the slider to skip ahead.';
}

function syncModeUi() {
  repaint = true;
  syncTools();
  document.getElementById('daylight').hidden = state.mode === 'guide' || isInteriorView();
  if (state.mode !== 'walk') {
    mtr?.clear();
    groundInput?.release();
    els.walkPad.classList.remove('looked');
  } else mapInput?.clear();
  els.guideBar.hidden = state.mode !== 'guide';
  els.walkPad.hidden = state.mode !== 'walk';
  updatePassage();
  write(els.help, currentHelp());
  document.querySelectorAll('.waypoint-list button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.id === state.waypointId);
  });
}

function syncGuideRoute() {
  // Drape the station ribbon only when requested, as for the indoor corridor.
  if (state.routeOn && !routeRibbon) buildRouteLines();
  const key = state.sceneKey;
  if (routeLine) routeLine.visible = false;
  if (corridorLine) corridorLine.visible = false;
  if (routeRibbon) routeRibbon.visible = state.routeOn && key === 'route';
  if (corridorRibbon) corridorRibbon.visible = state.routeOn && key === 'corridor';
}

function applyScene(key, t) {
  repaint = true;
  state.sceneKey = key;
  state.sceneT = t;
  syncTools();
  document.getElementById('daylight').hidden = state.mode === 'guide' || isInteriorView();
  if (!corridorRibbon && (key === 'corridor' || state.mode === 'guide')) {
    prepareCorridor();
    buildCorridorLines();
  }
  applyExploreScene(key, t);
  syncGuideRoute();
  if (campusRoot) campusRoot.visible = key === 'route';
  if (landmarkRoot) landmarkRoot.visible = key === 'route';
  if (staticBatchRoot) staticBatchRoot.visible = key === 'route';
  if (harbourRoot) harbourRoot.visible = key === 'route';
  if (campusRoads) campusRoads.visible = key === 'route';
  if (campusRailway) campusRailway.group.visible = key === 'route';
  if (highwayRoot) highwayRoot.visible = key === 'route';
  if (coastlineRoot) coastlineRoot.visible = key === 'route';
  if (cycleTrackRoot) cycleTrackRoot.visible = key === 'route';
  syncCampusRoutes();
  updateCampusFog();
}

function focusShuttle(pose, label) {
  state.mode = 'orbit';
  jumpTo('cuhk-overview', { instant: true });
  if (pose.distance) controls.maxDistance = Math.max(controls.maxDistance, pose.distance + 10);
  setCameraPose(pose);
  if (pose.distance > runtime.camera.far - 100) {
    runtime.camera.far = pose.distance + 250;
    runtime.camera.updateProjectionMatrix();
  }
  setStatus(label);
}

function syncCampusRoutes() {
  repaint = true;
  if (!campusRoutes) return;
  const visible = state.sceneKey === 'route' && state.shuttleOn;
  campusRoutes.setVisible(visible);
  shuttleTour?.setVisible(visible);
  campusRoutes.group.visible = visible;
}

function setShuttle(on) {
  picking(false);
  state.shuttleOn = !!on;
  syncTools();
  els.shuttleBtn.classList.toggle('is-on', state.shuttleOn);
  els.shuttleBtn.setAttribute('aria-pressed', String(state.shuttleOn));
  syncCampusRoutes();
  if (on) {
    clearBuilding();
    shuttleTour?.showRoute();
  }
}

function updateCampusFog() {
  if (!runtime || !runtime.scene) return;
  updateCampusAtmosphere(runtime, {
    sunlight,
    sceneKey: state.sceneKey,
    mode: state.mode,
    waypointId: state.waypointId,
    harbour: offshore(runtime.camera.position.x,runtime.camera.position.z),
    cameraY: runtime.camera.position.y,
  });
}

function hideRev91Fillers(root) {
  if (!root) return;
  const pads = [
    [0, 30, 320, 360],
    [0, -112, 300, 58],
    [10, 158, 280, 64],
    [-132, 16, 64, 160],
    [124, 20, 58, 150],
    [-108, 8, 60, 160],
    [-122, -16, 34, 80],
    [100, 58, 16, 11],
    [-6, 108, 12, 9],
    [46, -74, 14, 10],
  ];
  const trees = [[98, 36], [108, 14], [86, 6], [-104, -16], [18, 112], [-16, -82], [52, -72], [112, 48]];
  root.traverse((obj) => {
    if (obj.parent !== root) return;
    const x = obj.position.x;
    const z = obj.position.z;
    if (obj.isMesh) {
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      const w = bb.max.x - bb.min.x;
      const d = bb.max.z - bb.min.z;
      for (const [px, pz, pw, pd] of pads) {
        if (Math.abs(x - px) < 0.25 && Math.abs(z - pz) < 0.25 && Math.abs(w - pw) < 0.6 && Math.abs(d - pd) < 0.6) {
          obj.visible = false;
        }
      }
    }
    if (obj.isGroup) {
      for (const [tx, tz] of trees) {
        if (Math.abs(x - tx) < 0.2 && Math.abs(z - tz) < 0.2) obj.visible = false;
      }
    }
  });
}

// Keep the authored and portrait frames separate so resizing never compounds FOV.
// Only explicit exterior orbit presets receive a portrait frame.
let activeOrbitFrame = null;

function mixExplorePose(a, b, k) {
  return {
    pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k),
    look: a.look.map((v, i) => v + (b.look[i] - v) * k),
    fov: a.fov + (b.fov - a.fov) * k,
  };
}

function resolveOrbitFrame(frame, aspect) {
  if (frame.fitWidth) {
    // Fit the full road layout even on tall phones. Allow ten more units
    // for the near end of a tilted approach and vehicle roofs.
    const blend = THREE.MathUtils.smoothstep(aspect, .52, 1.52);
    const pose = mixExplorePose(frame.portrait, frame, blend);
    const offset = new THREE.Vector3().fromArray(pose.pos).sub(new THREE.Vector3().fromArray(pose.look));
    const required = frame.fitWidth / (2 * aspect * Math.tan(THREE.MathUtils.degToRad(pose.fov / 2))) + 10;
    if (offset.length() < required) {
      pose.pos = offset.setLength(required).add(new THREE.Vector3().fromArray(pose.look)).toArray();
    }
    return pose;
  }
  if (!frame.portrait || aspect >= 0.85) return frame;
  const amount = 1 - THREE.MathUtils.smoothstep(aspect, 0.5, 0.85);
  return mixExplorePose(frame, frame.portrait, amount);
}

function captureCameraFrame() {
  const { camera } = runtime;
  const pos = camera.position.toArray();
  const look = controls && state.mode === 'orbit'
    ? controls.target.toArray()
    : camera.position.clone().add(camera.getWorldDirection(tmpV2).multiplyScalar(4)).toArray();
  if (!activeOrbitFrame || state.mode !== 'orbit') {
    return { pos, look, fov: camera.fov };
  }

  const expected = resolveOrbitFrame(activeOrbitFrame, camera.aspect);
  const matches = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.001);
  if (matches(pos, expected.pos) && matches(look, expected.look)) {
    return activeOrbitFrame;
  }

  // Respect a manually rotated, panned or zoomed camera on orientation changes.
  // Retain only the responsive lens adjustment after the user leaves a preset.
  return {
    pos, look, fov: activeOrbitFrame.fov,
    portrait: { pos, look, fov: activeOrbitFrame.portrait.fov },
  };
}

let repaint = true;
const paintedView = new THREE.Matrix4();
const paintedProjection = new THREE.Matrix4();

function resize() {
  if (!runtime) return;
  repaint = true;
  const { renderer, camera } = runtime;
  const frame = activeOrbitFrame && state.mode === 'orbit' ? captureCameraFrame() : null;
  const w = Math.max(1, Math.floor(els.viewport.clientWidth || window.innerWidth));
  const h = Math.max(1, Math.floor(els.viewport.clientHeight || window.innerHeight));
  const ratio = preview ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
  // updateStyle=true replaces the 1920×1080 CSS size left by the video renderer init.
  renderer.setSize(w, h, true);
  camera.aspect = w / h;
  if (frame) setCameraPose(frame);
  else camera.updateProjectionMatrix();
  preview?.refresh?.();
}

function setCameraPose(pose, { updateControls = true } = {}) {
  const { camera } = runtime;
  activeOrbitFrame = state.mode === 'orbit' && pose.portrait ? pose : null;
  if (activeOrbitFrame) pose = resolveOrbitFrame(activeOrbitFrame, camera.aspect);
  camera.fov = pose.fov || 60;
  camera.near = 0.05;
  camera.far = 2400;
  camera.updateProjectionMatrix();
  camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
  camera.lookAt(pose.look[0], pose.look[1], pose.look[2]);
  const dir = tmpV.set(pose.look[0] - pose.pos[0], pose.look[1] - pose.pos[1], pose.look[2] - pose.pos[2]).normalize();
  state.yaw = Math.atan2(dir.x, dir.z);
  state.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
  if (controls && updateControls) syncControls(pose.look);
  if (controls && updateControls) protectCamera();
}

function syncControls(look) {
  if (!controls) return;
  controls.target.set(look[0], look[1], look[2]);
  const damping = controls.enableDamping;
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = damping;
}

function lookFromYawPitch() {
  const { camera } = runtime;
  const cp = Math.cos(state.pitch);
  tmpV.set(Math.sin(state.yaw) * cp, Math.sin(state.pitch), Math.cos(state.yaw) * cp);
  camera.lookAt(camera.position.clone().add(tmpV));
}

function clampOrbitTarget() {
  if (!controls) return;
  const t = controls.target;
  if (state.sceneKey === 'route') {
    const river = t.z > EXTENT.maxZ;
    // Continue north from Science Park without a jump or a mode change.
    const north = t.z < EXTENT.minZ;
    // Ease back to the campus edge when panning past the village survey.
    const edge = Math.max(VILLAGE_NORTH - t.z, t.z - VILLAGE_SOUTH, 0);
    const west = hasVillage()
      ? THREE.MathUtils.lerp(VILLAGE_WEST, EXTENT.minX + 20, Math.min(1, edge / 90)) : EXTENT.minX + 20;
    t.x = THREE.MathUtils.clamp(t.x, north ? HARBOUR_WEST : river ? SHATIN_WEST : west, HARBOUR_EAST);
    t.z = THREE.MathUtils.clamp(t.z, HARBOUR_NORTH, t.x>EXTENT.maxX ? TOWN_SOUTH : SHATIN_SOUTH);
    const ground = offshore(t.x,t.z) ? northGround(t.x,t.z) : surfaces.terrain(t.x,t.z);
    const base = .4-stationDrop(t.x,t.z);
    const min = isInteriorView() ? base : Math.max(base,ground);
    t.y = THREE.MathUtils.clamp(t.y, min, Math.max(min, 90));
  } else {
    t.x = THREE.MathUtils.clamp(t.x, -52, 18);
    t.y = THREE.MathUtils.clamp(t.y, 0.6, 3.4);
    t.z = THREE.MathUtils.clamp(t.z, -16, 16);
    runtime.camera.position.y = THREE.MathUtils.clamp(runtime.camera.position.y, 0.7, 8);
  }
}

function isInteriorView() {
  return state.sceneKey === 'corridor' || state.waypointId === 'lobby' || state.waypointId === 'lift';
}

function configureOrbit() {
  if (!controls) return;
  const interior = isInteriorView();
  controls.enabled = state.mode === 'orbit' && !state.flying;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = !shuttleTour?.following;
  controls.screenSpacePanning = true;
  controls.minDistance = interior ? 0.8 : isOutdoorArt(state.waypointId) ? 2.4 : 6;
  controls.maxDistance = interior ? 16 : (state.flying || waypointById(state.waypointId).harbour ? 2600 : 980);
  controls.minPolarAngle = interior ? 0.08 : .0001;
  controls.maxPolarAngle = interior ? Math.PI * 0.92 : Math.PI * 0.47;
  // Keep the orbit target free to sit on CYT / the lift, which lie well away from the origin.
  controls.maxTargetRadius = Infinity;
}

function makeLine(points, color) {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color, linewidth: 2, depthTest: true });
  const line = new THREE.Line(geo, mat);
  line.renderOrder = 2;
  line.frustumCulled = false;
  return line;
}

function dedupePoints(points, minDist = 0.12) {
  const out = [];
  for (const p of points) {
    if (!out.length || out[out.length - 1].distanceTo(p) >= minDist) out.push(p);
  }
  return out;
}

function makeRouteRibbon(points, color, radius, name) {
  const cleaned = dedupePoints(points);
  const curve = new THREE.CatmullRomCurve3(cleaned, false, 'catmullrom', 0.12);
  const tubular = Math.max(24, Math.min(cleaned.length * 2, 420));
  const geo = new THREE.TubeGeometry(curve, tubular, radius, 8, false);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.renderOrder = 6;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.curve = curve;
  return mesh;
}

function samplePath(t0, t1, step, yLift) {
  const pts = [];
  for (let t = t0; t <= t1 + 1e-6; t += step) {
    const p = cameraPose(Math.min(t, t1));
    pts.push(new THREE.Vector3(p.pos[0], p.pos[1] + yLift, p.pos[2]));
  }
  return pts;
}

function floorUnderPath(x, z, eyeY, sceneKey, pad) {
  const root = sceneKey === 'route' ? runtime.route : runtime.corridor;
  raycaster.set(new THREE.Vector3(x, eyeY + 0.35, z), down);
  raycaster.far = 8;
  const hits = raycaster.intersectObject(root, true)
    .filter((h) => h.object.visible && h.face && h.point.y <= eyeY - 0.35);
  if (campusRoot && sceneKey === 'route') {
    // The station walk lies entirely on the authored station pad.
    // Include the pad and terrain without raycasting every building,
    // road and tree instance for each of the guide's samples.
    if (pad) hits.push(...raycaster.intersectObject(pad, false));
    const y = surfaces.terrain(x, z);
    if (y >= eyeY - 7.65) hits.push({ point: { y } });
  }
  const expected = eyeY - 1.62;
  const usable = hits.filter((h) => h.point.y <= eyeY - 0.85);
  usable.sort((a, b) => Math.abs(a.point.y - expected) - Math.abs(b.point.y - expected));
  if (usable.length) return usable[0].point.y;
  return expected;
}

function drapePathOnFloor(points, sceneKey, lift) {
  const pad = sceneKey === 'route' && campusRoot?.getObjectByName('hero-pad');
  return points.map((p) => new THREE.Vector3(p.x, floorUnderPath(p.x, p.z, p.y, sceneKey, pad) + lift, p.z));
}

function buildRouteLines() {
  const routePts = dedupePoints(drapePathOnFloor(samplePath(0, 46.2, 0.35, 0), 'route', 0.18));
  routeLine = makeLine(routePts, 0xb5651d);
  routeLine.name = 'explore-route-line';
  routeRibbon = makeRouteRibbon(routePts, 0xe08a32, 0.15, 'explore-route-ribbon');
  routeLine.visible = false;
  runtime.scene.add(routeLine);
  runtime.scene.add(routeRibbon);
}

function buildCorridorLines() {
  const hallPts = dedupePoints(drapePathOnFloor(samplePath(51.2, 80.6, 0.28, 0), 'corridor', 0.12));
  corridorLine = makeLine(hallPts, 0xb5651d);
  corridorLine.name = 'explore-corridor-line';
  corridorRibbon = makeRouteRibbon(hallPts, 0xe08a32, 0.12, 'explore-corridor-ribbon');
  corridorLine.visible = false;
  runtime.scene.add(corridorLine);
  runtime.scene.add(corridorRibbon);
}

function updateRouteRibbon(now) {
  const camY = runtime && runtime.camera ? runtime.camera.position.y : 40;
  const wideAerial = camY > 168;
  const pulse = 0.86 + 0.1 * (0.5 + 0.5 * Math.sin(now * 0.0036));
  [routeRibbon, corridorRibbon].forEach((mesh) => {
    if (!mesh || !mesh.material) return;
    mesh.material.opacity = (wideAerial ? 0.5 : 0.94) * pulse;
  });
}

function resolveLabelPos(label, sceneKey) {
  if (label.pos) return sceneKey === 'route' ? stationPoint(label.pos) : label.pos;
  if (label.fromT != null) {
    const p = cameraPose(label.fromT);
    return [p.look[0], p.look[1] + 0.7, p.look[2]];
  }
  return [0, 2, 0];
}

function buildLabels() {
  els.labels.innerHTML = '';
  for (const sceneKey of ['route', 'corridor']) {
    for (const label of LABELS[sceneKey]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-label';
      write(btn, label.text);
      btn.dataset.scene = sceneKey;
      btn.dataset.id = label.id;
      btn.dataset.pos = resolveLabelPos(label,sceneKey).join(',');
      btn.dataset.aerial = label.aerial ? '1' : '0';
      btn.dataset.interior = label.interior ? '1' : '0';
      btn.dataset.campus = '0';
      btn.dataset.band = 'hero';
      btn.dataset.priority = String(label.priority || 10);
      btn.dataset.tier = String(label.tier || (label.interior ? 3 : 2));
      btn.dataset.key = canonicalLabelKey(label.id, label.text);
      btn.style.opacity = '0';
      btn.dataset.opacity = '0';
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        jumpTo(label.id);
      });
      els.labels.appendChild(btn);
    }
  }
}

const LABEL_TEXT_CANON = {
  'ho sin-hang engineering building': 'Ho Sin-Hang Engineering Building',
  'ho sin-hang engineering': 'Ho Sin-Hang Engineering Building',
  'mong engineering building': 'William M.W. Mong Engineering Building',
  'william m.w. mong engineering building': 'William M.W. Mong Engineering Building',
  'william m.w. mong engineering': 'William M.W. Mong Engineering Building',
  'cheng yu tung building': 'Cheng Yu Tung Building',
  'cheng yu tung building (cyt)': 'Cheng Yu Tung Building',
  'university science centre': 'Science Centre',
  'science centre': 'Science Centre',
  'hyatt regency sha tin': 'Hyatt Regency',
  'hyatt regency': 'Hyatt Regency',
  'cuhk medical centre': 'CUHK Medical Centre',
  'golden egg': 'Golden Egg',
  'hong kong science park': 'Hong Kong Science Park',
  yia: 'Yasumoto International Academic Park',
  'lake ad excellentiam': 'Lake Ad Excellentiam',
  'haddon-cave sports field': 'Sir Philip Haddon-Cave Sports Field',
  'sir philip haddon-cave sports field': 'Sir Philip Haddon-Cave Sports Field',
};

const LABEL_ID_CANON = {
  'mong-engineering': 'mong-eng',
  'mong-eng': 'mong-eng',
  'ho-sin-hang': 'ho-sin-hang',
  newasia: 'new-asia',
  colleges: 'new-asia',
  overview: 'cyt',
  cyt: 'cyt',
};

const TIER1_IDS = new Set([
  'overview', 'cyt', 'station', 'room928', 'mall', 'library', 'science', 'lake',
  'stadium', 'haddon-cave', 'harmony', 'golden-egg', 'science-park', 'hyatt', 'cuhkmc',
]);

const TIER1_TEXT = [
  'cheng yu tung building',
  'university station',
  'room 928',
  'university mall',
  'university library',
  'science centre',
  'lake ad excellentiam',
  'lingnan stadium',
  'haddon-cave sports field',
  'pavilion of harmony',
  'golden egg',
  'hong kong science park',
  'hyatt regency',
  'cuhk medical centre',
];

const TIER3_IDS = new Set([
  'arch', 'crooked', 'pavilion', 'pool', 'new-asia-water-tower', 'united-water-tower',
  'shaw-lt', 'pgh', 'ihouse', 'xuesi', 'chih-hsing', 'mei-yun', 'adam-schall',
  'uc-tennis', 'sports-tennis', 'si-yuan', 'uc-plaza', 'na-plaza', 'cheung-chuk-shan', 'sports-centre',
  'ming-hua', 'chung-chi-tang', 'wen-lin-tang', 'grand-plaza', 'tin-ka-ping',
  'fulton', 'uab', 'art-museum', 'ics', 'kao',
]);

function shortCampusLabel(text) {
  return String(text || '')
    .replace(/\s*[·•].*$/, '')
    .trim();
}

function canonicalLabelText(text) {
  const stripped = shortCampusLabel(text);
  return LABEL_TEXT_CANON[stripped.toLowerCase()] || stripped;
}

function canonicalLabelId(id) {
  return LABEL_ID_CANON[id] || id;
}

function canonicalLabelKey(id, text) {
  return canonicalLabelId(id) + '|' + canonicalLabelText(text).toLowerCase();
}

function classifyLabelTier(id, text) {
  const canonId = canonicalLabelId(id);
  const canonText = canonicalLabelText(text).toLowerCase();
  if (TIER1_IDS.has(id) || TIER1_IDS.has(canonId) || TIER1_TEXT.includes(canonText)) return 1;
  if (TIER3_IDS.has(id) || TIER3_IDS.has(canonId)) return 3;
  if (/\b(hall|hostel|house|residence|tang)\b/i.test(canonText) && !/shaw hall|concert/i.test(canonText)) {
    return 3;
  }
  return 2;
}

function campusJumpId(id) {
  const map = {
    station: 'station',
    yia: 'yia',
    lake: 'chungchi',
    pavilion: 'chungchi',
    arch: 'chungchi',
    crooked: 'chungchi',
    chapel: 'chapel',
    stadium: 'lingnan',
    lingnan: 'lingnan',
    'haddon-cave': 'sports',
    mall: 'mall',
    library: 'mall',
    science: 'science-eng',
    lsk: 'lee-shau-kee',
    'leung-kau-kui': 'leung-kau-kui',
    kao: 'science-eng',
    rrs: 'science-eng',
    'lady-shaw': 'science-eng',
    mmw: 'mong-man-wai',
    harmony: 'harmony',
    'new-asia-water-tower': 'new-asia',
    'united-water-tower': 'united-road',
    chungchi: 'chungchi',
    colleges: 'new-asia',
    shaw: 'united-shaw',
    'kuo-mou': 'united-shaw',
    'wen-lan': 'united-shaw',
    'shaw-lt': 'united-shaw',
    wys: 'united-shaw',
    lws: 'united-shaw',
    cwc: 'science-park',
    morningside: 'sports',
    shho: 'sports',
    'esther-lee': 'chungchi',
    pommerenke: 'pommerenke',
    'elm-library': 'moore',
    moore: 'moore',
    'shaw-hall': 'mall',
    sino: 'sino',
    'university-station': 'university-station',
    'exit-d': 'exit-d',
    'station-piazza': 'station-piazza',
    'station-outlook': 'station-outlook',
    innoport: 'innoport',
    'ying-lin': 'ying-lin',
    'hui-yeung-shing': 'hui-yeung-shing',
    'ho-sin-hang': 'science-eng',
    'mong-eng': 'science-eng',
    'mong-engineering': 'science-eng',
    'new-asia': 'new-asia',
    united: 'united-shaw',
    hyatt: 'hyatt',
    cuhkmc: 'station-cyt',
    'golden-egg': 'science-park',
    'science-park': 'science-park',
    'grand-plaza': 'science-park',
    'cuhk-overview': 'cuhk-overview',
    tolo: 'tolo-harbour',
    'cycle-track': 'tolo-cycle',
    'ma-on-shan': 'ma-on-shan',
  };
  if (isOutdoorArt(id)) return id;
  return map[id] || 'cuhk-overview';
}

let selectedBuilding = null;
let placeCard;
let mapInput, groundInput, mtr;
const mapTools = document.getElementById('map-tools');
const tiltButton = document.getElementById('map-tilt');
let compassAngle;
const compass = document.querySelector('#map-north svg');
const walkPicker = document.getElementById('walk-picker');
const walkPreset = document.getElementById('walk-preset');
const trainStart = document.getElementById('walk-train');
const gateStart = document.getElementById('walk-gates');
const walkPrompt = document.getElementById('walk-prompt');
const walkHint = 'Tap a path to explore at ground level, or start from one of these locations.';

function walkLandmark() {
  // Neither campus overview has a ground-level camera.
  return ['overview', 'cuhk-overview'].includes(state.waypointId)
    ? waypointById('station') : waypointById(state.waypointId);
}

function picking(on) {
  if (on === !walkPicker.hidden) return;
  walkPicker.hidden = !on;
  syncTools();
  if (on) {
    const wp = walkLandmark();
    write(walkPreset, wp.id === 'station' ? 'University Station' : wp.harbour?.walkName || wp.title);
    const station = stations.find(r=>r.id===wp.id);
    trainStart.hidden = gateStart.hidden = !station;
    if (station) write(gateStart, 'Start at fare gates');
    write(walkPrompt, walkHint);
    walkPreset.focus({ preventScroll: true });
  }
}

function cancelPick() {
  picking(false);
  els.walkButton.focus({ preventScroll: true });
}

function syncTools() {
  const orbit = state.mode === 'orbit';
  mapTools.hidden = !orbit || isInteriorView() || state.shuttleOn;
  els.modeSwitch.hidden = !walkPicker.hidden || !!selectedBuilding || state.shuttleOn || state.mode === 'guide';
  els.walkButton.hidden = !orbit;
  els.mapButton.hidden = orbit;
}

function harbourPose(start) {
  const {e,s,h,de,ds} = start;
  const [x,z] = surveyToScene(e,s);
  const y = h*.55 + walkEye(x,z);
  // On the bridge look uphill toward the tower rather than out to sea.
  const towardTower = Math.hypot(e+2480,s+1624)<10;
  const dir = towardTower && de>0 ? -1 : 1;
  // Look down the flight on entry so the first treads are in frame.
  const pitch = towardTower ? .11 : start.descent ? start.descent-.14 : start.pitch || 0;
  return {pos:[x,y,z],look:[x+de*dir,y+pitch,z+ds*dir],fov:65};
}

function pickHarbour(pointer) {
  if (!waterfront) return;
  const {camera, renderer} = runtime;
  const rect = renderer.domElement.getBoundingClientRect();
  const ray = new THREE.Raycaster();
  ray.setFromCamera({
    x:2*(pointer.clientX-rect.left)/rect.width-1,
    y:1-2*(pointer.clientY-rect.top)/rect.height,
  },camera);
  if (ray.ray.direction.y >= -.02) return;
  const point = new THREE.Vector3();
  // Hit the visible Ma On Shan canopy before projecting onto the street.
  const canopy=(14.59*.55-camera.position.y)/ray.ray.direction.y;
  if (canopy>0) {
    ray.ray.at(canopy,point);
    const [e,s]=sceneToSurvey(point.x,point.z);
    if (e>2500 && s>500 && s<1300) {
      const raised=waterfront.harbourStart(e,s,2.1,10.5);
      if (raised) return raised;
    }
  }
  const {origin,direction}=ray.ray;
  const roof=(14.45*.55-origin.y)/direction.y;
  if (roof>0) {
    ray.ray.at(roof,point);
    let [e,s]=sceneToSurvey(point.x,point.z);
    if (Math.abs(e+3600)<12 && s>-1795 && s<-1658) {
      ray.ray.at((waterfront.centreRoof(s)*.55-origin.y)/direction.y,point);
      [e,s]=sceneToSurvey(point.x,point.z);
    }
    if (Math.abs(e+3600)<4 && s>-1789 && s<-1664) {
      const deck=waterfront.harbourStart(e,s,3.3,10.3);
      if (deck) return deck;
    }
  }
  // The middle walkway of Kwong Fuk Bridge has a hipped roof.
  const arcade=(10.6*.55-origin.y)/direction.y;
  if (arcade>0) {
    ray.ray.at(arcade,point);
    const [e,s]=sceneToSurvey(point.x,point.z);
    if (s>-1691 && s<-1641 && Math.abs(e+4093.5-(s+1693)*18.625/55.5)<2.55) {
      const deck=waterfront.harbourStart(e,s,2.6,6.75);
      if (deck) return deck;
    }
  }
  const crossing=waterfront.pickCrossing(...sceneToSurvey(origin.x,origin.z),
    origin.y/.55,-direction.x/direction.y,-direction.z/direction.y);
  if (crossing) return crossing;
  let y=4*.55;
  for (let i=0;i<4;i++) {
    const d=(y-camera.position.y)/ray.ray.direction.y;
    if (d<0) return;
    ray.ray.at(d,point);
    if (!harbourWalk(point.x,point.z)) return;
    y = Math.max(northGround(point.x,point.z),surfaces.height(point.x,point.z,Infinity,'promenade'));
  }
  const [e,s] = sceneToSurvey(point.x,point.z);
  const lane = yauKingFloor(point.x,point.z);
  if (Number.isFinite(lane)) return {e,s,h:lane/.55,de:.714,ds:.7};
  const start = waterfront.harbourStart(e,s,9);
  if (start) return start;
  const deck = surfaces.height(point.x,point.z,Infinity,'promenade');
  if (!Number.isFinite(deck)) return;
  const line = cycleTrackRoot.userData.centre;
  let best = Infinity, dir;
  for (let i=1;i<line.length;i++) {
    const [x,z]=line[i], [u,v]=line[i-1];
    const d=Math.hypot(x-point.x,z-point.z);
    if (d>=best) continue;
    best=d;
    dir=new THREE.Vector2(x-u,z-v).normalize();
  }
  if (dir) return {e,s,h:deck/.55,de:dir.x,ds:dir.y};
}

function walkAt(pointer) {
  const harbour = pickHarbour(pointer);
  if (harbour) {
    setMode('walk',{harbour});
    return;
  }
  const start = pickPath(THREE, runtime.camera, runtime.renderer.domElement,
    pointer, surveyToScene, pathHeight, solidWall, hillsideStreets);
  if (!start) {
    write(walkPrompt, 'No path nearby. Zoom in and tap a campus path.');
    return;
  }
  picking(false);
  setMode('walk', start);
}

function beginMapGesture() {
  controls.dispatchEvent({type:'start'});
  fly = null;
  activeOrbitFrame = null;
  state.flying = false;
  configureOrbit();
}

function adjustMap(action) {
  if (mapTools.hidden) return;
  beginMapGesture();
  const offset = runtime.camera.position.clone().sub(controls.target);
  if (action === 'tilt') {
    const s = new THREE.Spherical().setFromVector3(offset);
    s.phi = s.phi < .02 ? Math.PI / 3.3 : controls.minPolarAngle;
    offset.setFromSpherical(s);
  } else if (action === 'north') {
    offset.set(0, offset.y, Math.hypot(offset.x, offset.z));
  } else {
    offset.multiplyScalar(action === 'in' ? .72 : 1/.72);
  }
  runtime.camera.position.copy(controls.target).add(offset);
  syncControls(controls.target.toArray());
  protectCamera();
}

let mapLabels = [];
const buildingButtons = new Map();

let focusedAreaLabel = null;

function clearBuilding() {
  focusedAreaLabel?.classList.remove('is-selected');
  focusedAreaLabel = null;
  if (!selectedBuilding) return;
  if (selectedBuilding.dataset.parking) {
    mapLabels = mapLabels.filter(item => item.btn !== selectedBuilding);
    selectedBuilding.remove();
  }
  selectedBuilding.classList.remove('is-selected');
  selectedBuilding = null;
  placeCard.hide();
  syncTools();
}

function focusBuilding(place, query) {
  setDrawer(false);
  if (state.shuttleOn) setShuttle(false);
  state.mode = 'orbit';
  // Reuse the landmark camera and walking preset while keeping the
  // directory's photo, name and directions on the same selection.
  const landmarkView = place.landmark === 'harmony' || place.landmark === 'na-clock';
  const centralEntrance = place.landmark === 'lsk' || place.landmark === 'leung-kau-kui';
  const destination = centralEntrance ? campusJumpId(place.landmark) :
    place.landmark === 'mmw' ? 'mong-man-wai' : landmarkView ? place.landmark : 'cuhk-overview';
  jumpTo(destination, { instant: true });
  if (!state.labelsOn) els.labelsBtn.click();
  let btn = buildingButtons.get(place);
  if (place.parkingId) {
    // Only the chosen parking pin participates in the label layout.
    const [x, z] = surveyToScene(...place.survey);
    const pos = new THREE.Vector3(x, surfaces.height(x, z) + .15, z);
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'map-label';
    btn.dataset.scene = 'route';
    btn.dataset.campus = '1';
    btn.dataset.parking = place.parkingId;
    btn.dataset.pos = pos.toArray().join(',');
    attribute(btn, 'aria-label', () => t('Car park') + ' · ' + t(place.name));
    btn.addEventListener('click', () => focusBuilding(place));
    els.labels.appendChild(btn);
    mapLabels.unshift({ btn, pos, tier: 0, priority: 0 });
  }
  selectedBuilding = btn;
  placeCard.show(place, query);
  syncTools();
  btn.classList.add('is-selected');
  if (place.parkingId) btn.textContent = 'P';
  const [x, y, z] = btn.dataset.pos.split(',').map(Number);
  const distance = place.parkingId ? 53 : runtime.camera.aspect < 1 ? 74 : 56;
  const look = [x, Math.min(y, 90), z];
  if (centralEntrance) {
    // Keep the dedicated street-side view when the photo card opens.
    const view = waypointById(destination).orbit;
    setCameraPose({ ...view, look:[view.look[0],view.look[1]+3,view.look[2]+7],
      portrait:{...view,look:[view.look[0],view.look[1]-8,view.look[2]],fov:74} });
  } else if (place.landmark === 'mmw') {
    const view = waypointById(destination).orbit;
    setCameraPose({ ...view, look: [view.look[0]-5, view.look[1], view.look[2]],
      portrait: { pos: [-61,78,-359], look: [-83,53,-414], fov: 62 } });
  } else if (landmarkView) {
    // Frame the selected roof pin above the photo card. The scenic
    // presets can use a closer crop without the card on screen.
    const clock = place.landmark === 'na-clock';
    setCameraPose({
      pos: clock ? [x+11,y+3,z+11] : [x+2,y+9,z+13],
      // Centre the pin clear of the left-hand details card on desktop.
      look: [x, y-2.6, z], fov: 46,
      portrait: {
        pos: clock ? [x+12,y+4,z+12] : [x+2,y+11,z+16],
        look: [x+(clock ? 0 : 2.5),y-3.5,z], fov: 54,
      },
    });
  } else if (place.landmark === 'yia') {
    // Approach Yasumoto from the bus stop so the staircase and atrium
    // face the viewer. The default southeast view shows the service core.
    const view = waypointById('yia').orbit;
    // Leave space between the map controls and the bottom detail card
    // for both the selected roof label and the entrance on tall screens.
    setCameraPose(runtime.camera.aspect < 1
      ? { pos: [-65,34,-46], look: [x,6.5,z], fov: 48 }
      : view);
  } else if (place.landmark === 'architecture') {
    // Look up Station Road past the main steps towards the studio windows.
    setCameraPose({
      pos: [x-26,26,z+6], look: [x+3,12,z+5], fov: 58,
      portrait: { pos: [x-28,34,z+14], look: [x,5,z+2], fov: 78 },
    });
  } else if (place.short === 'WMY') {
    // Show both the Station Road stairwell and the lower YIA return.
    setCameraPose({
      pos: [x+14,46,z+59], look: [x-3,20,z], fov: 48,
      portrait: { pos: [x+19,52,z+82], look: [x,14,z], fov: 48 },
    });
  } else {
    setCameraPose({ look, pos: [x + distance * 0.32, y + distance, z + distance * 0.68], fov: 48 });
  }
  setStatus(btn.textContent);
  els.viewport.focus({ preventScroll: true });
}

// Park buildings have surveyed roofs but no CUHK walking destinations.
// Focus the chosen roof without offering directions to an invented door.
function focusAreaLabel(btn, label) {
  setDrawer(false);
  if (state.shuttleOn) setShuttle(false);
  state.mode = 'orbit';
  jumpTo(label.estate ? 'ma-on-shan' : 'science-park', { instant: true });
  if (!state.labelsOn) els.labelsBtn.click();
  focusedAreaLabel = btn;
  btn.classList.add('is-selected');
  const [x, y, z] = label.pos;
  // Approach the estates from the harbour, keeping the selected tower
  // above the nearer roofs and the promenade in the foreground.
  if (label.estate) {
    const north = z < -610;
    const dx = north ? -78 : -118, dz = north ? -121 : -47;
    const look = [x, y - 24, z];
    setCameraPose({
      pos: [x + dx * 1.15, y + 96, z + dz * 1.15], look, fov: 49,
      portrait: { pos: [x + dx * 1.3, y + 105, z + dz * 1.3], look, fov: 58 },
    });
    setStatus(() => t('Ma On Shan waterfront') + ' · ' + t(label.text));
  } else {
    setCameraPose({
      pos: [x + 24, y + 48, z + 39], look: [x, y - 4, z], fov: 50,
      portrait: { pos: [x + 32, y + 63, z + 52], look: [x, y - 4, z], fov: 60 },
    });
    setStatus(() => t('Hong Kong Science Park') + ' · ' + t(label.text));
  }
  els.viewport.focus({ preventScroll: true });
}

function addCampusLabel(label) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'map-label';
  write(btn, label.place ? () => buildingName(label.place) : canonicalLabelText(label.text));
  if (label.place) {
    btn.dataset.building = label.place.code || label.place.name;
    btn.dataset.placeId = placeId(label.place);
    attribute(btn, 'title', () => buildingName(label.place));
    buildingButtons.set(label.place, btn);
  }
  btn.dataset.scene = 'route';
  btn.dataset.id = label.park || label.estate || label.harbour ? label.id : campusJumpId(label.id);
  if (label.harbour) btn.dataset.harbour = label.harbour.range;
  if (label.harbour?.estate) btn.dataset.taiPoEstate = '1';
  if (label.estate) {
    btn.dataset.estate = label.estate;
    btn.dataset.estateName = label.text;
  }
  if (label.park) btn.dataset.park = '1';
  if (label.id === 'science-park') btn.dataset.park = 'overview';
  btn.dataset.pos = stationPoint(label.pos).join(',');
  btn.dataset.aerial = '1';
  btn.dataset.interior = '0';
  btn.dataset.campus = '1';
  btn.dataset.band = label.band || 'mid';
  btn.dataset.priority = String(label.priority || 20);
  btn.dataset.tier = String(label.tier || classifyLabelTier(label.id, label.text));
  btn.dataset.key = canonicalLabelKey(label.id, label.text);
  btn.dataset.minor = label.minor ? '1' : '0';
  btn.style.opacity = '0';
  btn.dataset.opacity = '0';
  btn.addEventListener('click', (ev) => {
    ev.preventDefault();
    if (label.place) focusBuilding(label.place);
    else if (label.park || label.estate) focusAreaLabel(btn, label);
    else jumpTo(btn.dataset.id);
  });
  els.labels.appendChild(btn);
}

function buildCampusLabels() {
  if (!campusRoot) return;
  const extras = [
    { id: 'chungchi', text: 'Chung Chi College', survey: [376, 2140], lift: 12, band: 'mid', priority: 12 },
    { id: 'new-asia', text: 'New Asia College', survey: [400, 1548], lift: 14, band: 'far', priority: 13 },
    { id: 'united', text: 'United College', survey: [77.5, 1591.5], lift: 14, band: 'far', priority: 14 },
    { id: 'shaw', text: 'Shaw College', survey: [-320, 1365], lift: 16, band: 'far', priority: 8 },
    { id: 'ma-on-shan', text: 'Ma On Shan Promenade', survey: [2013, 1537], lift: 9, band: 'far', priority: 10 },
    { id: 'tolo', text: 'Tolo Harbour', survey: [1180, 2360], lift: 8, band: 'far', priority: 16 },
    { id: 'cycle-track', text: 'Tolo Harbour Cycling Track', survey: [1040, 1864], lift: 8, band: 'far', priority: 11 },
    { id: 'cyt', text: 'Cheng Yu Tung Building', survey: [636, 2529], lift: 39.5, band: 'mid', priority: 1 },
    { id: 'station', text: 'University Station', survey: [603, 2417], lift: 12, band: 'mid', priority: 2 },
  ];
  // Reuse the landmark priority, but always display the full directory name.
  // Replace their positions instead of drawing a second copy at close range.
  const byLandmark = new Map(buildings.filter(p => p.landmark).map(p => [p.landmark, p]));
  const merged = [];
  const seenText = new Set();
  const seenId = new Set();
  const push = (label) => {
    const place = byLandmark.get(label.id);
    const text = canonicalLabelText(label.text);
    const id = canonicalLabelId(label.id);
    const textKey = text.toLowerCase();
    if (seenText.has(textKey) || seenId.has(id)) return;
    seenText.add(textKey);
    seenId.add(id);
    merged.push({
      ...label,
      place,
      id: label.id,
      text,
      tier: label.tier || classifyLabelTier(label.id, text),
    });
  };
  for (const label of (landmarkRoot && landmarkRoot.userData.labels) || []) {
    const minorIds = new Set(['arch', 'crooked', 'pavilion']);
    push({
      id: label.id,
      text: label.text,
      pos: label.pos,
      park: label.park,
      tier: label.park || isOutdoorArt(label.id) ? 3 : undefined,
      band: label.band || (label.priority >= 6 ? 'far' : 'mid'),
      priority: label.priority || 8,
      minor: minorIds.has(label.id) || (label.priority || 0) >= 9,
    });
  }
  for (const label of extras) {
    const [x, z] = surveyToScene(label.survey[0], label.survey[1]);
    const ground = campusRoot.userData.getGroundY ? campusRoot.userData.getGroundY(x, z) : 8;
    push({
      id: label.id,
      text: label.text,
      pos: [x, ground + label.lift, z],
      band: label.band,
      priority: label.priority,
    });
  }
  for (const place of buildings) {
    const [x, z] = surveyToScene(...place.survey);
    // InnoPort is already modelled at its surveyed elevation. Label
    // projection applies the local station displacement to every pin.
    const y = place.id === 77 ? place.roofY + stationDrop(x,z) + .75 : place.roofY != null ? place.roofY + 0.75 : campusRoot.userData.getGroundY(x, z) + place.lift;
    const existing = merged.find(label => label.place === place);
    if (existing) {
      // Art labels already point to the crown of the rendered work.
      if (!isOutdoorArt(existing.id)) existing.pos = [x, y, z];
    } else {
      merged.push({
        id: 'building-' + (place.id || place.name), place, pos: [x, y, z],
        text: place.name + (place.approximate ? ' (approx.)' : ''), tier: 3, priority: 30,
      });
    }
  }
  for (const { text, pos, tier, roof } of coastlineRoot.userData.estates || []) {
    push({ id: 'estate-' + roof, text, pos, estate: tier, tier: 2, priority: 20 + tier });
  }
  for (const {id,title,harbour} of northViews) {
    if (id === 'tolo-harbour') continue; // already labelled near campus
    merged.push({id,text:title,harbour,pos:harbour.anchor,tier:2,priority:harbour.estate ? 22 : harbour.range>1800 ? 8 : 18});
  }
  merged.forEach(addCampusLabel);
  // All label anchors are static. Parse and order them just once.
  mapLabels = [...els.labels.children].map(btn => ({
    btn, pos: new THREE.Vector3(...btn.dataset.pos.split(',').map(Number)),
    tier: Number(btn.dataset.tier), priority: Number(btn.dataset.priority),
  })).sort((a, b) => a.tier - b.tier || a.priority - b.priority);
  mapLabels.forEach(({ btn }) => hideLabelNow(btn));
}

function chromeRects() {
  const rects = [];
  const hud = document.querySelector('.explore-hud');
  const top = document.querySelector('.explore-top');
  if (top) rects.push(top.getBoundingClientRect());
  if (hud) rects.push(hud.getBoundingClientRect());
  if (els.drawer && els.drawer.classList.contains('is-open') && !window.matchMedia('(max-width: 760px)').matches) {
    rects.push(els.drawer.getBoundingClientRect());
  }
  const panel = document.getElementById('shuttle-panel');
  if (panel && !panel.hidden) rects.push(panel.getBoundingClientRect());
  if (!els.walkPad.hidden) rects.push(els.walkPad.getBoundingClientRect());
  for (const panel of [els.status, els.fullCampus, mapTools, document.getElementById('place-card')]) {
    if (panel.offsetWidth) rects.push(panel.getBoundingClientRect());
  }
  return rects;
}

function aerialOverview() {
  return state.mode === 'orbit' && state.sceneKey === 'route' && runtime.camera.position.y > 18;
}

function campusAerial() {
  return state.mode === 'orbit' && state.sceneKey === 'route' && runtime.camera.position.y > 70;
}

function rectsOverlap(a, b, padX = 8, padY = 6) {
  return !(a.right + padX < b.left || a.left - padX > b.right || a.bottom + padY < b.top || a.top - padY > b.bottom);
}

function fadeLabel(btn, target, dt = 0.05) {
  const goal = Math.max(0, Math.min(1, target));
  const current = Number(btn.dataset.opacity || btn.style.opacity || 0);
  if (current === goal && btn.hidden === (goal === 0)) return;
  const rate = goal > current ? 7.5 : 14;
  const next = current + (goal - current) * Math.min(1, rate * dt);
  const snapped = Math.abs(goal - next) < 0.03 ? goal : next;
  btn.dataset.opacity = String(snapped);
  btn.style.opacity = String(snapped);
  btn.style.pointerEvents = snapped > 0.45 ? 'auto' : 'none';
  btn.hidden = snapped < 0.02;
  btn.setAttribute('aria-hidden', snapped < 0.02 ? 'true' : 'false');
}

function hideLabelNow(btn) {
  btn.dataset.opacity = '0';
  btn.style.opacity = '0';
  btn.style.pointerEvents = 'none';
  btn.hidden = true;
  btn.setAttribute('aria-hidden', 'true');
}

function updateLabels() {
  const { camera, renderer } = runtime;
  const canvas = renderer.domElement;
  const canvasRect = canvas.getBoundingClientRect();
  const drawerOpen = els.drawer.classList.contains('is-open');
  const show = walkPicker.hidden && state.labelsOn && !shuttleTour?.overview && !shuttleTour?.playingJourney && state.mode !== 'guide' && !(drawerOpen && window.matchMedia('(max-width: 760px)').matches);
  els.labels.style.display = show ? 'block' : 'none';
  if (!show) return;
  const layerRect = els.labels.getBoundingClientRect();
  const aerial = aerialOverview();
  const chrome = chromeRects();
  const ceiling = Math.max(chrome[0].bottom, chrome[1].bottom) + 4;
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.008, (now - (updateLabels.lastTs || now)) / 1000));
  updateLabels.lastTs = now;
  const placed = [];
  // The hillside behind the clinic puts several distant labels at
  // eye level. Reserve the projected entrance while facing the porch.
  if (state.mode === 'walk') {
    tmpV.set(clinicX, 34.85, clinicZ).applyMatrix4(camera.matrixWorldInverse);
    if (tmpV.z < 0 && tmpV.length() < 11) {
      const pixels = .55 * canvasRect.height * camera.projectionMatrix.elements[5] / (-2 * tmpV.z);
      tmpV.applyMatrix4(camera.projectionMatrix);
      const x = canvasRect.left + (1+tmpV.x)*canvasRect.width/2;
      const y = canvasRect.top + (1-tmpV.y)*canvasRect.height/2;
      placed.push({left:x-5*pixels, right:x+5*pixels, top:y-3*pixels, bottom:y+2.5*pixels});
    }
  }
  // Keep distant building labels off the selected artwork, especially the
  // lettering on the college couplet. Follow the work as the camera pans.
  if (isOutdoorArt(state.waypointId)) {
    const art = waypointById(state.waypointId);
    tmpV.fromArray(art.orbit.look).applyMatrix4(camera.matrixWorldInverse);
    if (tmpV.z < 0 && tmpV.length() < 14) {
      const half = art.artHeight * canvasRect.height * camera.projectionMatrix.elements[5] / (-4 * tmpV.z);
      tmpV.applyMatrix4(camera.projectionMatrix);
      const x = canvasRect.left + (1+tmpV.x)*canvasRect.width/2;
      const y = canvasRect.top + (1-tmpV.y)*canvasRect.height/2;
      placed.push({left:x-half, right:x+half, top:y-half, bottom:y+half});
    }
  }
  // At street scale in Ma On Shan, distant CUHK labels used to appear
  // on the walls across the square. Restore the longer range on zoom-out.
  const labelRange = camera.position.x <= EXTENT.maxX ? Infinity
    : state.mode === 'walk' ? 85 : Math.max(110, camera.position.distanceTo(controls.target)*2);
  // On these close views the hill projects labels from other colleges
  // onto the towers or the canopy. Release the filter on pan or zoom out.
  const focus = state.mode === 'orbit' &&
    (state.waypointId === 'mong-man-wai' || state.waypointId === 'harmony')
    && waypointById(state.waypointId).orbit;
  const close = focus && camera.position.distanceTo(controls.target) < (state.waypointId === 'harmony' ? 31 : 82)
    && Math.hypot(controls.target.x-focus.look[0],controls.target.z-focus.look[2]) < 9;
  const candidates = [];
  mapLabels.forEach(({ btn, pos, tier }) => {
    const selected = btn === selectedBuilding || btn === focusedAreaLabel
      || (btn.dataset.harbour && state.mode === 'orbit' && state.waypointId === btn.dataset.id);
    const hide = () => { if (!btn.hidden) fadeLabel(btn, 0, dt); };
    if (close && !selected && btn.dataset.id !== state.waypointId) {
      hide();
      return;
    }
    if (btn.dataset.scene !== state.sceneKey) {
      hide();
      return;
    }
    if (aerial && btn.dataset.interior === '1') {
      hide();
      return;
    }
    // A label directly on the rank hides the advancing taxis. The
    // interchange preset already identifies the stop in the status line.
    if (state.mode === 'orbit' && state.waypointId === 'interchange' && btn.dataset.id === 'interchange') {
      hide();
      return;
    }
    const dist = camera.position.distanceTo(pos);
    if (!selected && dist > labelRange) { hide(); return; }
    if (btn.dataset.harbour && (dist > Number(btn.dataset.harbour)
        || (btn.dataset.id === 'tai-po' && dist < 170)
        || (!btn.dataset.taiPoEstate && btn.dataset.id === state.waypointId && (dist < 90 || btn.dataset.id === 'tai-po'))
        || (!offshore(camera.position.x,camera.position.z) && !waypointById(state.waypointId).harbour && dist>900))) {
      hide();
      return;
    }
    if (btn.dataset.estate) {
      const limit = btn.dataset.estate === '1' ? 1050 : 390;
      if ((state.waypointId !== 'ma-on-shan' && controls.target.x <= EXTENT.maxX) || state.mode !== 'orbit' || (!selected && dist > limit)) {
        hide();
        return;
      }
    }
    // The park-wide title would sit on top of 8W at building scale.
    if (btn.dataset.park === 'overview' && dist < 205) {
      hide();
      return;
    }
    // Keep the bilingual sign above the clinic entrance visible.
    if (state.mode === 'walk' && btn.dataset.placeId === 'place-22' && dist < 16) {
      hide();
      return;
    }
    // From the chapel lawn the roof label would sit across the cross.
    if (state.mode === 'walk' && btn.dataset.placeId === 'place-52' && dist < 27) {
      hide();
      return;
    }
    // Let the viewer see the entire sculpture at close range.
    if (dist < 14 && isOutdoorArt(btn.dataset.id)) { hide(); return; }
    if (state.mode === 'walk' && btn.dataset.campus === '1' && dist > 85) {
      hide();
      return;
    }
    // Zoom relative to the roof. A fixed camera altitude hides hilltop labels.
    if (btn.dataset.campus === '1' && tier >= 3 && !selected &&
        (dist > 175 || (btn.dataset.building && state.mode !== 'orbit'))) {
      hide();
      return;
    }
    if (btn.dataset.campus !== '1' && campusAerial()) {
      hide();
      return;
    }
    if (btn.dataset.campus !== '1' && state.waypointId === 'science-park') {
      hide();
      return;
    }
    tmpV.copy(pos).project(camera);
    const maxDist = Number(btn.dataset.harbour) || (state.sceneKey === 'corridor' ? 16 : (btn.dataset.campus === '1' ? 1400 : (btn.dataset.interior === '1' ? 42 : 220)));
    const visible = dist < maxDist && tmpV.z > -1 && tmpV.z < 1 && Math.abs(tmpV.x) < 1.12 && Math.abs(tmpV.y) < 1.12;
    if (!visible) {
      hide();
      return;
    }
    const left = (canvasRect.left - layerRect.left) + (tmpV.x * 0.5 + 0.5) * canvasRect.width;
    const top = (canvasRect.top - layerRect.top) + (-tmpV.y * 0.5 + 0.5) * canvasRect.height;
    btn.hidden = false;
    const candidate = { btn, left, top, selected };
    if (selected) candidates.unshift(candidate);
    else candidates.push(candidate);
  });

  // Batch reads before moving the labels to avoid forcing layout per roof.
  for (const item of candidates) {
    item.width = item.btn.offsetWidth;
    item.height = item.btn.offsetHeight;
  }
  for (const { btn, left, top, width, height, selected } of candidates) {
    const half = width / 2;
    const cx = Math.max(half + 8, Math.min(layerRect.width - half - 8, left));
    const bottom = layerRect.top + top - (selected ? 12 : height * 0.2);
    const rect = { left: layerRect.left + cx - half, right: layerRect.left + cx + half,
      top: bottom - height, bottom };
    if (rect.top < ceiling || bottom > layerRect.bottom ||
        chrome.some(r => rectsOverlap(rect, r, 6, 6)) || placed.some(r => rectsOverlap(rect, r))) {
      hideLabelNow(btn);
      continue;
    }
    btn.style.left = cx + 'px';
    btn.style.top = top + 'px';
    placed.push(rect);
    fadeLabel(btn, 1, selected ? 1 : dt);
  }
}

function ease(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function startFly(pose, sceneKey, sceneT, duration = 1.12) {
  fly = {
    t0: performance.now(),
    duration: Math.max(1, duration * 1000),
    from: captureCameraFrame(),
    to: { ...pose, pos: pose.pos.slice(), look: pose.look.slice(), fov: pose.fov || 55 },
    sceneKey,
    sceneT,
  };
  state.flying = true;
  applyScene(sceneKey, sceneT);
  // Use the destination limits during the flight. Otherwise a close-up
  // reached from Full campus stops at the previous six-unit minimum.
  configureOrbit();
}

function updateFly(now) {
  if (!fly) return false;
  const u = THREE.MathUtils.clamp((now - fly.t0) / fly.duration, 0, 1);
  const k = ease(u);
  const { from, to } = fly;
  const fitWidth = from.fitWidth || to.fitWidth;
  const frameAt = frame => resolveOrbitFrame(frame, runtime.camera.aspect);
  const pose = u >= 1 ? to : fitWidth
    ? mixExplorePose(frameAt(from), frameAt(to), k)
    : mixExplorePose(from, to, k);
  // Interpolate both frames before resolving the current viewport aspect. This
  // also fades portrait compensation away smoothly when entering an interior.
  if (!fitWidth && u < 1 && (from.portrait || to.portrait)) {
    pose.portrait = mixExplorePose(from.portrait || from, to.portrait || to, k);
  }
  if (u < 1 && state.mode === 'orbit' && state.sceneKey === 'route' && !isInteriorView()) {
    const span = Math.hypot(to.pos[0] - from.pos[0], to.pos[2] - from.pos[2]);
    // Rise above intervening ridges on longer campus flights, with zero
    // velocity at both ends. Preserve every authored destination pose.
    const rise = 4 * k * (1-k) * Math.min(145, Math.max(0, span - 44) * .28);
    pose.pos[1] += rise;
    if (pose.portrait) pose.portrait.pos[1] += rise;
  }
  setCameraPose(pose);
  if (u >= 1) {
    fly = null;
    state.flying = false;
    // setCameraPose already synchronized the aspect-corrected orbit target.
    configureOrbit();
    return false;
  }
  return true;
}

function takeControl(nextMode) {
  if (state.mode === 'guide') {
    state.playing = false;
    write(els.playBtn, 'Play');
  }
  if (nextMode) state.mode = nextMode;
  else if (state.mode === 'guide') state.mode = runtime.camera.position.y > 6 ? 'orbit' : 'walk';
  if (state.mode !== 'orbit' && activeOrbitFrame) {
    runtime.camera.fov = activeOrbitFrame.fov;
    runtime.camera.updateProjectionMatrix();
    activeOrbitFrame = null;
  }
  syncModeUi();
  configureOrbit();
}

function jumpTo(id, { instant = false } = {}) {
  if (!harbourReady && needsHarbourView(id)) {
    pendingHarbourJump = { id, instant };
    harbourStream?.catch(() => {});
    return;
  }
  mtr?.clear();
  picking(false);
  clearBuilding();
  shuttleTour?.detach();
  fly = null;
  state.flying = false;
  const wp = waypointById(id);
  state.waypointId = wp.id;
  els.advance.hidden = false;
  state.playing = false;
  write(els.playBtn, 'Play');
  const useWalk = state.mode === 'walk';
  const start = useWalk && wp.harbour && waterfront.harbourStart(...wp.harbour.start);
  if (start && wp.id==='penfold-tunnel') start.pitch=-.27;
  const spec = start ? harbourPose(start) : useWalk ? wp.walk : (wp.orbit || wp.walk);
  const pose = { ...poseFromSpec(spec, wp.t, wp.scene) };
  // Include the canopy edge in the narrower upright field of view.
  if (useWalk && wp.id === 'harmony' && runtime.camera.aspect < 1) pose.fov = 73;
  if (!useWalk && wp.orbit?.pos) {
    pose.fov = pose.fov || wp.orbit.fov || 50;
    pose.portrait = {
      pos: pose.pos.slice(),
      look: pose.look.slice(),
      fov: Math.min(68, pose.fov + 16),
    };
    if (wp.id === 'interchange') {
      pose.fitWidth = 62;
      pose.portrait = { pos: [10, 74, 43], look: [10, 0, 22], fov: 68 };
    } else if (wp.id === 'harmony') {
      pose.fitWidth = 10.5;
      pose.portrait = { pos: [-44.85,HARMONY_Y+16,-494.5], look: [-40.9,HARMONY_Y,-506.5], fov: 55 };
    } else if (wp.id === 'leung-kau-kui') {
      pose.portrait = surveyPose([-108,1619],168,[-170,1685],118,60);
    } else if (wp.id === 'lee-shau-kee') {
      pose.portrait = surveyPose([22,1818],197,[-56,1738],124,60);
    } else if (wp.id === 'pommerenke') {
      pose.portrait = surveyPose([518,2140],102,[467,2038],15,60);
    } else if (wp.id === 'university-station') {
      pose.portrait = surveyPose([526,2412],53,[565,2359],14,58);
    } else if (wp.id === 'exit-d') {
      pose.portrait = surveyPose([605,2193],36,[636,2222],12,59);
    } else if (wp.id === 'station-piazza') {
      pose.portrait = surveyPose([494,2417],62,[541,2355],12.2,57);
    } else if (wp.id === 'station-outlook') {
      pose.portrait = stationSurveyPose([557,2406],34,[524,2386],7,64);
    } else if (wp.id === 'lingnan') {
      pose.portrait = stationSurveyPose([515,2366],16,[509,2341],5.7,62);
    } else if (wp.id === 'innoport') {
      pose.fitWidth = 51;
      pose.portrait = surveyPose([615,2462],85,[514,2427],20,59);
    } else if (wp.id === 'ying-lin') {
      pose.portrait = surveyPose([552,2215],107,[628,2082],21,60);
    } else if (wp.id === 'hui-yeung-shing') {
      pose.portrait = surveyPose([425,2323],109,[331,2258],51,60);
    } else if (wp.id === 'sino') {
      pose.portrait = surveyPose([395,2142],113,[293,2204],52,62);
    } else if (wp.id === 'moore') {
      pose.portrait = surveyPose([474,2162],70,[433,2066],18,60);
    } else if (wp.id === 'chungchi') {
      pose.portrait = surveyPose([603,2325],153.5,[517,2131],4.5,65);
    } else if (wp.id === 'village-path') {
      // Keep the tower and the eastern end of the cut together in portrait.
      pose.fitWidth = 71;
      pose.portrait = surveyPose([589,1784],149,[518,1674],115,67);
    } else if (wp.id === 'health-centre') {
      pose.fitWidth = 39;
    } else if (wp.id === 'clinic-steps') {
      pose.fitWidth = 26;
    } else if (wp.id === 'engineering-bridge') {
      pose.fitWidth = 22;
    } else if (wp.id === 'museum-steps') {
      pose.fitWidth = 38;
    } else if (wp.id === 'chapel') {
      // Keep the frame on the lawn side of the tall neighbouring block.
      pose.fitWidth = 18.9;
    } else if (wp.id === 'red-bridge') {
      // Keep the tennis court and the roundabout on opposite sides of
      // the valley visible together at the height of the bungalow roofs.
      pose.fitWidth = 144;
      pose.portrait = { pos: [-36, 100, 246], look: [-96, 12, 150], fov: 62 };
    } else if (wp.id === 'new-asia') {
      pose.fitWidth = 86;
      pose.portrait = { pos: [-179, 132, -422], look: [-133, 72, -484], fov: 59 };
    } else if (wp.id === 'overview') {
      // Align the station-to-CYT axis with the tall screen and reduce the
      // medical centre roof in the foreground without losing the east side.
      pose.portrait = { pos: [-6, 156, -42], look: [2, 3, 22], fov: 66 };
    } else if (wp.id === 'cuhk-overview') {
      pose.portrait = { pos: [320, 430, 220], look: [-120, 28, -250], fov: 68 };
    }
  }
  if (wp.scenic && runtime.camera.aspect < 1 && !useWalk && wp.id !== 'cuhk-overview') {
    pose.fov = Math.max(pose.fov || 50, 58);
  }
  const sceneKey = wp.scene || pose.key;
  if (sceneKey === 'route' && spec?.pos && !start) {
    for (const view of [pose,pose.portrait]) if (view) {
      view.pos = stationPoint(view.pos);
      view.look = stationPoint(view.look);
    }
  }
  const sceneT = (spec && spec.t != null) ? spec.t : wp.t;
  if (state.mode === 'guide') state.mode = 'orbit';
  setStatus(wp.art ? () => t(wp.title) + ' · ' + t(wp.kicker) : wp.help);
  syncModeUi();
  // A straight flight between two ground-level cameras cuts through walls.
  if (instant || useWalk) {
    applyScene(sceneKey, sceneT);
    // Raise orbit limits before placing the camera so a jump out of Room 928
    // is not clamped by the interior maxDistance left from the corridor.
    configureOrbit();
    if (useWalk && wp.walk?.pos && !wp.art && !wp.walk.onDeck) {
      const [x,,z] = pose.pos;
      const start = nearestPath(x, z, surveyToScene, groundPose, hillsideStreets);
      if (start) setCameraPose(start, { updateControls: false });
      else jumpTo('station', { instant: true });
    } else {
      setCameraPose(pose, { updateControls: !useWalk });
      if (useWalk) stepWalk(0);
    }
    configureOrbit();
  } else {
    startFly(pose, sceneKey, sceneT, wp.scenic ? 1.48 : 1.12);
  }
}

function applyGuideTime(t) {
  shuttleTour?.detach();
  const sample = cameraPose(t);
  state.guideT = t;
  applyScene(sample.key, t);
  setCameraPose({ fov: sample.fov, pos: sample.pos, look: sample.look }, { updateControls: false });
  els.scrub.value = String(t);
  els.clock.textContent = formatClock(t) + ' / ' + formatClock(GUIDE_END);
}

function groundPose(x, z, from, to) {
  const feet = pathHeight(x, z, from, to);
  if ((!surfaces.inPassage(x,z,feet) && solidWall(...sceneToSurvey(x, z), .22)) || nearWall(x, z, feet, feet + walkEye(x,z))
    || !surfaces.headroom(x, z, feet, feet + walkEye(x,z))
    || Math.abs(surfaces.walk(x, z, feet) - feet) > .42) return false;
  // Face an open stretch of path so the first forward step leaves the door.
  const [u, v] = surveyToScene(...to);
  const length = Math.hypot(u - x, v - z);
  if (length < .01) return false;
  const eye = new THREE.Vector3(x, feet + walkEye(x,z), z);
  const next = eye.clone();
  for (let d = .07; d <= .63; d += .07) {
    next.set(x + d * (u - x) / length, eye.y, z + d * (v - z) / length);
    if (!tryWalk(eye, next)) return false;
  }
  const y = feet + walkEye(x,z);
  return { pos: [x, y, z], look: [u, y, v], fov: 64 };
}

function startOutsideBuilding([from, to, fraction]) {
  const [x, z] = surveyToScene(...from);
  const [u, v] = surveyToScene(...to);
  // Step slightly away from the wall, staying on the first edge.
  const t = fraction ?? Math.min(.5, .7 / Math.hypot(u - x, v - z));
  const a = x + t * (u - x), b = z + t * (v - z);
  const pose = groundPose(a, b, from, to) || nearestPath(a, b, surveyToScene, groundPose, hillsideStreets);
  if (pose) setCameraPose(pose, { updateControls: false });
  else jumpTo('station', { instant: true });
}

function selectedWalk() {
  // Keep the harbour vista and face each of the hillside entrances.
  // The default directory bearing faces out along the nearest road.
  if (state.waypointId === 'harmony') return null;
  if (state.waypointId === 'leung-kau-kui' || state.waypointId === 'lee-shau-kee') {
    // The presets face the signed east entrances. For a west selection
    // face the sheltered door from the adjoining lane or gallery.
    if (placeCard.entrance === 'place-37') return [[-186.7,1690.65],[-180.8,1690.65],0];
    if (placeCard.entrance === 'place-32') return [[-74.5,1731.8],[-68.9,1731.8],0];
    return null;
  }
  if (selectedBuilding.dataset.placeId === 'place-39') {
    if (placeCard.entrance === 'place-39-south') return null; // Central Avenue preset
    if (placeCard.entrance === 'place-39-north') return [[473,1634],[473.42,1637.49],0];
    return [[468.62,1637.74],[473.42,1637.49],0];
  }
  return walkingStart(selectedBuilding.dataset.placeId, placeCard.entrance);
}

// Save the actual view, including manual panning and zoom, for Back to map.
let returnView;
function setMode(mode, picked) {
  picking(false);
  if (mode === state.mode) return;
  const previous = state.mode;
  if (mode === 'walk') {
    returnView = previous === 'orbit' && !state.shuttleOn && !isInteriorView()
      ? { id: state.waypointId, frame: captureCameraFrame() } : null;
  }
  const start = picked || (mode === 'walk' && selectedBuilding && selectedWalk());
  clearBuilding();
  if (state.shuttleOn && mode !== 'orbit') setShuttle(false);
  if (state.mode === 'guide') {
    state.playing = false;
    write(els.playBtn, 'Play');
  }
  state.mode = mode;
  if (mode === 'guide') {
    fly = null;
    state.flying = false;
    applyGuideTime(0);
    setStatus('University Station to Room 928, Cheng Yu Tung Building');
  } else if (mode === 'walk') {
    const cam = runtime.camera;
    if (start) {
      fly = null;
      state.flying = false;
      if (start.harbour) {
        setCameraPose(harbourPose(start.harbour),{updateControls:false});
      } else startOutsideBuilding(start);
    } else if (!isInteriorView() || state.flying) {
      jumpTo(walkLandmark().id, { instant: true });
    } else {
      const dir = cam.getWorldDirection(tmpV);
      state.yaw = Math.atan2(dir.x, dir.z);
      state.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
    }
    els.advance.hidden = !!start;
    els.viewport.focus();
    setStatus(currentHelp());
  } else if (previous === 'walk' && returnView) {
    jumpTo(returnView.id, { instant: true });
    setCameraPose(returnView.frame);
    returnView = null;
  } else {
    jumpTo('cuhk-overview', { instant: true });
  }
  syncModeUi();
  configureOrbit();
}

// Keep the authored station concourse, lobby and lift floors. Outside that
// set, the road and terrain triangles are more reliable than scenery ray hits.
function stationFloor(x, z) {
  return x > -34 && x < 85 && z > -28 && z < 155;
}

function protectCamera() {
  if (!surfaces || state.sceneKey !== 'route' || state.mode === 'guide') return;
  const camera = runtime.camera;
  const p = camera.position;
  if (isInteriorView() && stationFloor(p.x, p.z)) return;
  const walking = state.mode === 'walk' && !state.flying;
  let minimum = ((walking && harbourWalk(p.x,p.z)) || offshore(p.x,p.z)) ? northGround(p.x,p.z)+(walking ? walkEye(p.x,p.z) : .8)
    : walking ? surfaces.terrain(p.x, p.z) + walkEye(p.x,p.z) : surfaces.cameraFloor(p.x, p.z);
  if (!walking && relief && (p.x < EXTENT.minX || p.z > EXTENT.maxZ)) {
    minimum = Math.max(minimum, .55*relief.height(...sceneToSurvey(p.x,p.z)) + .8);
  }
  // A walker in the pedestrian subway has an indexed floor beneath the
  // track. Keep the ordinary terrain clamp for orbit and unpaved ground.
  if (walking && p.z>RIVER_NORTH && p.y<minimum) {
    const eye=walkEye(p.x,p.z);
    const h=waterfront?.harbourFloor(...sceneToSurvey(p.x,p.z),(p.y-eye)/.55);
    if (h!=null) minimum=h*.55+eye;
  }
  if (p.y >= minimum) return;
  p.y = minimum;
  if (state.mode === 'orbit') camera.lookAt(controls.target);
  camera.updateMatrixWorld();
}

function floorHeight(x, z, yHint) {
  if (state.sceneKey === 'route' && harbourWalk(x,z)) {
    const [e,s] = sceneToSurvey(x,z);
    // The graded Tai Po Road pavement and carriageway continue across
    // the district boundary before joining the Kau To Shan roundabout.
    if (s>3000 && s<3193 && e>450 && e<612) {
      const road=surfaces.height(x,z,Infinity,'path');
      if (Number.isFinite(road)) return road;
    }
    const lane=yauKingFloor(x,z);
    if (Number.isFinite(lane)) return lane;
    const h = waterfront?.harbourFloor(e,s,(yHint-walkEye(x,z))/.55);
    if (h != null) return h*.55;
    // The older promenade continues ~550 metres north of the campus DEM.
    return surfaces.height(x,z,Infinity,'promenade');
  }
  // Batching moves static meshes out of the walkthrough hierarchy. Use
  // indexed paving outside and keep only the authored lobby and 9/F ray hits.
  const feet = yHint - walkEye(x,z);
  const outdoor = state.sceneKey === 'route';
  const base = outdoor ? surfaces.walk(x, z, feet) : .04;
  if (outdoor && !stationFloor(x,z)) return base;
  if (outdoor && onExitBFloor(x,z)) return base;
  const pad = outdoor ? Math.max(.02-stationDrop(x,z),base) : base;
  if (outdoor && (x < -11 || x > 16 || z < 43 || z > 78)) return pad;
  const root = outdoor ? runtime.route : runtime.corridor;
  raycaster.set(tmpV.set(x, feet + .42, z), down);
  raycaster.far = 2;
  const hit = raycaster.intersectObject(root, true).find(h =>
    h.object.visible && h.face && Math.abs(h.face.normal.y) > .72 && h.object !== routeRibbon && h.object !== corridorRibbon);
  return hit ? Math.max(pad,hit.point.y) : pad;
}

// Sample the destination once. In particular, the authored CYT stair
// treads sit above the indexed lobby slab. Testing the slab instead of
// the current tread used to trap the walker after the third step.
function tryWalk(eye, next) {
  const floor = floorHeight(next.x, next.z, eye.y);
  if (blocked(eye, next, floor)) return false;
  eye.set(next.x, floor + walkEye(next.x,next.z), next.z);
  return true;
}

function blocked(from, to, floor) {
  if (!Number.isFinite(floor)) return true;
  if (state.sceneKey === 'route') {
    const feet = from.y - walkEye(from.x,from.z);
    if (Math.abs(floor - feet) > 0.42) return true;
    if (harbourWalk(to.x,to.z)) return false;
    const [east,south] = sceneToSurvey(to.x,to.z);
    if (inLake(east,south,floor) || belowChungChiBank(east,south,floor)) return true;
    if (!surfaces.headroom(to.x, to.z, floor, floor + walkEye(to.x,to.z))
      || nearWall(to.x, to.z, floor, floor + walkEye(to.x,to.z))) return true;
    // The authored concourse and lobby have real doorways inside roof rings.
    return !stationFloor(to.x, to.z) && !surfaces.inPassage(to.x,to.z,floor)
      && solidWall(east,south, .22);
  }
  tmpV.copy(to).sub(from);
  const dist = tmpV.length();
  if (dist < 1e-4) return false;
  tmpV.multiplyScalar(1 / dist);
  const root = runtime.corridor;
  raycaster.set(from, tmpV);
  raycaster.far = dist + 0.38;
  const hits = raycaster.intersectObject(root, true);
  for (const hit of hits) {
    const mat = hit.object.material;
    const mats = Array.isArray(mat) ? mat : [mat];
    const glassy = mats.some((m) => m && m.transparent && m.opacity < 0.85);
    if (glassy) continue;
    if (hit.object === routeLine || hit.object === corridorLine) continue;
    if (hit.object === routeRibbon || hit.object === corridorRibbon) continue;
    if (hit.face && Math.abs(hit.face.normal.y) > 0.72) continue;
    return true;
  }
  return false;
}

function walkBounds(pos, previous = pos) {
  if (state.sceneKey === 'route' && harbourWalk(pos.x,pos.z)) return;
  if (state.sceneKey === 'route') {
    // Stop at the near boundary instead of snapping hundreds of metres
    // east when a step leaves the north or south end of the village.
    if (previous.x < EXTENT.minX + 8 && westernSlope(previous.z)) {
      pos.z = THREE.MathUtils.clamp(pos.z, VILLAGE_NORTH, VILLAGE_SOUTH);
    }
    const west = westernSlope(pos.z) ? VILLAGE_WEST : EXTENT.minX + 8;
    if (pos.x<west && Number.isFinite(yauKingFloor(pos.x,pos.z))) return;
    pos.x = THREE.MathUtils.clamp(pos.x, west, EXTENT.maxX - 8);
    // Allow a continuous walk from University Station across the old
    // survey boundary. Elsewhere keep the existing campus guard band.
    const south = relief && pos.x>=CUT_WEST && pos.x<=CUT_EAST ? RIVER_NORTH : EXTENT.maxZ-8;
    pos.z = THREE.MathUtils.clamp(pos.z, EXTENT.minZ + 8, south);
  } else {
    pos.x = THREE.MathUtils.clamp(pos.x, -52, 14);
    pos.z = THREE.MathUtils.clamp(pos.z, -16, 16);
  }
}

function stepWalk(dt) {
  if (state.mode !== 'walk' || state.flying) return;
  const { camera } = runtime;
  let ix = state.stick.x;
  let iz = state.stick.z;
  if (state.keys.has('KeyW') || state.keys.has('ArrowUp')) iz += 1;
  if (state.keys.has('KeyS') || state.keys.has('ArrowDown')) iz -= 1;
  if (state.keys.has('KeyA') || state.keys.has('ArrowLeft')) ix -= 1;
  if (state.keys.has('KeyD') || state.keys.has('ArrowRight')) ix += 1;
  if (!ix && !iz) {
    if (mtr?.aboard) return;
    const floor = floorHeight(camera.position.x, camera.position.z, camera.position.y);
    if (!Number.isFinite(floor)) return;
    if (state.sceneKey === 'route') {
      camera.position.y = floor + walkEye(camera.position.x,camera.position.z);
    } else {
      const dy = floor + EYE - camera.position.y;
      camera.position.y = Math.abs(dy) < .001 ? floor + EYE : camera.position.y + dy * Math.min(1, dt * 8);
    }
    return;
  }
  const running = state.stick.run || state.keys.has('ShiftLeft') || state.keys.has('ShiftRight');
  const speed = (running ? 5.8 : 3.4) / Math.max(1, Math.hypot(ix, iz));
  const sin = Math.sin(state.yaw);
  const cos = Math.cos(state.yaw);
  // Camera right is forward crossed with world up.
  const dx = (sin * iz - cos * ix) * speed * dt;
  const dz = (cos * iz + sin * ix) * speed * dt;
  // At low frame rates a full stride can skip a short tread or thin wall.
  const count = Math.ceil(Math.hypot(dx, dz) / .075);
  for (let i = 0; i < count; i++) {
    // Match the train's local metre scale. Keep ordinary outdoor
    // movement unchanged until a step reaches an open gate.
    if (mtr?.aboard) mtr.move(dx/count,dz/count);
    else if (!mtr?.tryDoor(dx/count/.55,dz/count/.55)) moveWalker(camera.position, dx / count, dz / count);
  }
  lookFromYawPitch();
  maybeLiftTransfer();
}

function moveWalker(eye, dx, dz) {
  const next = eye.clone();
  next.x += dx;
  next.z += dz;
  walkBounds(next, eye);
  if (tryWalk(eye, next)) return;
  // Slide along a wall if one component of a diagonal was blocked.
  if (dx && dz) {
    const z = next.z;
    if (tryWalk(eye, next.set(next.x, eye.y, eye.z))) return;
    tryWalk(eye, next.set(eye.x, eye.y, z));
  }
}

const passageCard = document.getElementById('passage-card');
let shownHall, shownLift;
function updatePassage() {
  const eye=runtime.camera.position;
  let stop;
  if (!mtr?.aboard && state.mode==='walk' && state.sceneKey==='route' && harbourWalk(eye.x,eye.z)) {
    const [e,s]=sceneToSurvey(eye.x,eye.z), h=(eye.y-walkEye(eye.x,eye.z))/.55;
    // Wu Kai Sha and Tai Po both extend north of the campus terrain.
    stop=waterfront?.centreLift(e,s,h) || relief?.penfoldLift(e,s,h) || stationLift(e,s,h);
  } else if (state.mode==='walk' && state.sceneKey==='route' && campusRailway) {
    const [e,s]=sceneToSurvey(eye.x,eye.z);
    stop=campusRailway.stationAccess.userData.liftAt(e,s,(eye.y-walkEye(eye.x,eye.z))/.55);
  }
  if (stop) {
    if (shownLift===stop) return;
    shownLift=stop;
    shownHall=null;
    if (groundInput?.locked()) groundInput.release();
    passageCard.hidden=false;
    write(passageCard.querySelector('strong'), () => t(stop.title ?? 'Station lift')+' · '+t(stop.name));
    write(passageCard.querySelector('span'), 'Choose a level');
    const choices=passageCard.querySelector('div');
    choices.replaceChildren();
    for (const target of stop.targets) {
      const button=document.createElement('button');
      button.type='button';
      write(button, () => t('Lift to ')+t(target.name));
      button.onclick=()=>{
        if (shownLift!==stop || state.mode!=='walk') return;
        state.keys.clear();
        groundInput.stopStick();
        setCameraPose(harbourPose(target.arrival),{updateControls:false});
        els.viewport.focus({preventScroll:true});
        updatePassage();
      };
      choices.append(button);
    }
    return;
  }
  const {current, lift} = state.mode === 'walk' && state.sceneKey === 'route'
    ? passages.locate(runtime.camera.position, walkEye(runtime.camera.position.x, runtime.camera.position.z)) : {};
  if (current === shownHall && lift === shownLift) return;
  shownHall = current;
  shownLift = lift;
  passageCard.hidden = !current;
  if (!current) return;
  write(passageCard.querySelector('strong'), current.title);
  const estimatedLift = current.stop?.lift === 'ksc' || current.stop?.lift === 'shaw' || current.stop?.lift === 'mmw';
  write(passageCard.querySelector('span'), estimatedLift ? 'Layout and lift location estimated' : 'Approximate indoor layout');
  const choices = passageCard.querySelector('div');
  choices.replaceChildren();
  if (!lift) return;
  if (groundInput?.locked()) groundInput.release();
  for (const target of passages.lifts) {
    if (target === lift || target.lift !== lift.lift) continue;
    const button = document.createElement('button');
    button.type = 'button';
    write(button, () => t('Lift to ') + t(target.to));
    button.onclick = () => {
      const {b,dx,dz} = target;
      state.keys.clear();
      groundInput.stopStick();
      const x=b.x-dx, z=b.z-dz, y=surfaces.walk(x,z,b.y)+walkEye(x,z);
      setCameraPose({pos:[x,y,z],look:[x-dx,y,z-dz],fov:64}, {updateControls:false});
      els.viewport.focus({preventScroll:true});
      updatePassage();
    };
    choices.append(button);
  }
}

function maybeLiftTransfer() {
  const { camera } = runtime;
  if (state.sceneKey === 'route') {
    // Ground floor faces west. Use the open leaves on the second bay,
    // including its centreline, and wait until the walker clears the sill.
    const { position, userData } = runtime.lift;
    const opening = Math.abs(userData.doors[0].position.x) - .36;
    const inCabin = camera.position.x > position.x - 1.47 && camera.position.x < position.x + 1.47
      && Math.abs(camera.position.z - position.z) < opening;
    if (inCabin) {
      applyScene('corridor', 51.2);
      camera.position.set(0, EYE, -7.2);
      state.yaw = 0;
      state.pitch = 0;
      lookFromYawPitch();
      state.waypointId = 'floor9';
      setStatus('Arrived on 9/F. Follow the corridor to Room 928.');
      syncModeUi();
    }
  }
}

function advanceWaypoint() {
  const list = WAYPOINTS.some((w) => w.id === state.waypointId) ? WAYPOINTS : CAMPUS_WAYPOINTS;
  const i = list.findIndex((w) => w.id === state.waypointId);
  const next = list[Math.min(list.length - 1, Math.max(0, i) + 1)];
  jumpTo(next.id);
}

let resetDirectory;
function setDrawer(open) {
  if (open) {
    groundInput?.release();
    picking(false);
  }
  els.drawer.classList.toggle('is-open', open);
  els.drawer.inert = !open;
  els.drawerToggle.setAttribute('aria-expanded', String(open));
  if (!open) resetDirectory();
  else {
    els.drawer.scrollTop = 0;
    els.drawerClose.focus({ preventScroll: true });
    if (state.playing) els.playBtn.click();
  }
}

function bindUi(routesData) {
  onLanguageChange(() => {
    repaint = true;
    updateLabels();
  });
  placeCard = createPlaceCard(routesData.stops, () => {
    clearBuilding();
    setStatus(currentHelp());
    els.viewport.focus({preventScroll:true});
  }, () => setMode('walk'), shuttleTour.openBuildings, focusBuilding);
  trainStart.addEventListener('click', () => {
    const station=stations.find(r=>r.id===walkLandmark().id);
    if (station && rail) setMode('walk',{harbour:rail.platformStart(station)});
  });
  gateStart.addEventListener('click', () => {
    const station=stations.find(r=>r.id===walkLandmark().id);
    if (station) setMode('walk',{harbour:station.entrance});
  });
  walkPreset.addEventListener('click', () => setMode('walk'));
  document.getElementById('walk-centre').addEventListener('click', () => {
    const rect = runtime.renderer.domElement.getBoundingClientRect();
    walkAt({clientX:rect.left+rect.width/2, clientY:rect.top+rect.height/2});
  });
  document.getElementById('walk-cancel').addEventListener('click', cancelPick);
  document.getElementById('view-traffic').addEventListener('click', () => {
    setDrawer(false);
    if (state.shuttleOn) setShuttle(false);
    state.mode = 'orbit';
    jumpTo('interchange', {instant:true});
  });
  const motion = document.getElementById('live-campus');
  function reflectMotion() {
    motion.setAttribute('aria-pressed', String(live));
    write(motion.querySelector('span'), live ? 'On' : 'Off');
  }
  reflectMotion();
  motion.addEventListener('click', () => {
    repaint = true;
    live = !live;
    try { localStorage.setItem('cuhk-motion', live ? 'on' : 'off'); } catch {}
    reflectMotion();
  });
  document.addEventListener('visibilitychange', () => {
    state.lastTs = 0;
    repaint = true;
  });
  runtime.renderer.domElement.addEventListener('webglcontextrestored', () => { repaint = true; });
  els.walkButton.addEventListener('click', () => {
    setDrawer(false);
    if (isInteriorView()) setMode('walk');
    else picking(true);
  });
  els.mapButton.addEventListener('click', () => {
    setDrawer(false);
    setMode('orbit');
    els.walkButton.focus({ preventScroll: true });
  });
  els.labelsBtn.addEventListener('click', () => {
    state.labelsOn = !state.labelsOn;
    els.labelsBtn.classList.toggle('is-on', state.labelsOn);
    els.labelsBtn.setAttribute('aria-pressed', state.labelsOn ? 'true' : 'false');
  });
  els.shuttleBtn.addEventListener('click', () => {
    if (!state.shuttleOn) {
      setDrawer(false);
      if (state.sceneKey !== 'route' || state.mode !== 'orbit') {
        state.mode = 'orbit';
        jumpTo('overview', { instant: true });
      }
    }
    setShuttle(!state.shuttleOn);
  });
  resetDirectory = bindBuildingSearch(els.drawer, focusBuilding, carParks);
  document.getElementById('parking-back').addEventListener('click', () => {
    setDrawer(true);
    document.getElementById('browse-parking').click();
    document.getElementById('building-search').focus({ preventScroll: true });
  });
  function openDirections() {
    picking(false);
    if (state.playing) els.playBtn.click();
    const origin = selectedBuilding?.dataset.placeId;
    setDrawer(false);
    shuttleTour.openBuildings(origin);
  }
  document.getElementById('building-directions').addEventListener('click', openDirections);
  els.directions.addEventListener('click', openDirections);
  els.fullCampus.addEventListener('click', () => jumpTo('cuhk-overview', { instant: true }));
  els.drawerToggle.addEventListener('click', () => setDrawer(!els.drawer.classList.contains('is-open')));
  function closePlaces() {
    setDrawer(false);
    els.drawerToggle.focus();
  }
  els.drawerClose.addEventListener('click', closePlaces);
  els.drawer.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && !ev.defaultPrevented) closePlaces();
  });
  setDrawer(false);

  const addGroup = (title, items) => {
    const heading = document.createElement('li');
    heading.className = 'waypoint-group';
    write(heading, title);
    els.list.appendChild(heading);
    items.forEach((wp) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.id = wp.id;
      const kicker = document.createElement('span');
      kicker.className = 'wp-kicker';
      write(kicker, wp.kicker);
      btn.append(kicker, translated(wp.title));
      btn.dataset.preset = wp.scenic ? '1' : '0';
      btn.addEventListener('click', () => {
        jumpTo(wp.id);
        if (wp.scenic || window.matchMedia('(max-width: 760px)').matches) setDrawer(false);
      });
      li.appendChild(btn);
      els.list.appendChild(li);
    });
  };
  addGroup('Campus views', SCENIC_PRESET_IDS.filter(campusHasView).map((id) => waypointById(id)));
  const estates = document.createElement('details');
  const summary = document.createElement('summary');
  write(summary, 'Ma On Shan housing estates');
  estates.append(summary);
  const estateList = document.createElement('li');
  estateList.className = 'estate-list';
  estateList.append(estates);
  els.list.append(estateList);
  const estateLabels = mapLabels.filter(({ btn }) => btn.dataset.estate);
  estateLabels.sort((a, b) => a.pos.z - b.pos.z);
  for (const { btn } of estateLabels) {
    const button = document.createElement('button');
    button.type = 'button';
    write(button, btn.dataset.estateName);
    button.addEventListener('click', () => btn.click());
    estates.append(button);
  }
  function addHarbourList(heading, entries) {
    const item = document.createElement('li');
    item.className = 'harbour-list';
    const views = document.createElement('details');
    const title = document.createElement('summary');
    write(title, heading);
    views.append(title);
    for (const wp of entries) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.id = wp.id;
      write(button, wp.title);
      button.addEventListener('click', () => {
        jumpTo(wp.id);
        setDrawer(false);
      });
      views.append(button);
    }
    item.append(views);
    els.list.append(item);
  }
  addGroup('Outdoor art', CAMPUS_WAYPOINTS.filter(wp => wp.art));
  addGroup('More places', CAMPUS_WAYPOINTS.filter((wp) => !wp.scenic && wp.id !== 'colleges'));
  addGroup('University Station and Cheng Yu Tung Building', WAYPOINTS);
  bindHarbourPlaces = () => {
    if (!destinations || els.list.querySelector('.harbour-list')) return;
    const campusViews = [...els.list.querySelectorAll('button[data-id]')];
    for (const id of SCENIC_PRESET_IDS) {
      if (campusViews.some(btn => btn.dataset.id === id) || !campusHasView(id)) continue;
      const wp = waypointById(id);
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.id = wp.id;
      const kicker = document.createElement('span');
      kicker.className = 'wp-kicker';
      write(kicker, wp.kicker);
      btn.append(kicker, translated(wp.title));
      btn.dataset.preset = wp.scenic ? '1' : '0';
      btn.addEventListener('click', () => {
        jumpTo(wp.id);
        if (wp.scenic || window.matchMedia('(max-width: 760px)').matches) setDrawer(false);
      });
      li.appendChild(btn);
      const heading = [...els.list.children].find(item => item.classList.contains('waypoint-group'));
      heading?.after(li);
    }
    const estateDetails = els.list.querySelector('.estate-list details');
    if (estateDetails) {
      const estateLabels = mapLabels.filter(({ btn }) => btn.dataset.estate);
      estateLabels.sort((a, b) => a.pos.z - b.pos.z);
      for (const { btn } of estateLabels) {
        if ([...estateDetails.querySelectorAll('button')].some(button => button.textContent === btn.dataset.estateName)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        write(button, btn.dataset.estateName);
        button.addEventListener('click', () => btn.click());
        estateDetails.append(button);
      }
    }
    const { maOnShanViews, taiPoEstates, harbourViews, districtViews } = destinations;
    addHarbourList('Ma On Shan town', maOnShanViews);
    addHarbourList('Sha Tin and Tai Po walks', districtViews);
    addHarbourList('Tai Po housing estates', taiPoEstates);
    addHarbourList('More harbour views', harbourViews.filter(wp => !SCENIC_PRESET_IDS.includes(wp.id)));
  };
  if (destinations) bindHarbourPlaces();

  document.getElementById('guide-exit').addEventListener('click', () => {
    setMode('orbit');
    els.drawerToggle.focus();
  });
  els.playBtn.addEventListener('click', () => {
    if (state.mode !== 'guide') setMode('guide');
    state.playing = !state.playing;
    state.guideClock = performance.now();
    if (state.playing && state.guideT >= GUIDE_END - 0.05) applyGuideTime(0);
    write(els.playBtn, state.playing ? 'Pause' : 'Play');
  });
  els.scrub.addEventListener('input', () => {
    if (state.mode !== 'guide') setMode('guide');
    state.playing = false;
    write(els.playBtn, 'Play');
    applyGuideTime(Number(els.scrub.value));
  });
  els.advance.addEventListener('click', advanceWaypoint);

}

function updateCompass() {
  if (!mapTools.hidden) {
    const topDown = controls.getPolarAngle() < .02;
    const label = topDown ? '3D' : '2D';
    if (tiltButton.textContent !== label) {
      tiltButton.textContent = label;
      const hint = topDown ? 'Tilt the map' : 'View from above';
      attribute(tiltButton, 'title', hint);
      attribute(tiltButton, 'aria-label', hint);
    }
    const angle = Math.round(1000 * controls.getAzimuthalAngle()) / 1000;
    if (angle !== compassAngle) {
      compassAngle = angle;
      compass.style.transform = 'rotate(' + angle + 'rad)';
    }
  }
}

function bindOrbit() {
  resize();

  controls = new OrbitControls(runtime.camera, runtime.renderer.domElement);
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  for (const action of ['in','out','north','tilt']) {
    document.getElementById('map-' + action).addEventListener('click', () => adjustMap(action));
  }
  const canvas = runtime.renderer.domElement;
  mapInput = bindMapControls({
    canvas, controls, begin:beginMapGesture, constrain:clampOrbitTarget, adjust:adjustMap,
    enabled:()=>state.mode==='orbit' && !isInteriorView() && !shuttleTour?.following,
    pick:e=>{ if (!walkPicker.hidden) walkAt(e); },
  });
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  if (window.ResizeObserver) {
    const size = new THREE.Vector2();
    new ResizeObserver(() => {
      runtime.renderer.getSize(size);
      if (size.x !== els.viewport.clientWidth || size.y !== els.viewport.clientHeight) resize();
    }).observe(els.viewport);
  }
}

function bindInput() {
  const canvas = runtime.renderer.domElement;
  groundInput = bindGroundControls({
    canvas, pad:els.walkPad, state, takeControl,
    look(dx,dy,sensitivity) {
      state.yaw -= dx * sensitivity;
      state.pitch = THREE.MathUtils.clamp(state.pitch - dy * sensitivity, -1.42, 1.42);
      lookFromYawPitch();
    },
  });
  const walkingKeys = new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight',
    'ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
  window.addEventListener('keydown', ev => {
    if (document.querySelector('dialog[open]') || els.drawer.classList.contains('is-open')) return;
    if (ev.code === 'Escape') {
      if (groundInput.locked()) return groundInput.release();
      if (selectedBuilding) document.getElementById('place-close').click();
      if (!walkPicker.hidden) cancelPick();
      return;
    }
    if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.target.closest('input,textarea,select,[contenteditable]')) return;
    if (state.mode === 'walk') {
      if (ev.code==='KeyE' && !ev.repeat && document.querySelector('#mtr-card:not([hidden]) button')) {
        document.querySelector('#mtr-card button').click();
        return;
      }
      if (ev.code==='KeyE' && shownLift?.targets && !ev.repeat) {
        passageCard.querySelector('button')?.click();
        return;
      }
      if (ev.code === 'KeyM' && !ev.repeat && canvas.requestPointerLock) {
        if (groundInput.locked()) groundInput.release();
        else document.getElementById('mouse-look').click();
      }
      if (walkingKeys.has(ev.code)) {
        ev.preventDefault();
        state.keys.add(ev.code);
      }
      return;
    }
    if (ev.target.closest('summary') || !walkPicker.hidden) return;
    if (state.mode === 'orbit') mapInput.key(ev);
    if (ev.code === 'Space' && state.mode === 'guide' && !ev.target.closest('button')) {
      ev.preventDefault();
      els.playBtn.click();
    }
  });
  function cancelInput() {
    groundInput.release();
    mapInput.clear();
  }
  window.addEventListener('blur', cancelInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelInput(); });
  document.addEventListener('focusin', e => {
    if (e.target.closest('dialog,input,textarea,select')) cancelInput();
  });
  window.addEventListener('keyup', (ev) => state.keys.delete(ev.code));
}

function drawFrame(ts) {
  const elapsed = Math.max(0, Math.min(.25, (ts - (state.lastTs || ts)) / 1000));
  const dt = Math.min(.05, elapsed);
  const outside = state.sceneKey === 'route' && !isInteriorView();
  const moving = outside && live && !document.hidden;
  if (moving) {
    runtime.route.userData.interchange.update(elapsed);
    campusRailway.group.userData.update(elapsed);
    highwayRoot.userData.update(elapsed);
    coastlineRoot.userData.update(elapsed);
  }
  campusRoutes.traffic(moving ? elapsed : 0, outside && state.mode !== 'guide');
  state.lastTs = ts;
  updateFly(ts);
  if (state.mode === 'guide' && state.playing && !state.flying) {
    const now = ts;
    const guideDt = Math.min(1, Math.max(0, (now - (state.guideClock || now)) / 1000));
    state.guideClock = now;
    applyGuideTime(Math.min(GUIDE_END, state.guideT + guideDt));
    if (state.guideT >= GUIDE_END) {
      state.playing = false;
      write(els.playBtn, 'Play');
    }
  } else {
    state.guideClock = ts;
  }
  if (state.mode === 'orbit' && controls && !state.flying) {
    controls.update();
    if (!shuttleTour?.following && !shuttleTour?.overview) clampOrbitTarget();
  }
  updateCampusFog();
  updateCompass();
  stepWalk(dt);
  mtr?.update(document.hidden?0:elapsed,moving);
  updatePassage();
  if (campusRoutes && campusRoutes.update) {
    campusRoutes.update(dt, {
      time: ts,
      cameraY: runtime.camera.position.y,
    });
  }
  shuttleTour?.update(dt);
  protectCamera();
  updateRouteRibbon(ts);
  if (stationBackdrop) {
    // Ground and orbit use the same roads, skyline and collision surfaces.
    // Only the guided film has its own close-up hospital and approach.
    stationBackdrop.visible = state.mode === 'guide';
    if (medicalCentre) medicalCentre.visible = !stationBackdrop.visible;
  }
  // The labels can finish fading without submitting the whole campus
  // again when the user has paused ambient motion. Retain live route
  // overlays, damping, touch input, daylight and resize invalidations.
  const camera = runtime.camera;
  setOrbitNear(camera, outside && state.mode === 'orbit');
  camera.updateMatrixWorld();
  if (!moving && !state.playing && !state.shuttleOn && !state.routeOn
      && !repaint && paintedView.equals(camera.matrixWorld) && paintedProjection.equals(camera.projectionMatrix)) {
    updateLabels();
    return;
  }
  repaint = false;
  paintedView.copy(camera.matrixWorld);
  paintedProjection.copy(camera.projectionMatrix);
  campusRoot.userData.forestDetail(camera);
  campusRoot.userData.roofDetail?.(camera);
  if (campusRoads.visible) campusRoads.userData.railDetail(camera);
  if (coastlineRoot.visible) coastlineRoot.userData.cullShore(camera);
  renderExplore(state.sceneKey === 'route' && state.mode !== 'guide' && !isInteriorView()
    ? sunlight.direction : null, surfaces.terrain);
  // applyExploreScene paints the Rev 91 beige sky; restore campus daylight after it.
  updateCampusFog();
  updateLabels();
  shuttleTour?.projectPins();
}

function tick(ts) {
  drawFrame(ts);
  requestAnimationFrame(tick);
}

function setOrbitNear(camera, outside) {
  // At high altitude a 5 cm near plane rounds the harbour surface and
  // reclaimed land into the same depth pixels. Preserve close-up precision
  // in Ground view, indoor scenes and on the guided walk.
  const near = outside
    ? THREE.MathUtils.clamp((camera.position.y - 110) * .004, .05, 2) : .05;
  if (camera.near !== near) {
    camera.near = near;
    camera.updateProjectionMatrix();
  }
}

function startPreview() {
  let queued = false;
  function paint() {
    queued = false;
    if (!preview) return;
    protectCamera();
    updateCompass();
    setOrbitNear(runtime.camera, true);
    preview.draw();
  }
  preview.refresh = () => {
    if (!queued) requestAnimationFrame(paint);
    queued = true;
  };
  controls.addEventListener('change', preview.refresh);
  paint();
  write(els.loading.querySelector('h2'), mapHint());
  els.loading.classList.add('is-progressive');
  performance.mark('map-interactive');
}

// Report completed stages and allow the progress bar to paint.
async function loading(step, label) {
  const bar = document.getElementById('load-progress');
  bar.value = step - 1;
  write(document.getElementById('load-stage'), () => t(label) + '…');
  document.getElementById('load-count').textContent = step + ' / ' + bar.max;
  await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

async function readMap(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Could not load ' + path);
  return response.json();
}

async function boot() {
  await loading(2, 'Reading campus data');
  const requestedView = new URLSearchParams(location.search).get('view');
  const viewId = ['lake','lake-ad-excellentiam'].includes(requestedView) ? 'chungchi' :
    ['kkb','leung-kau-kui-building'].includes(requestedView) ? 'leung-kau-kui' :
    ['lsk','lee-shau-kee-building'].includes(requestedView) ? 'lee-shau-kee' :
    requestedView === 'mmw' ? 'mong-man-wai' :
    requestedView === 'pavilion-of-harmony' ? 'harmony' : requestedView;
  const harbourFirst = needsHarbourView(viewId);
  const [foot, campusData, osmRoads, routesData, coastData, earlyCoast] = await Promise.all([
    readMap('./scene/lae-cyt-footprint.json'), readMap('./data/cuhk-campus.json'),
    readMap('./data/cuhk-osm-roads.json'), readMap('./data/cuhk-routes.json?legs=6'),
    readMap('./data/tolo-coastline.json'),
    harbourFirst ? loadWaterfront() : loadCampusCoast(),
  ]);
  campusData.lake = [shore];
  if (harbourFirst) harbourReady = true;
  await loading(3, 'Preparing University Station and Cheng Yu Tung Building');
  await init(foot, els.viewport);
  runtime = getExploreRuntime();
  runtime.renderer.domElement.setAttribute('aria-hidden', 'true');
  els.viewport.appendChild(runtime.renderer.domElement);
  const requested = northViews.find(view => view.id === viewId);
  preview = firstView(runtime);
  bindOrbit();
  await loading(4, 'Shaping the campus terrain');
  campusRoot = buildCampus(campusData, { useEnvironmentTrees: true });
  campusSampler = campusRoot.userData.sampler;
  runtime.scene.add(campusRoot);
  // campus.js still paints long harbour-dispatch paths as grey carriageways.
  // The OSM vehicle network in campus-roads.js replaces those strips.
  for (const name of ['campus-roads', 'campus-curbs']) {
    const mesh = campusRoot.getObjectByName(name);
    if (mesh) mesh.visible = false;
  }
  const getGroundY = gradeShawHallForecourt(THREE, campusRoot, campusRoot.userData.getGroundY);
  const terrain = campusRoot.userData.getTerrainY;
  surfaces = createSurfaces((x,z) => {
    // In the western overlap both grids are visible. Use the same
    // upper surface as the road decks and the building foundations.
    if (x<VILLAGE_EAST && (westernSlope(z) || (relief && x>=LANE_WEST && z>=LANE_NORTH && z<VILLAGE_NORTH))) {
      const h = relief.height(...sceneToSurvey(x,z))*.55;
      return x<CAMPUS_RIM ? h : Math.max(h,terrain(x,z));
    }
    if (relief && z > CUT_NORTH && z <= RIVER_NORTH && x>=CUT_WEST && x<=CUT_EAST) {
      return relief.height(...sceneToSurvey(x,z))*.55;
    }
    return terrain(x,z);
  });
  const extraClearance = collectRoadClearanceRings();
  hideRev91Fillers(runtime.route);
  const district = requested && await inBackground(earlyCoast.prepareDistrict(coastData, {
    eastOnly: destinations.maOnShanViews.includes(requested),
  }));
  let shawWest, railway;
  if (!district) {
    shawWest = createShawWestLandmarks(THREE, { campusData, getGroundY, sampler: campusSampler });
    railway = createCampusRailway(THREE, { campusData, getGroundY, surveyToScene });
  }
  const routeView = ALL_WAYPOINTS.find(wp => wp.id === viewId && wp.scene === 'route');
  // Art cameras are registered after the walk surfaces are ready. Show
  // the college during loading and keep any camera move the visitor makes.
  const pendingArt = isOutdoorArt(viewId);
  const initialId = requested?.id || routeView?.id || (viewId === 'na-clock' ? 'new-asia' : 'overview');
  jumpTo(initialId, { instant: true });
  const initialCamera = pendingArt && runtime.camera.position.clone();
  const roads = createCampusRoadsSteps(THREE, {
    campusData,
    routesData,
    getGroundY,
    getTerrainY: campusRoot.userData.getTerrainY,
    osmRoads,
    hillsideWalks: hillsideWalks(),
    osmOverlay: new URLSearchParams(location.search).has('osm'),
    extraClearance,
  });
  if (district) preview.include(district.group);
  else {
    preview.include(campusRoot, runtime.route, shawWest, railway.group);
    preview.station(roads.next().value);
  }
  bindInput();
  startPreview();
  await loading(5, 'Connecting roads and paths');
  // Start optional scenery concurrently after first interaction. Only
  // wait on the layer currently being drawn, so a slow valley download
  // cannot delay the campus. Keep the original skyline as a fallback.
  const optional = task => task.catch(error => {
    console.warn('Optional map detail unavailable', error);
  });
  const woodlandTask = optional(readMap('./data/cuhk-woodland.json'));
  const roofTask = optional(Promise.all([
    import('./campus-rooftops.js?roofs=1'), readMap('./data/cuhk-roofs.json?grade=5'),
  ]));
  const courtTask = optional(import('./campus-courts.js?courts=3'));
  const westTask = optional(import('./campus-west.js?ridge=5'));
  const hillTask = optional(Promise.all([
    import('./campus-foothills.js?ridge=11'), readMap('./data/cuhk-foothills.json'),
  ]));
  campusRoads = await inBackground(roads);
  surfaces.addRoads(campusRoads);
  campusRoads.add(createRedBridge(THREE, surfaces, surveyToScene));
  if (!district) {
    preview.clearPaving();
    preview.include(campusRoads);
    preview.refresh();
  }
  await yieldMap();
  // Use the raised forecourt and covered walk above the base station pad.
  const apron = campusRoot.getObjectByName('hero-pad');
  // The legacy pad at 5.30 mPD would hide the 5.12 mPD lower walk.
  // Trim its render and collision triangles together before indexing.
  recessExitBPad(apron);
  surfaces.add(apron.geometry.clone().applyMatrix4(apron.matrix), 'station');
  for (const geometry of runtime.route.userData.paving) surfaces.add(geometry, 'station');
  const buildingWall = makeBuildingClearance([
    ...campusRoot.userData.solidFootprints,
    ...campusRoads.userData.parkingColumns,
    LINGNAN_SIGNATURE, UNITED_CASCADE, ...RED_BRIDGE_WALLS,
    ...pierFootprints,
    YIA_WEST_BASE, ARCHITECTURE_BASE, HYATT_BASE,
    ...extraClearance.filter(item => item.blocksWalks),
  ]);
  solidWall = (e,s,pad) => (buildingWall(e,s,pad) && !humanitiesRecess(e,s,pad)) ||
    forecourtBlocked(e,s) || southStepsBlocked(e,s) || newAsiaStepsBlocked(e,s) ||
    (e > 370 && e < 580 && s > 1505 && s < 1610 && (naPavilionBlocked(e,s) || naGroundsBlocked(e,s)));
  const onRoad = roadSurfaceClearance(campusRoads);
  // Grade the stair approaches against the actual University Mall terrace.
  await yieldMap();
  const central = createCentralUpperLandmarks(THREE, {
    campusData,
    getGroundY,
    sampler: campusSampler,
  });
  indexLandings(central, surfaces);
  await yieldMap();
  const chungChi = createChungChiAcademicLandmarks(THREE, {
    campusData,
    getGroundY,
    sampler: campusSampler,
  });
  chungChi.add(buildClinic(THREE));
  indexLandings(chungChi, surfaces);
  await yieldMap();
  const sciencePark = await createScienceParkLandmarks(THREE, {
    scienceParkData: scienceParkExteriors,
    onRoad,
    campusData,
    getGroundY,
    sampler: campusSampler,
  });
  // The survey terrain is below sea level on reclaimed land. Use the
  // actual podium, lawns and granite pads when grading their approaches.
  const parkGround = sciencePark.getObjectByName('science-park-ground');
  for (const mesh of parkGround.children) {
    if (mesh.name && mesh.isMesh) surfaces.add(mesh.geometry, 'terrace');
  }
  // Grade the path arriving from the west against the finished corners
  // of the Tai Po Road entrance before connecting the rest of the walks.
  await yieldMap();
  highwayRoot = createCampusHighways(THREE, {
    campusData, getGroundY, surveyToScene, surfaces, gateEdges: campusRoads.userData.gateEdges,
  });
  await yieldMap();
  const links = await inBackground(addConnectionsSteps(THREE, campusRoads, surfaces, solidWall,
    (e, s, pad) => onRoad(e, s, pad) || onTolo(e, s, pad), sciencePark.userData.podiumY));
  await yieldMap();
  const onWalk = makeBuildingClearance(links);
  // A trunk can clear the road while its crown hides a stop from above.
  // Allow for the largest hillside crown and the stop ring in survey metres.
  const bays = routesData.stops.filter((s) => s.kind === 'shuttle').map((s) => s.survey);
  const nearPier = makeBuildingClearance(pierFootprints);
  applyCampusEnvironment(campusRoot, campusData, (east, south, pad) =>
    nearPier(east, south, pad + 2) || onRoad(east, south, pad) || onWalk(east, south, pad) ||
    redBridgeClearance(east,south,Math.max(4,pad)) ||
    bays.some(([e, s]) => (east - e) ** 2 + (south - s) ** 2 < 8.5 ** 2), solidWall, await woodlandTask);
  const rocks = campusRoot.getObjectByName('campus-rock-ledges');
  if (rocks) surfaces.add(rocks.geometry, 'terrace');
  const lakeMesh = campusRoot.getObjectByName('lake-ad-excellentiam');
  if (lakeMesh) lakeMesh.visible = false;
  // Ask the driver to start common terrain, foliage and façade programs
  // while the CPU constructs the colleges. Use the actual scene lights.
  if (runtime.renderer.extensions.has('KHR_parallel_shader_compile')) {
    runtime.renderer.compile(campusRoot, runtime.camera, runtime.scene);
  }
  await loading(6, 'Building the colleges');
  const lower = createLowerCampusLandmarks(THREE, {
    campusData,
    getGroundY,
    surveyToScene,
  });
  addStopCanopies(THREE, lower, surfaces);
  indexLandings(lower, surfaces);
  surfaces.add(lower.getObjectByName('yia-wmy-court').geometry, 'terrace');
  await yieldMap();
  const naUc = createNaUcLandmarks(THREE, {
    campusData,
    getGroundY,
    sampler: campusSampler,
  });
  shawWest ??= createShawWestLandmarks(THREE, { campusData, getGroundY, sampler: campusSampler });
  const [courts, roofs] = await Promise.all([courtTask, roofTask]);
  if (courts) {
    const playingFields = courts.campusCourts(campusRoot, lower);
    lower.add(playingFields);
    indexLandings(playingFields,surfaces);
  }
  if (roofs) {
    // The ten New Asia buildings now carry their own roof equipment.
    // Old absolute levels float over the lower wings and open courts.
    const boxes = NEW_ASIA_BUILDINGS.map(site => site.surveyBox);
    const rows = roofs[1].filter(([e,s]) => !boxes.some(([x,z,X,Z]) => e >= x && e <= X && s >= z && s <= Z)
      && !(e >= 512 && e <= 531 && s >= 2429 && s <= 2464)
      && !(e >= 215 && e <= 286 && s >= 1770 && s <= 1835)
      && !(e >= 463 && e <= 504 && s >= 1638 && s <= 1717)
      && !(e >= 362 && e <= 390 && s >= 2268 && s <= 2320));
    roofs[0].campusRooftops(campusRoot, rows, surveyToScene, .55);
  }
  indexLandings(naUc, surfaces);
  // Look out from under the glass canopy, with the banyan on the right.
  const [px,pz] = surveyToScene(552.75,1518.5);
  const eye = HARMONY_Y + walkEye(px,pz);
  waypointById('harmony').walk = {
    pos: [px,eye,pz], look: [px + 8.4,eye - .67,pz - 5.43], fov: 62, onDeck: true,
  };
  indexLandings(shawWest, surfaces);
  if (!district) {
    preview.include(lower, chungChi, naUc, central);
    // At station scale the colleges are offscreen. Pick them up on the
    // next gesture without redrawing the unchanged foreground.
    if (!activeOrbitFrame) preview.refresh();
  }
  await loading(7, harbourFirst ? 'Adding Science Park and the waterfront' : 'Adding Science Park and the campus shore');
  const coast = earlyCoast;
  landmarkRoot = new THREE.Group();
  landmarkRoot.name = 'cuhk-hero-landmarks';
  const art = createOutdoorArt(surveyToScene, surfaces, EYE);
  indexLandings(art.root, surfaces);
  CAMPUS_WAYPOINTS.push(...art.views);
  ALL_WAYPOINTS.push(...art.views);
  if (pendingArt && state.mode === 'orbit' && state.waypointId === initialId
      && runtime.camera.position.distanceToSquared(initialCamera) < .0001) {
    jumpTo(viewId, { instant: true });
  }
  landmarkRoot.add(lower, central, chungChi, naUc, shawWest, sciencePark, art.root);

  landmarkRoot.userData.labels = [
    ...(lower.userData.labels || []),
    ...(central.userData.labels || []),
    ...(chungChi.userData.labels || []),
    ...(naUc.userData.labels || []),
    ...art.labels,
    ...(shawWest.userData.labels || []),
    ...(sciencePark.userData.labels || []),
  ];
  landmarkRoot.userData.scienceParkBuildings = sciencePark.userData.buildingCount;
  harbourRoot = createHarbourCuhkExteriors(THREE, getGroundY, [
    ...newAsiaSites,
    'cuhk-leung-fung-yee-building', // The two bridge portals require an individually cut shell.
    'cuhk-yasumoto',
    'cuhk-architecture',
    'cuhk-chapel',
    'cuhk-cheng-yu-tung',
    'cuhk-hyatt-sha-tin',
    'cuhk-medical-centre',
    'cuhk-health-centre',
    'cuhk-sports-centre',
    'cuhk-kwok-sports',
    ...harbourIdsCoveredByExclusions([
      ...LOWER_CAMPUS_EXCLUSIONS,
      ...CENTRAL_UPPER_EXCLUSIONS,
      ...CHUNG_CHI_ACADEMIC_EXCLUSIONS,
      ...NA_UC_EXCLUSIONS,
      ...SHAW_WEST_EXCLUSIONS,
      ...SCIENCE_PARK_EXCLUSIONS,
      ...CYCLE_TRACK_EXCLUSIONS,
    ]),
  ]);
  runtime.scene.add(campusRoads);
  campusRailway = railway ?? createCampusRailway(THREE, { campusData, getGroundY, surveyToScene });
  runtime.scene.add(campusRailway.group);
  runtime.scene.add(highwayRoot);
  // Coastline and cycle-track modules own the waterfront; hide the highway copies so they cannot Z-fight.
  for (const name of ['tolo-cycle-track', 'tolo-promenade', 'tolo-seawall']) {
    const mesh = highwayRoot.getObjectByName(name);
    if (mesh) mesh.visible = false;
  }
  await yieldMap();
  const banks = harbourFirst
    ? await inBackground(coast.prepareDistrict(coastData, { district }))
    : (district || coast.emptyDistrict());
  await yieldMap();
  const [hills, west] = await Promise.all([hillTask, westTask]);
  if (hills) relief = hills[0].foothills(hills[1], surveyToScene, .55, coastData.southShore, west);
  coastlineRoot = coast.createCampusCoastline(coastData, { campusRoot, getGroundY, district: banks, relief });
  runtime.scene.add(coastlineRoot);
  const inBuilding = makeBuildingClearance([...campusData.buildings, ...extraClearance, WATER_LANDING]);
  await yieldMap();
  cycleTrackRoot = createCampusCycleTrack({
    blocked: (e, s, pad) => onRoad(e, s, pad) || inBuilding(e, s, pad),
    coastData,
    coastlineRoot,
    getGroundY,
    surveyToScene,
  });
  runtime.scene.add(cycleTrackRoot);
  surfaces.add(coastlineRoot.getObjectByName('coast-promenade').geometry, 'promenade');
  cycleTrackRoot.traverse(mesh => {
    if (mesh.isMesh && /-(park-lawn|seawall-strip|promenade|surface)$/.test(mesh.name)) {
      surfaces.add(mesh.geometry, 'promenade');
    }
  });
  // Keep the coast ahead of the large building groups for named terrain
  // lookups. Attach all roots before the next frame's clearance checks.
  runtime.scene.add(landmarkRoot, harbourRoot);
  // A timer or fixed frame budget could expire before the colleges arrive.
  clearHaddonCaveSceneIntrusions(campusRoot);
  runtime.scene.updateMatrixWorld(true);
  await loading(8, 'Preparing routes and stops');
  finishCampusEnvironment(campusRoot, campusData);
  gradeHoSinHangEntrance(campusRoot, landmarkRoot);
  if (relief) {
    const village = west && makeBuildingClearance(west.villageRings);
    const verge = west && makeBuildingClearance(west.villageVerge);
    await inBackground(relief.populate(coastlineRoot, terrain, (e,s,r) =>
      (west && e < -175 && (village(e,s,r) || verge(e,s,r))) ||
      redBridgeClearance(e,s,r) || onRoad(e,s,r) || onWalk(e,s,r) || solidWall(e,s,r) || onTolo(e,s,r)));
    indexLandings(relief.cycle, surfaces);
    if (waterfront) waterfront.registerSouthernWalks(relief.walks,relief.height,relief.belowGround,relief.guards);
    if (west) {
      hillsideStreets.push(...west.westHills(coastlineRoot, surveyToScene, .55, terrain, relief, surfaces));
      // The optional houses and their collisions appear in the same frame.
      west.clearVillageTrees(campusRoot, sceneToSurvey, village, verge);
      const campusWalls = solidWall;
      solidWall = (e,s,pad) => campusWalls(e,s,pad) || (e < -175 && s < 2330 && village(e,s,pad));
    }
  }
  // Walk from a nearby outdoor path when an estate is selected. Keep the
  // named park fallback on unmapped shores and if optional relief failed.
  const registerHarbourWalks = () => {
    if (!waterfront || !destinations) return;
    for (const wp of northViews) {
      const {id,harbour,title}=wp;
      const districtView=destinations.districtViews.includes(wp);
      if (!districtView && !harbour.estate && id!=='tai-po-market' && id!=='tai-po-innopark') continue;
      const [x,,z]=harbour.anchor;
      const candidate=districtView ? harbour.start : [...sceneToSurvey(x,z),125];
      const start=waterfront.harbourStart(...candidate);
      if (start) {
        harbour.start=candidate;
        harbour.walkName=title;
      } else {
        harbour.start=destinations.harbourViews.find(v=>v.id==='tai-po').harbour.start;
        harbour.walkName='Tai Po Waterfront Park';
      }
    }
  };
  registerHarbourWalks();
  campusRoutes = createCampusRoutesLayer(THREE, routesData, {
    roads: campusRoads.userData.shuttleRoads,
    roadGeometry: campusRoads.getObjectByName('campus-roads').geometry,
    toScene: surveyToScene,
  });
  runtime.scene.add(campusRoutes.group, campusRoutes.ambient);
  setShuttle(false);
  runtime.scene.traverse((obj) => {
    if (obj.isMesh && obj.geometry && obj.geometry.type === 'SphereGeometry' && obj.geometry.parameters && obj.geometry.parameters.radius >= 400) {
      obj.scale.setScalar(4.2);
    }
  });

  // Wave 12: let all one-shot post-add landmark and waterfront clearances
  // finish before discovering visible static geometry. Hidden legacy meshes
  // must remain outside the batches so they cannot reappear.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  runtime.scene.updateMatrixWorld(true);

  passages = buildPassages(THREE, landmarkRoot, surfaces, surveyToScene,
    runtime.route.getObjectByName('University Station'));
  // Index the B turn after path fitting so the generic pavement builder
  // cannot stack another kerb over the level transfer.
  for (const face of runtime.route.userData.exitB) surfaces.add(face,'station');
  const moving = new Set(runtime.route.userData.interchange.vehicles);
  placeStationLayers(THREE, [campusRoot, campusRoads, runtime.route, landmarkRoot, harbourRoot,
    highwayRoot, cycleTrackRoot, coastlineRoot], moving);
  surfaces.setDatum(stationDrop);
  // The surveyed stadium is exempt from the station warp. Index these
  // surfaces in their final frame so a walker stands on the court paint.
  const stadium=lower.getObjectByName('lingnan-stadium');
  for (const mesh of stadium.children) {
    if (mesh.name==='lingnan-track' || mesh.name.startsWith('lingnan-surface-')) {
      surfaces.add(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld),'terrace');
    }
  }
  indexLandings(campusRailway.footbridge, surfaces);
  indexLandings(campusRailway.stationAccess, surfaces);
  runtime.route.userData.interchange.setRoadHeight((x,z) => {
    if (z >= 2) return .16-stationDrop(x,z);
    const y = surfaces.height(x,z,Infinity,'campus-roads');
    return Number.isFinite(y) ? y : .11-stationDrop(x,z);
  });
  const walls = createWalkWalls(THREE, [runtime.route, landmarkRoot, harbourRoot, campusRailway.footbridge, campusRailway.stationAccess],
    moving, surfaces.terrain);
  // The exposed walk is narrow. Bound the actual rail and seats while
  // leaving the stair opening and the aisle in front of the benches clear.
  const unitedBarriers = makeBuildingClearance([
    ...lakeWalls(chungChi), ...campusRoads.userData.crestBarriers, ...(campusRoads.userData.stopBarriers || []),
  ]);
  nearWall = (x,z,feet,eye) => walls(x,z,feet,eye) || art.blocks(x,z,feet)
    || runtime.route.userData.blocksExitBRail(x,z,feet)
    || unitedBarriers(...sceneToSurvey(x,z),.12)
    || centreBlocked(...sceneToSurvey(x,z),feet) || humanitiesBlocked(...sceneToSurvey(x,z),feet);

  // Wave 12 Pass 3: all eight static outdoor layers share the route-only
  // visibility lifecycle. Consolidate them into one cross-root material pool
  // while retaining campusRoot (terrain, merged OSM buildings and
  // forest canopy) and the toggleable campus routes unchanged.
  // Moving vehicles, train cars and the gated CYT interior remain independent
  // local coordinate systems with their original animation/visibility roots.
  await loading(9, 'Combining the 3D models');
  const batchStats = [];
  {
    const trains = campusRailway.group.userData.trains;
    const trainRoots = new Set([trains?.north, trains?.south].filter(Boolean));
    const isTrafficObject = (obj) =>
      typeof obj.name === 'string' && obj.name.startsWith('tolo-traffic-');

    // Snapshot moving and gated roots before any hierarchy mutations. Never
    // batch while traversing an Object3D's live children array.
    const vehicles = [...runtime.route.userData.interchange.vehicles, ...coastlineRoot.userData.boats];
    highwayRoot.traverse((obj) => {
      if (obj.isGroup && isTrafficObject(obj)) vehicles.push(obj);
    });

    stationBackdrop = runtime.route.getObjectByName('station-hillside-backdrop');
    if (stationBackdrop) stationBackdrop.visible = false;
    medicalCentre = landmarkRoot.getObjectByName('cuhk-medical-centre');
    if (medicalCentre) medicalCentre.userData.noBatch = true;
    const cytInteriorGroup = runtime.route.getObjectByName('cyt-walkthrough-interior');

    staticBatchRoot = new THREE.Group();
    staticBatchRoot.name = 'cuhk-static-batches';
    staticBatchRoot.visible = state.sceneKey === 'route';
    runtime.scene.add(staticBatchRoot);

    // Protect independently animated and user-toggleable objects even when
    // they are currently visible and otherwise eligible for static batching.
    const skipObjects = new Set([...trainRoots, ...vehicles]);
    for (const obj of [routeLine, corridorLine, routeRibbon, corridorRibbon]) {
      if (obj) skipObjects.add(obj);
    }
    const shouldSkip = (obj) =>
      isTrafficObject(obj) || obj.name === 'cyt-walkthrough-interior'
      || obj.name === 'tolo-harbour-water' || obj.name === 'tolo-horizon-ocean';

    batchStats.push(await inBackground(batchStaticRootsSteps(THREE, staticBatchRoot, [
      landmarkRoot,
      harbourRoot,
      campusRoads,
      campusRailway.group,
      highwayRoot,
      coastlineRoot,
      cycleTrackRoot,
      runtime.route,
    ], { skipObjects, shouldSkip, cellSize: 140, retire: preview.retire })));

    // The explicit exclusion and noBatch boundary protect the interior from
    // cross-root batching. It remains the visibility target even if the aerial
    // gate has already hidden it. Hidden descendants stay excluded.
    if (cytInteriorGroup) {
      batchStats.push(batchStaticGroup(THREE, cytInteriorGroup, {
        includeHiddenRoot: true,
      }));
    }

    if (stationBackdrop) {
      batchStats.push(batchStaticGroup(THREE, stationBackdrop, { includeHiddenRoot: true }));
    }

    if (medicalCentre) batchStats.push(batchStaticGroup(THREE, medicalCentre));

    // Keep each vehicle's identity, parent, transforms and animation data.
    for (const vehicle of vehicles) {
      batchStats.push(batchStaticGroup(THREE, vehicle));
    }

    addFleetDetail(THREE, runtime.route.userData.interchange.vehicles,
      group => batchStaticGroup(THREE, group));
    // Moving vehicles are never a standing surface or a permanent wall.
    for (const car of runtime.route.userData.interchange.vehicles) {
      car.traverse(obj => { obj.raycast = () => {}; });
    }

    // Cars move independently along the railway curves. Never merge across
    // car boundaries or replace the Object3Ds referenced by the animator.
    for (const train of trainRoots) {
      for (const car of train.userData.cars ?? []) {
        if (car?.isObject3D) {
          batchStats.push(batchStaticGroup(THREE, car));
        }
      }
    }
  }

  await yieldMap();
  runtime.scene.updateMatrixWorld(true);

  const journeyHeight = journeySurface(surfaces);
  pathHeight = (x,z,from,to) => passages.landingHeight(x,z,from,to) ?? journeyHeight(x,z,from,to);
  shuttleTour = createShuttleTour(routesData, campusRoutes, runtime.camera, controls, focusShuttle,
    journeyHeight, () => {
      if (!state.shuttleOn) els.shuttleBtn.click();
    });
  buildLabels();
  buildCampusLabels();
  bindDaylight(value => {
    repaint = true;
    sunlight = value;
    updateCampusFog();
  });
  const startHarbourRide = () => {
    const town = coastlineRoot.getObjectByName('ma-on-shan-waterfront');
    if (!rail || !town || mtr) return;
    mtr=rail.createRide(town,{
      state, camera:runtime.camera, look:lookFromYawPitch,
      locate:()=>{
        const {x,y,z}=runtime.camera.position;
        return [...sceneToSurvey(x,z),(y-walkEye(x,z))/.55];
      },
      stand:pose=>setCameraPose(harbourPose(pose),{updateControls:false}),
      release:()=>{
        state.keys.clear();
        groundInput.release();
        els.viewport.focus({preventScroll:true});
        repaint=true;
      },
    });
  };
  if (harbourFirst) startHarbourRide();
  bindUi(routesData);
  await loading(10, 'Drawing the map');
  // Preserve every pan, pinch and rotation made during construction.
  controls.removeEventListener('change', preview.refresh);
  preview.dispose();
  preview = null;
  resize();
  syncModeUi();
  applyScene('route', state.sceneT);
  configureOrbit();
  protectCamera();

  const meta = getMeta();
  window.__explore = {
    ready: true,
    meta,
    waypoints: ALL_WAYPOINTS.map((w) => w.id),
    campus: true,
    getSurfaceStats: () => ({ ...surfaces.stats(), ...campusRoads.userData.connections }),
    getBatchStats: () => batchStats,
    getRendererInfo: () => ({
      render: { ...runtime.renderer.info.render },
      memory: { ...runtime.renderer.info.memory },
    }),
    getState: () => ({
      mode: state.mode,
      sceneKey: state.sceneKey,
      waypointId: state.waypointId,
      mtr: mtr?.status() ?? null,
      guideT: state.guideT,
      playing: state.playing,
      live,
      labelsOn: state.labelsOn,
      routeOn: state.routeOn,
      shuttleOn: state.shuttleOn,
      buildings: campusRoot && campusRoot.userData.buildingStats,
      trees: campusRoot && (campusRoot.userData.canopyCount || campusRoot.userData.treeCount),
      harbourExteriors: harbourRoot && harbourRoot.userData.stats,
      camera: runtime.camera.position.toArray(),
      canvas: (() => {
        const canvas = runtime.renderer.domElement;
        const rect = canvas.getBoundingClientRect();
        return {
          buffer: [canvas.width, canvas.height],
          css: [canvas.style.width, canvas.style.height],
          display: [rect.width, rect.height],
          aspect: runtime.camera.aspect,
          pixelRatio: runtime.renderer.getPixelRatio(),
        };
      })(),
    }),
    setMode,
    jumpTo,
    applyGuideTime,
    play: () => { if (!state.playing) els.playBtn.click(); },
    pause: () => { if (state.playing) els.playBtn.click(); },
    setCampusRoutes: (opts = {}) => {
      if (opts.guide != null) {
        state.routeOn = !!opts.guide;
        syncGuideRoute();
        repaint = true;
      }
      if (opts.shuttle != null) setShuttle(opts.shuttle);
    },
    lookAt: (pos, look, fov = 48) => {
      shuttleTour?.detach();
      setCameraPose({ pos, look, fov });
      configureOrbit();
    },
    debugPath: () => {
      if (!routeRibbon) {
        buildRouteLines();
        syncGuideRoute();
      }
      routeRibbon.geometry.computeBoundingBox();
      const bb = routeRibbon.geometry.boundingBox;
      const pts = [];
      const pad = campusRoot.getObjectByName('hero-pad');
      for (const t of [0, 5, 10.6, 12.4, 21, 28, 35]) {
        const p = cameraPose(t);
        pts.push({ t, eye: p.pos, floor: floorUnderPath(p.pos[0], p.pos[2], p.pos[1], 'route', pad) });
      }
      return { bb: { min: bb.min.toArray(), max: bb.max.toArray() }, pts };
    },
    getShuttleFleet: () => (campusRoutes && campusRoutes.fleet ? campusRoutes.fleet.map((entry) => {
      const nose = new THREE.Vector3(0, 0, -1).applyQuaternion(entry.mesh.quaternion);
      return {
        routeId: entry.mesh.userData.routeId,
        visible: entry.mesh.visible && entry.mesh.parent && entry.mesh.parent.visible,
        pos: entry.mesh.position.toArray(),
        progress: entry.progress,
        nose: nose.toArray(),
      };
    }) : []),
    getVisibleLabels: () => [...els.labels.querySelectorAll('.map-label')]
      .filter((btn) => !btn.hidden && Number(btn.dataset.opacity || btn.style.opacity || 0) > 0.45)
      .map((btn) => {
        const r = btn.getBoundingClientRect();
        return {
          text: btn.textContent,
          tier: Number(btn.dataset.tier || 2),
          key: btn.dataset.key,
          rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
        };
      }),
  };
  const finishHarbour = async () => {
    const districtState = coastlineRoot.userData.district;
    if (!districtState?.farEast || !districtState?.banks) {
      const coast = await loadWaterfront();
      await yieldMap();
      const built = await inBackground(coast.prepareDistrict(coastData, { district: districtState }));
      coastlineRoot.userData.district = built;
      coast.refreshHarbourWater(coastData, built, relief);
      if (relief) waterfront.registerSouthernWalks(relief.walks, relief.height, relief.belowGround, relief.guards);
      registerHarbourWalks();
      await yieldMap();
    } else if (!waterfront) {
      await loadWaterfront();
    }
    startHarbourRide();
    if (landmarkRoot) {
      buildLabels();
      buildCampusLabels();
    }
    bindHarbourPlaces();
    harbourReady = true;
    window.__harbourReady = true;
    window.__explore.waypoints = ALL_WAYPOINTS.map((w) => w.id);
    if (pendingHarbourJump) {
      const next = pendingHarbourJump;
      pendingHarbourJump = null;
      jumpTo(next.id, { instant: next.instant });
    }
    repaint = true;
  };

  const revealCampus = async () => {
    drawFrame(performance.now());
    document.getElementById('load-progress').value = 10;
    await new Promise(resolve => requestAnimationFrame(resolve));
    els.loading.classList.replace('is-progressive', 'is-done');
    els.drawerToggle.disabled = els.directions.disabled = false;
    window.__campusReady = true;
    window.__ready = true;
    requestAnimationFrame(tick);
  };

  if (harbourFirst) {
    harbourReady = true;
    window.__harbourReady = true;
    if (pendingHarbourJump) {
      const next = pendingHarbourJump;
      pendingHarbourJump = null;
      jumpTo(next.id, { instant: next.instant });
    }
    await revealCampus();
  } else {
    await revealCampus();
    harbourStream = finishHarbour().catch(error => {
      console.warn('Distant harbour detail unavailable', error);
    });
  }
}

boot().catch((err) => {
  console.error(err);
  window.__error = String(err && err.stack || err);
  els.loading.classList.remove('is-progressive');
  els.loading.innerHTML = '<p>The 3D map could not start. <a href="">Reload the map</a></p>';
});
