/**
 * Interactive explorer for the approved Rev 91 GBAEC 2027 walkthrough world.
 * Reuses the Rev 91 walkthrough scene in ./scene/walkthrough.js; video rendering stays on renderAt().
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  init,
  getMeta,
  getExploreRuntime,
  applyExploreScene,
  cameraPose,
  renderExplore,
} from './scene/walkthrough.js';
import { buildCampus, campusExtent, surveyToScene } from './campus.js';
import { createLowerCampusLandmarks } from './landmarks/lower-campus.js';
import { createCentralUpperLandmarks } from './landmarks/central-upper.js';
import { createChungChiAcademicLandmarks } from './landmarks/chung-chi-academic.js';
import { createNaUcLandmarks } from './landmarks/na-uc-colleges.js';
import { createShawWestLandmarks } from './landmarks/shaw-west.js';
import { createCampusRoutesLayer } from './routes-layer.js';
import { applyCampusEnvironment, updateCampusAtmosphere } from './campus-environment.js';
import { createCampusRoads } from './campus-roads.js';
import { createCampusRailway } from './campus-railway.js';
import { createCampusHighways } from './campus-highways.js';
import {
  createHarbourCuhkExteriors,
  harbourIdsCoveredByExclusions,
} from './landmarks/harbour-exteriors.js';
import { LOWER_CAMPUS_EXCLUSIONS } from './landmarks/lower-campus.js';
import { CENTRAL_UPPER_EXCLUSIONS } from './landmarks/central-upper.js';
import { CHUNG_CHI_ACADEMIC_EXCLUSIONS } from './landmarks/chung-chi-academic.js';
import { NA_UC_EXCLUSIONS } from './landmarks/na-uc-colleges.js';
import { SHAW_WEST_EXCLUSIONS } from './landmarks/shaw-west.js';
import { createScienceParkLandmarks } from './landmarks/science-park.js';
import * as ScienceParkModule from './landmarks/science-park.js';
import { createCampusCoastline } from './campus-coastline.js';
import { createCampusCycleTrack } from './campus-cycle-track.js';
import * as CycleTrackModule from './campus-cycle-track.js';

const SCIENCE_PARK_EXCLUSIONS = ScienceParkModule.SCIENCE_PARK_EXCLUSIONS || [];
const CYCLE_TRACK_EXCLUSIONS = CycleTrackModule.CYCLE_TRACK_EXCLUSIONS || [];

const EYE = 1.62;
const GUIDE_END = 90;
const LIFT_SWITCH_T = 46.4;

const WAYPOINTS = [
  {
    id: 'overview',
    kicker: 'Map',
    title: 'Overview',
    help: 'Aerial view of MTR University Station to Cheng Yu Tung Building.',
    scene: 'route',
    t: 0.7,
    orbit: { pos: [92, 108, -48], look: [-4, 2, 16], fov: 50 },
    walk: { t: 0.7 },
  },
  {
    id: 'station',
    kicker: 'Step 1',
    title: 'University Station & Exit B',
    help: 'MTR University Station and Exit B, facing the interchange.',
    scene: 'route',
    t: 10.6,
    orbit: { pos: [10, 14, -24], look: [-16, 3.2, -8], fov: 50 },
    walk: { t: 10.6 },
  },
  {
    id: 'interchange',
    kicker: 'Step 1',
    title: 'Bus / Minibus / Taxi Interchange',
    help: 'Covered interchange between Exit B and the walk to CYT.',
    scene: 'route',
    t: 12.4,
    orbit: { pos: [18, 18, -2], look: [-6, 2, 10], fov: 50 },
    walk: { t: 12.4 },
  },
  {
    id: 'walk',
    kicker: 'Step 1',
    title: 'Covered Walk to CYT',
    help: 'Covered walk from the interchange toward the CYT entrance.',
    scene: 'route',
    t: 21.0,
    orbit: { pos: [2, 14, 8], look: [-16, 2, 22], fov: 52 },
    walk: { t: 21.0 },
  },
  {
    id: 'lobby',
    kicker: 'Step 2',
    title: 'CYT Entrance & Ground-Floor Lobby',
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
    kicker: 'Venue',
    title: 'Room 928',
    help: 'Conference venue: Room 928, Cheng Yu Tung Building.',
    scene: 'corridor',
    t: 79.2,
    orbit: { t: 79.2 },
    walk: { t: 79.2 },
  },
];

const CAMPUS_WAYPOINTS = [
  {
    id: 'cuhk-overview',
    kicker: 'Campus',
    title: 'Full CUHK Campus Overview',
    help: 'Aerial view from Tolo Harbour up the CUHK hillside campus.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [430, 310, 210], look: [-160, 28, -280], fov: 48 },
    walk: { pos: [210, 18, 40], look: [-80, 22, -180] },
  },
  {
    id: 'station-cyt',
    kicker: 'Campus',
    title: 'Station → CYT (Room 928)',
    help: 'University Station, Exit B, and Cheng Yu Tung Building (CYT), venue of Room 928.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [92, 108, -48], look: [-4, 2, 16], fov: 50 },
    walk: { t: 10.6 },
  },
  {
    id: 'yia',
    kicker: 'Campus',
    title: 'Yasumoto International Academic Park',
    help: 'YIA, the 2025 GBAEC venue, on the lower campus above University Station.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [128, 138, 96], look: [-8, 10, -88], fov: 50 },
    walk: { pos: [48, 16, -150], look: [24, 14, -190] },
  },
  {
    id: 'chungchi',
    kicker: 'Campus',
    title: 'Chung Chi & Lake Ad Excellentiam',
    help: 'Chung Chi College around Lake Ad Excellentiam (未圓湖).',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [8, 72, -92], look: [-70, 12, -176], fov: 50 },
    walk: { pos: [-40, 10, -140], look: [-70, 8, -172] },
  },
  {
    id: 'sports',
    kicker: 'Campus',
    title: 'Lingnan & Haddon-Cave Sports',
    help: 'Lingnan Stadium and Sir Philip Haddon-Cave Sports Field.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [78, 124, -62], look: [-30, 18, -214], fov: 50 },
    walk: { pos: [-48, 12, -96], look: [-72, 10, -118] },
  },
  {
    id: 'mall',
    kicker: 'Campus',
    title: 'University Mall & Library',
    help: 'University Mall running west to the University Library on the central hillside.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [-120, 128, -292], look: [-268, 52, -386], fov: 48 },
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
    kicker: 'Campus',
    title: 'New Asia & Pavilion of Harmony',
    help: 'New Asia College hillside, water tower, and Pavilion of Harmony.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [36, 152, -392], look: [-88, 74, -498], fov: 50 },
    walk: { pos: [-70, 78, -470], look: [-110, 74, -500] },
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
    kicker: 'Campus',
    title: 'Hong Kong Science Park (Golden Egg)',
    help: 'Hong Kong Science Park waterfront and the Golden Egg auditorium.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [168, 96, -668], look: [46, 12, -798], fov: 50 },
    walk: { pos: [70, 10, -760], look: [28, 12, -810] },
  },
  {
    id: 'tolo-cycle',
    kicker: 'Campus',
    title: 'Tolo Harbour & Cycling Track',
    help: 'Tolo Harbour shoreline and the waterfront cycling track.',
    scene: 'route',
    t: 0.7,
    campus: true,
    orbit: { pos: [368, 92, -72], look: [228, 6, -228], fov: 50 },
    walk: { pos: [250, 6, -180], look: [230, 4, -240] },
  },
];

const ALL_WAYPOINTS = WAYPOINTS.concat(CAMPUS_WAYPOINTS);

const LABELS = {
  route: [
    // Anchors follow the Rev 91 structures in walkthrough.js.
    { id: 'overview', text: 'Cheng Yu Tung Building (CYT)', pos: [-2.1, 24.8, 56.3], aerial: true, priority: 1, tier: 1 },
    { id: 'station', text: 'University Station', pos: [-18.3, 9.8, -11.7], aerial: true, priority: 2, tier: 1 },
    { id: 'station', text: 'Exit B', pos: [-15.48, 5.6, -3.85], aerial: true, priority: 3 },
    { id: 'interchange', text: 'Bus / minibus / taxi', pos: [1.2, 6.2, 17.4], aerial: true, priority: 4 },
    { id: 'walk', text: 'Covered walk', pos: [-18.4, 5.2, 22.2], aerial: true, priority: 5 },
    { id: 'lobby', text: 'CYT entrance', pos: [1.2, 7.6, 33.6], aerial: true, priority: 6 },
    { id: 'lobby', text: 'G/F lobby', pos: [2.4, 4.6, 37.2], interior: true, priority: 8 },
    { id: 'lift', text: 'Lift lobby', pos: [5.1, 4.4, 56.3], interior: true, priority: 9 },
  ],
  corridor: [
    { id: 'floor9', text: '9/F lobby', pos: [0, 3.1, -2.4], interior: true, priority: 2 },
    { id: 'floor9', text: 'Corridor', pos: [-14, 2.8, -1.2], interior: true, priority: 3 },
    { id: 'room928', text: 'Room 928', pos: null, fromT: 70.6, interior: true, priority: 1 },
  ],
};

const state = {
  mode: 'orbit',
  sceneKey: 'route',
  sceneT: 0.7,
  waypointId: 'overview',
  labelsOn: true,
  routeOn: true,
  walkingOn: false,
  shuttleOn: false,
  playing: false,
  guideT: 0,
  flying: false,
  yaw: 0,
  pitch: 0,
  keys: new Set(),
  walkHold: null,
  pointer: null,
  lastTs: 0,
};

let runtime = null;
let controls = null;
let routeLine = null;
let corridorLine = null;
let campusRoot = null;
let campusSampler = null;
let landmarkRoot = null;
let campusRoutes = null;
let harbourRoot = null;
let campusRoads = null;
let campusRailway = null;
let highwayRoot = null;
let coastlineRoot = null;
let cycleTrackRoot = null;
let fly = null;
const EXTENT = campusExtent();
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
  routeBtn: document.getElementById('toggle-route'),
  walkingBtn: document.getElementById('toggle-walking'),
  shuttleBtn: document.getElementById('toggle-shuttle'),
  drawerWalkingBtn: document.getElementById('drawer-toggle-walking'),
  drawerShuttleBtn: document.getElementById('drawer-toggle-shuttle'),
  guideBar: document.getElementById('guide-bar'),
  playBtn: document.getElementById('guide-play'),
  scrub: document.getElementById('guide-time'),
  clock: document.getElementById('guide-clock'),
  walkPad: document.getElementById('walk-pad'),
  advance: document.getElementById('walk-advance'),
  status: document.getElementById('status-line'),
};

function waypointById(id) {
  return ALL_WAYPOINTS.find((w) => w.id === id) || WAYPOINTS[0];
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
  els.status.textContent = text;
}

function formatClock(t) {
  const s = Math.max(0, Math.min(GUIDE_END, t));
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return m + ':' + String(r).padStart(2, '0');
}

function currentHelp() {
  if (state.mode === 'orbit') return 'Drag to orbit, scroll or pinch to zoom, right-drag or two-finger drag to pan.';
  if (state.mode === 'walk') return 'Drag to look around. WASD or arrows to walk. On a phone, use the pad or Next landmark.';
  return 'Play or scrub the approved Rev 91 walkthrough. Drag or pick a landmark to take control.';
}

function syncModeUi() {
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    const on = btn.dataset.mode === state.mode;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  els.guideBar.hidden = state.mode !== 'guide';
  els.walkPad.hidden = state.mode !== 'walk';
  els.help.textContent = currentHelp();
  document.querySelectorAll('.waypoint-list button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.id === state.waypointId);
  });
}

function applyScene(key, t) {
  state.sceneKey = key;
  state.sceneT = t;
  applyExploreScene(key, t);
  if (routeLine) routeLine.visible = state.routeOn && key === 'route';
  if (corridorLine) corridorLine.visible = state.routeOn && key === 'corridor';
  if (campusRoot) campusRoot.visible = key === 'route';
  if (landmarkRoot) landmarkRoot.visible = key === 'route';
  if (harbourRoot) harbourRoot.visible = key === 'route';
  if (campusRoads) campusRoads.visible = key === 'route';
  if (campusRailway) campusRailway.group.visible = key === 'route';
  if (highwayRoot) highwayRoot.visible = key === 'route';
  if (coastlineRoot) coastlineRoot.visible = key === 'route';
  if (cycleTrackRoot) cycleTrackRoot.visible = key === 'route';
  syncCampusRoutes();
  updateCampusFog();
}

function syncCampusRoutes() {
  if (!campusRoutes) return;
  const onRoute = state.sceneKey === 'route';
  campusRoutes.setTypeVisible('walking', onRoute && state.walkingOn);
  campusRoutes.setTypeVisible('shuttle', onRoute && state.shuttleOn);
  campusRoutes.setStopsVisible(onRoute && (state.walkingOn || state.shuttleOn));
  campusRoutes.group.visible = onRoute && (state.walkingOn || state.shuttleOn);
}

function setRouteType(type, on) {
  if (type === 'walking') state.walkingOn = !!on;
  if (type === 'shuttle') state.shuttleOn = !!on;
  const walkingOn = state.walkingOn;
  const shuttleOn = state.shuttleOn;
  [
    [els.walkingBtn, walkingOn],
    [els.drawerWalkingBtn, walkingOn],
    [els.shuttleBtn, shuttleOn],
    [els.drawerShuttleBtn, shuttleOn],
  ].forEach(([btn, active]) => {
    if (!btn) return;
    btn.classList.toggle('is-on', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  syncCampusRoutes();
}

function updateCampusFog() {
  if (!runtime || !runtime.scene) return;
  updateCampusAtmosphere(runtime, {
    sceneKey: state.sceneKey,
    mode: state.mode,
    waypointId: state.waypointId,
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

function resize() {
  if (!runtime) return;
  const { renderer, camera } = runtime;
  const w = Math.max(1, Math.floor(els.viewport.clientWidth || window.innerWidth));
  const h = Math.max(1, Math.floor(els.viewport.clientHeight || window.innerHeight));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  // updateStyle=true replaces the 1920×1080 CSS size left by the video renderer init.
  renderer.setSize(w, h, true);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function setCameraPose(pose, { updateControls = true } = {}) {
  const { camera } = runtime;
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
    t.x = THREE.MathUtils.clamp(t.x, EXTENT.minX + 20, EXTENT.maxX - 20);
    t.y = THREE.MathUtils.clamp(t.y, 0.4, 90);
    t.z = THREE.MathUtils.clamp(t.z, EXTENT.minZ + 20, EXTENT.maxZ - 20);
    runtime.camera.position.y = Math.max(runtime.camera.position.y, 0.7);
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
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.minDistance = interior ? 0.8 : 6;
  controls.maxDistance = interior ? 16 : 980;
  controls.minPolarAngle = interior ? 0.08 : 0.12;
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

function samplePath(t0, t1, step, yLift) {
  const pts = [];
  for (let t = t0; t <= t1 + 1e-6; t += step) {
    const p = cameraPose(Math.min(t, t1));
    pts.push(new THREE.Vector3(p.pos[0], p.pos[1] + yLift, p.pos[2]));
  }
  return pts;
}

function buildRouteLines() {
  const routePts = samplePath(0, 46.2, 0.35, -1.15);
  const hallPts = samplePath(51.2, 80.6, 0.28, -1.18);
  routeLine = makeLine(routePts, 0xb5651d);
  corridorLine = makeLine(hallPts, 0xb5651d);
  routeLine.name = 'explore-route-line';
  corridorLine.name = 'explore-corridor-line';
  runtime.scene.add(routeLine);
  runtime.scene.add(corridorLine);
}

function resolveLabelPos(label) {
  if (label.pos) return label.pos;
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
      btn.textContent = label.text;
      btn.dataset.scene = sceneKey;
      btn.dataset.id = label.id;
      btn.dataset.pos = resolveLabelPos(label).join(',');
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
  'ho sin-hang engineering building': 'Ho Sin-Hang Engineering',
  'ho sin-hang engineering': 'Ho Sin-Hang Engineering',
  'mong engineering building': 'William M.W. Mong Engineering',
  'william m.w. mong engineering building': 'William M.W. Mong Engineering',
  'william m.w. mong engineering': 'William M.W. Mong Engineering',
  'cheng yu tung building': 'Cheng Yu Tung Building (CYT)',
  'cheng yu tung building (cyt)': 'Cheng Yu Tung Building (CYT)',
  'university science centre': 'Science Centre',
  'science centre': 'Science Centre',
  'hyatt regency sha tin': 'Hyatt Regency',
  'hyatt regency': 'Hyatt Regency',
  'cuhk medical centre': 'CUHK Medical Centre',
  'golden egg': 'Golden Egg',
  'hong kong science park': 'Hong Kong Science Park',
  yia: 'YIA',
  'lake ad excellentiam': 'Lake Ad Excellentiam',
  'haddon-cave sports field': 'Haddon-Cave Sports Field',
  'sir philip haddon-cave sports field': 'Haddon-Cave Sports Field',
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
  'cheng yu tung building (cyt)',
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
  'uc-tennis', 'si-yuan', 'uc-plaza', 'na-plaza', 'cheung-chuk-shan', 'sports-centre',
  'ming-hua', 'chung-chi-tang', 'wen-lin-tang', 'grand-plaza', 'tin-ka-ping',
  'fulton', 'uab', 'art-museum', 'ics', 'kao',
]);

function shortCampusLabel(text) {
  return String(text || '')
    .replace(/\s*[·•].*$/, '')
    .replace(/\s+Building$/i, (match, offset, full) => (
      /engineering/i.test(full) ? '' : match
    ))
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
    yia: 'yia',
    lake: 'chungchi',
    pavilion: 'chungchi',
    arch: 'chungchi',
    crooked: 'chungchi',
    chapel: 'chungchi',
    stadium: 'sports',
    'haddon-cave': 'sports',
    mall: 'mall',
    gate: 'mall',
    library: 'mall',
    science: 'science-eng',
    lsk: 'mall',
    kao: 'science-eng',
    rrs: 'science-eng',
    'lady-shaw': 'science-eng',
    mmw: 'science-eng',
    harmony: 'new-asia',
    'new-asia-water-tower': 'new-asia',
    'united-water-tower': 'united-shaw',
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
    pommerenke: 'chungchi',
    'shaw-hall': 'mall',
    sino: 'chungchi',
    'ho-sin-hang': 'science-eng',
    'mong-eng': 'science-eng',
    'mong-engineering': 'science-eng',
    'new-asia': 'new-asia',
    united: 'united-shaw',
    hyatt: 'station-cyt',
    cuhkmc: 'station-cyt',
    'golden-egg': 'science-park',
    'science-park': 'science-park',
    'grand-plaza': 'science-park',
    'cuhk-overview': 'cuhk-overview',
    tolo: 'tolo-cycle',
    'cycle-track': 'tolo-cycle',
  };
  return map[id] || 'cuhk-overview';
}

function addCampusLabel(label) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'map-label';
  btn.textContent = canonicalLabelText(label.text);
  btn.dataset.scene = 'route';
  btn.dataset.id = campusJumpId(label.id);
  btn.dataset.pos = label.pos.join(',');
  btn.dataset.aerial = '1';
  btn.dataset.interior = '0';
  btn.dataset.campus = '1';
  btn.dataset.band = label.band || 'mid';
  btn.dataset.priority = String(label.priority || 20);
  btn.dataset.tier = String(label.tier || classifyLabelTier(label.id, label.text));
  btn.dataset.key = canonicalLabelKey(label.id, label.text);
  btn.dataset.minor = label.minor ? '1' : '0';
  btn.dataset.core = label.core ? '1' : '0';
  btn.style.opacity = '0';
  btn.dataset.opacity = '0';
  btn.addEventListener('click', (ev) => {
    ev.preventDefault();
    jumpTo(btn.dataset.id);
  });
  els.labels.appendChild(btn);
}

function buildCampusLabels() {
  if (!campusRoot) return;
  const extras = [
    { id: 'chungchi', text: 'Chung Chi College', survey: [376, 2140], lift: 12, band: 'mid', priority: 12 },
    { id: 'new-asia', text: 'New Asia College', survey: [427, 1604.5], lift: 14, band: 'far', priority: 13 },
    { id: 'united', text: 'United College', survey: [77.5, 1591.5], lift: 14, band: 'far', priority: 14 },
    { id: 'shaw', text: 'Shaw College', survey: [-320, 1368], lift: 16, band: 'far', priority: 8 },
    { id: 'tolo', text: 'Tolo Harbour', survey: [1180, 2360], lift: 8, band: 'far', priority: 16 },
    { id: 'cycle-track', text: 'Tolo Harbour Cycling Track', survey: [1040, 1864], lift: 8, band: 'far', priority: 11 },
    { id: 'cyt', text: 'Cheng Yu Tung Building (CYT)', survey: [636, 2529], lift: 26, band: 'mid', priority: 1 },
    { id: 'station', text: 'University Station', survey: [603, 2417], lift: 12, band: 'mid', priority: 2 },
  ];
  const merged = [];
  const seenText = new Set();
  const seenId = new Set();
  const push = (label) => {
    const text = canonicalLabelText(label.text);
    const id = canonicalLabelId(label.id);
    const textKey = text.toLowerCase();
    if (seenText.has(textKey) || seenId.has(id)) return;
    seenText.add(textKey);
    seenId.add(id);
    merged.push({
      ...label,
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
      core: label.id === 'cyt' || label.id === 'station',
    });
  }
  merged.sort((a, b) => (a.tier - b.tier) || ((a.priority || 20) - (b.priority || 20)));
  merged.forEach(addCampusLabel);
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
  const layerRect = els.labels.getBoundingClientRect();
  const drawerOpen = els.drawer.classList.contains('is-open');
  const show = state.labelsOn && state.mode !== 'guide' && !(drawerOpen && window.matchMedia('(max-width: 760px)').matches);
  els.labels.style.display = show ? 'block' : 'none';
  if (!show) return;
  const aerial = aerialOverview();
  const camY = runtime.camera.position.y;
  const closeZoom = camY < 78;
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.008, (now - (updateLabels.lastTs || now)) / 1000));
  updateLabels.lastTs = now;
  const placed = [];
  const buttons = [...els.labels.querySelectorAll('.map-label')].sort((a, b) => {
    const tier = Number(a.dataset.tier || 2) - Number(b.dataset.tier || 2);
    if (tier) return tier;
    return Number(a.dataset.priority) - Number(b.dataset.priority);
  });
  buttons.forEach((btn) => {
    const hide = () => fadeLabel(btn, 0, dt);
    if (btn.dataset.scene !== state.sceneKey) {
      hide();
      return;
    }
    if (aerial && btn.dataset.interior === '1') {
      hide();
      return;
    }
    const tier = Number(btn.dataset.tier || 2);
    if (btn.dataset.campus === '1' && state.sceneKey === 'route' && tier >= 3 && !closeZoom) {
      hide();
      return;
    }
    if (btn.dataset.campus !== '1' && campusAerial()) {
      hide();
      return;
    }
    if (btn.dataset.core === '1' && !campusAerial()) {
      hide();
      return;
    }
    const [x, y, z] = btn.dataset.pos.split(',').map(Number);
    tmpV.set(x, y, z).project(camera);
    const dist = camera.position.distanceTo(tmpV2.set(x, y, z));
    const maxDist = state.sceneKey === 'corridor' ? 16 : (btn.dataset.campus === '1' ? 1400 : (btn.dataset.interior === '1' ? 42 : 220));
    const visible = dist < maxDist && tmpV.z > -1 && tmpV.z < 1 && Math.abs(tmpV.x) < 1.12 && Math.abs(tmpV.y) < 1.12;
    if (!visible) {
      hide();
      return;
    }
    const left = (canvasRect.left - layerRect.left) + (tmpV.x * 0.5 + 0.5) * canvasRect.width;
    const top = (canvasRect.top - layerRect.top) + (-tmpV.y * 0.5 + 0.5) * canvasRect.height;
    btn.hidden = false;
    btn.style.left = left + 'px';
    btn.style.top = top + 'px';
    const half = Math.max(18, btn.getBoundingClientRect().width / 2);
    const clampedLeft = Math.max(half + 8, Math.min(layerRect.width - half - 8, left));
    btn.style.left = clampedLeft + 'px';
    const rect = btn.getBoundingClientRect();
    if (placed.some((p) => rectsOverlap(rect, p))) {
      hideLabelNow(btn);
      return;
    }
    placed.push(rect);
    fadeLabel(btn, 1, dt);
  });
}

function ease(t) {
  return t * t * (3 - 2 * t);
}

function startFly(pose, sceneKey, sceneT, duration = 0.95) {
  const { camera } = runtime;
  const fromLook = controls && state.mode === 'orbit'
    ? [controls.target.x, controls.target.y, controls.target.z]
    : camera.position.clone().add(camera.getWorldDirection(tmpV2).multiplyScalar(4)).toArray();
  fly = {
    t0: performance.now(),
    duration: duration * 1000,
    fromPos: camera.position.toArray(),
    toPos: pose.pos.slice(),
    fromLook,
    toLook: pose.look.slice(),
    fromFov: camera.fov,
    toFov: pose.fov || 55,
    sceneKey,
    sceneT,
  };
  state.flying = true;
  if (controls) controls.enabled = false;
  applyScene(sceneKey, sceneT);
}

function updateFly(now) {
  if (!fly) return false;
  const u = Math.min(1, (now - fly.t0) / fly.duration);
  const k = ease(u);
  const pose = {
    fov: fly.fromFov + (fly.toFov - fly.fromFov) * k,
    pos: fly.fromPos.map((v, i) => v + (fly.toPos[i] - v) * k),
    look: fly.fromLook.map((v, i) => v + (fly.toLook[i] - v) * k),
  };
  setCameraPose(pose);
  if (u >= 1) {
    fly = null;
    state.flying = false;
    syncControls(pose.look);
    configureOrbit();
    return false;
  }
  return true;
}

function takeControl(nextMode) {
  if (state.mode === 'guide') {
    state.playing = false;
    els.playBtn.textContent = 'Play';
  }
  if (nextMode) state.mode = nextMode;
  else if (state.mode === 'guide') state.mode = runtime.camera.position.y > 6 ? 'orbit' : 'walk';
  syncModeUi();
  configureOrbit();
}

function jumpTo(id, { instant = false } = {}) {
  fly = null;
  state.flying = false;
  const wp = waypointById(id);
  state.waypointId = wp.id;
  state.playing = false;
  els.playBtn.textContent = 'Play';
  const useWalk = state.mode === 'walk';
  const spec = useWalk ? wp.walk : (wp.orbit || wp.walk);
  const pose = poseFromSpec(spec, wp.t, wp.scene);
  if (wp.id === 'overview' && runtime.camera.aspect < 1 && !useWalk) {
    pose.fov = 72;
    pose.pos = [22, 138, -34];
    pose.look = [-6, 0, 18];
  }
  if (wp.id === 'cuhk-overview' && runtime.camera.aspect < 1 && !useWalk) {
    pose.fov = 68;
    pose.pos = [280, 420, 260];
    pose.look = [-150, 30, -260];
  }
  const sceneKey = wp.scene || pose.key;
  const sceneT = (spec && spec.t != null) ? spec.t : wp.t;
  if (state.mode === 'guide') state.mode = useWalk ? 'walk' : 'orbit';
  if (state.mode === 'guide') applyGuideTime(wp.t);
  setStatus(wp.help);
  syncModeUi();
  if (instant) {
    applyScene(sceneKey, sceneT);
    // Raise orbit limits before placing the camera so a jump out of Room 928
    // is not clamped by the interior maxDistance left from the corridor.
    configureOrbit();
    setCameraPose(pose);
    configureOrbit();
  } else {
    startFly(pose, sceneKey, sceneT);
  }
}

function applyGuideTime(t) {
  const sample = cameraPose(t);
  state.guideT = t;
  applyScene(sample.key, t);
  setCameraPose({ fov: sample.fov, pos: sample.pos, look: sample.look }, { updateControls: false });
  els.scrub.value = String(t);
  els.clock.textContent = formatClock(t);
}

function setMode(mode) {
  if (mode === state.mode) return;
  if (state.mode === 'guide') {
    state.playing = false;
    els.playBtn.textContent = 'Play';
  }
  state.mode = mode;
  if (mode === 'guide') {
    applyGuideTime(state.guideT || waypointById(state.waypointId).t || 0);
    setStatus('Guided walkthrough along the approved Rev 91 route.');
  } else if (mode === 'walk') {
    const cam = runtime.camera;
    if (cam.position.y > 4.5) {
      const wp = waypointById(state.waypointId);
      jumpTo(wp.id, { instant: true });
    } else {
      const dir = cam.getWorldDirection(tmpV);
      state.yaw = Math.atan2(dir.x, dir.z);
      state.pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
    }
    els.viewport.focus();
    setStatus('Eye-level exploration. Drag to look, walk with WASD or the on-screen pad.');
  } else {
    if (state.sceneKey === 'corridor' || (runtime.camera.position.y < 5 && state.sceneKey === 'route')) {
      jumpTo(state.waypointId === 'overview' ? 'overview' : state.waypointId);
    }
    setStatus(waypointById(state.waypointId).help);
  }
  syncModeUi();
  configureOrbit();
}

function floorHeight(x, z, yHint) {
  const root = state.sceneKey === 'route' ? runtime.route : runtime.corridor;
  raycaster.set(new THREE.Vector3(x, yHint + 8.2, z), down);
  raycaster.far = 24;
  const hits = raycaster.intersectObject(root, true).filter((h) => h.face && h.point.y <= yHint + 2.4);
  if (campusRoot && state.sceneKey === 'route') {
    hits.push(...raycaster.intersectObject(campusRoot, true).filter((h) => h.face && h.point.y <= yHint + 2.4));
    hits.sort((a, b) => a.distance - b.distance);
  }
  if (!hits.length) {
    if (campusSampler && state.sceneKey === 'route') {
      const east = 636 + x / 0.55;
      const south = 2529 + (z - 50) / 0.55;
      return campusSampler.sceneHeight(east, south, { east: [575, 790], south: [2388, 2720] });
    }
    return state.sceneKey === 'corridor' ? 0.04 : 0.02;
  }
  return hits[0].point.y;
}

function blocked(from, to) {
  tmpV.copy(to).sub(from);
  const dist = tmpV.length();
  if (dist < 1e-4) return false;
  tmpV.multiplyScalar(1 / dist);
  const root = state.sceneKey === 'route' ? runtime.route : runtime.corridor;
  raycaster.set(from, tmpV);
  raycaster.far = dist + 0.38;
  const hits = raycaster.intersectObject(root, true);
  for (const hit of hits) {
    const mat = hit.object.material;
    const mats = Array.isArray(mat) ? mat : [mat];
    const glassy = mats.some((m) => m && m.transparent && m.opacity < 0.85);
    if (glassy) continue;
    if (hit.object === routeLine || hit.object === corridorLine) continue;
    if (hit.face && Math.abs(hit.face.normal.y) > 0.72) continue;
    return true;
  }
  return false;
}

function walkBounds(pos) {
  if (state.sceneKey === 'route') {
    pos.x = THREE.MathUtils.clamp(pos.x, EXTENT.minX + 8, EXTENT.maxX - 8);
    pos.z = THREE.MathUtils.clamp(pos.z, EXTENT.minZ + 8, EXTENT.maxZ - 8);
  } else {
    pos.x = THREE.MathUtils.clamp(pos.x, -34, 14);
    pos.z = THREE.MathUtils.clamp(pos.z, -10, 12);
  }
}

function stepWalk(dt) {
  if (state.mode !== 'walk' || state.flying) return;
  const { camera } = runtime;
  let ix = 0;
  let iz = 0;
  if (state.keys.has('KeyW') || state.keys.has('ArrowUp') || state.walkHold === 'forward') iz += 1;
  if (state.keys.has('KeyS') || state.keys.has('ArrowDown') || state.walkHold === 'back') iz -= 1;
  if (state.keys.has('KeyA') || state.keys.has('ArrowLeft') || state.walkHold === 'left') ix -= 1;
  if (state.keys.has('KeyD') || state.keys.has('ArrowRight') || state.walkHold === 'right') ix += 1;
  if (!ix && !iz) {
    const floor = floorHeight(camera.position.x, camera.position.z, camera.position.y);
    camera.position.y += ((floor + EYE) - camera.position.y) * Math.min(1, dt * 8);
    return;
  }
  const speed = 3.4;
  const sin = Math.sin(state.yaw);
  const cos = Math.cos(state.yaw);
  const dx = (sin * iz + cos * ix) * speed * dt;
  const dz = (cos * iz - sin * ix) * speed * dt;
  const next = camera.position.clone();
  next.x += dx;
  next.z += dz;
  walkBounds(next);
  const eye = camera.position.clone();
  if (!blocked(eye, new THREE.Vector3(next.x, eye.y, next.z))) {
    camera.position.x = next.x;
    camera.position.z = next.z;
  } else if (!blocked(eye, new THREE.Vector3(next.x, eye.y, eye.z))) {
    camera.position.x = next.x;
  } else if (!blocked(eye, new THREE.Vector3(eye.x, eye.y, next.z))) {
    camera.position.z = next.z;
  }
  const floor = floorHeight(camera.position.x, camera.position.z, camera.position.y);
  camera.position.y = floor + EYE;
  lookFromYawPitch();
  maybeLiftTransfer();
}

function maybeLiftTransfer() {
  const { camera } = runtime;
  if (state.sceneKey === 'route') {
    const inCabin = camera.position.x > 8.3 && camera.position.x < 11.4 && camera.position.z > 57.6 && camera.position.z < 61.2;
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

function bindUi() {
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });
  els.labelsBtn.addEventListener('click', () => {
    state.labelsOn = !state.labelsOn;
    els.labelsBtn.classList.toggle('is-on', state.labelsOn);
    els.labelsBtn.setAttribute('aria-pressed', state.labelsOn ? 'true' : 'false');
  });
  els.routeBtn.addEventListener('click', () => {
    state.routeOn = !state.routeOn;
    els.routeBtn.classList.toggle('is-on', state.routeOn);
    els.routeBtn.setAttribute('aria-pressed', state.routeOn ? 'true' : 'false');
    if (routeLine) routeLine.visible = state.routeOn && state.sceneKey === 'route';
    if (corridorLine) corridorLine.visible = state.routeOn && state.sceneKey === 'corridor';
  });
  const bindRouteToggle = (btn, type) => {
    if (!btn) return;
    btn.addEventListener('click', () => {
      const next = type === 'walking' ? !state.walkingOn : !state.shuttleOn;
      setRouteType(type, next);
    });
  };
  bindRouteToggle(els.walkingBtn, 'walking');
  bindRouteToggle(els.shuttleBtn, 'shuttle');
  bindRouteToggle(els.drawerWalkingBtn, 'walking');
  bindRouteToggle(els.drawerShuttleBtn, 'shuttle');
  const setDrawer = (open) => {
    els.drawer.classList.toggle('is-open', open);
    els.drawerToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  els.drawerToggle.addEventListener('click', () => setDrawer(!els.drawer.classList.contains('is-open')));
  els.drawerClose.addEventListener('click', () => setDrawer(false));
  setDrawer(false);

  const addGroup = (title, items) => {
    const heading = document.createElement('li');
    heading.className = 'waypoint-group';
    heading.textContent = title;
    els.list.appendChild(heading);
    items.forEach((wp) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.id = wp.id;
      btn.innerHTML = '<span class="wp-kicker">' + wp.kicker + '</span>' + wp.title;
      btn.addEventListener('click', () => jumpTo(wp.id));
      li.appendChild(btn);
      els.list.appendChild(li);
    });
  };
  addGroup('Conference Route (Station → Room 928)', WAYPOINTS);
  addGroup('Campus zones', CAMPUS_WAYPOINTS.filter((wp) => wp.id !== 'colleges'));

  els.playBtn.addEventListener('click', () => {
    if (state.mode !== 'guide') setMode('guide');
    state.playing = !state.playing;
    state.guideClock = performance.now();
    if (state.playing && state.guideT >= GUIDE_END - 0.05) applyGuideTime(0);
    els.playBtn.textContent = state.playing ? 'Pause' : 'Play';
  });
  els.scrub.addEventListener('input', () => {
    if (state.mode !== 'guide') setMode('guide');
    state.playing = false;
    els.playBtn.textContent = 'Play';
    applyGuideTime(Number(els.scrub.value));
  });
  els.advance.addEventListener('click', advanceWaypoint);

  els.walkPad.querySelectorAll('[data-walk]').forEach((btn) => {
    const start = (ev) => { ev.preventDefault(); state.walkHold = btn.dataset.walk; };
    const end = () => { if (state.walkHold === btn.dataset.walk) state.walkHold = null; };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointerleave', end);
    btn.addEventListener('pointercancel', end);
  });
}

function bindInput() {
  const canvasHost = els.viewport;
  canvasHost.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest && ev.target.closest('button')) return;
    canvasHost.focus();
    state.pointer = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dragged: false, mode: state.mode };
    if (state.mode === 'guide') {
      state.playing = false;
      els.playBtn.textContent = 'Play';
    }
  });
  window.addEventListener('pointermove', (ev) => {
    if (!state.pointer || ev.pointerId !== state.pointer.id) return;
    const dx = ev.clientX - state.pointer.x;
    const dy = ev.clientY - state.pointer.y;
    if (Math.hypot(dx, dy) > 3) state.pointer.dragged = true;
    if (state.mode === 'walk' || (state.pointer.mode === 'guide' && state.pointer.dragged)) {
      if (state.pointer.mode === 'guide' && state.pointer.dragged) takeControl('walk');
      if (state.mode === 'walk') {
        state.yaw -= dx * 0.005;
        state.pitch = THREE.MathUtils.clamp(state.pitch - dy * 0.004, -1.15, 1.15);
        lookFromYawPitch();
      }
    } else if (state.mode === 'orbit' && state.pointer.dragged && state.flying) {
      fly = null;
      state.flying = false;
      configureOrbit();
    }
    state.pointer.x = ev.clientX;
    state.pointer.y = ev.clientY;
  });
  window.addEventListener('pointerup', (ev) => {
    if (!state.pointer || ev.pointerId !== state.pointer.id) return;
    const tap = !state.pointer.dragged;
    const wasGuide = state.pointer.mode === 'guide';
    state.pointer = null;
    if (tap && wasGuide) takeControl(runtime.camera.position.y > 6 ? 'orbit' : 'walk');
    if (tap && state.mode === 'walk' && window.matchMedia('(pointer: coarse)').matches) advanceWaypoint();
  });

  window.addEventListener('keydown', (ev) => {
    if (['INPUT', 'TEXTAREA'].includes(ev.target.tagName)) return;
    state.keys.add(ev.code);
    if (ev.code === 'Space' && state.mode === 'guide') {
      ev.preventDefault();
      els.playBtn.click();
    }
  });
  window.addEventListener('keyup', (ev) => state.keys.delete(ev.code));
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  if (window.ResizeObserver) {
    new ResizeObserver(() => resize()).observe(els.viewport);
  }
}

function tick(ts) {
  const dt = Math.min(0.05, (ts - (state.lastTs || ts)) / 1000);
  state.lastTs = ts;
  updateFly(ts);
  if (state.mode === 'guide' && state.playing && !state.flying) {
    const now = ts;
    const guideDt = Math.min(1, Math.max(0, (now - (state.guideClock || now)) / 1000));
    state.guideClock = now;
    applyGuideTime(Math.min(GUIDE_END, state.guideT + guideDt));
    if (state.guideT >= GUIDE_END) {
      state.playing = false;
      els.playBtn.textContent = 'Play';
    }
  } else {
    state.guideClock = ts;
  }
  if (state.mode === 'orbit' && controls && !state.flying) {
    controls.update();
    clampOrbitTarget();
  }
  updateCampusFog();
  stepWalk(dt);
  renderExplore();
  // applyExploreScene paints the Rev 91 beige sky; restore campus daylight after it.
  updateCampusFog();
  updateLabels();
  requestAnimationFrame(tick);
}

async function boot() {
  const foot = await fetch('./scene/lae-cyt-footprint.json').then((r) => {
    if (!r.ok) throw new Error('Could not load CYT footprint');
    return r.json();
  });
  const campusData = await fetch('./data/cuhk-campus.json').then((r) => {
    if (!r.ok) throw new Error('Could not load CUHK campus data');
    return r.json();
  });
  const routesData = await fetch('./data/cuhk-routes.json').then((r) => {
    if (!r.ok) throw new Error('Could not load CUHK campus routes');
    return r.json();
  });
  const coastData = await fetch('./data/tolo-coastline.json').then((r) => {
    if (!r.ok) throw new Error('Could not load Tolo Harbour coastline');
    return r.json();
  });
  await init(foot);
  runtime = getExploreRuntime();
  runtime.renderer.domElement.setAttribute('aria-hidden', 'true');
  els.viewport.appendChild(runtime.renderer.domElement);
  campusRoot = buildCampus(campusData);
  campusSampler = campusRoot.userData.sampler;
  runtime.scene.add(campusRoot);
  applyCampusEnvironment(campusRoot, campusData);
  const lakeMesh = campusRoot.getObjectByName('lake-ad-excellentiam');
  const lakeShore = campusRoot.getObjectByName('lake-shore');
  if (lakeMesh) lakeMesh.visible = false;
  if (lakeShore) lakeShore.visible = false;
  const getGroundY = campusRoot.userData.getGroundY;
  const lower = createLowerCampusLandmarks(THREE, {
    campusData,
    getGroundY,
    surveyToScene,
  });
  const central = createCentralUpperLandmarks(THREE, {
    campusData,
    getGroundY,
    sampler: campusSampler,
  });
  const chungChi = createChungChiAcademicLandmarks(THREE, {
    campusData,
    getGroundY,
    sampler: campusSampler,
  });
  const naUc = createNaUcLandmarks(THREE, {
    campusData,
    getGroundY,
    sampler: campusSampler,
  });
  const shawWest = createShawWestLandmarks(THREE, {
    campusData,
    getGroundY,
    sampler: campusSampler,
  });
  const sciencePark = await createScienceParkLandmarks(THREE, {
    campusData,
    getGroundY,
    sampler: campusSampler,
  });
  const lakeEdge = lower.getObjectByName('lake-ad-excellentiam-edge');
  if (lakeEdge) {
    lakeEdge.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.transparent && obj.material.opacity < 0.95) {
        obj.visible = false;
      }
    });
  }
  landmarkRoot = new THREE.Group();
  landmarkRoot.name = 'cuhk-hero-landmarks';
  landmarkRoot.add(lower, central, chungChi, naUc, shawWest, sciencePark);
  landmarkRoot.userData.labels = [
    ...(lower.userData.labels || []),
    ...(central.userData.labels || []),
    ...(chungChi.userData.labels || []),
    ...(naUc.userData.labels || []),
    ...(shawWest.userData.labels || []),
    ...(sciencePark.userData.labels || []),
  ];
  landmarkRoot.userData.scienceParkBuildings = sciencePark.userData.buildingCount;
  runtime.scene.add(landmarkRoot);
  harbourRoot = createHarbourCuhkExteriors(THREE, getGroundY, [
    'cuhk-yasumoto',
    'cuhk-chapel',
    'cuhk-cheng-yu-tung',
    'cuhk-hyatt-sha-tin',
    'cuhk-medical-centre',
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
  runtime.scene.add(harbourRoot);
  campusRoads = createCampusRoads(THREE, { campusData, routesData, getGroundY });
  runtime.scene.add(campusRoads);
  campusRailway = createCampusRailway(THREE, { campusData, getGroundY, surveyToScene });
  runtime.scene.add(campusRailway.group);
  highwayRoot = createCampusHighways(THREE, { campusData, getGroundY, surveyToScene });
  runtime.scene.add(highwayRoot);
  // Coastline and cycle-track modules own the waterfront; hide the highway copies so they cannot Z-fight.
  for (const name of ['tolo-cycle-track', 'tolo-promenade', 'tolo-seawall']) {
    const mesh = highwayRoot.getObjectByName(name);
    if (mesh) mesh.visible = false;
  }
  coastlineRoot = createCampusCoastline(coastData, { campusRoot, getGroundY });
  runtime.scene.add(coastlineRoot);
  cycleTrackRoot = createCampusCycleTrack({
    coastData,
    coastlineRoot,
    getGroundY,
    surveyToScene,
  });
  runtime.scene.add(cycleTrackRoot);
  campusRoutes = createCampusRoutesLayer(THREE, routesData, {
    walkingRadius: 1.15,
    shuttleRadius: 1.55,
    walkingLift: 0.55,
    shuttleLift: 0.72,
  });
  runtime.scene.add(campusRoutes.group);
  setRouteType('walking', false);
  setRouteType('shuttle', false);
  hideRev91Fillers(runtime.route);
  runtime.scene.traverse((obj) => {
    if (obj.isMesh && obj.geometry && obj.geometry.type === 'SphereGeometry' && obj.geometry.parameters && obj.geometry.parameters.radius >= 400) {
      obj.scale.setScalar(4.2);
    }
  });
  resize();

  controls = new OrbitControls(runtime.camera, runtime.renderer.domElement);
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  buildRouteLines();
  buildLabels();
  buildCampusLabels();
  bindUi();
  bindInput();
  jumpTo('overview', { instant: true });
  els.loading.classList.add('is-done');

  const meta = getMeta();
  window.__explore = {
    ready: true,
    meta,
    waypoints: ALL_WAYPOINTS.map((w) => w.id),
    campus: true,
    getState: () => ({
      mode: state.mode,
      sceneKey: state.sceneKey,
      waypointId: state.waypointId,
      guideT: state.guideT,
      playing: state.playing,
      labelsOn: state.labelsOn,
      routeOn: state.routeOn,
      walkingOn: state.walkingOn,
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
      if (opts.walking != null) setRouteType('walking', opts.walking);
      if (opts.shuttle != null) setRouteType('shuttle', opts.shuttle);
    },
    lookAt: (pos, look, fov = 48) => {
      setCameraPose({ pos, look, fov });
      configureOrbit();
    },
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
  window.__ready = true;
  requestAnimationFrame(tick);
}

boot().catch((err) => {
  console.error(err);
  window.__error = String(err && err.stack || err);
  els.loading.innerHTML = '<p>The 3D map could not start. Serve this folder over HTTP and reload.</p>';
});
