import { buildExitB } from './university-exit-b.js';
import { stationDrop } from '../landmarks/station-datum.js';
/**
 * GBAEC 2027 directions walkthrough, revision 91.
 * University Station and CUHK Medical Centre matched to the reference photos.
 * Eased camera, University Station start, and push-in zooms on the CYT name, the 9/F plaque, and Room 928.
 * Floor 15 on the lift panel is unlit. Only floor 9 is lit, because the lift goes to 9/F.
 * Surfaces, light, sky, and small geometry are richer, still in the cartoon style.
 * Room 928 stays the doorway at the end of the curved corridor.
 * Coord: +X = east = screen LEFT when looking +Z into CYT.
 */
import * as THREE from 'three';
import { createInterchange, fleet } from '../campus-motion.js?station=6';
import { buildStationWalk } from './station-walkway.js';
import { buildForecourt } from './university-interchange.js?bays=6';
import { campusAsphalt } from '../campus-asphalt.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 1920;
const H = 1080;
const FPS = 30;
const ROOM_TURN = 80.8;
const SCREEN_HOLD = 86.8;
const DURATION = 90;
// Badge changes when the camera enters CYT (front door) and when the 9/F lobby comes into view.
const T_ENTER_CYT = 31.20;
const T_ENTER_9F = 50.80;

const STEPS = [
  { id: 1, t0: 0, t1: T_ENTER_CYT, badge: 'University Station', label: 'Step 1) University Station to CUHK Business School Building (CYT)' },
  { id: 2, t0: T_ENTER_CYT, t1: T_ENTER_9F, badge: 'B-school building ground floor', label: 'Step 2) From CYT entrance to Lift Lobby and select 9/F floor' },
  { id: 3, t0: T_ENTER_9F, t1: DURATION, badge: '9/F of CYT', label: 'Step 3) From CYT 9/F floor lobby to Room 928' },
];

let footprint = null;
let renderer, scene, camera, sun, skyDome;
let recordCanvas, recordCtx;
let route, lift, corridor;
let interactiveGrass;
const landingLights = [];

export function getMeta() {
  return { W, H, FPS, DURATION, STEPS, aspect: '16:9', revision: '91' };
}

/** Interactive explorer hooks. Video rendering still uses init / renderAt / renderProbe. */
export function getExploreRuntime() {
  if (!renderer || !scene || !camera) return null;
  return { renderer, scene, camera, route, corridor, lift };
}

export function applyExploreScene(key, tSec = 0) {
  setVisible(key, tSec);
  updateSunShadow();
}

export function cameraPose(tSec) {
  const t = Math.max(0, Math.min(Number(tSec) || 0, DURATION - 0.001));
  const p = pose(t);
  return {
    t,
    key: p.key,
    fov: p.fov || 60,
    pos: [p.pos.x, p.pos.y, p.pos.z],
    look: [p.look.x, p.look.y, p.look.z],
  };
}

export function renderExplore(direction, terrain) {
  updateSunShadow(direction, terrain);
  renderer.render(scene, camera);
}

const FONT = '"WenQuanYi Micro Hei", "Droid Sans Fallback", "Noto Sans CJK HK", "Noto Sans", sans-serif';

function makeNoiseCanvas(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  // Thousands of small strokes are read once into a texture. Keep them
  // off the compositor queue so the loading screen can keep painting.
  const ctx = c.getContext('2d', { willReadFrequently: true });
  paint(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 16;
  return tex;
}

function paintedDoorTex(base, opts = {}) {
  const line = opts.line || 'rgba(140, 100, 58, 0.5)';
  const panel = opts.panel || base;
  const withPanels = opts.panels !== false;
  return makeNoiseCanvas(256, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = `rgba(120, 84, 46, ${0.02 + ((y * 13) % 5) * 0.012})`;
      ctx.fillRect(0, y, w, 1);
    }
    if (!withPanels) return;
    const inset = Math.round(w * 0.14);
    const top = Math.round(h * 0.08);
    const gap = Math.round(h * 0.05);
    const ph = Math.round((h - top * 2 - gap) / 2);
    for (const y of [top, top + ph + gap]) {
      ctx.fillStyle = panel;
      ctx.fillRect(inset, y, w - inset * 2, ph);
      ctx.strokeStyle = line;
      ctx.lineWidth = 5;
      ctx.strokeRect(inset + 3, y + 3, w - inset * 2 - 6, ph - 6);
    }
  });
}

function veneerTex(tint = '#c4a06a') {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x++) {
      const band = 0.5 + 0.5 * Math.sin(x * 0.11) * Math.sin(x * 0.023 + 1.4);
      ctx.fillStyle = `rgba(72, 42, 18, ${0.02 + band * 0.04})`;
      ctx.fillRect(x, 0, 1, h);
    }
    for (let i = 0; i < 96; i++) {
      const x = (i / 96) * w + 1;
      ctx.strokeStyle = `rgba(62, 34, 14, ${0.035 + (i % 5) * 0.014})`;
      ctx.lineWidth = i % 6 === 0 ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= h; y += 14) {
        ctx.lineTo(x + Math.sin(y * 0.028 + i * 0.6) * 1.4, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle = `rgba(118, 74, 34, ${0.025 + Math.random() * 0.05})`;
      ctx.fillRect(x, y, 1, 5 + Math.random() * 18);
    }
  });
}

function woodTex(tint = '#a67c52') {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const band = 0.5 + 0.5 * Math.sin(y * 0.07) * Math.sin(y * 0.019 + 1.7);
      ctx.fillStyle = `rgba(72, 36, 14, ${0.035 + band * 0.07})`;
      ctx.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 90; i++) {
      const y = (i / 90) * h;
      ctx.strokeStyle = `rgba(48, 22, 8, ${0.06 + (i % 5) * 0.025})`;
      ctx.lineWidth = i % 7 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 10) {
        ctx.lineTo(x, y + Math.sin(x * 0.045 + i * 0.7) * 3.2 + Math.sin(x * 0.18 + i) * 1.1);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 2200; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle = `rgba(90, 48, 16, ${0.05 + Math.random() * 0.12})`;
      ctx.fillRect(x, y, 2 + Math.random() * 12, 1);
    }
    for (let k = 0; k < 3; k++) {
      const kx = 50 + Math.random() * (w - 100);
      const ky = 40 + Math.random() * (h - 90);
      const rad = ctx.createRadialGradient(kx, ky, 2, kx, ky, 26);
      rad.addColorStop(0, 'rgba(62, 28, 10, 0.55)');
      rad.addColorStop(0.45, 'rgba(120, 68, 28, 0.22)');
      rad.addColorStop(1, 'rgba(120, 68, 28, 0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 24, 15, Math.random() * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function tileTex() {
  return makeNoiseCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9aa0a6';
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const shade = 148 + ((i * 3 + j * 7) % 22);
      const x = i * s + 3;
      const y = j * s + 3;
      const tw = s - 6;
      ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
      ctx.fillRect(x, y, tw, tw);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x, y, tw, 3);
      ctx.fillStyle = 'rgba(40,44,48,0.12)';
      ctx.fillRect(x, y + tw - 3, tw, 3);
    }
    ctx.strokeStyle = 'rgba(120,124,128,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke();
    }
  });
}

function stoneTileTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b0a89c';
    ctx.fillRect(0, 0, w, h);
    const n = 2;
    const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const shade = 148 + ((i * 5 + j * 3) % 10);
      const x = i * s + 1;
      const y = j * s + 1;
      const tw = s - 2;
      const th = s - 2;
      ctx.fillStyle = `rgb(${shade + 14},${shade + 6},${shade - 8})`;
      ctx.fillRect(x, y, tw, th);
      for (let k = 0; k < 780; k++) {
        const v = shade - 28 + Math.floor(Math.random() * 48);
        ctx.fillStyle = `rgba(${v + 3},${v},${v - 5},${0.12 + Math.random() * 0.16})`;
        const rw = 5 + Math.random() * 28;
        const rh = 3 + Math.random() * 16;
        ctx.fillRect(x + Math.random() * tw, y + Math.random() * th, rw, rh);
      }
      for (let k = 0; k < 120; k++) {
        const v = shade + 6 + Math.floor(Math.random() * 16);
        ctx.fillStyle = `rgba(${v + 2},${v},${v - 4},0.12)`;
        ctx.beginPath();
        ctx.ellipse(x + Math.random() * tw, y + Math.random() * th, 8 + Math.random() * 18, 3 + Math.random() * 8, Math.random(), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(118, 112, 104, 0.55)';
    ctx.lineWidth = 1.7;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath(); ctx.moveTo(i * s + 0.5, 0); ctx.lineTo(i * s + 0.5, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * s + 0.5); ctx.lineTo(w, i * s + 0.5); ctx.stroke();
    }
  });
}

function corridorFloorTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6e6a62';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 28000; i++) {
      const g = 78 + Math.floor(Math.random() * 32);
      ctx.fillStyle = `rgba(${g + 4},${g + 1},${g - 4},${0.4 + Math.random() * 0.4})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + (i % 2), 2 + (i % 5));
    }
    for (let i = 0; i < 9000; i++) {
      const g = 42 + Math.floor(Math.random() * 18);
      ctx.fillStyle = `rgba(${g + 3},${g + 1},${g - 2},${0.2 + Math.random() * 0.24})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1 + (i % 3));
    }
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = `rgba(42, 38, 34, ${0.06 + Math.random() * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(Math.random() * w, Math.random() * h, 18 + Math.random() * 30, 10 + Math.random() * 16, Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function corridorFloorMat(rx, ry) {
  const tex = corridorFloorTex();
  tex.repeat.set(rx, ry);
  return new THREE.MeshStandardMaterial({
    map: tex, color: 0xffffff, roughness: 0.96, metalness: 0, envMapIntensity: 0.04,
  });
}

function carpetTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#5c6064';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(62, 66, 70, ${0.06 + Math.random() * 0.06})`;
      ctx.beginPath();
      ctx.ellipse(Math.random() * w, Math.random() * h, 18 + Math.random() * 30, 12 + Math.random() * 16, Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 18000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const g = 68 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgba(${g},${g + 1},${g + 2},${0.28 + Math.random() * 0.32})`;
      ctx.fillRect(x, y, 1, 2 + (i % 4));
    }
  });
}

function concreteTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b7b3aa';
    ctx.fillRect(0, 0, w, h);
    const n = 6;
    const s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const shade = 186 + ((i * 3 + j * 5) % 16);
      const x = i * s + 3;
      const y = j * s + 3;
      const tw = s - 6;
      const th = s - 6;
      ctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 8})`;
      ctx.fillRect(x, y, tw, th);
      ctx.fillStyle = `rgba(255, 252, 246, ${0.08 + ((i + j) % 3) * 0.03})`;
      ctx.fillRect(x, y, tw, 3);
      for (let k = 0; k < 10; k++) {
        ctx.fillStyle = `rgba(120, 112, 100, ${0.05 + Math.random() * 0.08})`;
        ctx.fillRect(x + Math.random() * tw, y + Math.random() * th, 2, 2);
      }
    }
  });
}

function grassTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6e9450';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      const g = 70 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgba(${40 + Math.random() * 20},${g},${36},0.18)`;
      ctx.beginPath();
      ctx.ellipse(Math.random() * w, Math.random() * h, 28 + Math.random() * 40, 18 + Math.random() * 24, Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 7000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const g = 90 + Math.floor(Math.random() * 80);
      ctx.strokeStyle = `rgba(${30 + Math.random() * 30},${g},${32},0.55)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 2, y - 5 - Math.random() * 7);
      ctx.stroke();
    }
  });
}

function grassMat(tint = 0xffffff) {
  const tex = interactiveGrass ?? grassTex();
  tex.repeat.set(22, 22);
  return new THREE.MeshStandardMaterial({ map: tex, color: tint, roughness: 0.94 });
}

function asphaltTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#686d73';
    ctx.fillRect(0, 0, w, h);
    // Subtle longitudinal tire-wear paths.
    for (const wx of [0.26, 0.74]) {
      const grad = ctx.createLinearGradient(w * (wx - 0.14), 0, w * (wx + 0.14), 0);
      grad.addColorStop(0, 'rgba(70, 74, 80, 0)');
      grad.addColorStop(0.5, 'rgba(58, 62, 68, 0.18)');
      grad.addColorStop(1, 'rgba(70, 74, 80, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(w * (wx - 0.14), 0, w * 0.28, h);
    }
    for (let i = 0; i < 160; i++) {
      const v = 76 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},${0.06 + Math.random() * 0.08})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 14 + Math.random() * 38, 6 + Math.random() * 18);
    }
    // Fine mineral aggregate speckles (#52565c, #7c8188, #464a50).
    const specks = ['#52565c', '#7c8188', '#464a50', '#8d9298'];
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = specks[i % specks.length];
      ctx.globalAlpha = 0.24 + (i % 5) * 0.08;
      const sz = (i % 7 === 0) ? 2 : 1;
      ctx.fillRect(Math.random() * w, Math.random() * h, sz, sz);
    }
    ctx.globalAlpha = 1;
  });
}

function stationCladTex() {
  return makeNoiseCanvas(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#a8b3ba';
    ctx.fillRect(0, 0, w, h);
    const panelW = 64;
    for (let x = 0; x < w; x += panelW) {
      const d = ((x / panelW) * 7 % 5) - 2;
      const r = 168 + d * 4;
      const g = 179 + d * 4;
      const b = 186 + d * 4;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, 0, panelW, h);
      // Light vertical weathering streaks.
      for (let i = 0; i < 18; i++) {
        const sx = x + Math.random() * panelW;
        ctx.fillStyle = i % 2 ? 'rgba(218, 226, 232, 0.08)' : 'rgba(92, 102, 110, 0.09)';
        ctx.fillRect(sx, 0, 1 + Math.random() * 2, h);
      }
      // Subtle top shadow below coping.
      const topG = ctx.createLinearGradient(0, 0, 0, 26);
      topG.addColorStop(0, 'rgba(66, 74, 82, 0.24)');
      topG.addColorStop(1, 'rgba(66, 74, 82, 0)');
      ctx.fillStyle = topG;
      ctx.fillRect(x, 0, panelW, 26);
      // Vertical panel seam.
      ctx.fillStyle = 'rgba(72, 82, 90, 0.42)';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = 'rgba(228, 236, 240, 0.24)';
      ctx.fillRect(x + 2, 0, 1, h);
    }
    // Fine horizontal brushed grain.
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(50,60,68,0.03)';
      ctx.fillRect(0, y, w, 1);
    }
  });
}

function stationBlueWallTex() {
  return makeNoiseCanvas(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#82b6d0';
    ctx.fillRect(0, 0, w, h);
    // Subtle matte plaster noise.
    for (let i = 0; i < 6500; i++) {
      const dark = i % 2 === 0;
      ctx.fillStyle = dark ? 'rgba(62, 106, 130, 0.08)' : 'rgba(182, 218, 236, 0.08)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2 + (i % 3), 2 + (i % 4));
    }
    // Subtle bottom weathering near plinth.
    const bot = ctx.createLinearGradient(0, h - 38, 0, h);
    bot.addColorStop(0, 'rgba(42, 74, 92, 0)');
    bot.addColorStop(1, 'rgba(42, 74, 92, 0.22)');
    ctx.fillStyle = bot;
    ctx.fillRect(0, h - 38, w, 38);
    // Faint thin darker-blue vertical expansion joints every 96 px.
    for (let x = 0; x < w; x += 96) {
      ctx.fillStyle = 'rgba(54, 96, 122, 0.34)';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = 'rgba(176, 214, 234, 0.16)';
      ctx.fillRect(x + 2, 0, 1, h);
    }
  });
}

function stationConcretePanelTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e4ebf2';
    ctx.fillRect(0, 0, w, h);
    // Subtle plaster texture.
    for (let i = 0; i < 5500; i++) {
      const d = (i % 3 === 0) ? -10 : 6;
      ctx.fillStyle = `rgba(${222 + d},${229 + d},${236 + d},0.16)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    const cols = 4;
    const rows = 4;
    const pw = w / cols;
    const ph = h / rows;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const delta = ((i * 5 + j * 3) % 5) - 2;
        ctx.fillStyle = `rgba(${226 + delta * 3},${233 + delta * 3},${240 + delta * 3},0.35)`;
        ctx.fillRect(i * pw + 2, j * ph + 2, pw - 4, ph - 4);
      }
    }
    ctx.fillStyle = 'rgba(138, 148, 158, 0.38)';
    for (let x = 0; x <= w; x += pw) ctx.fillRect(x, 0, 2, h);
    for (let y = 0; y <= h; y += ph) ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (let x = 2; x < w; x += pw) ctx.fillRect(x, 0, 1, h);
    for (let y = 2; y < h; y += ph) ctx.fillRect(0, y, w, 1);
  });
}

function pavingSlabTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#aeb3b7';
    ctx.fillRect(0, 0, w, h);
    const n = 8;
    const s = w / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const shade = 190 + ((i * 7 + j * 11) % 16) - 8;
        ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 4})`;
        ctx.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(i * s + 1.5, j * s + 1.5, s - 3, 2);
        ctx.fillStyle = 'rgba(70,76,82,0.10)';
        ctx.fillRect(i * s + 1.5, j * s + s - 3.5, s - 3, 2);
      }
    }
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(90,94,98,0.08)' : 'rgba(240,242,244,0.08)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
}

function woodedHillTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2d4a2c';
    ctx.fillRect(0, 0, w, h);
    const palette = ['#162918', '#1e3620', '#2d4a2c', '#385a33', '#4a6b3a', '#5b7942'];
    // Dense organic mottled crown clusters wrapping across tile edges.
    for (let i = 0; i < 950; i++) {
      const cx = Math.random() * w;
      const cy = Math.random() * h;
      const rx = 8 + Math.random() * 24;
      const ry = 7 + Math.random() * 19;
      ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
      ctx.globalAlpha = 0.65 + Math.random() * 0.35;
      for (const ox of [-w, 0, w]) {
        for (const oy of [-h, 0, h]) {
          if (cx + ox + rx < 0 || cx + ox - rx > w || cy + oy + ry < 0 || cy + oy - ry > h) continue;
          ctx.beginPath();
          ctx.ellipse(cx + ox, cy + oy, rx, ry, (Math.random() - 0.5) * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Fine leaf texture highlights and crevices.
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#69864c' : (i % 3 === 1 ? '#182b18' : '#3d6136');
      ctx.globalAlpha = 0.35;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2 + (i % 3), 2 + (i % 2));
    }
    ctx.globalAlpha = 1;
  });
}

function plasterTex() {
  return makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f6f3ed';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) {
      const v = 214 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgba(${v},${v - 3},${v - 8},0.2)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(176, 162, 142, 0.045)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 1);
    }
  });
}

let plasterTexture = null;
function plasterMat(tint = 0xf4efe6) {
  if (!plasterTexture) plasterTexture = plasterTex();
  const tex = plasterTexture.clone();
  tex.needsUpdate = true;
  tex.repeat.set(8, 5);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: tex, color: tint, roughness: 0.88 });
}

function brushedMetalTex() {
  return makeNoiseCanvas(128, 512, (ctx, w, h) => {
    const grd = ctx.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, '#8e969c');
    grd.addColorStop(0.35, '#f2f5f7');
    grd.addColorStop(0.55, '#b7c0c6');
    grd.addColorStop(0.8, '#f7f8f8');
    grd.addColorStop(1, '#7e888e');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = `rgba(255,255,255,${0.03 + (y % 6) * 0.01})`;
      ctx.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 80; i++) {
      ctx.strokeStyle = 'rgba(40,48,54,0.08)';
      ctx.beginPath();
      const y = Math.random() * h;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (Math.random() - 0.5) * 6);
      ctx.stroke();
    }
  });
}

function brushedMetalMat(color = 0xd5dbe0, roughness = 0.32) {
  const tex = brushedMetalTex();
  tex.repeat.set(1, 3);
  return new THREE.MeshStandardMaterial({
    color, map: tex, metalness: 0.88, roughness, envMapIntensity: 1.25,
  });
}

function skyGradientTex() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#3e7bbd');
  g.addColorStop(0.22, '#8ec0e4');
  g.addColorStop(0.46, '#f6e3cf');
  g.addColorStop(0.62, '#f3c99b');
  g.addColorStop(1, '#d9c2a8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  // Sun sits in the northeast of the dome, matching the key light.
  const sx = 0.60 * 1024;
  const sy = 0.36 * 512;
  const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 240);
  glow.addColorStop(0, 'rgba(255, 252, 242, 0.96)');
  glow.addColorStop(0.1, 'rgba(255, 236, 196, 0.62)');
  glow.addColorStop(0.38, 'rgba(255, 206, 150, 0.2)');
  glow.addColorStop(1, 'rgba(255, 206, 150, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  const clouds = [
    [150, 118, 78, 22], [250, 104, 56, 16], [390, 136, 96, 24],
    [560, 96, 70, 18], [730, 128, 88, 22], [860, 150, 64, 16],
  ];
  for (const [x, y, rx, ry] of clouds) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + rx * 0.45, y + 4, rx * 0.5, ry * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const haze = ctx.createLinearGradient(0, 240, 0, 360);
  haze.addColorStop(0, 'rgba(255, 246, 236, 0)');
  haze.addColorStop(0.5, 'rgba(255, 236, 214, 0.42)');
  haze.addColorStop(1, 'rgba(220, 204, 184, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 230, 1024, 150);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function whiteTileMat() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3f0e8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ddd6c8';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62 });
}

function plaque(canvas, widthM) {
  const mesh = artMesh(canvas, widthM);
  mesh.material.side = THREE.DoubleSide;
  mesh.userData.noCast = true;
  return mesh;
}

function exitBPanel() {
  const c = document.createElement('canvas');
  c.width = 560;
  c.height = 860;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f4f6f7';
  ctx.fillRect(0, 0, 560, 860);
  ctx.strokeStyle = '#8d98a1';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, 544, 844);
  ctx.fillStyle = '#17324f';
  ctx.fillRect(28, 28, 504, 168);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px ' + FONT;
  ctx.fillText('大學站', 280, 82);
  ctx.font = 'bold 32px ' + FONT;
  ctx.fillText('University Station', 280, 142);
  ctx.fillStyle = '#8ec8ea';
  ctx.fillRect(115, 250, 330, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 210px ' + FONT;
  ctx.fillText('B', 280, 430);
  ctx.fillStyle = '#17324f';
  ctx.font = 'bold 48px ' + FONT;
  ctx.fillText('出口 B', 280, 660);
  ctx.font = 'bold 32px ' + FONT;
  ctx.fillText('Exit B', 280, 720);
  return plaque(c, 0.92);
}

function exitDirectory() {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 1180;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f7f8f8';
  ctx.fillRect(0, 0, 720, 1180);
  ctx.strokeStyle = '#8d98a1';
  ctx.lineWidth = 14;
  ctx.strokeRect(8, 8, 704, 1164);
  ctx.fillStyle = '#17324f';
  ctx.fillRect(24, 24, 672, 150);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 72px ' + FONT;
  ctx.fillText('←', 48, 100);
  ctx.fillStyle = '#1f9d4a';
  ctx.fillRect(150, 52, 120, 96);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 36px ' + FONT;
  ctx.fillText('EXIT', 210, 100);
  ctx.textAlign = 'left';
  ctx.font = 'bold 40px ' + FONT;
  ctx.fillText('出口', 300, 100);
  const rows = [
    ['巴士總站', 'Bus Terminus'],
    ['中大鄭裕彤樓', 'CUHK Cheng Yu Tung Building'],
    ['香港沙田凱悅酒店', 'Hyatt Regency'],
  ];
  rows.forEach((pair, i) => {
    const y = 190 + i * 175;
    ctx.fillStyle = i % 2 ? '#f7f8f8' : '#e7eef3';
    ctx.fillRect(24, y, 672, 168);
    ctx.fillStyle = '#1c2430';
    ctx.font = 'bold 40px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(pair[0], 48, y + 62);
    ctx.fillStyle = '#3d4b5c';
    ctx.font = '30px ' + FONT;
    ctx.fillText(pair[1], 48, y + 116);
  });
  ctx.fillStyle = '#17324f';
  ctx.fillRect(24, 715, 672, 110);
  ctx.fillStyle = '#1f9d4a';
  ctx.fillRect(500, 732, 150, 76);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 32px ' + FONT;
  ctx.fillText('EXIT →', 575, 770);
  ctx.fillStyle = '#1c2430';
  ctx.textAlign = 'left';
  ctx.font = 'bold 36px ' + FONT;
  ctx.fillText('香港中文大學醫院', 48, 890);
  ctx.fillStyle = '#3d4b5c';
  ctx.font = '28px ' + FONT;
  ctx.fillText('CUHK Medical Centre', 48, 945);
  return plaque(c, 1.52);
}

function exitWall() {
  const group = new THREE.Group();
  const wallH = 3.4;
  const wall = box(0.18, wallH, 2.9, mat(0xf4f5f4, { roughness: 0.78 }), 0, wallH / 2, 0);
  group.add(wall);
  const skirt = box(0.24, 0.08, 2.96, mat(0xc5c9cc, { roughness: 0.8 }), 0.02, 0.04, 0);
  group.add(skirt);
  const bSign = exitBPanel();
  bSign.rotation.y = Math.PI / 2;
  bSign.position.set(0.12, 1.55, 0.78);
  group.add(bSign);
  const board = exitDirectory();
  board.rotation.y = Math.PI / 2;
  board.position.set(0.12, 1.58, -0.66);
  group.add(board);
  return group;
}

// Maroon oval from the University Station photos. Wider than tall, with the white MTR mark.
const MTR_MAROON = '#7c3548';

function drawMtrMark(ctx, cx, cy, s) {
  // White MTR mark: thick stem, upper arms curving up and out, lower arms curving down and out.
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const arm = (x0, y0, x1, y1, x2, y2) => {
    ctx.beginPath();
    ctx.moveTo(cx + x0 * s, cy + y0 * s);
    ctx.quadraticCurveTo(cx + x1 * s, cy + y1 * s, cx + x2 * s, cy + y2 * s);
    ctx.lineWidth = 0.20 * s;
    ctx.stroke();
  };
  arm(-0.06, -0.16, -0.22, -0.28, -0.40, -0.34);
  arm(0.06, -0.16, 0.22, -0.28, 0.40, -0.34);
  arm(-0.06, 0.16, -0.22, 0.28, -0.40, 0.34);
  arm(0.06, 0.16, 0.22, 0.28, 0.40, 0.34);
  ctx.beginPath();
  ctx.roundRect(cx - 0.09 * s, cy - 0.46 * s, 0.18 * s, 0.92 * s, 0.04 * s);
  ctx.fill();
  ctx.restore();
}

function drawMtrOval(ctx, cx, cy, rx, ry) {
  ctx.save();
  ctx.fillStyle = MTR_MAROON;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  drawMtrMark(ctx, cx, cy, ry * 0.92);
  ctx.restore();
}

function paintMtrOval(ctx, x, y, w, h) {
  if (mtrOvalImage) ctx.drawImage(mtrOvalImage, x, y, w, h);
  else drawMtrOval(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
}

function mtrRoundel() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 300;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 300);
  paintMtrOval(ctx, 8, 8, 496, 284);
  const mesh = artMesh(c, 2.15);
  mesh.material.side = THREE.DoubleSide;
  mesh.material.transparent = true;
  mesh.material.alphaTest = 0.08;
  mesh.userData.noCast = true;
  return mesh;
}

function stationNameBand(widthM = 5.4, compact = false) {
  const c = document.createElement('canvas');
  c.width = 1800;
  c.height = 210;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f4f3ef';
  ctx.fillRect(0, 0, 1800, 210);
  // Photo fascia: maroon oval, 大學站, University Station. Chinese is regular weight and larger than the English.
  // The gate band stays compact so the oval stays inside the shorter fascia.
  const zhFont = (compact ? '58px ' : '84px ') + FONT;
  const enFont = compact
    ? '32px "Noto Sans", "Liberation Sans", sans-serif'
    : '44px "Noto Sans", "Liberation Sans", sans-serif';
  ctx.font = zhFont;
  const zhW = ctx.measureText('大學站').width;
  ctx.font = enFont;
  const enW = ctx.measureText('University Station').width;
  const ovalW = compact ? 150 : 168;
  const ovalH = compact ? 112 : 124;
  const gap1 = 26;
  const gap2 = 22;
  const groupW = ovalW + gap1 + zhW + gap2 + enW;
  const x0 = (1800 - groupW) / 2;
  paintMtrOval(ctx, x0, (210 - ovalH) / 2, ovalW, ovalH);
  ctx.fillStyle = '#1c1c1c';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = zhFont;
  ctx.fillText('大學站', x0 + ovalW + gap1, 108);
  ctx.font = enFont;
  ctx.fillText('University Station', x0 + ovalW + gap1 + zhW + gap2, 112);
  const mesh = artMesh(c, widthM);
  mesh.material.side = THREE.DoubleSide;
  mesh.userData.noCast = true;
  return mesh;
}

function drawMcCrest(ctx, cx, cy, s) {
  // Photo roof crest: Hong Kong Jockey Club blue oval with the gold horseshoe and crossed whips.
  if (mcCrestImage) {
    const h = 132 * s;
    const w = h * (mcCrestImage.naturalWidth / mcCrestImage.naturalHeight);
    ctx.drawImage(mcCrestImage, cx - w / 2, cy - h / 2, w, h);
    return;
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fillStyle = '#1a226c';
  ctx.fill();
  ctx.strokeStyle = '#dcb444';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(-8, 2, 20, 15, -0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(10, -2, 19, 14, 0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function mcRoofBand(zh, en, widthM) {
  const c = document.createElement('canvas');
  c.width = 2200;
  c.height = 380;
  const ctx = c.getContext('2d');
  // Lettering sits on the dark roof band, as in the Medical Centre photos.
  ctx.clearRect(0, 0, 2200, 380);
  drawMcCrest(ctx, 156, 190, 2.15);
  ctx.fillStyle = '#f4f6f8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '142px ' + FONT;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#f4f6f8';
  ctx.lineWidth = 2;
  let zx = 330;
  for (const ch of zh) {
    ctx.strokeText(ch, zx, 124);
    ctx.fillText(ch, zx, 124);
    zx += ctx.measureText(ch).width + 20;
  }
  ctx.font = 'bold 88px "Noto Sans", "Liberation Sans", sans-serif';
  ctx.fillText(en, 330, 276);
  const mesh = artMesh(c, widthM);
  mesh.material.side = THREE.DoubleSide;
  mesh.material.transparent = true;
  mesh.material.alphaTest = 0.08;
  mesh.userData.noCast = true;
  return mesh;
}

function mcVerticalName() {
  // Road photo: left roof edge carries the name vertically, Chinese beside English.
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 980;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 320, 980);
  ctx.fillStyle = '#f4f6f8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const zh = '香港中文大學醫院';
  ctx.font = '92px ' + FONT;
  for (let i = 0; i < zh.length; i++) ctx.fillText(zh[i], 92, 64 + i * 112);
  ctx.font = 'bold 46px "Noto Sans", "Liberation Sans", sans-serif';
  let ey = 52;
  for (const ch of 'CUHK Medical Centre') {
    if (ch === ' ') {
      ey += 26;
      continue;
    }
    ctx.fillText(ch, 232, ey);
    ey += 50;
  }
  const mesh = artMesh(c, 0.46);
  mesh.material.side = THREE.DoubleSide;
  mesh.material.transparent = true;
  mesh.material.alphaTest = 0.08;
  mesh.userData.noCast = true;
  return mesh;
}

function mcEdgeName() {
  // Campus photo: left roof edge carries 香港中文大學醫院 above CUHK Medical Centre.
  const c = document.createElement('canvas');
  c.width = 980;
  c.height = 280;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 980, 280);
  ctx.fillStyle = '#f4f6f8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '78px ' + FONT;
  ctx.fillText('香港中文大學醫院', 24, 88);
  ctx.font = 'bold 52px "Noto Sans", "Liberation Sans", sans-serif';
  ctx.fillText('CUHK Medical Centre', 24, 196);
  const mesh = artMesh(c, 3.4);
  mesh.material.side = THREE.DoubleSide;
  mesh.material.transparent = true;
  mesh.material.alphaTest = 0.08;
  mesh.userData.noCast = true;
  return mesh;
}

function drawMcFacadeGlyph(ctx) {
  // Photo mark: open ring, gold upper arc, purple crossing ribbon, and a long downward tail.
  ctx.save();
  ctx.translate(250, 250);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#5a2d78';
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.ellipse(8, -18, 118, 132, -0.18, 0.55, Math.PI * 1.72);
  ctx.stroke();
  ctx.strokeStyle = '#c4a46a';
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.ellipse(8, -18, 118, 132, -0.18, Math.PI * 1.05, Math.PI * 1.92);
  ctx.stroke();
  ctx.strokeStyle = '#4e286c';
  ctx.lineWidth = 42;
  ctx.beginPath();
  ctx.moveTo(-18, -128);
  ctx.bezierCurveTo(36, -70, 28, 10, -8, 78);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-78, 36);
  ctx.bezierCurveTo(-20, 8, 48, 18, 96, 62);
  ctx.stroke();
  ctx.fillStyle = '#4a2668';
  ctx.beginPath();
  ctx.moveTo(-28, 70);
  ctx.bezierCurveTo(-18, 150, -8, 230, -36, 292);
  ctx.lineTo(18, 286);
  ctx.bezierCurveTo(28, 220, 16, 140, 22, 78);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function mcFacadeMark() {
  const c = document.createElement('canvas');
  c.width = 1500;
  c.height = 820;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1500, 820);
  let textX = 500;
  if (mcFacadeMarkImage) {
    const markH = 760;
    const markW = markH * (mcFacadeMarkImage.naturalWidth / mcFacadeMarkImage.naturalHeight);
    ctx.drawImage(mcFacadeMarkImage, 16, 28, markW, markH);
    textX = 16 + markW + 36;
  } else drawMcFacadeGlyph(ctx);
  // Photo wordmark: dark purple letters with a light edge, Chinese above a large CUHK.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#e4e0ea';
  ctx.fillStyle = '#3c2458';
  ctx.lineWidth = 4;
  ctx.font = 'bold 56px ' + FONT;
  ctx.strokeText('香港中文大學醫院', textX, 210);
  ctx.fillText('香港中文大學醫院', textX, 210);
  ctx.lineWidth = 6;
  ctx.font = 'bold 168px ' + FONT;
  ctx.strokeText('CUHK', textX - 4, 378);
  ctx.fillText('CUHK', textX - 4, 378);
  ctx.lineWidth = 4;
  ctx.font = 'bold 52px ' + FONT;
  ctx.strokeText('Medical Centre', textX, 500);
  ctx.fillText('Medical Centre', textX, 500);
  const mesh = artMesh(c, 7.2);
  mesh.material.side = THREE.DoubleSide;
  mesh.material.transparent = true;
  mesh.material.alphaTest = 0.08;
  mesh.userData.noCast = true;
  return mesh;
}

function facadeMat(opts = {}) {
  const wall = opts.wall || '#e7e4dc';
  const glass = opts.glass || '#6e93a4';
  const band = opts.band || '#f6f3ee';
  const mullion = opts.mullion || '#d7dbdf';
  const floors = opts.floors || 8;
  const cols = opts.cols || 6;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext('2d');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, c.width, c.height);
  if (opts.recess) {
    const shade = ctx.createLinearGradient(0, 0, c.width, c.height);
    shade.addColorStop(0, 'rgba(255,255,255,0.16)');
    shade.addColorStop(1, 'rgba(70, 58, 42, 0.16)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  const fh = c.height / floors;
  const fw = c.width / cols;
  for (let j = 0; j < floors; j++) {
    const y = j * fh;
    ctx.fillStyle = band;
    ctx.fillRect(0, y, c.width, Math.max(4, fh * 0.22));
    ctx.fillStyle = 'rgba(40, 44, 48, 0.18)';
    ctx.fillRect(0, y + fh * 0.22, c.width, 2);
    for (let i = 0; i < cols; i++) {
      const x = i * fw;
      const px = x + fw * 0.14;
      const py = y + fh * 0.34;
      const pw = fw * 0.72;
      const ph = fh * 0.52;
      if (opts.recess) {
        ctx.fillStyle = 'rgba(16, 24, 32, 0.72)';
        ctx.fillRect(px + 5, py + 6, pw, ph);
      }
      ctx.fillStyle = (i + j) % 5 === 0 ? opts.glassAlt || glass : glass;
      ctx.fillRect(px, py, pw - (opts.recess ? 5 : 0), ph - (opts.recess ? 6 : 0));
      if (opts.recess) {
        ctx.fillStyle = 'rgba(12, 18, 24, 0.55)';
        ctx.fillRect(px, py + ph - 7, pw, 7);
        ctx.fillRect(px + pw - 6, py, 6, ph);
        ctx.fillStyle = 'rgba(255,250,242,0.72)';
        ctx.fillRect(px - 1, py - 2, pw + 2, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(px, py, 3, ph * 0.55);
      }
      ctx.strokeStyle = mullion;
      ctx.lineWidth = 4;
      ctx.strokeRect(px, py, pw, ph);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 3, py + 3);
      ctx.lineTo(px + pw * 0.28, py + 3);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (opts.repeat) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: opts.roughness ?? 0.46,
    metalness: opts.metalness ?? 0.08,
    envMapIntensity: opts.envMapIntensity ?? 0.4,
  });
}

function verticalFinMat(floors) {
  const map = makeNoiseCanvas(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#3f6f8c';
    ctx.fillRect(0, 0, w, h);
    const fh = h / floors;
    for (let j = 0; j < floors; j++) {
      ctx.fillStyle = 'rgba(16, 36, 52, 0.4)';
      ctx.fillRect(0, j * fh, w, Math.max(3, fh * 0.07));
    }
    const step = 16;
    for (let x = 0; x < w; x += step) {
      ctx.fillStyle = '#f4f7f8';
      ctx.fillRect(x, 0, 3, h);
      ctx.fillStyle = '#6e9bb8';
      ctx.fillRect(x + 4, 4, step - 7, h - 8);
    }
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.set(2, 1);
  return new THREE.MeshStandardMaterial({
    map, color: 0xffffff, roughness: 0.14, metalness: 0.5, envMapIntensity: 1.05,
  });
}

function hospitalGlassMat() {
  return facadeMat({
    wall: '#062c3c',
    glass: '#0e5c78',
    glassAlt: '#083848',
    band: '#e7f2f6',
    mullion: '#f4fbfd',
    floors: 14,
    cols: 8,
    roughness: 0.16,
    metalness: 0.42,
    envMapIntensity: 0.85,
    repeat: [1, 1],
  });
}

function windowGridTex(panes) {
  return makeNoiseCanvas(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#dfe7ec';
    ctx.fillRect(0, 0, w, h);
    const n = panes;
    const gap = 10;
    const pw = w / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#7eb4cc' : '#9ecae0';
      ctx.fillRect(i * pw + gap, gap, pw - gap * 2, h - gap * 2);
      ctx.strokeStyle = 'rgba(236,242,246,0.9)';
      ctx.lineWidth = 4;
      ctx.strokeRect(i * pw + gap, gap, pw - gap * 2, h - gap * 2);
    }
  });
}

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.04, ...opts });
}

function glassMat(opts = {}) {
  // MeshStandard glass. Transmission goes black in this headless renderer,
  // so reflections come from the sky environment map instead.
  return new THREE.MeshStandardMaterial({
    color: opts.color || 0x9ec8d6,
    metalness: opts.metalness ?? 0.18,
    roughness: opts.roughness ?? 0.05,
    transparent: true,
    opacity: opts.opacity ?? 0.4,
    envMapIntensity: opts.envMapIntensity ?? 1.45,
    depthWrite: false,
    side: THREE.DoubleSide,
    ...opts.extra,
  });
}

// The station and CYT repeat identical window frames, fins and railings.
// Only transforms and materials vary. Release the lookup table after the
// build so batching can reclaim geometries once their meshes are gone.
let routeBoxes;
function roundedGeo(w, h, d) {
  if (!routeBoxes) return makeBoxGeometry(w, h, d);
  const key = w + '/' + h + '/' + d;
  let geometry = routeBoxes.get(key);
  if (!geometry) {
    geometry = makeBoxGeometry(w, h, d);
    routeBoxes.set(key, geometry);
  }
  return geometry;
}

function makeBoxGeometry(w, h, d) {
  const minDim = Math.min(Math.abs(w), Math.abs(h), Math.abs(d));
  if (minDim < 0.14) return new THREE.BoxGeometry(w, h, d);
  const radius = Math.min(0.04, minDim * 0.12);
  if (radius < 0.01) return new THREE.BoxGeometry(w, h, d);
  return new RoundedBoxGeometry(w, h, d, 2, radius, !!routeBoxes);
}

function box(w, h, d, colorOrMat, x, y, z, opts = {}) {
  const material = (colorOrMat && colorOrMat.isMaterial)
    ? colorOrMat
    : mat(colorOrMat, opts);
  const m = new THREE.Mesh(roundedGeo(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// The painted face stays on the broad sides. The thin edge is a plain wood
// colour, so the panel lines do not smear into hinge-like marks.
function doorSlab(w, h, d, faceMat, edgeMat, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const thickAlongX = Math.abs(w) < Math.abs(d);
  const mats = thickAlongX
    ? [faceMat, faceMat, edgeMat, edgeMat, edgeMat, edgeMat]
    : [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat];
  const m = new THREE.Mesh(geo, mats);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

let contactGeo = null;
let contactMat = null;
function contactDisc(rx, rz = rx) {
  if (!contactGeo) {
    contactGeo = new THREE.CircleGeometry(1, 24);
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(28, 22, 16, 0.46)');
    g.addColorStop(0.55, 'rgba(28, 22, 16, 0.18)');
    g.addColorStop(1, 'rgba(28, 22, 16, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    contactMat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false, toneMapped: false,
    });
    contactMat.polygonOffset = true;
    contactMat.polygonOffsetFactor = -2;
    contactMat.polygonOffsetUnits = -2;
  }
  const m = new THREE.Mesh(contactGeo, contactMat);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.y = 0.04;
  m.userData.noCast = true;
  m.renderOrder = 2;
  return m;
}

let aoStripMat = null;
function floorShadowStrip(len, depth, x, y, z, yaw = 0) {
  if (!aoStripMat) {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 64;
    const ctx = c.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, 'rgba(36, 28, 20, 0.4)');
    grd.addColorStop(1, 'rgba(36, 28, 20, 0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 8, 64);
    const tex = new THREE.CanvasTexture(c);
    aoStripMat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, depth), aoStripMat);
  m.rotation.x = -Math.PI / 2;
  m.userData.noCast = true;
  m.renderOrder = 2;
  const holder = new THREE.Group();
  holder.add(m);
  holder.position.set(x, y, z);
  holder.rotation.y = yaw;
  return holder;
}

let barkMaterial = null;
function treeBark() {
  if (!barkMaterial) {
    const tex = makeNoiseCanvas(128, 256, (ctx, w, h) => {
      ctx.fillStyle = '#6d4b34';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 7) {
        ctx.strokeStyle = `rgba(40, 22, 12, ${0.25 + (x % 3) * 0.1})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        for (let y = 0; y <= h; y += 16) ctx.lineTo(x + Math.sin(y * 0.08 + x) * 2, y);
        ctx.stroke();
      }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    barkMaterial = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 });
  }
  return barkMaterial;
}

// All interactive tree crowns use the same smooth, untextured shape.
// Index the unit sphere once, then scale each lobe in its local transform.
// The standalone walkthrough keeps its original per-radius geometry.
function crownGeometry(radius) {
  if (!routeBoxes) return new THREE.IcosahedronGeometry(radius, 2);
  if (!routeBoxes.has('crown')) {
    const source = new THREE.IcosahedronGeometry(1, 2).attributes;
    const positions = [], normals = [], indices = [], vertices = new Map();
    for (let i = 0; i < source.position.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(source.position, i);
      const key = p.toArray().join(',');
      if (!vertices.has(key)) {
        vertices.set(key, positions.length / 3);
        p.toArray(positions, positions.length);
        new THREE.Vector3().fromBufferAttribute(source.normal, i).toArray(normals, normals.length);
      }
      indices.push(vertices.get(key));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setIndex(indices);
    routeBoxes.set('crown', geometry);
  }
  return routeBoxes.get('crown');
}

function cartoonTree(x, y, z, scale = 1) {
  // Rounded crown from revision 54. The revision 55 side branches read as
  // drooping fronds once a tree is far away, so every crown is round again.
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09 * scale, 0.2 * scale, 1.5 * scale, 12),
    treeBark()
  );
  trunk.position.y = 0.75 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  const flare = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.26 * scale, 0.28 * scale, 12),
    treeBark()
  );
  flare.position.y = 0.14 * scale;
  g.add(flare);
  const shades = [0x2c6632, 0x3d8642, 0x4e9652, 0x275a2e, 0x5aa25a];
  const puffs = [
    [0, 1.7, 0, 0.7],
    [0.32, 1.92, 0.08, 0.46],
    [-0.3, 1.88, -0.06, 0.48],
    [0.06, 2.2, -0.16, 0.38],
    [-0.08, 2.16, 0.18, 0.36],
    [0.2, 1.62, -0.26, 0.34],
    [-0.22, 1.6, 0.24, 0.32],
    [0.02, 2.38, 0.02, 0.26],
  ];
  puffs.forEach(([px, py, pz, r], i) => {
    const puff = new THREE.Mesh(
      crownGeometry(r * scale),
      mat(shades[i % shades.length], { roughness: 0.72 })
    );
    puff.position.set(px * scale, py * scale, pz * scale);
    puff.scale.y = 0.84;
    if (routeBoxes) puff.scale.multiplyScalar(r * scale);
    puff.castShadow = true;
    g.add(puff);
  });
  const shade = contactDisc(0.95 * scale, 0.8 * scale);
  shade.position.y = 0.03;
  g.add(shade);
  g.position.set(x, y, z);
  return g;
}

function signPlane(text, widthM, opts = {}) {
  const lines = Array.isArray(text) ? text : [text];
  const cw = opts.canvasWidth ?? 1536;
  const ch = opts.canvasHeight ?? (lines.length > 2 ? 980 : (lines.length > 1 ? 560 : 300));
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const ctx = c.getContext('2d');
  ctx.fillStyle = opts.bg || '#10243a';
  ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = opts.border || '#ffffff';
  ctx.lineWidth = opts.borderWidth || 14;
  ctx.strokeRect(8, 8, cw - 16, ch - 16);
  ctx.fillStyle = opts.color || '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((ln, i) => {
    let size = Math.floor((ch / lines.length) * 0.62);
    ctx.font = 'bold ' + size + 'px ' + FONT;
    while (ctx.measureText(ln).width > cw - 120 && size > 22) {
      size -= 2;
      ctx.font = 'bold ' + size + 'px ' + FONT;
    }
    const y = ch * (i + 0.5) / lines.length;
    ctx.fillText(ln, cw / 2, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  const hM = widthM * ch / cw;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(widthM, hM),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false })
  );
  mesh.rotation.y = Math.PI;
  mesh.userData.height = hM;
  return mesh;
}

function artMesh(canvas, widthM) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  const hM = widthM * canvas.height / canvas.width;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(widthM, hM),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide, toneMapped: false })
  );
  mesh.userData.height = hM;
  return mesh;
}

function trackedText(ctx, text, x, y, tracking) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((s, w) => s + w, 0) + tracking * Math.max(0, chars.length - 1);
  let cx = x - total / 2;
  chars.forEach((ch, i) => {
    ctx.fillText(ch, cx, y);
    cx += widths[i] + tracking;
  });
  ctx.restore();
}


// Local copy of assets/img/gba-hero.svg for the standalone video server.
let conferenceArt;

function drawWelcomeSlide() {
  const c = document.createElement('canvas');
  c.width = 1920;
  c.height = 1080;
  const ctx = c.getContext('2d');
  const plum = ctx.createLinearGradient(0, 0, 1920, 1080);
  plum.addColorStop(0, '#301539');
  plum.addColorStop(0.55, '#572a69');
  plum.addColorStop(1, '#31193e');
  ctx.fillStyle = plum;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#f6d3aa';
  ctx.lineWidth = 6;
  ctx.strokeRect(38, 38, 1844, 1004);
  ctx.drawImage(conferenceArt, 633, 58, 654, 460);
  ctx.fillStyle = '#fffaf5';
  ctx.font = 'bold 250px ' + FONT;
  trackedText(ctx, 'GBAEC', 960, 640, 12);
  ctx.fillStyle = '#f6d3aa';
  ctx.font = 'bold 168px ' + FONT;
  trackedText(ctx, '2027', 960, 875, 20);
  return c;
}

function drawConferencePoster() {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 1120;
  const ctx = c.getContext('2d');
  const plum = ctx.createLinearGradient(0, 0, 760, 1120);
  plum.addColorStop(0, '#2e1539');
  plum.addColorStop(0.6, '#522766');
  plum.addColorStop(1, '#31193e');
  ctx.fillStyle = plum;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#f6d3aa';
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, 840, 1060);
  ctx.drawImage(conferenceArt, 87, 53, 726, 510);
  ctx.fillStyle = '#fffaf5';
  ctx.font = 'bold 182px ' + FONT;
  trackedText(ctx, 'GBAEC', 450, 648, 7);
  ctx.fillStyle = '#f6d3aa';
  ctx.font = 'bold 122px ' + FONT;
  trackedText(ctx, '2027', 450, 812, 16);
  ctx.fillRect(110, 920, 680, 3);
  ctx.fillStyle = '#fffaf5';
  ctx.font = 'bold 48px ' + FONT;
  trackedText(ctx, '8–10 MARCH  ·  ROOM 928', 450, 1002, 2);
  return c;
}

function drawNoticePoster(kind) {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 480;
  const ctx = c.getContext('2d');
  const palettes = {
    light: ['#f7f4ee', '#1f4f86', '#d7e4f0', '#c45a28'],
    dark: ['#f4f1ea', '#1c3348', '#c5d0d8', '#8a3a28'],
    warm: ['#f8f3ea', '#8a3e22', '#f0d2a8', '#2f6a4a'],
    cool: ['#f3f6f7', '#245a78', '#d5e4ec', '#b56a28'],
  };
  const pal = palettes[kind] || palettes.light;
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, 360, 480);
  ctx.fillStyle = pal[1];
  ctx.fillRect(28, 28, 304, 18);
  ctx.fillStyle = pal[2];
  ctx.fillRect(28, 64, 304, 196);
  ctx.fillStyle = pal[3];
  ctx.fillRect(48, 92, 120, 140);
  ctx.fillStyle = pal[1];
  ctx.globalAlpha = 0.55;
  ctx.fillRect(184, 108, 124, 10);
  ctx.fillRect(184, 132, 108, 8);
  ctx.fillRect(184, 154, 116, 8);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#5c5852';
  ctx.fillRect(28, 286, 240, 8);
  ctx.fillRect(28, 308, 196, 7);
  ctx.fillRect(28, 328, 220, 7);
  ctx.fillRect(28, 348, 168, 7);
  ctx.fillStyle = pal[1];
  ctx.fillRect(28, 392, 72, 52);
  ctx.fillStyle = '#6a6660';
  ctx.fillRect(112, 404, 180, 6);
  ctx.fillRect(112, 420, 148, 6);
  return c;
}

let officialLogoImage = null;
let mtrOvalImage = null;
let mcFacadeMarkImage = null;
let mcCrestImage = null;

function loadHtmlImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load ' + url));
    img.src = url;
  });
}

// Phoenix and gold spark only, lifted off the press-release artwork.
// The official purple field and the CUHK wordmark are left out.
function phoenixMarkCanvas() {
  const img = officialLogoImage;
  const src = document.createElement('canvas');
  src.width = img.naturalWidth;
  src.height = img.naturalHeight;
  const sctx = src.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(img, 0, 0);
  const cut = 530;
  const image = sctx.getImageData(0, 0, src.width, cut);
  const d = image.data;
  const w = src.width;
  let minX = w;
  let minY = cut;
  let maxX = 0;
  let maxY = 0;
  const fg = new Uint8ClampedArray(w * cut * 4);
  for (let y = 0; y < cut; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const r = d[i * 4];
      const g = d[i * 4 + 1];
      const b = d[i * 4 + 2];
      const br = 83.951932 - 0.026136784 * x - 0.02690446 * y;
      const bgc = 47.745344 - 0.014824498 * x - 0.01499838 * y;
      const bb = 132.961172 - 0.039428032 * x - 0.040801916 * y;
      const dist = Math.hypot(r - br, g - bgc, b - bb);
      const a = Math.min(1, Math.max(0, (dist - 18) / 36));
      if (a < 0.04) continue;
      fg[i * 4] = Math.min(255, Math.max(0, (r - (1 - a) * br) / a));
      fg[i * 4 + 1] = Math.min(255, Math.max(0, (g - (1 - a) * bgc) / a));
      fg[i * 4 + 2] = Math.min(255, Math.max(0, (b - (1 - a) * bb) / a));
      fg[i * 4 + 3] = Math.round(a * 255);
      if (a > 0.15) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  const x0 = Math.max(0, minX - 2);
  const y0 = Math.max(0, minY - 2);
  const x1 = Math.min(w, maxX + 3);
  const y1 = Math.min(cut, maxY + 3);
  const cw = x1 - x0;
  const ch = y1 - y0;
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const octx = out.getContext('2d');
  octx.putImageData(new ImageData(fg, w, cut), -x0, -y0, x0, y0, cw, ch);
  return out;
}

function drawDeptPlaque() {
  const cw = 1500;
  const ch = 920;
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4B2170';
  ctx.fillRect(0, 0, cw, ch);
  const pad = 72;
  ctx.strokeStyle = '#D5B35C';
  ctx.lineWidth = 6;
  ctx.strokeRect(pad, pad, cw - pad * 2, ch - pad * 2);
  ctx.lineWidth = 2;
  ctx.strokeRect(pad + 14, pad + 14, cw - (pad + 14) * 2, ch - (pad + 14) * 2);

  const mark = phoenixMarkCanvas();
  const markW = 560;
  const markH = Math.round(markW * mark.height / mark.width);
  ctx.drawImage(mark, 96, 190, markW, markH);

  const lines = ['Department of Decisions,', 'Operations and Technology'];
  const textX = 500;
  const maxW = cw - pad - 48 - textX;
  let size = 68;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F6F1E6';
  ctx.font = `500 ${size}px ${FONT}`;
  while (lines.some((ln) => ctx.measureText(ln).width > maxW) && size > 36) {
    size -= 2;
    ctx.font = `500 ${size}px ${FONT}`;
  }
  const gap = Math.round(size * 1.42);
  const y0 = ch / 2 - gap * 0.85;
  ctx.fillText(lines[0], textX, y0);
  ctx.fillText(lines[1], textX, y0 + gap);
  ctx.strokeStyle = '#D5B35C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(textX, y0 + gap * 1.55);
  ctx.lineTo(textX + 240, y0 + gap * 1.55);
  ctx.stroke();
  ctx.font = `400 ${size}px ${FONT}`;
  ctx.fillText('CUHK Business School', textX, y0 + gap * 2.25);
  return c;
}

function drawSlimSign(label, bg, withArrow) {
  const cw = withArrow ? 1280 : 1100;
  const ch = 220;
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  let size = 78;
  const maxW = cw * (withArrow ? 0.62 : 0.78);
  ctx.font = `600 ${size}px ${FONT}`;
  while (ctx.measureText(label).width > maxW && size > 36) {
    size -= 2;
    ctx.font = `600 ${size}px ${FONT}`;
  }
  if (withArrow) {
    ctx.textAlign = 'left';
    const w = ctx.measureText(label).width;
    const x = (cw - w - 90) / 2;
    ctx.fillText(label, x, ch / 2);
    const ax = x + w + 36;
    const ay = ch / 2;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + 46, ay);
    ctx.moveTo(ax + 24, ay - 18);
    ctx.lineTo(ax + 46, ay);
    ctx.lineTo(ax + 24, ay + 18);
    ctx.stroke();
  } else {
    ctx.textAlign = 'center';
    ctx.fillText(label, cw / 2, ch / 2);
  }
  return c;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function extrudeRing(points2d, height, color, scale) {
  const shape = new THREE.Shape();
  const cx = points2d.reduce((s, p) => s + p[0], 0) / points2d.length;
  const cz = points2d.reduce((s, p) => s + p[1], 0) / points2d.length;
  points2d.forEach((p, i) => {
    const x = (p[0] - cx) * scale;
    const y = (p[1] - cz) * scale;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat(color, { roughness: 0.7 }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// The Level 1 plan measures 70 px across the treads. At the estimated
// .10 m/px interior scale the stair takes up most of the atrium width.
const cytStair = { x: -5, z: 48.6, width: 7, wallX: -9, railInset: .06 };

/**
 * The two straight flights between Levels 1 and 2 climb along +Z.
 * Local origin = foot of the first step (front edge centre).
 * Keep on the RIGHT of the lobby (-X when looking +Z).
 */
function tallLobbyStair() {
  const g = new THREE.Group();
  const stone = mat(0xc8cacd, { roughness: 0.55 });
  const treadTop = mat(0xe6e7e9, { roughness: 0.42 });
  const riserMat = mat(0x58267e, { roughness: 0.62 });
  const noseMat = mat(0xd5d7db, { roughness: 0.38, metalness: 0.08 });
  const railGlass = () => glassMat({
    color: 0xa9c9d6,
    opacity: 0.2,
    envMapIntensity: 2.15,
    metalness: 0.42,
    extra: { roughness: 0.04, depthWrite: false },
  });
  const sheen = glassMat({
    color: 0xf4fbff,
    opacity: 0.16,
    envMapIntensity: 1.5,
    extra: { roughness: 0.02, metalness: 0.05, depthWrite: false },
  });
  const metal = mat(0xc5ccd2, { metalness: 0.82, roughness: 0.22 });
  const nosingShadow = new THREE.MeshBasicMaterial({
    color: 0x5c5954, transparent: true, opacity: 0.28, depthWrite: false,
  });
  // Both flights lead from Level 1 to Level 2. The Business School
  // stair photograph and Level 2 plan give 16 and 13 risers. Fit them
  // to the existing stairwell, with the top tread at the gallery sill.
  const rise = .18, run = .305;
  const W1 = cytStair.width;
  const N1 = 16, N2 = 13;
  const LAND = 2.1;
  const fl1 = N1 * run;
  const fl2 = N2 * run;
  const fh1 = N1 * rise;
  const fh2 = N2 * rise;

  function addFlight(x0, z0, base, n, dir) {
    const f = new THREE.Group();
    const fl = n * run;
    const fh = n * rise;
    for (let i = 0; i < n; i++) {
      const h = rise * (i + 1);
      const z = dir * (i * run + run / 2);
      const front = dir * i * run;
      f.add(box(W1, 0.07, run, stone, 0, base + h - 0.035, z));
      f.add(box(W1, rise, 0.05, riserMat, 0, base + h - rise / 2 - 0.02, dir * (i * run) + dir * 0.02));
      f.add(box(W1 + 0.02, 0.04, run - 0.04, treadTop, 0, base + h + 0.018, z));
      const lip = box(W1 * 0.98, 0.032, 0.05, noseMat, 0, base + h + 0.02, front - dir * 0.008);
      f.add(lip);
      const shade = box(W1 * 0.94, 0.012, 0.07, nosingShadow, 0, base + h - 0.012, front - dir * 0.03);
      shade.userData.noCast = true;
      f.add(shade);
    }
    const ang = Math.atan2(rise, run);
    const slopeLen = Math.hypot(fl, fh) + 0.1;
    const soffit = box(W1, 0.24, slopeLen, stone, 0, base + fh / 2 - 0.12, dir * fl / 2);
    soffit.rotation.x = -dir * ang;
    f.add(soffit);
    for (const s of [-1, 1]) {
      const gx = s * (W1 / 2 + cytStair.railInset);
      const panel = box(0.025, 0.92, slopeLen, railGlass(), gx, base + fh / 2 + 0.52, dir * fl / 2);
      panel.rotation.x = -dir * ang;
      panel.userData.noCast = true;
      f.add(panel);
      const gleam = box(0.012, 0.16, slopeLen * 0.96, sheen, gx + s * 0.02, base + fh / 2 + 0.82, dir * fl / 2);
      gleam.rotation.x = -dir * ang;
      gleam.userData.noCast = true;
      f.add(gleam);
      const channel = box(0.045, 0.04, slopeLen, metal, gx, base + fh / 2 + 0.08, dir * fl / 2);
      channel.rotation.x = -dir * ang;
      f.add(channel);
      const hr = box(0.07, 0.055, slopeLen, metal, gx, base + fh / 2 + 1.05, dir * fl / 2);
      hr.rotation.x = -dir * ang;
      f.add(hr);
      for (let i = 0; i <= n; i += 2) {
        const hh = base + rise * i;
        f.add(box(0.05, 1.02, 0.045, metal, gx, hh + 0.5, dir * i * run));
      }
    }
    // The Level 2 plan and Business School atrium photo show two
    // slim inner rails dividing the public stair into three lanes.
    for (const x of [-W1 / 4, W1 / 4]) {
      const tube = box(.046, .044, slopeLen, metal, x, base + fh / 2 + .92, dir * fl / 2);
      tube.rotation.x = -dir * ang;
      f.add(tube);
      for (let j = 0; j <= 4; j++) {
        const i = Math.round((n - 1) * j / 4) + .5;
        f.add(box(.038, .84, .038, metal, x, base + rise * i + .5, dir * run * i));
      }
    }
    f.position.set(x0, 0, z0);
    return f;
  }
  function landing(x0, z0, top, depth, width, terminal = false) {
    const l = new THREE.Group();
    l.add(box(width, 0.28, depth, stone, 0, top - 0.14, 0));
    l.add(box(width + 0.02, 0.04, depth, treadTop, 0, top + 0.02, 0));
    l.add(box(width, 0.035, 0.05, noseMat, 0, top + 0.03, depth / 2 - 0.02));
    // The middle landing connects directly to flight two. Its glass
    // guards belong on the sides, with an end guard only at the top.
    if (terminal) {
      const pane = box(width, 0.92, 0.025, railGlass(), 0, top + 0.52, depth / 2 - 0.02);
      pane.userData.noCast = true;
      l.add(pane);
      l.add(box(width, 0.05, 0.05, metal, 0, top + 1.02, depth / 2 - 0.02));
    }
    for (const sign of [-1, 1]) {
      const x = sign * (width / 2 - 0.02);
      const side = box(0.025, 0.92, depth, railGlass(), x, top + 0.52, 0);
      side.userData.noCast = true;
      l.add(side);
      l.add(box(0.05, 0.05, depth, metal, x, top + 1.02, 0));
    }
    l.position.set(x0, 0, z0);
    return l;
  }

  // Lower flight and intermediate landing.
  g.add(addFlight(0, 0, 0, N1, +1));
  const midZ = fl1 + LAND / 2;
  g.add(landing(0, midZ, fh1, LAND, W1 + 0.4));
  // Upper flight and Level 2 landing.
  g.add(addFlight(0, fl1 + LAND, fh1, N2, +1));
  const topDepth = 1.6;
  const topZ = fl1 + LAND + fl2 + topDepth / 2;
  g.add(landing(0, topZ, fh1 + fh2, topDepth, W1 + 0.4, true));
  // Support the landing at the stairwell wall, clear of the approach to the lifts.
  g.add(box(W1, fh1, LAND, stone, 0, fh1 / 2, midZ));
  g.userData.top = fh1 + fh2;
  g.userData.fh1 = fh1;
  return g;
}

// ---- v16 outdoor massing -------------------------------------------------
// LAE campuses.js CUHKEast survey coordinates are east/south metres.
// Common anchor: CYT [636, 2529]. Scene: +X = east = screen LEFT when the
// camera walks toward the entrance (+Z); +Z = south = into/behind CYT.
// (Approach from University Station is from the north, looking south, so
// east is on the viewer's left.) Scale 0.55 as in earlier revisions.
const SURVEY_SCALE = 0.55;
const CYT_ANCHOR = [636, 2529];
const CYT_SCENE = [0, 50];
function surveyToScene(e, sth) {
  return [CYT_SCENE[0] + (e - CYT_ANCHOR[0]) * SURVEY_SCALE, CYT_SCENE[1] + (sth - CYT_ANCHOR[1]) * SURVEY_SCALE];
}
function shapeFromSurvey(pts) {
  const shape = new THREE.Shape();
  pts.forEach((p, i) => {
    const [x, z] = surveyToScene(p[0], p[1]);
    // shape XY -> after rotateX(-90deg): world (x, ., -y). Use y = -z so world z = z.
    if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}
function extrudeSurvey(pts, y0, y1, color, opts = {}) {
  const geo = new THREE.ExtrudeGeometry(shapeFromSurvey(pts), { depth: y1 - y0, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat(color, { roughness: 0.7, ...opts }));
  m.position.y = y0;
  return m;
}
function extrudeFootprint(pts, y0, y1, color, opts = {}) {
  const shape = new THREE.Shape();
  pts.forEach((p, i) => {
    if (i === 0) shape.moveTo(p[0], -p[1]);
    else shape.lineTo(p[0], -p[1]);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.05, y1 - y0), bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat(color, {
    roughness: opts.roughness ?? 0.62,
    metalness: opts.metalness ?? 0.05,
    side: THREE.DoubleSide,
  }));
  mesh.position.y = y0;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Hyatt tower, OSM way 185253514, in LAE survey metres. Placed with the same
// 0.55 anchor as CYT. No eastward nudge.
const HYATT_TOWER = [[690.55, 2650.55], [722.99, 2643.42], [722.47, 2632.00], [720.10, 2623.42], [717.35, 2613.83], [713.18, 2604.72], [716.91, 2602.52], [708.85, 2587.90], [700.68, 2576.81], [695.51, 2569.17], [688.61, 2562.99], [681.10, 2557.34], [679.47, 2556.05], [667.24, 2574.31], [670.31, 2576.37], [663.57, 2583.15], [667.51, 2586.24], [660.80, 2594.22], [666.91, 2599.43], [673.92, 2607.81], [670.09, 2610.80], [681.54, 2640.83], [687.60, 2640.16]];

function hyattWindowMat() {
  const map = makeNoiseCanvas(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d7ebe4';
    ctx.fillRect(0, 0, w, h);
    const floors = 8;
    const cols = 2;
    const fh = h / floors;
    const cw = w / cols;
    for (let j = 0; j < floors; j++) {
      ctx.fillStyle = '#c5ddd4';
      ctx.fillRect(0, j * fh, w, fh * 0.2);
      for (let i = 0; i < cols; i++) {
        ctx.fillStyle = (i + j) % 2 === 0 ? '#1f5966' : '#2d7484';
        ctx.fillRect(i * cw + 5, j * fh + fh * 0.26, cw - 10, fh * 0.66);
      }
    }
    ctx.fillStyle = '#e7f4ee';
    for (let i = 0; i <= cols; i++) ctx.fillRect(i * cw - 1.5, 0, 3, h);
  });
  map.repeat.set(1, 2);
  return new THREE.MeshStandardMaterial({
    map, color: 0xffffff, roughness: 0.16, metalness: 0.28, envMapIntensity: 1.05,
  });
}

function addHyatt(g) {
  // One curved seafoam slab, turned toward the opening camera, beside Cheng Yu Tung.
  // The shaft is the full tower, about 58 m, taller than Cheng Yu Tung.
  // Keyframe 01 looks up enough to keep the crown and HYATT REGENCY in frame.
  const h = new THREE.Group();
  h.name = 'Hyatt Regency Hong Kong Sha Tin';
  const glass = hyattWindowMat();
  glass.map.repeat.set(1, 3.15);
  const band = mat(0xd7ebe4, { roughness: 0.34, metalness: 0.06 });
  const mullion = mat(0xe7f4ee, { roughness: 0.4, metalness: 0.08 });
  const crownMat = mat(0x9ed9cc, { roughness: 0.4 });
  const podiumGlass = mat(0x143f3c, { roughness: 0.14, metalness: 0.4, envMapIntensity: 1.05 });
  const stone = mat(0xc4b5a4, { roughness: 0.88 });
  const canopyMat = mat(0xd9e4df, { roughness: 0.4, metalness: 0.08 });
  const cx = 34.2;
  const cz = 47.2;
  const nx = -0.561;
  const nz = -0.827;
  const tx = -0.827;
  const tz = 0.561;
  const half = 11;
  const bow = 2.5;
  const bays = 11;
  const depth = 6.2;
  const podiumTop = 6.4;
  const glassTop = 52.4;
  const towerTop = 58;
  const facePoint = (u, out) => {
    const s = Math.sin(u * Math.PI);
    return [
      cx + (u - 0.5) * 2 * half * tx + nx * (bow * s + out),
      cz + (u - 0.5) * 2 * half * tz + nz * (bow * s + out),
    ];
  };
  const outward = (u) => {
    const c = Math.cos(u * Math.PI);
    const dx = 2 * half * tx + nx * bow * Math.PI * c;
    const dz = 2 * half * tz + nz * bow * Math.PI * c;
    let ox = -dz;
    let oz = dx;
    if (ox * nx + oz * nz < 0) { ox = -ox; oz = -oz; }
    const len = Math.hypot(ox, oz) || 1;
    return [ox / len, oz / len];
  };
  for (let i = 0; i < bays; i++) {
    const u = (i + 0.5) / bays;
    const [nxx, nzz] = outward(u);
    const [x, z] = facePoint(u, 0);
    const bay = new THREE.Group();
    bay.position.set(x, 0, z);
    bay.rotation.y = Math.atan2(-nxx, -nzz);
    const bayW = (2 * half / bays) * 1.08;
    bay.add(box(bayW * 1.12, 2.2, depth + 1.4, stone, 0, 1.1, depth * 0.42));
    const pGlass = box(bayW * 1.04, podiumTop - 2.2, depth + 0.5, podiumGlass, 0, 2.2 + (podiumTop - 2.2) / 2, depth * 0.32);
    pGlass.userData.noCast = true;
    bay.add(pGlass);
    const canopy = box(bayW * 1.08, 0.16, 1.8, canopyMat, 0, podiumTop - 0.15, -0.7);
    canopy.userData.noCast = true;
    bay.add(canopy);
    const shaft = box(bayW, glassTop - podiumTop, depth, glass, 0, (glassTop + podiumTop) / 2, depth / 2);
    shaft.userData.noCast = true;
    bay.add(shaft);
    for (let y = podiumTop + 0.95; y < glassTop - 0.4; y += 1.84) {
      const lip = box(bayW * 1.02, 0.16, 0.18, band, 0, y, -0.06);
      lip.userData.noCast = true;
      bay.add(lip);
    }
    const bar = box(0.1, glassTop - podiumTop - 0.3, 0.16, mullion, 0, (glassTop + podiumTop) / 2, -0.08);
    bar.userData.noCast = true;
    bay.add(bar);
    const crown = box(bayW * 1.04, towerTop - glassTop, 0.42, crownMat, 0, (towerTop + glassTop) / 2, -0.08);
    crown.userData.noCast = true;
    bay.add(crown);
    h.add(bay);
  }
  const [sx, sz] = facePoint(0.5, 0.72);
  const name = signPlane('HYATT REGENCY', 14.4, {
    bg: '#9ed9cc', color: '#14302c', border: '#9ed9cc', borderWidth: 2,
    canvasWidth: 1800, canvasHeight: 520,
  });
  name.position.set(sx, (towerTop + glassTop) / 2, sz);
  name.rotation.y = Math.atan2(nx, nz);
  h.add(name);
  // Undrawn volume of the revision 63 tower, so the lobby keeps that shade.
  const shadeMat = new THREE.MeshStandardMaterial({ colorWrite: false, depthWrite: false });
  const oldBody = box(14, 58, 14, shadeMat, 32, 29, 56);
  oldBody.userData.noReceive = true;
  h.add(oldBody);
  const oldDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11, 58, 20, 1, false, Math.PI, Math.PI / 2),
    shadeMat
  );
  oldDrum.position.set(25, 29, 49);
  oldDrum.userData.noReceive = true;
  h.add(oldDrum);
  g.add(h);
}

function cytWordSign(text, widthM, heightM) {
  const c = document.createElement('canvas');
  c.width = 1600;
  c.height = Math.max(160, Math.round(1600 * heightM / widthM));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1a1a1a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = Math.floor(c.height * 0.62);
  ctx.font = 'bold ' + size + 'px ' + FONT;
  while (ctx.measureText(text).width > c.width - 80 && size > 28) {
    size -= 2;
    ctx.font = 'bold ' + size + 'px ' + FONT;
  }
  ctx.fillText(text, c.width / 2, c.height / 2);
  const mesh = artMesh(c, widthM);
  mesh.material.alphaTest = .4;
  mesh.userData.noCast = true;
  return mesh;
}

function cytVerticalSign(text, widthM, heightM) {
  const chars = [...text];
  const c = document.createElement('canvas');
  c.width = 280;
  c.height = 900;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1a1a1a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 150px ' + FONT;
  chars.forEach((ch, i) => ctx.fillText(ch, c.width / 2, (i + 0.5) * (c.height / chars.length)));
  const mesh = artMesh(c, widthM);
  mesh.material.alphaTest = .4;
  mesh.userData.noCast = true;
  mesh.scale.y = heightM / mesh.userData.height;
  return mesh;
}

// LandsD 3D-BIT, Ma Liu Shui. The crescent, L-shaped rear wing, west
// return and courtyard are four distinct volumes. All rise from 6.6 mPD.
// Their footprints are already in the LAE plan loaded by the explorer.
const cytHeight = mPD => (mPD - 6.6) * SURVEY_SCALE;
const portalAngle = Math.atan(2/4.2); // Pedestrian Network 150008690
function portalPoint(along) {
  const offset = along - 1.85;
  return [DOOR_FACE[0]+offset*Math.cos(portalAngle), DOOR_FACE[2]+offset*Math.sin(portalAngle)];
}

function addCytShell(g, foot) {
  const outline = id => foot.rings[id].map(([e,s]) => surveyToScene(e,s));
  const ring = outline('275653');
  const rear = outline('274917'), west = outline('104442');
  const white = mat(0xf8f7f2, {roughness: .45});
  const reveal = mat(0xb6bfc2, {metalness: .23});
  const dark = mat(0x53636d, {metalness: .31});
  const glass = mat(0x55707f, {roughness: .14, metalness: .25});
  const atrium = mat(0x849fa9, {roughness: .18, metalness: .19});
  const window = glassMat({color: 0x87aebf, opacity: .38});
  const stone = mat(0xe8e6df);
  const top = cytHeight(77.1), wing = cytHeight(57.6), terrace = cytHeight(34.5);
  const fascia = terrace-1.62, arcade = cytHeight(11.9);
  const roof = (plan, y, color) => {
    const mesh = extrudeFootprint(plan, y-.28, y, color);
    mesh.userData.roof = true;
    g.add(mesh);
  };

  // Local x follows the edge and local +z faces out on a clockwise plan.
  function face([x,z], [u,v]) {
    const width = Math.hypot(u - x, v - z);
    const nx = (z - v) / width, nz = (u - x) / width;
    const yaw = Math.atan2(nx, nz);
    function mount(mesh, along, y, out) {
      mesh.position.set(x + along*nz + out*nx, y, z - along*nx + out*nz);
      mesh.rotation.y = yaw;
      mesh.userData.noCast = true;
      g.add(mesh);
    }
    function panel(finish, bottom, high, out=0, depth=.08, from=0, to=width) {
      mount(box(to-from, high-bottom, depth, finish, 0, 0, 0),
        (from+to)/2, (bottom+high)/2, out);
    }
    return {width, mount, panel};
  }
  // The twin white ribs flank each two-level bay. There are eight office
  // floors above the continuous fascia and a recessed core at the west end.
  const edges = ring.map((p,i) => face(p, ring[(i+1)%ring.length]));
  // White partitions and three paired rooftop plant bays visible in the
  // aerial. Recess the equipment below the survey's 77.1 mPD coping.
  const tray = mat(0x90948e), grill = mat(0x44535a);
  roof(ring,top-.48,0x98958c);
  ring.forEach((a,i)=>{
    const b=ring[(i+1)%ring.length];
    const k=.18/edges[i].width;
    const inset=([x,z])=>[x+(b[1]-a[1])*k,z-(b[0]-a[0])*k];
    const edge=extrudeFootprint([a,b,inset(b),inset(a)],top-.50,top,0xf8f7f2);
    edge.userData.roof=true;
    g.add(edge);
  });
  for (const [a,b] of [[0,3],[26,5],[23,8],[21,11],[19,15]]) {
    face(ring[a],ring[b]).panel(white,top-.48,top,0,.22);
  }
  for (const [x,z,angle] of [[-.94,49.49,.39],[3.94,53.2,.81],[7.06,58.54,1.2]]) {
    const unit = new THREE.Group();
    unit.position.set(x,top-.48,z);
    unit.rotation.y=-angle;
    unit.add(box(2.9,.2,1.56,tray,0,.1,0));
    for (const offset of [-.7,.7]) {
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(.54,.54,.09,12),grill);
      fan.position.set(offset,.23,0);
      unit.add(fan);
      for (const dz of [-.28,0,.28]) unit.add(box(.86,.035,.04,reveal,offset,.295,dz));
    }
    g.add(unit);
  }
  for (const [a,b] of [[[-11.1,43.7],[-12.2,50.1]],[[-8.1,44.2],[-9.3,50.69]],
    [[-14.16,47.03],[-6.5,48.23]],[[5.77,63.86],[11.46,61.58]],
    [[6.74,66.4],[12.19,64.36]],[[8.81,68.27],[6.42,61.53]]]) {
    face(a,b).panel(white,top-.48,top,0,.16);
  }
  for (const [i, {width, panel}] of edges.entries()) {
    const end = i===1 || i===16;
    const core = i===15;
    const lobby = i>=8 && i<=14;
    const bottom = i>=17 || i===0 ? terrace-.28 : (lobby || core ? terrace : arcade);
    const bays = Math.max(1,Math.round(width/1.66));
    const bay = width/bays;
    panel(white,bottom,top,-.14,.24,-.04,width+.04);
    panel(white,top-.32,top-.014,-.02,.32,-.035,width+.035);
    if (end) {
      for (let j=0; j<11; j++) {
        const y = top-2.2-j*(top-terrace)/8;
        panel(reveal,y-.28,y,.015,.08,.5,width-.5);
        panel(dark,y-.16,y,.055,.05,.5,width-.5);
      }
      continue;
    }
    const inset = core ? .8 : 0;
    panel(glass,bottom,top-.36-inset,.02,.09,inset,width-inset);
    for (let j=1; j<13; j++) {
      const y = top-j*(top-terrace)/8;
      if (y <= bottom+.02) break;
      panel(dark,y-.32,y+.04,.084,.045,inset,width-inset);
      panel(j%2 ? reveal : white,y-.05,y+.05,.12,.095,inset,width-inset);
    }
    for (let j=0; j<bays; j++) {
      const t = j*bay;
      panel(reveal,bottom,top-.36-inset,.098,.05,t+bay*.49,t+bay*.51);
      if (core) continue;
      panel(white,bottom,top,.17,.34,t-.148,t-.016);
      panel(white,bottom,top,.17,.34,t+.016,t+.148);
      panel(dark,bottom,top-.06,.17,.035,t-.016,t+.016);
    }
    if (core) {
      panel(white,bottom,top,.18,.42,-.02,inset);
      panel(white,bottom,top,.18,.42,width-inset,width+.02);
      panel(white,top-inset-.36,top,.18,.42);
    }
    if (lobby || core) {
      panel(white,fascia,terrace,.12,.48,-.075,width+.075);
      panel(reveal,fascia-.1,fascia,0,.27);
      panel(core ? white : atrium,arcade,fascia,0,.16,-.025,width+.025);
      if (lobby) {
        for (let j=0; j<bays*2; j++) {
          const t = j*bay/2;
          panel(reveal,arcade,fascia,.125,.105,t-.028,t+.028);
        }
        for (let j=1; j<=3; j++) {
          const y = arcade + (fascia-arcade)*j/4;
          panel(dark,y-.07,y+.045,.09,.05);
          panel(reveal,y-.023,y+.045,.16,.10);
        }
      }
    }
  }

  // Bend the existing lettering around the fascia. Keep one continuous
  // texture, with its horizontal coordinate proportional to arc length.
  const name = cytWordSign('CHENG YU TUNG BUILDING', 14, 1.26);
  const course = ring.slice(9,16);
  const [x,z] = course.at(-1);
  course.push([x+(ring[16][0]-x)*.42, z+(ring[16][1]-z)*.42]);
  const lengths = [0];
  for (let i=1; i<course.length; i++) {
    lengths.push(lengths[i-1]+Math.hypot(course[i][0]-course[i-1][0],course[i][1]-course[i-1][1]));
  }
  const label = new THREE.PlaneGeometry(1,1,course.length-1);
  const {position,uv} = label.attributes;
  course.forEach(([x,z],j) => {
    const a=course[Math.max(0,j-1)], b=course[Math.min(course.length-1,j+1)];
    const scale=.42/Math.hypot(b[0]-a[0],b[1]-a[1]);
    for (let row=0; row<2; row++) {
      const k=j+row*course.length;
      position.setXYZ(k,x-(b[1]-a[1])*scale,terrace-.18-row*1.26,z+(b[0]-a[0])*scale);
      uv.setX(k,lengths[j]/lengths.at(-1));
    }
  });
  label.computeVertexNormals();
  name.geometry = label;
  g.add(name);
  edges[15].mount(cytVerticalSign('鄭裕彤樓',1.2,4.7),3.86,10.6,.14);

  // Ground-floor circulation and the two stair flights are inside these
  // volumes. Keep the walls hollow up to the top landing and terrace.
  roof(outline('131747'),terrace,0x51784b);
  roof(west,terrace,0xd0d3d3);
  roof(rear,wing,0xc8cfd4);
  for (const [plan, high] of [[west,terrace],[rear,wing]]) {
    for (let i=0; i<plan.length; i++) {
      const {width,panel}=face(plan[i],plan[(i+1)%plan.length]);
      panel(stone,terrace-.32,high,-.1,.18,-.03,width+.03);
      panel(white,high-.46,high,-.05,.23,-.055,width+.055);
      if (width<1.3) continue;
      for (let j=1; j<=4; j++) {
        const y=high-2.9*j;
        if (y<terrace) break;
        panel(glass,y-.8,y+.65,.01,.08,.16,width-.16);
        panel(white,y-.94,y-.82,.11,.24,.12,width-.12);
        for (let t=1.42;t<width-.18;t+=1.42) panel(reveal,y-.82,y+.65,.07,.06,t-.025,t+.025);
      }
    }
  }
  const back = [ring[17],west[6],west[7],rear[8],rear[11],ring[1]];
  for (let i=1; i<back.length; i++) {
    const {width,panel} = face(back[i-1],back[i]);
    panel(stone,.02,terrace,0,.18,-.04,width+.04);
    for (let j=0; j<4; j++) {
      const y=2.3+j*3.4;
      panel(glass,y-1,y+.56,.094,.07,.21,width-.21);
      panel(white,y-1.12,y-1,.14,.22,.16,width-.16);
      for (let t=1.4;t<width-.25;t+=1.4) panel(reveal,y-1,y+.56,.15,.06,t-.025,t+.025);
    }
  }

  // The doors face the curve of the public footway. Cut the two door
  // openings out of the fixed panes rather than drawing glass across them.
  const doors = [portalPoint(3.58),portalPoint(-3.58)];
  // Return around the G/F lift box. A single diagonal here crossed the
  // cabin's rear corner (11.21,59.9), concealing the handrail on entry.
  const vestibule = [ring[1],[11.65,62.6],[11.43,59.75],[9.15,56.7],[7.38,52.55],
    ...doors,[-7.5,44.98],[-12.95,44.42],ring[17]];
  const opening = vestibule.indexOf(doors[1]);
  for (let i=1; i<vestibule.length; i++) {
    if (i===opening) continue;
    const {width,panel} = face(vestibule[i-1],vestibule[i]);
    if (Math.abs(i-opening)>1) {
      panel(white,.02,arcade,0,.18,-.04,width+.04);
      for (let j=1; j<width/1.5; j++) panel(reveal,.24,arcade-.15,.093,.03,j*1.5-.014,j*1.5+.014);
      panel(reveal,.02,.22,.075,.12);
    } else {
      panel(window,.15,arcade-.12,0,.06);
      panel(dark,.12,.21,0,.12);
      panel(dark,2.32,2.40,0,.12);
      const bays = Math.round(width/1.15);
      for (let j=0; j<=bays; j++) {
        const x = j*width/bays;
        panel(reveal,.16,arcade-.1,0,.14,x-.047,x+.047);
      }
    }
  }

  // The front lip of the concrete awning follows the LandsD 3D model
  // (7-NE-22C-10 and 7-NE-22D-6). It meets the covered station walkway
  // at the west end and tapers around the eastern glazed corner.
  const canopy = [[-15.7,39.8],[-14,40.1],[-10,41.4],[-7,42],[-4,43.3],
    [-1,44.1],[0,44.7],[2,45.6],[4,46.8],[5,47.5],[8.35,50.46],[9.11,55.96],
    [7.05,54.1],[2.3,49.6],[-4.52,46.15],[-13.23,45.17],ring[16]];
  g.add(extrudeFootprint(canopy,arcade-.165,arcade,0xf8f8f4));
  const liner = mat(0xf5f3ed);
  const lamp = mat(0xfff8e3,{emissive:0xffe6b5,emissiveIntensity:.36});
  for (const [x,z] of [[-12.94,41.87],[-9.9,42.43],[-6.79,43.52],[-3.85,44.16],
    [-.91,45.45],[2.03,46.56],[5.18,49.1]]) {
    const bulb=new THREE.Mesh(new THREE.CylinderGeometry(.115,.115,.036,12),lamp);
    bulb.position.set(x,arcade-.18,z);
    g.add(bulb);
  }
  for (const [x,z] of [[-12.76,43.64],[-8.14,44.55],[-3.32,44.77],[3.96,48.16],[7.63,51.97]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.138,.15,arcade-.31,12),liner);
    post.position.set(x,arcade/2,z);
    g.add(post,box(.34,.14,.34,reveal,x,.215,z));
  }
}

function buildRoute(foot, interactive) {
  return buildRouteContents(new THREE.Group(), foot, interactive);
}

function buildRouteContents(g, foot, interactive) {
  const conc = concreteTex();
  conc.repeat.set(18, 22);
  const groundMat = new THREE.MeshStandardMaterial({ map: conc, roughness: 0.92 });
  g.add(box(320, 0.04, 360, groundMat, 0, -0.03, 30)); // v16: larger ground for the establishing view
  const lawn = grassMat(0xd5e2c4);
  const farWall = facadeMat({
    wall: '#e7e2d6', glass: '#7d92a2', band: '#f4f0e8', mullion: '#efeae2',
    floors: 5, cols: 4, roughness: 0.62, metalness: 0.04,
  });
  for (const [w, d, x, z] of [[300, 58, 0, -112], [280, 64, 10, 158], [64, 160, -132, 16], [58, 150, 124, 20]]) {
    const pad = box(w, 0.05, d, lawn, x, 0.02, z);
    pad.userData.noCast = true;
    g.add(pad);
  }
  for (const [tx, tz, sc] of [[98, 36, 2.1], [108, 14, 1.7], [86, 6, 2.3], [-104, -16, 2.5], [18, 112, 1.9], [-16, -82, 2.1], [52, -72, 1.8], [112, 48, 2.0]]) {
    g.add(cartoonTree(tx, 0, tz, sc));
  }
  for (const [w, hgt, d, x, z] of [[16, 6.5, 11, 100, 58], [12, 4.5, 9, -6, 108], [14, 5, 10, 46, -74]]) {
    const block = box(w, hgt, d, farWall, x, hgt / 2, z);
    block.userData.noCast = true;
    g.add(block);
  }
  // Low campus slope well west of the railway. Not a named building, and not
  // a slab pressed against the tracks.
  g.add(box(60, 0.35, 160, grassMat(0xc5d4b0), -108, 0.12, 8));
  g.add(box(34, 1.4, 80, grassMat(0xd0e0b8), -122, 0.55, -16));

  // ---- v20 outdoor, anchored on OSM ----
  // +X east = screen left when looking south (+Z) toward CYT.
  // Railway west of the station. Bus interchange east of the tracks.
  // Medical Centre broad and immediately north of the interchange.
  // Bus road bends east (left on screen), not back toward the tracks.

  const MC_RING = [[-3.09,-4.67],[-2.72,-8.06],[-1.83,-11.71],[3.24,-36.16],[5.98,-39.96],[12.14,-43.4],[59.65,-31.94],[64,-27.56],[65.18,-25.1],[65.18,-22.02],[57.48,6.78],[56.48,9.28],[54.37,10.75],[51.26,10.67],[26.48,4.63],[24,4.04],[20.99,3.34],[1.26,-1.18],[-1.5,-2.36],[-2.06,-3.17],[-3.09,-4.67]];
  const RAIL = [[-14.1,-58.2],[-19.2,-46.8],[-24.7,-31],[-27,-21.9],[-28.1,-15.7],[-29,-10.2],[-29.7,-4.1],[-30.1,1.5],[-30.4,9.3],[-29.6,19.1],[-28.5,26.6],[-26.9,35.1],[-25.1,43.4]];
  // Vehicle loop around the bay island (OSM), not the hatched bays themselves.
  // North leg runs east between the hospital and the bays, the east end turns
  // south, the south leg returns west just in front of CYT, and the west end
  // closes toward the station. Travel toward +X is a left curve when looking south.
  const BUS_LOOP = [
    [-13.08, 8.00], [-12.44, 5.91], [-10.44, 4.17], [-7.62, 2.47], [-5.51, 1.62],
    [-2.93, 1.60], [-0.45, 2.41], [1.18, 2.84], [8.0, 4.4], [16.0, 6.4], [22.83, 8.11],
    [27.84, 9.30], [29.66, 10.14], [31.34, 11.91], [32.16, 13.91], [32.26, 17.02],
    [31.44, 19.45], [29.85, 22.08], [31.26, 25.72], [30.84, 27.33],     [28.87, 34.55],
    [26.2, 34.0], [20.5, 32.6], [14.5, 31.4], [8.0, 30.6], [2.0, 30.2], [-4.0, 29.6],
    [-9.0, 28.2], [-13.2, 26.2], [-15.6, 22.0], [-16.4, 17.0], [-15.4, 12.2], [-13.08, 8.00],
  ];
  // Chak Cheung Street meets the bus interchange at (-12.44, 5.91), then
  // bends around the Medical Centre's southwest entrance and its solid
  // northwest corner. The centre line stays at least 4.9 m off both walls.
  const podX = 16;
  const podZ = -32;
  const swX = 10;
  const swZ = -12;
  const chakArc = [
    [-12.44, 5.91],
    [-9.6, 1.4],
    [-6.4, -4.6],
    [-5.15, -12.0],
    [-6.6, -17.4],
    [-9.2, -22.0],
    [-4.6, -26.8],
    [-0.44, -30.56],
    [0.06, -36.27],
    [2.48, -41.46],
    [6.54, -45.52],
    [11.73, -47.94],
    [17.44, -48.44],
    [22.97, -46.95],
    [34, -47.6],
    [45, -48.4],
  ];
  const chakRejoin = [51.03, -51.08];
  const CHAK = [
    ...chakArc,
    chakRejoin,
    [58.24, -51.80],
  ];
  const podiumWalk = [...chakArc, chakRejoin];

  function polyLen(pts) {
    let L = 0;
    for (let i = 0; i < pts.length - 1; i++) L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    return L;
  }
  function samplePoly(pts, s) {
    let remain = Math.max(0, s);
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dz = pts[i + 1][1] - pts[i][1];
      const len = Math.hypot(dx, dz) || 1e-6;
      if (remain <= len || i === pts.length - 2) {
        const u = Math.max(0, Math.min(1, remain / len));
        return { x: pts[i][0] + dx * u, z: pts[i][1] + dz * u, yaw: Math.atan2(dx, dz) };
      }
      remain -= len;
    }
    const n = pts.length - 1;
    return { x: pts[n][0], z: pts[n][1], yaw: 0 };
  }
  function makePathStrip(pts, offsetA, offsetB, y, material) {
    const length = polyLen(pts);
    const segments = 96;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let i = 0; i <= segments; i++) {
      const p = samplePoly(pts, length * (i / segments));
      const nx = Math.cos(p.yaw);
      const nz = -Math.sin(p.yaw);
      positions.push(p.x + nx * offsetA, y, p.z + nz * offsetA, p.x + nx * offsetB, y, p.z + nz * offsetB);
      uvs.push(0, i / segments, 1, i / segments);
      if (i < segments) {
        const j = i * 2;
        indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    return mesh;
  }
  function placeOnPath(obj, pts, s, lateral) {
    const p = samplePoly(pts, s);
    const nx = Math.cos(p.yaw);
    const nz = -Math.sin(p.yaw);
    obj.position.set(p.x + nx * lateral, 0, p.z + nz * lateral);
    obj.rotation.y = p.yaw;
  }

  const geo = new THREE.Group();
  // The interactive map supplies a continuous railway and moving trains.
  if (!interactive) {
    // East Rail, the real curve beside the station (screen right).
    const railGroup = new THREE.Group();
    const ballastMat = mat(0x6a6660, { roughness: 0.95 });
    const railSteel = mat(0xb0b6bc, { metalness: 0.88, roughness: 0.26, envMapIntensity: 1.15 });
    const sleeperMat = mat(0x3a2e24, { roughness: 0.9 });
    for (let i = 0; i < RAIL.length - 1; i++) {
      const ax = RAIL[i][0], az = RAIL[i][1];
      const bx = RAIL[i + 1][0], bz = RAIL[i + 1][1];
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      const seg = new THREE.Group();
      seg.position.set((ax + bx) / 2, 0, (az + bz) / 2);
      seg.rotation.y = yaw;
      const deck = mat(0xd7dce0, { roughness: 0.7 });
      const canopy = mat(0x3aa8ae, { roughness: 0.42, metalness: 0.06 });
      const canopyRidge = mat(0xf3f7f6, { roughness: 0.4 });
      const platMat = mat(0xe6e9ec, { roughness: 0.62 });
      const yellow = mat(0xe6c200, { roughness: 0.45 });
      const post = mat(0xd5dadc, { roughness: 0.45, metalness: 0.2 });
      seg.add(box(12.2, 0.32, len + 0.25, deck, 0, 0.08, 0));
      const depth = 1.5;
      seg.add(box(11.6, depth, len, mat(0xc5ccd2, { roughness: 0.72 }), 0, .03 - depth/2, 0));
      seg.add(box(4.6, 0.1, len + 0.1, ballastMat, 0, 0.28, 0));
      for (const tx of [-1.45, 1.45]) {
        seg.add(box(0.07, 0.06, len + 0.05, railSteel, tx - 0.42, 0.4, 0));
        seg.add(box(0.07, 0.06, len + 0.05, railSteel, tx + 0.42, 0.4, 0));
      }
      for (let s = -len / 2; s < len / 2; s += 1.15) seg.add(box(4.4, 0.05, 0.14, sleeperMat, 0, 0.34, s));
      for (const side of [-1, 1]) {
        const px = side * 4.25;
        seg.add(box(2.8, 0.2, len * 0.98, platMat, px, 0.42, 0));
        seg.add(box(0.16, 0.05, len * 0.98, yellow, px - side * 1.22, 0.55, 0));
        const roof = box(3.2, 0.12, len * 0.98, canopy, px, 0.78, 0);
        roof.userData.noCast = true;
        seg.add(roof);
        for (let k = -2; k <= 2; k++) {
          const ang = k * 0.32;
          const slat = box(2.15, 0.05, len * 0.96, k === 0 ? canopyRidge : canopy, px + Math.sin(ang) * 0.1 * side, 0.92 + Math.cos(ang) * 0.16, 0);
          slat.rotation.z = -ang * 0.45 * side;
          slat.userData.noCast = true;
          seg.add(slat);
        }
        const rib = box(1.9, 0.04, len * 0.96, canopyRidge, px, 1.16, 0);
        rib.userData.noCast = true;
        seg.add(rib);
        seg.add(box(0.1, 0.82, 0.1, post, px, 0.62, -len * 0.28));
        seg.add(box(0.1, 0.82, 0.1, post, px, 0.62, len * 0.28));
      }
      seg.add(box(0.05, 0.05, len, mat(0x2c3238, { metalness: 0.6 }), -1.45, 4.15, 0));
      seg.add(box(0.05, 0.05, len, mat(0x2c3238, { metalness: 0.6 }), 1.45, 4.15, 0));
      seg.add(box(0.08, 3.7, 0.08, mat(0x3e464c, { metalness: 0.45 }), 0, 2.2, 0));
      seg.add(box(3.4, 0.05, 0.05, mat(0x3e464c, { metalness: 0.45 }), 0, 4.05, 0));
      railGroup.add(seg);
    }
    const train = new THREE.Group();
    // Further north along the rail, beside the Medical Centre, not at the bus interchange.
    const trainP = samplePoly(RAIL, polyLen(RAIL) * 0.84);
    const yaw = trainP.yaw;
    train.position.set(trainP.x + Math.cos(yaw) * 1.45, 0.72, trainP.z - Math.sin(yaw) * 1.45);
    train.rotation.y = yaw;
    const trainBlue = mat(0x1a4f86, { roughness: 0.32 });
    train.add(box(2.05, 2.45, 26, mat(0xf7fafc, { roughness: 0.38 }), 0, 1.4, 0));
    train.add(box(2.08, 0.08, 26, mat(0xf7fafc, { roughness: 0.38 }), 0, 2.66, 0));
    train.add(box(0.55, 0.1, 26, trainBlue, 0, 2.72, 0));
    train.add(box(2.12, 0.32, 26, trainBlue, 0, 1.72, 0));
    train.add(box(2.08, 0.2, 26, mat(0x163a66, { roughness: 0.35 }), 0, 2.4, 0));
    train.add(box(1.9, 0.7, 22, glassMat({ color: 0x102433, opacity: 0.62 }), 0, 2.05, 0));
    train.add(box(2.02, 1.5, 0.35, mat(0xe7eef2), 0, 1.15, 12.05));
    train.add(box(2.02, 1.5, 0.35, mat(0xe7eef2), 0, 1.15, -12.05));
    railGroup.add(train);
    railGroup.position.y = 3.2;
    geo.add(railGroup);
  }
  for (let i = 0; i < RAIL.length; i += 2) {
    // Keep the pier under the viaduct, clear of the public concourse below.
    const [x,z] = interactive && i === 2 ? [-23.55,-34.3] : RAIL[i];
    geo.add(box(0.85, 3.2, 0.85, mat(0xd5d8dc, { roughness: 0.7 }), x, 1.6, z));
  }

  // University Station beside the railway, exit facing the interchange (+X).
  // Kept off the walking line to CYT so the sign cannot hide the building.
  const station = new THREE.Group();
  station.name = 'University Station';
  station.position.set(-19.2, 0, -8.2);

  // Crisp flat-edge box helper for architectural panels, fascias, and steelwork.
  function fbox(w, h, d, material, x, y, z, cast = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    if (!cast) m.userData.noCast = true;
    return m;
  }
  function rodBetween(a, b, r, material, cast = false) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) return new THREE.Group();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), material);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = cast;
    m.receiveShadow = true;
    if (!cast) m.userData.noCast = true;
    return m;
  }

  // Cool-tinted daylight concrete materials counteract the warm golden sun while keeping real face shading.
  const panelTex = stationConcretePanelTex();
  const panelTexTall = panelTex.clone();
  panelTexTall.needsUpdate = true;
  panelTexTall.repeat.set(1.4, 2.2);
  const panelTexOval = panelTex.clone();
  panelTexOval.needsUpdate = true;
  panelTexOval.repeat.set(2.2, 0.8);
  const panelTexWing = panelTex.clone();
  panelTexWing.needsUpdate = true;
  panelTexWing.repeat.set(2.8, 0.6);

  const stWhite = mat(0xe4edf6, { roughness: 0.78, metalness: 0.02, emissive: 0xc8d6e4, emissiveIntensity: 0.15 });
  const stWhitePanel = new THREE.MeshStandardMaterial({
    map: panelTex, color: 0xe8f0f7, roughness: 0.76, metalness: 0.02,
    emissive: 0xc8d6e4, emissiveIntensity: 0.15,
  });
  const stTowerPanel = new THREE.MeshStandardMaterial({
    map: panelTexTall, color: 0xe8f0f7, roughness: 0.74, metalness: 0.03,
    emissive: 0xc4d3e2, emissiveIntensity: 0.14,
  });
  const stOvalPanel = new THREE.MeshStandardMaterial({
    map: panelTexOval, color: 0xeaf1f8, roughness: 0.74, metalness: 0.02,
    emissive: 0xc8d6e4, emissiveIntensity: 0.16,
  });
  const stWingPanel = new THREE.MeshStandardMaterial({
    map: panelTexWing, color: 0xe4edf6, roughness: 0.76, metalness: 0.03,
    emissive: 0xc6d4e2, emissiveIntensity: 0.15,
  });
  const stGreyWall = mat(0xaeb8c0, { roughness: 0.82, emissive: 0x6c7680, emissiveIntensity: 0.08 });
  const stDarkConcrete = mat(0x768088, { roughness: 0.90 });
  const stSoffit = mat(0x9ea8b0, { roughness: 0.72, metalness: 0.12, emissive: 0x76828e, emissiveIntensity: 0.14 });
  const stFascia = mat(0xe6eef6, { roughness: 0.56, metalness: 0.06, emissive: 0xcad6e2, emissiveIntensity: 0.18 });
  const stCoping = mat(0xd8e0e8, { roughness: 0.58, metalness: 0.12, emissive: 0x9aa6b2, emissiveIntensity: 0.12 });
  const canopySteel = mat(0xc4ced4, { metalness: 0.52, roughness: 0.34, emissive: 0x727e88, emissiveIntensity: 0.10 });
  const beamSteel = mat(0xc6d0d6, { metalness: 0.44, roughness: 0.38, emissive: 0x86929c, emissiveIntensity: 0.14 });
  const darkSteel = mat(0x363e44, { metalness: 0.55, roughness: 0.44 });
  const railSilver = mat(0xbec8ce, { metalness: 0.62, roughness: 0.34, emissive: 0x7c868e, emissiveIntensity: 0.08 });
  const exitSteel = mat(0xc5ced2, { metalness: 0.48, roughness: 0.34 });
  const doorZ = 4.35;

  // --- 3A. Main station mass split around the deep 6 m entrance recess (lz = -15.0..-7.2) ---
  if (!interactive) {
    // Left/south hall block (lz = -7.2..+8.2), leaving room around doorZ=4.35 for the gate hall.
    station.add(fbox(4.6, 5.2, 15.4, stGreyWall, -3.5, 2.6, 0.5));
    station.add(fbox(4.8, 1.0, 15.6, stDarkConcrete, -3.5, 0.5, 0.5));
    // Lower rear terrace roof behind the left wing (kept low so it stays hidden behind oval wall).
    station.add(fbox(7.4, 0.14, 6.4, stGreyWall, -6.2, 5.15, 0.4));
    // Gate-side upper fill wall behind oval wall and stopping at the stair junction.
    station.add(fbox(0.5, 1.65, 3.5, stWhite, 1.12, 4.35, 5.7));
    station.add(fbox(0.5, 1.05, 2.2, stDarkConcrete, 1.2, 0.52, 10.2));
    // Back concourse block behind the entrance (lx = -9.0..-4.6, lz = -15.2..-7.2).
    // Leaves lx = -4.6..+1.6, lz = -15.0..-7.2 completely hollow for the recessed entrance!
    station.add(fbox(4.4, 4.9, 8.0, stDarkConcrete, -6.8, 2.45, -11.2));
    // Right/north low wing core (lz = -25.0..-15.0, height 3.85).
    station.add(fbox(6.4, 3.85, 10.0, stGreyWall, -1.75, 1.925, -20.0));
  }
  // Keep the service return, parapet, tower and roundel together.
  // buildExitB fits this whole wing to the south end of the shop row.
  const service = interactive ? new THREE.Group() : station;
  const wingStart = interactive ? 4.05 : 8.2, wingEnd = interactive ? 13.6 : 19;
  service.add(fbox(4.6, 4.5, wingEnd-wingStart, stDarkConcrete, -1.1, 2.25, (wingEnd+wingStart)/2));

  // Real sloped white concrete roof gable behind the stair block's right flank.
  if (!interactive) {
    const gableShape = new THREE.Shape();
    // Shape X = local +Z (left edge at stair right flank = -0.35, slopes down to -6.8).
    gableShape.moveTo(-6.8, 4.4);
    gableShape.lineTo(-0.35, 4.4);
    gableShape.lineTo(-0.35, 7.75);
    gableShape.lineTo(-6.8, 5.65);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 4.7, bevelEnabled: false });
    // Map shape X -> +Z, shape Y -> +Y, extrude Z (0..4.7) -> +X (-3.8..+0.9).
    gableGeo.rotateY(-Math.PI / 2);
    gableGeo.translate(0.9, 0, 0);
    gableGeo.computeVertexNormals();
    const gable = new THREE.Mesh(gableGeo, stWhitePanel);
    gable.castShadow = true;
    gable.receiveShadow = true;
    station.add(gable);
    // Crisp parapet trim along the sloped top edge.
    const trim = rodBetween(
      new THREE.Vector3(0.92, 7.77, -0.35),
      new THREE.Vector3(0.92, 5.67, -6.8),
      0.06, stCoping, true
    );
    station.add(trim);
    // Subtle dark architectural window/slot strip on the gable face behind the canopy roof.
    station.add(fbox(0.08, 0.24, 5.6, darkSteel, 0.92, 5.55, -3.55, false));
  }

  if (!interactive) {
    // --- Exit B hall interior (kept behind gateBand so oval & upper arms stay clear) ---
    const hallFloor = mat(0xd8d6d0, { roughness: 0.72 });
    const hallWall = mat(0xe8e6e0, { roughness: 0.62 });
    const hallLight = mat(0xfff4dc, { emissive: 0xffefc4, emissiveIntensity: 0.9, roughness: 0.35 });
    station.add(box(3.4, 0.06, 8.6, hallFloor, -0.15, 0.1, 3.6));
    station.add(box(1.85, 0.05, 7.4, hallLight, -0.62, 3.42, 3.6));
    station.add(box(0.16, 2.9, 8.4, hallWall, -1.55, 1.6, 3.6));
    station.add(box(2.6, 2.4, 0.12, hallWall, -0.4, 1.7, -0.4));
    station.add(box(2.6, 2.4, 0.12, hallWall, -0.4, 1.7, 7.6));
    const gate = mat(0x3c4650, { roughness: 0.5, metalness: 0.25 });
    for (const tz of [2.1, 3.5, 4.9]) {
      station.add(box(0.55, 0.95, 0.07, gate, -0.85, 0.62, tz));
      station.add(box(0.08, 0.7, 0.28, gate, -0.7, 0.5, tz));
    }
    station.add(box(2.2, 0.08, 4.6, hallFloor, 0.2, 0.16, doorZ));
    const doorGlass = glassMat({ color: 0xc5d4dc, opacity: 0.28, extra: { roughness: 0.06 } });
    station.add(box(0.06, 2.20, 1.55, doorGlass, 0.35, 1.28, doorZ - 0.85));
    station.add(box(0.06, 2.20, 1.55, doorGlass, 0.35, 1.28, doorZ + 0.85));
    for (const tz of [doorZ - 1.7, doorZ, doorZ + 1.7]) {
      station.add(box(0.06, 2.30, 0.06, exitSteel, 0.38, 1.25, tz));
    }
  }

  // --- 3B. Far-left frontage (silver-grey metallic cladding + muted powder-blue wall) & white oval wall ---
  const cladTex = stationCladTex();
  cladTex.repeat.set(3.2, 1.0);
  const silverClad = new THREE.MeshStandardMaterial({
    map: cladTex, color: 0xc2ccd2, metalness: 0.34, roughness: 0.46,
    emissive: 0x62707a, emissiveIntensity: 0.08,
  });
  const blueTex = stationBlueWallTex();
  blueTex.repeat.set(2.4, 1.0);
  const paleBlue = new THREE.MeshStandardMaterial({
    map: blueTex, color: 0xaad4e6, roughness: 0.80,
    emissive: 0x5c8fa8, emissiveIntensity: 0.14,
  });
  const plinthMat = mat(0x626b72, { roughness: 0.88 });
  const leftFrontSpan = wingEnd - .05 - 5.35;
  const leftFrontZ = 5.35 + leftFrontSpan/2;
  // Upper silver-grey metallic band (y = 2.68..4.72).
  service.add(fbox(0.44, 2.04, leftFrontSpan, silverClad, 1.48, 3.70, leftFrontZ));
  service.add(fbox(0.50, 0.08, leftFrontSpan + 0.06, stCoping, 1.50, 4.74, leftFrontZ));
  // Tight horizontal metallic rain-drip ledge (lx = 1.65..2.08, clear of exitB & WALK).
  service.add(fbox(0.44, 0.08, leftFrontSpan, canopySteel, 1.86, 2.66, leftFrontZ));
  service.add(fbox(0.05, 0.11, leftFrontSpan + 0.02, stCoping, 2.08, 2.67, leftFrontZ));
  // Lower powder-blue painted concrete wall (y = 0.08..2.65), no loud white stripes.
  service.add(fbox(0.22, 2.57, leftFrontSpan - 0.08, paleBlue, 1.62, 1.365, leftFrontZ));
  service.add(fbox(0.24, 0.20, leftFrontSpan - 0.04, plinthMat, 1.65, 0.18, leftFrontZ));
  // Recessed brushed-stainless service door (lz = 9.2, y = 0.28..2.22, w = 0.92).
  service.add(fbox(0.08, 2.02, 1.06, darkSteel, 1.72, 1.25, 9.2, false));
  service.add(fbox(0.05, 1.92, 0.92, brushedMetalMat(0xbcc6cc, 0.36), 1.735, 1.24, 9.2, false));
  service.add(fbox(0.05, 0.04, 0.14, darkSteel, 1.765, 1.18, 8.9, false));
  service.add(fbox(0.04, 0.28, 0.04, stCoping, 1.76, 1.86, 9.48, false));
  // Small wall conduit pipe & inspection box detail near lz = 13.0.
  service.add(rodBetween(new THREE.Vector3(1.76, 0.28, 13.05), new THREE.Vector3(1.76, 2.62, 13.05), 0.028, canopySteel, false));
  service.add(fbox(0.09, 0.34, 0.24, stGreyWall, 1.76, 1.56, 13.28, false));
  // Subtle lower wall behind oval beside left frontage, kept behind gateBand (lx = 0.48) so oval stays unclipped.
  service.add(fbox(0.24, 3.15, 3.2, stGreyWall, 0.20, 1.62, 5.2));
  // Recessed dark horizontal gallery slot directly under the white oval wall.
  service.add(fbox(0.45, 0.50, 7.85, mat(0x232a30, { roughness: 0.92 }), 1.02, 4.91, 7.825, false));
  service.add(fbox(0.56, 0.07, 7.85, stSoffit, 1.24, 4.92, 7.825, false));
  service.add(fbox(0.60, 0.09, 7.88, stCoping, 1.32, 4.71, 7.825, false));
  // White oval parapet wall (lz = 3.90..11.75, y = 5.14..7.38).
  service.add(fbox(0.24, 2.24, 7.85, stOvalPanel, 1.36, 6.26, 7.825));
  service.add(fbox(0.32, 0.10, 7.92, stCoping, 1.38, 7.40, 7.825));
  // White return closing oval wall onto stair shoulder.
  service.add(fbox(0.36, 2.26, 0.32, stWhite, 1.22, 6.26, 3.92));

  // --- 3C. Substantial rectangular white stair/lift block ---
  // Widened to stairW = 4.40 (lz = -0.35..+4.05), center stairZ = 1.85.
  // Lower front face (y = 0..4.00) stays at lx <= 0.34 so gateBand at lx = 0.48 stays unclipped.
  const stairZ = 1.85;
  const stairW = 4.40;
  service.add(fbox(3.36, 4.00, stairW, stWhite, -1.34, 2.00, stairZ));
  // Back tower core (lx = -3.02..+0.34, full height 9.75).
  service.add(fbox(3.36, 5.75, 3.45, stTowerPanel, -1.34, 6.875, 1.375));
  // Upper forward-projecting concrete tower (y = 4.00..9.75, lx = -0.30..+1.38, lz = -0.35..+3.10).
  service.add(fbox(1.68, 5.75, 3.45, stTowerPanel, 0.54, 6.875, 1.375));
  // Stepped left shoulder (lz = +3.10..+4.05, y = 4.00..8.85, lx = -3.02..+1.38).
  service.add(fbox(4.40, 4.85, 0.95, stWhitePanel, -0.82, 6.425, 3.575));
  service.add(fbox(4.52, 0.14, 1.05, stCoping, -0.82, 8.86, 3.575));
  // Projecting horizontal concrete stringcourse ledge at y = 7.35 across front and right side.
  service.add(fbox(1.82, 0.14, 4.54, stCoping, 0.54, 7.35, 1.85));
  // Crisp top parapet coping on main tower mass.
  service.add(fbox(4.52, 0.16, 3.60, stCoping, -0.82, 9.76, 1.375));
  // Subtle recessed architectural panel reveals on the upper front tower face.
  const stReveal = mat(0xc6cfd6, { roughness: 0.80, emissive: 0x9aa4ae, emissiveIntensity: 0.12 });
  service.add(fbox(0.02, 0.03, 3.25, stReveal, 1.385, 8.55, 1.375, false));
  service.add(fbox(0.02, 0.03, 3.25, stReveal, 1.385, 5.75, 1.375, false));
  service.add(fbox(0.02, 5.45, 0.03, stReveal, 1.385, 6.88, 1.38, false));
  // Vertical metallic louver vent column along the right edge (lz = -0.45, lx = 1.25, y = 0.2..5.9).
  service.add(fbox(0.32, 5.70, 0.26, darkSteel, 1.25, 3.05, -0.45));
  for (let ly = 0.34; ly <= 5.78; ly += 0.18) {
    service.add(fbox(0.36, 0.05, 0.29, canopySteel, 1.27, ly, -0.45, false));
  }
  // Subtle rooftop conduit/access ladder stub on left upper corner.
  service.add(rodBetween(new THREE.Vector3(1.12, 8.86, 3.72), new THREE.Vector3(1.12, 10.35, 3.72), 0.025, railSilver, false));
  service.add(rodBetween(new THREE.Vector3(1.12, 8.86, 3.38), new THREE.Vector3(1.12, 10.35, 3.38), 0.025, railSilver, false));
  for (let ry = 9.05; ry <= 10.15; ry += 0.28) {
    service.add(rodBetween(new THREE.Vector3(1.12, ry, 3.38), new THREE.Vector3(1.12, ry, 3.72), 0.016, railSilver, false));
  }
  // Fine multi-picket galvanized steel rooftop guardrail (y = 9.76..10.72).
  {
    const ry0 = 9.76, ry1 = 10.72, rym = 10.24;
    const rxFront = 1.36, rxBack = -2.85;
    const rzR = -0.35, rzL = 3.08;
    // Front (+X) rails + 16 slim balusters.
    service.add(rodBetween(new THREE.Vector3(rxFront, ry1, rzR), new THREE.Vector3(rxFront, ry1, rzL), 0.028, railSilver, false));
    service.add(rodBetween(new THREE.Vector3(rxFront, rym, rzR), new THREE.Vector3(rxFront, rym, rzL), 0.022, railSilver, false));
    for (let i = 0; i <= 15; i++) {
      const bz = rzR + (rzL - rzR) * (i / 15);
      service.add(rodBetween(new THREE.Vector3(rxFront, ry0, bz), new THREE.Vector3(rxFront, ry1, bz), 0.020, railSilver, false));
    }
    // Right (-Z) and left (+Z) side rails + 10 balusters each.
    for (const sz of [rzR, rzL]) {
      service.add(rodBetween(new THREE.Vector3(rxFront, ry1, sz), new THREE.Vector3(rxBack, ry1, sz), 0.028, railSilver, false));
      service.add(rodBetween(new THREE.Vector3(rxFront, rym, sz), new THREE.Vector3(rxBack, rym, sz), 0.022, railSilver, false));
      for (let i = 1; i <= 10; i++) {
        const bx = rxFront + (rxBack - rxFront) * (i / 10);
        service.add(rodBetween(new THREE.Vector3(bx, ry0, sz), new THREE.Vector3(bx, ry1, sz), 0.020, railSilver, false));
      }
    }
  }

  // Only the film set uses these enlarged roofs, supports and shops.
  // The map builds them in the surveyed Exit B frame instead.
  if (!interactive) {
    // --- 3D. Two-layer metal-and-glass canopy + grounded columns + low right wing ---
    const canopyLen = 15.75; // lz = +0.55..-15.20
    const canopyZ = -7.325;
    const canopyY = 5.56;
    const canopySlope = -0.072; // Higher on screen left (+Z), slopes cleanly down toward screen right (-Z).
    function canopyRoofY(z) {
      return canopyY - (z - canopyZ) * canopySlope;
    }
    // Upper structural roof deck: cool-white top + medium-grey soffit underside.
    const upperDeck = fbox(5.25, 0.07, canopyLen, stFascia, 3.025, canopyY + 0.035, canopyZ, true);
    upperDeck.rotation.x = canopySlope;
    station.add(upperDeck);
    const upperSoffit = fbox(5.20, 0.07, canopyLen, stSoffit, 3.00, canopyY - 0.035, canopyZ, false);
    upperSoffit.rotation.x = canopySlope;
    station.add(upperSoffit);
    // Crisp overhanging front fascia + right end cap fascia.
    const upperFascia = fbox(0.09, 0.24, canopyLen + 0.12, stFascia, 5.68, canopyY - 0.04, canopyZ, true);
    upperFascia.rotation.x = canopySlope;
    station.add(upperFascia);
    station.add(fbox(5.32, 0.24, 0.10, stFascia, 3.04, canopyRoofY(-15.20) - 0.04, -15.22, true));
    // Slim light-steel longitudinal purlins beneath upper roof deck.
    for (const px of [2.1, 3.3, 4.5, 5.42]) {
      const purlin = fbox(0.05, 0.06, canopyLen - 0.2, canopySteel, px, canopyY - 0.10, canopyZ, false);
      purlin.rotation.x = canopySlope;
      station.add(purlin);
    }
    // 6 bold tapered structural steel cantilever beams with recessed circular lightening-hole discs.
    const beamHoleMat = mat(0x3a434a, { roughness: 0.8 });
    const beamZs = [-0.2, -3.2, -6.2, -9.2, -12.2, -15.0];
    for (const bz of beamZs) {
      const yr = canopyRoofY(bz);
      const beamShape = new THREE.Shape();
      // Shape X = local +X (wall lx=1.2 to nose lx=5.62). Y measured below yr.
      beamShape.moveTo(1.2, -0.07);
      beamShape.lineTo(5.62, -0.07);
      beamShape.lineTo(5.62, -0.35);
      beamShape.lineTo(1.2, -0.62);
      beamShape.closePath();
      const beamGeo = new THREE.ExtrudeGeometry(beamShape, { depth: 0.16, bevelEnabled: false });
      beamGeo.translate(0, 0, -0.08);
      const beamMesh = new THREE.Mesh(beamGeo, beamSteel);
      beamMesh.position.set(0, yr, bz);
      beamMesh.castShadow = true;
      beamMesh.receiveShadow = true;
      station.add(beamMesh);
      // Bottom flange lip for crisp architectural steel I-beam look.
      const flangeLen = Math.hypot(4.42, 0.27);
      const flange = fbox(flangeLen, 0.045, 0.24, darkSteel, 3.41, yr - 0.485, bz, false);
      flange.rotation.z = Math.atan2(0.27, 4.42);
      station.add(flange);
      // 3 dark-grey recessed circular lightening-hole discs on both sides of the web.
      for (const [hx, hy, hr] of [[2.25, -0.32, 0.115], [3.35, -0.29, 0.10], [4.45, -0.24, 0.082]]) {
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, 0.18, 16), beamHoleMat);
        hole.rotation.x = Math.PI / 2;
        hole.position.set(hx, yr + hy, bz);
        hole.userData.noCast = true;
        station.add(hole);
      }
    }
    // Dark clerestory & horizontal louver frieze behind the beams (lz = +0.35..-6.2).
    station.add(fbox(0.45, 1.25, 6.55, darkSteel, 1.56, 4.25, -2.925, false));
    for (let ly = 3.72; ly <= 4.82; ly += 0.16) {
      station.add(fbox(0.10, 0.055, 6.5, stGreyWall, 1.82, ly, -2.925, false));
    }
    // Open dark-steel X-braced truss panel above the louver frieze (y = 4.85..5.65).
    station.add(fbox(0.08, 0.07, 6.55, darkSteel, 1.82, 4.88, -2.925, false));
    station.add(fbox(0.08, 0.07, 6.55, darkSteel, 1.82, 5.58, -2.925, false));
    for (let i = 0; i < 4; i++) {
      const z0 = 0.25 - i * 1.6;
      const z1 = z0 - 1.6;
      const y0 = 4.88, y1 = Math.min(5.58, canopyRoofY((z0 + z1) / 2) - 0.18);
      station.add(rodBetween(new THREE.Vector3(1.82, y0, z0), new THREE.Vector3(1.82, y1, z0), 0.03, darkSteel, false));
      station.add(rodBetween(new THREE.Vector3(1.82, y0, z0), new THREE.Vector3(1.82, y1, z1), 0.025, canopySteel, false));
      station.add(rodBetween(new THREE.Vector3(1.82, y1, z0), new THREE.Vector3(1.82, y0, z1), 0.025, canopySteel, false));
    }

    // Lower projecting green-tinted glass entrance awning (lz = -6.0..-15.6, lx = 1.90..7.55).
    const awningLen = 9.6;
    const awningZ = -10.8;
    const awningDrop = 1.35;
    function yAwning(z) { return canopyRoofY(z) - awningDrop; }
    const awningGlassMat = glassMat({
      color: 0x8fd2c8, opacity: 0.44, roughness: 0.06, metalness: 0.18,
      extra: { depthWrite: false },
    });
    const awningGlass = fbox(5.65, 0.035, awningLen, awningGlassMat, 4.725, yAwning(awningZ), awningZ, false);
    awningGlass.rotation.x = canopySlope;
    station.add(awningGlass);
    // Crisp brushed-silver front edge tube and side perimeter rails.
    station.add(rodBetween(
      new THREE.Vector3(7.55, yAwning(-6.0), -6.0),
      new THREE.Vector3(7.55, yAwning(-15.6), -15.6),
      0.055, canopySteel, false
    ));
    for (const lzEnd of [-6.0, -15.6]) {
      station.add(rodBetween(
        new THREE.Vector3(1.90, yAwning(lzEnd), lzEnd),
        new THREE.Vector3(7.55, yAwning(lzEnd), lzEnd),
        0.048, canopySteel, false
      ));
    }
    // Longitudinal purlins under glass awning.
    for (const px of [3.2, 5.2, 7.1]) {
      const ap = fbox(0.055, 0.06, awningLen - 0.08, canopySteel, px, yAwning(awningZ) - 0.035, awningZ, false);
      ap.rotation.x = canopySlope;
      station.add(ap);
    }
    // Repeated slim silver cross-rafters every ~0.95 m.
    for (let i = 0; i <= 10; i++) {
      const rz = -6.0 - i * 0.96;
      station.add(fbox(5.62, 0.055, 0.045, canopySteel, 4.72, yAwning(rz) - 0.03, rz, false));
    }
    // White cylindrical pendant lights on short vertical stems (kept clear of entrance nameBand sightline).
    const pendantMat = mat(0xf6f8fa, { emissive: 0xfff5dc, emissiveIntensity: 0.65, roughness: 0.35 });
    for (const lz of [-7.0, -8.9, -10.4, -12.0, -13.6, -15.0]) {
      for (const px of [3.6, 5.8]) {
        const ya = yAwning(lz);
        station.add(rodBetween(new THREE.Vector3(px, ya - 0.02, lz), new THREE.Vector3(px, ya - 0.24, lz), 0.014, canopySteel, false));
        const pLight = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12), pendantMat);
        pLight.position.set(px, ya - 0.28, lz);
        pLight.userData.noCast = true;
        station.add(pLight);
      }
    }
    // Bold diagonal steel triangular struts connecting upper beam noses to the glass awning front edge.
    for (const bz of [-6.2, -9.2, -12.2, -15.0]) {
      const topFront = new THREE.Vector3(5.50, canopyRoofY(bz) - 0.24, bz);
      const botFront = new THREE.Vector3(7.48, yAwning(bz) + 0.04, bz);
      const topRear = new THREE.Vector3(3.80, canopyRoofY(bz) - 0.35, bz);
      const midAwning = new THREE.Vector3(4.95, yAwning(bz) + 0.04, bz);
      station.add(rodBetween(topFront, botFront, 0.048, canopySteel, true));
      station.add(rodBetween(topFront, topRear, 0.036, darkSteel, false));
      station.add(rodBetween(topRear, midAwning, 0.034, canopySteel, false));
      station.add(fbox(0.14, 0.12, 0.14, darkSteel, topFront.x, topFront.y, bz, false));
      station.add(fbox(0.12, 0.10, 0.12, darkSteel, botFront.x, botFront.y, bz, false));
    }

    // Mid-section translucent glass/metal walkway awning (lz = +0.55..-6.0, lx = 2.0..6.7, y = 3.55).
    const midAwningGlass = fbox(4.7, 0.03, 6.55, awningGlassMat, 4.35, 3.55, -2.725, false);
    station.add(midAwningGlass);
    station.add(rodBetween(new THREE.Vector3(6.70, 3.55, 0.55), new THREE.Vector3(6.70, 3.55, -6.0), 0.048, canopySteel, false));
    for (const px of [3.2, 4.95, 6.45]) {
      station.add(fbox(0.05, 0.055, 6.55, canopySteel, px, 3.51, -2.725, false));
    }
    for (let mz = 0.4; mz >= -5.9; mz -= 1.05) {
      station.add(fbox(4.7, 0.045, 0.045, canopySteel, 4.35, 3.51, mz, false));
    }

    // 4 grounded galvanized round steel columns meeting the structural beams directly.
    for (const cz of [-0.2, -3.2, -6.2, -15.0]) {
      const colTop = canopyRoofY(cz) - 0.28;
      const colH = colTop - 0.16;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, colH, 16), canopySteel);
      col.position.set(5.35, 0.16 + colH / 2, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      station.add(col);
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.08, 16), darkSteel);
      flange.position.set(5.35, 0.20, cz);
      station.add(flange);
      station.add(fbox(0.32, 0.14, 0.26, darkSteel, 5.35, colTop + 0.02, cz, false));
    }

    // Adjoining low right station wing (lz = -15.1..-25.0): white parapet fascia, dark commercial bays (no signs), rooftop fence.
    station.add(fbox(0.42, 1.03, 9.9, stWingPanel, 1.56, 3.365, -20.05));
    station.add(fbox(0.50, 0.10, 9.96, stCoping, 1.58, 3.90, -20.05));
    station.add(fbox(0.28, 0.07, 9.9, darkSteel, 1.88, 2.86, -20.05, false));
    // Small awning light fixtures across the low wing fascia.
    for (let wz = -16.2; wz >= -23.8; wz -= 2.5) {
      station.add(fbox(0.18, 0.06, 0.22, darkSteel, 1.82, 3.55, wz, false));
    }
    // Dark recessed commercial glass bays (y = 0.16..2.85), no brand logos or text.
    const shopDarkGlass = glassMat({ color: 0x1a2832, opacity: 0.88, roughness: 0.12, metalness: 0.28, extra: { depthWrite: true } });
    station.add(fbox(0.18, 2.68, 9.7, mat(0x161c22, { roughness: 0.9 }), 1.25, 1.50, -20.05, false));
    station.add(fbox(0.06, 2.58, 9.5, shopDarkGlass, 1.56, 1.48, -20.05, false));
    for (let wz = -15.3; wz >= -24.8; wz -= 1.58) {
      station.add(fbox(0.12, 2.68, 0.08, railSilver, 1.60, 1.50, wz, false));
    }
    station.add(fbox(0.10, 0.08, 9.6, railSilver, 1.60, 2.28, -20.05, false));
    station.add(fbox(0.24, 0.22, 9.8, plinthMat, 1.56, 0.27, -20.05, false));
    // Fine galvanized rooftop security fence along the low right wing (y = 3.88..4.55).
    station.add(rodBetween(new THREE.Vector3(1.74, 4.55, -15.15), new THREE.Vector3(1.74, 4.55, -24.95), 0.024, railSilver, false));
    station.add(rodBetween(new THREE.Vector3(1.74, 4.22, -15.15), new THREE.Vector3(1.74, 4.22, -24.95), 0.018, railSilver, false));
    for (let wz = -15.15; wz >= -24.95; wz -= 0.70) {
      station.add(rodBetween(new THREE.Vector3(1.74, 3.88, wz), new THREE.Vector3(1.74, 4.55, wz), 0.018, railSilver, false));
    }

    // --- 3E. Mid-facade glazed screen + deep 6 m recessed entrance concourse + 9 MTR ticket gates ---
    // Mid-facade left of entrance (lz = -4.2..-7.2): bright glazed concourse screen wall.
    const screenGlass = glassMat({ color: 0x8fbcc4, opacity: 0.62, roughness: 0.08, metalness: 0.22, extra: { depthWrite: true } });
    station.add(fbox(0.28, 3.20, 3.0, mat(0x28363e, { roughness: 0.85 }), 1.28, 1.76, -5.7, false));
    station.add(fbox(0.06, 2.75, 2.9, screenGlass, 1.55, 1.76, -5.7, false));
    station.add(fbox(0.24, 0.24, 3.05, plinthMat, 1.52, 0.28, -5.7, false));
    station.add(fbox(0.22, 0.24, 3.05, stWhite, 1.52, 3.25, -5.7, false));
    for (const gz of [-4.25, -5.20, -6.15, -7.12]) {
      station.add(fbox(0.10, 2.90, 0.07, darkSteel, 1.58, 1.76, gz, false));
    }
    // Mid-facade (lz = -0.4..-4.2): clad concrete piers flanking recessed side concourse doorway alcove.
    station.add(fbox(0.50, 3.35, 0.80, stWhitePanel, 1.38, 1.835, -0.80));
    station.add(fbox(0.50, 3.35, 0.72, stWhitePanel, 1.38, 1.835, -3.86));
    station.add(fbox(1.10, 3.05, 2.40, mat(0x3a444c, { roughness: 0.85, emissive: 0x1e262c, emissiveIntensity: 0.25 }), 0.72, 1.68, -2.35, false));
    station.add(fbox(0.08, 2.15, 1.72, mat(0x52606a, { roughness: 0.6, metalness: 0.28, emissive: 0x26323a, emissiveIntensity: 0.2 }), 1.28, 1.26, -2.35, false));
    for (const dz of [-3.22, -2.35, -1.48]) {
      station.add(fbox(0.10, 2.20, 0.06, railSilver, 1.32, 1.26, dz, false));
    }
    station.add(fbox(0.10, 0.06, 1.82, railSilver, 1.32, 2.34, -2.35, false));
    station.add(fbox(0.45, 0.55, 2.45, stWhite, 1.40, 3.22, -2.35, false));
    station.add(fbox(0.75, 0.06, 2.20, mat(0xfff4dc, { emissive: 0xffecc4, emissiveIntensity: 0.65 }), 1.15, 2.82, -2.35, false));

    // Entrance fascia & side piers (entranceZ = -11.15).
    const entranceZ = -11.15;
    station.add(fbox(0.24, 0.72, 7.5, stWhite, 1.64, 2.96, entranceZ, true));
    // Slate-blue recessed spandrel band directly above fascia.
    station.add(fbox(0.22, 0.60, 7.5, mat(0x597082, { roughness: 0.72, emissive: 0x354858, emissiveIntensity: 0.14 }), 1.48, 3.62, entranceZ, false));
    // Solid light-grey clad side piers.
    station.add(fbox(0.52, 3.85, 0.42, stWhitePanel, 1.65, 2.085, -7.35));
    station.add(fbox(0.52, 3.85, 0.42, stWhitePanel, 1.65, 2.085, -14.95));

    // True 6 m deep 3D recessed concourse hall (lx = +1.5 back to -4.5, lz = -14.8..-7.5).
    const concPaveTex = pavingSlabTex();
    concPaveTex.repeat.set(3.0, 3.4);
    const concFloorMat = new THREE.MeshStandardMaterial({
      map: concPaveTex, color: 0xcfd4d8, roughness: 0.68, emissive: 0x4a5056, emissiveIntensity: 0.14,
    });
    const concCeilMat = new THREE.MeshStandardMaterial({
      color: 0xb8c0c6, roughness: 0.74, emissive: 0x707880, emissiveIntensity: 0.22,
    });
    const concWallTex = whiteTileMat().map;
    const concWallMat = new THREE.MeshStandardMaterial({
      map: concWallTex, color: 0x9ea8b0, roughness: 0.72, emissive: 0x4a525a, emissiveIntensity: 0.25,
    });
    const concLedMat = mat(0xfff5de, { emissive: 0xfff3d8, emissiveIntensity: 1.0, roughness: 0.25 });
    const tactileMat = mat(0xd8b434, { roughness: 0.75 });
    // Concourse floor & yellow tactile guide bands extending from forecourt through gate line.
    station.add(fbox(6.1, 0.08, 7.3, concFloorMat, -1.5, 0.12, entranceZ, false));
    for (const tz of [-1.5, 0.0, 1.5]) {
      station.add(fbox(7.7, 0.015, 0.22, tactileMat, -0.35, 0.165, entranceZ + tz, false));
    }
    // Concourse ceiling + 3 glowing LED linear troffers + interior white drop fascia beam.
    station.add(fbox(6.1, 0.10, 7.3, concCeilMat, -1.5, 2.65, entranceZ, false));
    for (const lx of [0.4, -1.3, -3.0]) {
      station.add(fbox(0.24, 0.04, 6.2, concLedMat, lx, 2.59, entranceZ, false));
    }
    station.add(fbox(0.18, 0.42, 7.1, stWhite, -1.1, 2.40, entranceZ, false));
    // Concourse side walls & back wall with believable interior architectural detail.
    station.add(fbox(6.1, 2.56, 0.12, concWallMat, -1.5, 1.40, -14.75, false));
    station.add(fbox(6.1, 2.56, 0.12, concWallMat, -1.5, 1.40, -7.55, false));
    station.add(fbox(0.16, 2.56, 7.3, concWallMat, -4.35, 1.40, entranceZ, false));
    // Recessed stainless hallway/lift openings + generic backlit navy interior wayfinding stripes (no forbidden text).
    for (const oz of [-2.1, 2.0]) {
      station.add(fbox(0.12, 2.05, 1.35, mat(0x283036, { roughness: 0.7 }), -4.24, 1.16, entranceZ + oz, false));
      station.add(fbox(0.06, 2.00, 0.10, railSilver, -4.18, 1.16, entranceZ + oz - 0.68, false));
      station.add(fbox(0.06, 2.00, 0.10, railSilver, -4.18, 1.16, entranceZ + oz + 0.68, false));
    }
    station.add(fbox(0.08, 0.24, 2.8, mat(0x162b44, { emissive: 0x0c1b2e, emissiveIntensity: 0.35 }), -4.22, 2.22, entranceZ, false));
    station.add(fbox(0.09, 0.06, 2.1, mat(0x52a8d4, { emissive: 0x3b8bb6, emissiveIntensity: 0.35 }), -4.21, 2.22, entranceZ, false));
    for (const pz of [-2.8, 0.0, 2.8]) {
      station.add(fbox(0.26, 2.54, 0.26, railSilver, -2.55, 1.40, entranceZ + pz, false));
    }
    // Suspended overhead gate-lane indicator boxes hung on slim rods.
    const indBoxMat = mat(0x222930, { roughness: 0.45, metalness: 0.35 });
    const indGreen = mat(0x2ec46a, { emissive: 0x2ec46a, emissiveIntensity: 0.8 });
    const indRed = mat(0xd83b3b, { emissive: 0xd83b3b, emissiveIntensity: 0.8 });
    for (const iz of [-2.25, -0.75, 0.75, 2.25]) {
      station.add(fbox(0.18, 0.20, 0.92, indBoxMat, 0.12, 2.22, entranceZ + iz, false));
      station.add(rodBetween(new THREE.Vector3(0.12, 2.32, entranceZ + iz - 0.34), new THREE.Vector3(0.12, 2.62, entranceZ + iz - 0.34), 0.014, railSilver, false));
      station.add(rodBetween(new THREE.Vector3(0.12, 2.32, entranceZ + iz + 0.34), new THREE.Vector3(0.12, 2.62, entranceZ + iz + 0.34), 0.014, railSilver, false));
      station.add(fbox(0.04, 0.08, 0.12, iz < 0 ? indGreen : indRed, 0.22, 2.22, entranceZ + iz, false));
    }

    // 9 realistic waist-high MTR ticket-gate consoles (tz = -3.0..+3.0 step 0.75, lx = -0.45).
    const gateBody = mat(0x222a30, { roughness: 0.40, metalness: 0.38 });
    const gateTop = mat(0xd2dce2, { roughness: 0.24, metalness: 0.68 });
    const gateFront = mat(0xc8d4da, { roughness: 0.26, metalness: 0.62 });
    const gateTeal = mat(0x2d8a9c, { roughness: 0.42, metalness: 0.22 });
    const readerPad = mat(0x1f629e, { roughness: 0.36 });
    const readerYellow = mat(0xe6be32, { roughness: 0.42 });
    const flapMat = glassMat({ color: 0xc84b4b, opacity: 0.55, roughness: 0.18, metalness: 0.15, extra: { depthWrite: false } });
    for (let gi = 0; gi < 9; gi++) {
      const tz = -3.0 + gi * 0.75;
      const gz = entranceZ + tz;
      // Main dark charcoal body.
      station.add(fbox(1.30, 0.94, 0.22, gateBody, -0.45, 0.59, gz, true));
      // Brushed stainless top deck + slanted Octopus reader pad.
      station.add(fbox(1.32, 0.045, 0.24, gateTop, -0.45, 1.07, gz, false));
      const pad = fbox(0.22, 0.04, 0.16, readerPad, 0.08, 1.09, gz, false);
      pad.rotation.z = -0.32;
      station.add(pad);
      station.add(fbox(0.08, 0.025, 0.10, readerYellow, 0.09, 1.11, gz, false));
      // Brushed stainless & teal-trimmed front console face + status dot.
      station.add(fbox(0.05, 0.86, 0.21, gateFront, 0.21, 0.59, gz, false));
      station.add(fbox(0.06, 0.74, 0.04, gateTeal, 0.22, 0.59, gz - 0.085, false));
      station.add(fbox(0.06, 0.74, 0.04, gateTeal, 0.22, 0.59, gz + 0.085, false));
      station.add(fbox(0.04, 0.16, 0.12, indBoxMat, 0.23, 0.80, gz, false));
      station.add(fbox(0.03, 0.06, 0.06, gi % 2 === 0 ? indGreen : indRed, 0.245, 0.80, gz, false));
      // Retractable gate flap wing between adjacent consoles.
      if (gi < 8) {
        station.add(fbox(0.06, 0.54, 0.24, flapMat, -0.45, 0.56, gz + 0.23, false));
        station.add(fbox(0.06, 0.54, 0.24, flapMat, -0.45, 0.56, gz + 0.52, false));
      }
    }

    // Entrance forecourt transition (lx = +1.6..+6.8): paving apron, drain grating, stainless handrail, pale-blue planter.
    const apronTex = pavingSlabTex();
    apronTex.repeat.set(2.4, 3.6);
    const apronMat = new THREE.MeshStandardMaterial({ map: apronTex, color: 0xcad0d4, roughness: 0.80 });
    station.add(fbox(5.2, 0.04, 8.2, apronMat, 4.2, 0.145, entranceZ, false));
    station.add(fbox(0.18, 0.02, 8.0, darkSteel, 3.2, 0.166, entranceZ, false));
    // Slim stainless-steel tubular approach handrail on left side (lz = -7.6..-9.2).
    station.add(rodBetween(new THREE.Vector3(2.4, 0.95, -7.8), new THREE.Vector3(3.8, 0.95, -7.8), 0.028, railSilver, false));
    station.add(rodBetween(new THREE.Vector3(2.4, 0.56, -7.8), new THREE.Vector3(3.8, 0.56, -7.8), 0.020, railSilver, false));
    for (const hx of [2.4, 3.1, 3.8]) {
      station.add(rodBetween(new THREE.Vector3(hx, 0.16, -7.8), new THREE.Vector3(hx, 0.95, -7.8), 0.024, railSilver, false));
    }
    // Signature low pale-blue concrete planter box with clipped dark-green shrubs.
    station.add(fbox(1.0, 0.62, 1.8, mat(0x7eaac4, { roughness: 0.78 }), 3.5, 0.47, -14.1, true));
    station.add(fbox(1.06, 0.08, 1.86, mat(0x98bdd4, { roughness: 0.74 }), 3.5, 0.76, -14.1, false));
    const shrubCols = [0x2a562d, 0x366a35, 0x224826, 0x42783d];
    for (let si = 0; si < 7; si++) {
      const sm = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.28 + (si % 3) * 0.04, 1),
        mat(shrubCols[si % shrubCols.length], { roughness: 0.88 })
      );
      sm.scale.set(1.15, 0.78, 1.05);
      sm.position.set(3.4 + ((si % 2) - 0.5) * 0.24, 0.96 + (si % 3) * 0.05, -14.7 + si * 0.20);
      sm.castShadow = true;
      station.add(sm);
    }

    // Entrance name band (exact preserved position & width).
    const nameBand = stationNameBand(5.4);
    nameBand.rotation.y = Math.PI / 2;
    nameBand.position.set(1.80, 2.96, entranceZ);
    nameBand.material.side = THREE.DoubleSide;
    station.add(nameBand);
  }

  // --- Slim galvanized Hong Kong roadside railings, crossing beacons & foreground-right traffic island ---
  {
    // Leave a clear approach from Exit B to the flush crossing at z = -5.
    const railX = interactive ? 5.54 : 8.95;
    const spans = interactive ? [[-3.8, 1.7], [4.7, 7.2]] : [[-15.6, -11.8], [-8.2, -1.2], [0.4, 10.6]];
    for (const [z0, z1] of spans) {
      station.add(rodBetween(new THREE.Vector3(railX, 0.96, z0), new THREE.Vector3(railX, 0.96, z1), 0.022, railSilver, false));
      station.add(rodBetween(new THREE.Vector3(railX, 0.24, z0), new THREE.Vector3(railX, 0.24, z1), 0.018, railSilver, false));
      station.add(rodBetween(new THREE.Vector3(railX, 0.82, z0), new THREE.Vector3(railX, 0.82, z1), 0.016, railSilver, false));
      const len = z1 - z0;
      const nPosts = Math.max(2, Math.round(len / 1.6));
      for (let i = 0; i <= nPosts; i++) {
        const pz = z0 + len * (i / nPosts);
        station.add(rodBetween(new THREE.Vector3(railX, 0.16, pz), new THREE.Vector3(railX, 0.97, pz), 0.024, railSilver, false));
      }
      for (let bz = z0 + 0.25; bz < z1 - 0.15; bz += 0.30) {
        station.add(rodBetween(new THREE.Vector3(railX, 0.24, bz), new THREE.Vector3(railX, 0.82, bz), 0.010, railSilver, false));
      }
    }
  }
  // The standalone film set has a separate rectangular road and refuge.
  // The map builds its refuge and crossing from the surveyed approach.
  if (!interactive) {
    // Two slim black-and-white striped HK pedestrian crossing beacon poles with pale globe tops.
    const poleWhite = mat(0xf0f2f4, { roughness: 0.45 });
    const poleBlack = mat(0x202428, { roughness: 0.55 });
    const globeMat = mat(0xf8f6e8, { emissive: 0xffecc0, emissiveIntensity: 0.45, roughness: 0.35 });
    for (const [bx, bz] of [[8.75, -5.4], [11.2, -9.1]]) {
      for (let si = 0; si < 8; si++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.30, 12), si % 2 === 0 ? poleBlack : poleWhite);
        seg.position.set(bx, 0.31 + si * 0.30, bz);
        station.add(seg);
      }
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), globeMat);
      globe.position.set(bx, 2.70, bz);
      station.add(globe);
    }
    // Foreground-right Hong Kong pedestrian refuge traffic island (local lx = 10.8..13.2, lz = -6.0..-10.0).
    const islandShape = new THREE.Shape();
    // Rounded kerb slab in XZ plane.
    islandShape.moveTo(11.15, -6.0);
    islandShape.lineTo(12.85, -6.0);
    islandShape.quadraticCurveTo(13.2, -6.0, 13.2, -6.35);
    islandShape.lineTo(13.2, -9.65);
    islandShape.quadraticCurveTo(13.2, -10.0, 12.85, -10.0);
    islandShape.lineTo(11.15, -10.0);
    islandShape.quadraticCurveTo(10.8, -10.0, 10.8, -9.65);
    islandShape.lineTo(10.8, -6.35);
    islandShape.quadraticCurveTo(10.8, -6.0, 11.15, -6.0);
    const islandGeo = new THREE.ExtrudeGeometry(islandShape, { depth: 0.08, bevelEnabled: false });
    islandGeo.rotateX(Math.PI / 2);
    const islandMesh = new THREE.Mesh(islandGeo, mat(0xc4ccd2, { roughness: 0.86 }));
    islandMesh.position.y = 0.17;
    islandMesh.receiveShadow = true;
    station.add(islandMesh);
    const islandKerbGeo = new THREE.ExtrudeGeometry(islandShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.06, bevelSegments: 2 });
    islandKerbGeo.rotateX(Math.PI / 2);
    const islandKerb = new THREE.Mesh(islandKerbGeo, mat(0x7e878e, { roughness: 0.88 }));
    islandKerb.position.y = 0.148;
    islandKerb.receiveShadow = true;
    station.add(islandKerb);
    // Slim silver tubular perimeter guardrails on island (clear of opening walk path).
    for (const [ax, az, bx, bz] of [
      [10.95, -6.8, 10.95, -9.2],
      [13.05, -6.8, 13.05, -9.2],
      [11.35, -9.85, 12.65, -9.85],
    ]) {
      station.add(rodBetween(new THREE.Vector3(ax, 0.98, az), new THREE.Vector3(bx, 0.98, bz), 0.022, railSilver, false));
      station.add(rodBetween(new THREE.Vector3(ax, 0.56, az), new THREE.Vector3(bx, 0.56, bz), 0.018, railSilver, false));
      station.add(rodBetween(new THREE.Vector3(ax, 0.16, az), new THREE.Vector3(ax, 1.00, az), 0.024, railSilver, false));
      station.add(rodBetween(new THREE.Vector3(bx, 0.16, bz), new THREE.Vector3(bx, 1.00, bz), 0.024, railSilver, false));
    }
    // Iconic HK yellow keep-left bollard at nose (11.4, -6.2).
    const bollardMat = mat(0xe8b91e, { roughness: 0.42 });
    station.add(fbox(0.24, 0.92, 0.30, bollardMat, 11.4, 0.62, -6.2, true));
    station.add(fbox(0.28, 0.10, 0.34, poleBlack, 11.4, 0.21, -6.2, false));
    const bSign = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16), mat(0x1f629e, { roughness: 0.4 }));
    bSign.rotation.z = Math.PI / 2;
    bSign.position.set(11.53, 0.84, -6.2);
    station.add(bSign);
    // Iconic HK bright orange cylindrical public litter bin at (11.6, -9.2).
    const binOrange = mat(0xd85820, { roughness: 0.48 });
    const binBody = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.72, 18), binOrange);
    binBody.position.set(11.6, 0.52, -9.2);
    binBody.castShadow = true;
    station.add(binBody);
    const binCap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.18, 18), binOrange);
    binCap.position.set(11.6, 0.96, -9.2);
    station.add(binCap);
    station.add(fbox(0.08, 0.14, 0.22, poleBlack, 11.81, 0.93, -9.2, false));
  }

  if (!interactive) {
    // Ticket-gate name band (exact preserved position & width).
    const gateBand = stationNameBand(4.2, true);
    gateBand.rotation.y = Math.PI / 2;
    gateBand.position.set(0.48, 3.08, 3.6);
    station.add(gateBand);

    // Wall-mounted Exit B directory (exact preserved position).
    const exitB = exitWall();
    exitB.position.set(3.72, 0, doorZ);
    station.add(exitB);
  }

  // Smaller maroon oval toward upper-left of white wall (exact preserved position).
  const logo = mtrRoundel();
  logo.scale.setScalar(0.66);
  logo.rotation.y = Math.PI / 2;
  logo.position.set(2.02, 6.22, 10.22);
  service.add(logo);
  const ovalBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.52, 48),
    mat(0x7a3448, { roughness: 0.4 })
  );
  ovalBody.rotation.z = Math.PI / 2;
  ovalBody.scale.set(0.34, 1, 0.54);
  ovalBody.position.set(1.72, 6.22, 10.22);
  ovalBody.castShadow = true;
  ovalBody.receiveShadow = true;
  service.add(ovalBody);
  const ovalRim = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.10, 40),
    mat(0x4e2230, { roughness: 0.48 })
  );
  ovalRim.rotation.z = Math.PI / 2;
  ovalRim.scale.set(0.38, 1, 0.60);
  ovalRim.position.set(1.90, 6.22, 10.22);
  ovalRim.castShadow = true;
  ovalRim.receiveShadow = true;
  service.add(ovalRim);
  const ovalShadow = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.02, 40),
    new THREE.MeshBasicMaterial({ color: 0x5c646c, transparent: true, opacity: 0.30 })
  );
  ovalShadow.rotation.z = Math.PI / 2;
  ovalShadow.scale.set(0.34, 1, 0.54);
  ovalShadow.position.set(1.50, 5.96, 10.34);
  ovalShadow.userData.noCast = true;
  service.add(ovalShadow);
  if (interactive) buildExitB(g,station,service,{mat,rodBetween,stationNameBand,exitBPanel,pavingSlabTex});
  geo.add(station);
  if (!interactive) geo.add(box(10, 0.05, 8, mat(0xc5c9c6, { roughness: 0.9 }), -12, 0.03, -4));
  const stationSlope = new THREE.Group();
  stationSlope.name = 'station-hillside-backdrop';
  stationSlope.userData.noBatch = true;
  geo.add(stationSlope);
  // Sculpted wooded hillside rising toward upper-left (+Z), leaving open sky above stair block & canopy.
  {
    const hillTex = woodedHillTex();
    hillTex.repeat.set(4.5, 5.5);
    const hillSlopeMat = new THREE.MeshStandardMaterial({
      map: hillTex, color: 0xb8ccb2, roughness: 0.96, metalness: 0.0,
      emissive: 0x1a2819, emissiveIntensity: 0.14, side: THREE.DoubleSide,
    });
    function hillsideHeight(x, z) {
      const tx = THREE.MathUtils.clamp((-x - 31) / 18, 0, 1);
      const xRise = Math.pow(tx, 0.80);
      const tZ = THREE.MathUtils.clamp((z + 4) / 52, 0, 1);
      const diag = 4.0 + Math.pow(tZ, 0.82) * 34.0;
      const undul = (
        Math.sin(x * 0.14 + z * 0.09) * 1.4 +
        Math.cos(x * 0.27 - z * 0.19) * 0.8 +
        Math.sin(z * 0.31 + 1.2) * 0.65
      ) * Math.min(1, tx * 1.35);
      // Taper softly at the far rear/right edges so no hard vertical wall appears.
      const edgeFade = Math.min(1, Math.max(0, (z + 48) / 10));
      return Math.max(0, (diag * xRise + undul) * (0.35 + 0.65 * edgeFade));
    }
    const nx = 32, nz = 44;
    const x0 = -82, x1 = -31;
    const z0 = -48, z1 = 52;
    const pos = [], uvs = [], idx = [];
    for (let iz = 0; iz <= nz; iz++) {
      const vz = iz / nz;
      const z = z0 + (z1 - z0) * vz;
      for (let ix = 0; ix <= nx; ix++) {
        const vx = ix / nx;
        const x = x0 + (x1 - x0) * vx;
        pos.push(x, hillsideHeight(x, z), z);
        uvs.push(vx, vz);
      }
    }
    const row = nx + 1;
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const a = iz * row + ix;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const hillGeo = new THREE.BufferGeometry();
    hillGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hillGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    hillGeo.setIndex(idx);
    hillGeo.computeVertexNormals();
    const hillMesh = new THREE.Mesh(hillGeo, hillSlopeMat);
    hillMesh.userData.noCast = true;
    hillMesh.receiveShadow = false;
    // The close-up station backdrop crosses the campus terrain at InnoPort.
    // Keep it and its tree clusters together for the guided camera.
    stationSlope.add(hillMesh);

    const clusterMats = [0x254225, 0x31522e, 0x416337, 0x1e361f, 0x4e703d, 0x375831].map((c) =>
      mat(c, { roughness: 0.94, metalness: 0, emissive: c, emissiveIntensity: 0.08 })
    );
    function hillsideCluster(cx, cy, cz, rx, ry, rz, seed = 1) {
      const grp = new THREE.Group();
      const nLobes = 5 + (seed % 3);
      for (let i = 0; i < nLobes; i++) {
        const a = seed * 1.7 + i * 2.18;
        const rad = 0.58 + ((seed * 3 + i * 5) % 7) * 0.07;
        const lobe = new THREE.Mesh(
          crownGeometry(rad),
          clusterMats[(seed + i) % clusterMats.length]
        );
        const spread = (i === 0) ? 0 : 0.42 + (i % 2) * 0.22;
        lobe.position.set(
          Math.cos(a) * rx * spread,
          (i === 0 ? 0.14 : -0.05 + (i % 3) * 0.14) * ry,
          Math.sin(a) * rz * spread
        );
        lobe.scale.set(rx * (0.9 + (i % 2) * 0.18), ry * (0.72 + (i % 3) * 0.10), rz * (0.88 + ((i + 1) % 2) * 0.18));
        if (routeBoxes) lobe.scale.multiplyScalar(rad);
        lobe.rotation.set((seed + i) * 0.4, a, (i % 2) * 0.3);
        lobe.userData.noCast = true;
        grp.add(lobe);
      }
      grp.position.set(cx, cy, cz);
      return grp;
    }

    // Leafy treetops breaking up the upper-left diagonal mountain ridge.
    for (let i = 0; i < 20; i++) {
      const tz = 0 + i * 2.55;
      const tx = -42 - (i % 4) * 3.8;
      const ty = hillsideHeight(tx, tz) + 0.3;
      stationSlope.add(hillsideCluster(tx, ty, tz, 2.8 + (i % 3) * 0.9, 1.9 + (i % 2) * 0.6, 2.6 + (i % 3) * 0.8, i + 1));
    }
    // Lower slope organic bush texture behind oval & left wing.
    for (let i = 0; i < 12; i++) {
      const tz = 3 + i * 3.4;
      const tx = -35 - (i % 3) * 2.6;
      const ty = hillsideHeight(tx, tz) + 0.4;
      stationSlope.add(hillsideCluster(tx, ty, tz, 2.3 + (i % 2) * 0.7, 1.6 + (i % 3) * 0.4, 2.2 + (i % 2) * 0.6, 31 + i));
    }
    // Signature mid-canopy dark-green tree clump right behind center of station canopy (tops y ~ 7.2..9.5).
    for (const [cx, cy, cz, rx, ry, rz, s] of [
      [-26.5, 6.2, -13.2, 2.4, 1.7, 2.6, 51],
      [-28.2, 7.1, -10.8, 2.9, 2.0, 2.9, 52],
      [-26.0, 5.9, -9.0, 2.1, 1.5, 2.3, 53],
      [-30.5, 6.8, -14.2, 2.6, 1.9, 2.5, 54],
      [-30.8, 6.4, -7.8, 2.2, 1.6, 2.4, 55],
    ]) {
      stationSlope.add(hillsideCluster(cx, cy, cz, rx, ry, rz, s));
    }
    // Lower right-side tree line behind right end of canopy and low right wing (tops y ~ 5.5..8.4).
    for (const [cx, cy, cz, rx, ry, rz, s] of [
      [-27.5, 4.9, -22.5, 2.8, 1.9, 2.9, 61],
      [-29.0, 5.4, -26.8, 3.0, 2.0, 3.1, 62],
      [-26.8, 4.8, -31.2, 2.7, 1.8, 2.8, 63],
      [-31.2, 5.8, -35.0, 3.2, 2.1, 3.0, 64],
      [-33.5, 5.2, -20.2, 2.6, 1.7, 2.6, 65],
    ]) {
      stationSlope.add(hillsideCluster(cx, cy, cz, rx, ry, rz, s));
    }
  }

  // The walking line is shared with the camera. Positive offsets face the bus lane.
  const walk = densify([[-14.16, 1.83, 0.4], SHELTER_START, WALK_A, WALK_B, WALK_C, WALK_D, FRONT, [5.6, 1.66, 44.2]], 3.4);
  const walkPoints = walk.samples.map(({ x, z }) => [x, z]);
  const walkLen = polyLen(walkPoints);
  const approach = buildStationWalk(g, walkLen, s => samplePoly(walkPoints, s),
    { mat, box, rodBetween, glassMat, makeNoiseCanvas, pavingSlabTex });
  if (interactive) {
    g.userData.paving = [approach.geometry];
  }
  g.add(cartoonTree(-24.8, 0, 15.6, 1.05));
  g.add(cartoonTree(-24.2, 0, 18.4, 0.72));
  g.add(cartoonTree(-23.4, 0, 16.4, 1.1));
  g.add(cartoonTree(-23.1, 0, 19.2, 0.8));
  g.add(cartoonTree(-22.4, 0, 22.2, 0.95));
  g.add(cartoonTree(-20.9, 0, 30.2, 0.85));
  g.add(cartoonTree(-26.5, 0, -1.5, 1.35));
  g.add(cartoonTree(-27.2, 0, 4.2, 1.15));
  const hill = grassMat(0xc8d8ae);
  const hillDark = grassMat(0xb7c99a);
  // These two background slabs cover the service yard in overhead views.
  stationSlope.add(box(70, 1.8, 50, hillDark, -78, 0.6, 4));
  stationSlope.add(box(40, 3.2, 28, hill, -92, 1.3, -14));
  g.add(box(36, 0.6, 18, hill, 6, 0.2, -72));
  for (const [tx, tz, sc] of [
    [-44, 4, 2.8], [-38, 14, 2.2], [-46, 22, 2.6], [-36, 30, 2.0],
    [-52, -10, 3.1], [-56, 10, 2.7], [-48, 28, 2.4], [-30, 36, 1.9],
  ]) stationSlope.add(cartoonTree(tx, 0.6, tz, sc));
  for (const [tx, tz, sc] of [
    [-6, -62, 2.4], [8, -68, 2.2], [18, -70, 2.0],
  ]) g.add(cartoonTree(tx, 0.6, tz, sc));

  // Bay island inside the loop. The parallel marks are the bays, not the road.
  const BAY_ISLAND = [[-7.2, 12.2], [12.5, 15.0], [20.5, 20.5], [19.2, 26.6], [8.5, 27.4], [-1.5, 27.0], [-8.2, 24.2], [-10.2, 18.2], [-7.2, 12.2]];
  if (!interactive) geo.add(extrudeFootprint(BAY_ISLAND, 0.03, 0.07, 0xc5c8c6, { roughness: 0.92 }));
  const bayMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f2, roughness: 0.8, side: THREE.DoubleSide });
  const BAYS = [
    [[15.2, 16.0], [0.8, 12.8]],
    [[17.2, 19.0], [-1.2, 15.4]],
    [[16.6, 22.2], [-3.0, 18.2]],
    [[14.4, 25.2], [-4.6, 21.4]],
    [[11.2, 26.2], [-5.4, 23.6]],
    [[8.0, 27.2], [-6.2, 25.2]],
  ];
  if (!interactive) for (const bay of BAYS) {
    geo.add(makePathStrip(bay, -0.28, 0.28, 0.09, bayMat));
  }

  let roadMat = campusAsphalt(THREE);
  if (!interactive) {
    const asphalt = asphaltTex();
    asphalt.repeat.set(2, 28);
    roadMat = new THREE.MeshStandardMaterial({ map: asphalt, color: 0xdce0e3, roughness: 0.94, side: THREE.DoubleSide });
  }
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xe7e9ea, roughness: 0.8, side: THREE.DoubleSide });
  const laneMat = mat(0xf7f8f4, { roughness: 0.7 });
  function slicePathFrom(pts, startS) {
    if (!startS || startS <= 0) return pts;
    let remain = startS;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dz = pts[i + 1][1] - pts[i][1];
      const len = Math.hypot(dx, dz) || 1e-6;
      if (remain < len) {
        const u = Math.max(0, remain / len);
        return [[pts[i][0] + dx * u, pts[i][1] + dz * u], ...pts.slice(i + 1)];
      }
      remain -= len;
    }
    return [pts[pts.length - 1]];
  }
  function addCarriageway(pts, half, quiet, opts = {}) {
    geo.add(makePathStrip(pts, -half, half, 0.1, roadMat));
    geo.add(makePathStrip(pts, -half - 0.28, -half + 0.02, 0.14, curbMat));
    const skipPos = opts.skipPosCurbBefore || 0;
    const posPts = slicePathFrom(pts, skipPos);
    if (posPts.length >= 2) {
      geo.add(makePathStrip(posPts, half - 0.02, half + 0.28, 0.14, curbMat));
    }
    const length = polyLen(pts);
    for (let s = 1.4; s < length - 1.2; s += 3.2) {
      if (s < skipPos) continue;
      const p = samplePoly(pts, s);
      if (quiet && quiet.some((q) => Math.hypot(p.x - q[0], p.z - q[1]) < q[2])) continue;
      const dash = box(0.16, 0.025, 1.45, laneMat, p.x, 0.135, p.z);
      dash.rotation.y = p.yaw;
      dash.userData.noCast = true;
      geo.add(dash);
    }
    return length;
  }
  const chakWalkLen = polyLen(podiumWalk);
  const busLen = polyLen(BUS_LOOP);
  // West leg of Chak Cheung Street, beside the southwest entrance.
  const westZebra = samplePoly(podiumWalk, chakWalkLen * 0.178);
  // South leg, on the bus interchange where it faces that same corner.
  const southZebra = samplePoly(BUS_LOOP, busLen * 0.142);
  const zebraSpots = [[westZebra.x, westZebra.z, 2.6], [southZebra.x, southZebra.z, 2.6]];
  const roadLen = interactive ? busLen : addCarriageway(BUS_LOOP, 2.15, [zebraSpots[1]]);
  const streetStart = geo.children.length;
  addCarriageway(CHAK, 2.05, [zebraSpots[0]], { skipPosCurbBefore: 32 });

  stationSlope.add(...geo.children.slice(streetStart));
  // --- Broad station-front asphalt roadway, raised pedestrian sidewalk, kerb & HK road markings ---
  if (!interactive) {
    const frontAsphalt = asphaltTex();
    frontAsphalt.repeat.set(2.2, 7.2);
    const frontRoadMat = new THREE.MeshStandardMaterial({
      map: frontAsphalt, color: 0xdce0e3, roughness: 0.94, side: THREE.DoubleSide,
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.02, 27.5), frontRoadMat);
    slab.position.set(-6.60, 0.092, -11.25); // x in [-10.10, -3.10], z in [-25.0, +2.5]
    slab.receiveShadow = true;
    slab.userData.noCast = true;
    geo.add(slab);

    // Continuous raised light-grey paved station sidewalk (x = -17.9..-10.10, z = -30.0..+2.0).
    const swTex = pavingSlabTex();
    swTex.repeat.set(4.0, 14.0);
    const swMat = new THREE.MeshStandardMaterial({ map: swTex, color: 0xc8cdd0, roughness: 0.84 });
    const sw = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.08, 32.0), swMat);
    sw.position.set(-14.0, 0.12, -14.0); // top y = 0.16
    sw.receiveShadow = true;
    sw.userData.noCast = true;
    geo.add(sw);
    // Crisp bevelled light-stone kerb block edge at x = -10.10 (y = 0.09..0.17).
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 32.0), mat(0xb8bec2, { roughness: 0.82 }));
    kerb.position.set(-10.10, 0.13, -14.0);
    kerb.receiveShadow = true;
    kerb.userData.noCast = true;
    geo.add(kerb);

    // Authentic Hong Kong road markings (y = 0.118, noCast).
    const hkYellow = mat(0xd8b434, { roughness: 0.72 });
    const hkWhite = mat(0xf0f2ee, { roughness: 0.74 });
    function roadMark(w, d, x, z, material, rotY = 0) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.014, d), material);
      m.position.set(x, 0.118, z);
      m.rotation.y = rotY;
      m.userData.noCast = true;
      geo.add(m);
    }
    // Double yellow kerb lines along x = -9.78 and -9.60 (z = -24..+1).
    roadMark(0.11, 25.0, -9.78, -11.5, hkYellow);
    roadMark(0.11, 25.0, -9.60, -11.5, hkYellow);
    // Dashed white kerb-side bus-bay edge line at x = -9.28.
    for (let z = -23.2; z <= 0.6; z += 2.2) {
      roadMark(0.11, 1.15, -9.28, z, hkWhite);
    }
    // Dashed white lane divider at x = -6.85.
    for (let z = -22.5; z <= 0.5; z += 3.6) {
      roadMark(0.14, 1.85, -6.85, z, hkWhite);
    }
    // Crisp white painted directional lane arrows (x = -8.1, z = -6.0 and -12.5).
    for (const az of [-6.0, -12.5]) {
      roadMark(0.18, 2.2, -8.10, az, hkWhite);
      const tri = new THREE.Shape();
      tri.moveTo(0, -0.75);
      tri.lineTo(0.42, 0.2);
      tri.lineTo(-0.42, 0.2);
      tri.closePath();
      const arrowGeo = new THREE.ShapeGeometry(tri);
      arrowGeo.rotateX(-Math.PI / 2);
      const arrow = new THREE.Mesh(arrowGeo, hkWhite);
      arrow.position.set(-8.10, 0.126, az - 1.25);
      arrow.userData.noCast = true;
      geo.add(arrow);
    }
    // Angled white channelization/give-way lines approaching right-hand traffic island (x = -6.2..-8.6, z = -12.0..-16.5).
    roadMark(0.14, 3.2, -7.25, -13.6, hkWhite, 0.48);
    roadMark(0.14, 2.8, -6.45, -15.4, hkWhite, -0.35);
    roadMark(0.16, 1.1, -7.8, -14.1, hkWhite, 0.05);
    // Neat white pedestrian crossing bars (x = -9.9..-8.6, z = -15.6..-18.4), clear of traffic island nose.
    for (let pz = -15.7; pz >= -18.3; pz -= 0.56) {
      roadMark(1.30, 0.28, -9.25, pz, hkWhite);
    }
  }
  // Pavement on the podium side of the detour: wall, then this strip, then the kerb.
  {
    const segs = 36;
    const positions = [];
    const indices = [];
    for (let i = 0; i <= segs; i++) {
      const p = samplePoly(podiumWalk, chakWalkLen * (i / segs));
      const toNorth = Math.hypot(podX - p.x, podZ - p.z);
      const toSw = Math.hypot(swX - p.x, swZ - p.z);
      const aimX = toSw < toNorth ? swX : podX;
      const aimZ = toSw < toNorth ? swZ : podZ;
      let vx = aimX - p.x;
      let vz = aimZ - p.z;
      const d = Math.hypot(vx, vz) || 1;
      vx /= d;
      vz /= d;
      const kerbSide = 2.42;
      // Stop at whichever podium face the strip reaches first.
      let wallGap = d - 4.5;
      for (let t = kerbSide; t < wallGap; t += 0.35) {
        const x = p.x + vx * t;
        const z = p.z + vz * t;
        const insideNorth = Math.hypot(x - podX, z - podZ) < 11.15;
        const insideSw = Math.hypot(x - swX, z - swZ) < 9.55;
        const insideCore = x > 18 && x < 48 && z > -42 && z < -9;
        const insideWest = x > 6 && x < 18 && z > -30 && z < -18;
        const insideJoin = x > 6 && x < 14 && z > -18.2 && z < -14;
        const insideLink = x > 14.5 && x < 18 && z > -18 && z < -9;
        if (insideNorth || insideSw || insideCore || insideWest || insideJoin || insideLink) {
          wallGap = t - 0.3;
          break;
        }
      }
      const wallSide = Math.max(kerbSide + 1.15, wallGap);
      positions.push(p.x + vx * kerbSide, 0.055, p.z + vz * kerbSide);
      positions.push(p.x + vx * wallSide, 0.055, p.z + vz * wallSide);
      if (i < segs) {
        const j = i * 2;
        indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      }
    }
    const pavementGeo = new THREE.BufferGeometry();
    pavementGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    pavementGeo.setIndex(indices);
    pavementGeo.computeVertexNormals();
    const pavement = new THREE.Mesh(pavementGeo, mat(0xe6d3bc, { roughness: 0.9 }));
    pavement.receiveShadow = true;
    pavement.userData.noCast = true;
    stationSlope.add(pavement);
  }
  function addZebra(path, s, half) {
    const p = samplePoly(path, s);
    const tx = Math.sin(p.yaw);
    const tz = Math.cos(p.yaw);
    const stripes = 3;
    const stripeLen = 0.16;
    const gap = 0.22;
    const span = stripes * stripeLen + (stripes - 1) * gap;
    const white = mat(0xc5c9c6, { roughness: 0.7 });
    for (let i = 0; i < stripes; i++) {
      const along = -span / 2 + stripeLen / 2 + i * (stripeLen + gap);
      const stripe = box(half * 0.48, 0.012, stripeLen, white, p.x + tx * along, 0.15, p.z + tz * along);
      stripe.rotation.y = p.yaw;
      stripe.userData.noCast = true;
      geo.add(stripe);
    }
  }
  const crossingStart = geo.children.length;
  addZebra(podiumWalk, chakWalkLen * 0.178, 2.05);
  stationSlope.add(...geo.children.slice(crossingStart));
  if (!interactive) addZebra(BUS_LOOP, busLen * 0.142, 2.15);
  // Pavement between the bus-interchange kerb and the southwest entrance.
  {
    const positions = [];
    const indices = [];
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const u = 0.09 + (0.20 - 0.09) * (i / steps);
      const p = samplePoly(BUS_LOOP, busLen * u);
      const nx = Math.cos(p.yaw);
      const nz = -Math.sin(p.yaw);
      let side = 1;
      const toward = (swX - p.x) * nx + (swZ - p.z) * nz;
      if (toward < 0) side = -1;
      const kerb = p.x + nx * side * 2.45;
      const kerbZ = p.z + nz * side * 2.45;
      let vx = swX - kerb;
      let vz = swZ - kerbZ;
      const gap = Math.hypot(vx, vz) || 1;
      vx /= gap;
      vz /= gap;
      let wall = gap - 9.2;
      for (let t = 0.4; t < wall; t += 0.3) {
        const x = kerb + vx * t;
        const z = kerbZ + vz * t;
        if (Math.hypot(x - swX, z - swZ) < 9.55) {
          wall = t - 0.25;
          break;
        }
      }
      positions.push(kerb, 0.055, kerbZ, kerb + vx * Math.max(1.1, wall), 0.055, kerbZ + vz * Math.max(1.1, wall));
      if (i < steps) {
        const j = i * 2;
        indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      }
    }
    const southPavement = new THREE.BufferGeometry();
    southPavement.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    southPavement.setIndex(indices);
    southPavement.computeVertexNormals();
    const southMesh = new THREE.Mesh(southPavement, mat(0xe6d3bc, { roughness: 0.9 }));
    southMesh.receiveShadow = true;
    southMesh.userData.noCast = true;
    geo.add(southMesh);
  }
  // Revision 65 replaces the old terminus board and the single bus stop
  // with the bay shelters built after the fleet.

  function fleetLabel(text, widthM, bg, fg) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 200;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 112px ' + FONT;
    ctx.fillText(text, 256, 104);
    const mesh = artMesh(c, widthM);
    mesh.material.side = THREE.DoubleSide;
    mesh.userData.noCast = true;
    return mesh;
  }
  function addAxles(group, xs, zs, radius, width) {
    const rubber = mat(0x161616, { roughness: 0.94 });
    const hub = mat(0xc8ccd0, { metalness: 0.65, roughness: 0.32 });
    const archMat = mat(0x1c1c1c, { roughness: 0.72 });
    for (const bz of zs) {
      for (const sx of xs) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 20), rubber);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, radius, bz);
        wheel.castShadow = true;
        group.add(wheel);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.38, radius * 0.38, width + 0.025, 14), hub);
        cap.rotation.z = Math.PI / 2;
        cap.position.set(sx, radius, bz);
        cap.userData.noCast = true;
        group.add(cap);
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(radius + 0.055, 0.038, 6, 14, Math.PI),
          archMat
        );
        arch.rotation.y = Math.PI / 2;
        arch.position.set(sx, radius + 0.02, bz);
        arch.userData.noCast = true;
        group.add(arch);
      }
    }
  }
  // Side profile in XY (X = length, Y = height), extruded across the width.
  // Positive X is the front, which becomes +Z after the rotation.
  function bodyFromProfile(shape, width, material, x, y, z, bevel = 0.1) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.16, width - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.95,
      bevelSegments: 4,
      curveSegments: 12,
    });
    geo.translate(0, 0, -(width - bevel * 2) / 2);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  function deckProfile(length, height, radius, rake) {
    const shape = new THREE.Shape();
    const r = Math.min(radius, height * 0.46, length * 0.18);
    const x0 = -length / 2;
    const x1 = length / 2;
    const y0 = -height / 2;
    const y1 = height / 2;
    shape.moveTo(x0 + r, y0);
    shape.lineTo(x1 - r, y0);
    shape.quadraticCurveTo(x1, y0, x1, y0 + r);
    shape.lineTo(x1 - rake, y1 - r * 0.65);
    shape.quadraticCurveTo(x1 - rake, y1, x1 - rake - r, y1);
    shape.lineTo(x0 + r, y1);
    shape.quadraticCurveTo(x0, y1, x0, y1 - r);
    shape.lineTo(x0, y0 + r);
    shape.quadraticCurveTo(x0, y0, x0 + r, y0);
    return shape;
  }
  function lampMat() {
    return mat(0xfff6d8, { emissive: 0xfff1c0, emissiveIntensity: 0.9, roughness: 0.28 });
  }
  function busGlass() {
    return glassMat({ color: 0x16303c, opacity: 0.9, extra: { roughness: 0.08, metalness: 0.22, depthWrite: true } });
  }
  // Extrude the lower body around a real stepwell. Viewed along +Z,
  // the kerb is on the +X side. Close the far side behind the driver.
  function boardingDoor(group, shell, width, rear, front, bottom, top, paint, indicator) {
    if (!interactive) return;
    const sliding = !indicator; // Only the minibus has the sliding panel.
    const span = front - rear, mid = (rear + front) / 2, edge = width / 2;
    shell.lineTo(rear, bottom);
    shell.lineTo(rear, top);
    shell.lineTo(front, top);
    shell.lineTo(front, bottom);
    const dark = mat(0x18232a);
    const window = mat(0x243c48, { roughness: .22, metalness: .28 });
    const step = sliding ? .42 : .36;
    group.add(box(.11, top - bottom, span + .05, paint, -edge + .056, (top + bottom) / 2, mid));
    group.add(box(.056, top - step, span, dark, edge - .86, (top + step) / 2, mid));
    group.add(box(.86, .11, span, dark, edge - .43, step - .045, mid));
    group.add(box(.045, .026, span, 0xffd45c, edge - .075, step + .017, mid));
    for (const z of [rear, front]) {
      group.add(box(.88, top - step, .065, dark, edge - .42, (top + step)/2, z));
    }
    group.add(box(.88, .065, span, dark, edge - .42, top, mid));
    if (sliding) {
      // The Coaster cab window lies ahead of the sliding door.
      group.add(box(.04, .84, 1.22, dark, edge + .015, 1.53, front + .67));
      group.add(box(.038, .76, 1.13, window, edge + .029, 1.53, front + .67));
    }
    // Inside handrail and fare reader, recessed beyond the inward door swing.
    group.add(box(.034, top - step, .034, 0xf5c146, edge - .65, (top + step) / 2, front - .22));
    group.add(box(.04, top - step, .04, 0xf5c146, edge - .55, (top + step)/2, rear + .20));
    group.add(box(.12, .22, .15, 0x344049, edge - .6, step + .89, front - .22));
    group.add(box(.025, .075, .104, 0x72c9ed, edge - .535, step + .946, front - .22));
    if (sliding) group.add(box(.46, .19, span, 0x465057, edge - .61, step + .1, mid));

    // The double-decker footage shows cool light across the step and
    // two flashing amber lamps on the kerb side. Keep the visible surfaces
    // separate from the static vehicle batch without adding point lights.
    let stepLamp, signal;
    if (!sliding) {
      stepLamp = new THREE.Group();
      stepLamp.name = 'boarding-light';
      stepLamp.userData.animated = true;
      const floorLight = new THREE.MeshBasicMaterial({ color: 0x689fd9 });
      const light = new THREE.MeshBasicMaterial({ color: 0xceeeff });
      stepLamp.add(box(.71, .008, span - .09, floorLight, edge - .47, step + .015, mid));
      stepLamp.add(box(.042, .035, span - .09, light, edge - .19, top - .05, mid));
      // Shaded driver partition behind the reader, above a dark kick plate.
      group.add(box(.022, 1.18, span - .10, mat(0x354657), edge - .80, top - .69, mid));
      group.add(box(.042, .04, span - .29, 0xf5c146, edge - .73, step + 1.41, mid));
      signal = new THREE.Group();
      signal.name = 'boarding-indicator';
      signal.userData.animated = true;
      const amber = new THREE.MeshBasicMaterial({ color: 0xffc43f });
      const [lampX, lampY, nose] = indicator;
      signal.add(box(.125, .13, .018, amber, lampX, lampY, nose + .075));
      signal.add(box(.04, .104, .15, amber, edge + .025, 1.21, rear - .16));
      for (const lamps of [stepLamp, signal]) {
        for (const bulb of lamps.children) bulb.castShadow = false;
        group.add(lamps);
      }
    }

    const leaves = [];
    const length = sliding ? span : span / 2;
    for (const side of sliding ? [1] : [1, -1]) {
      const hinge = new THREE.Group();
      hinge.name = 'boarding-door';
      hinge.userData.animated = true;
      hinge.position.set(edge + .012, 0, side > 0 ? rear : front);
      const z = side * length / 2;
      hinge.add(box(.04, top - step, length, dark, 0, (top + step) / 2, z));
      const sill = sliding ? 1.11 : .64;
      hinge.add(box(.026, top - sill - .1, length - .085, window, .022, (sill + top) / 2, z));
      if (sliding) hinge.add(box(.025, .58, length - .051, paint, .022, .78, z));
      group.add(hinge);
      leaves.push(hinge);
    }
    group.userData.entry = {rear, front, top};
    group.userData.setDoor = (open, flash) => {
      if (sliding) {
        leaves[0].position.x = edge + .012 + .066 * Math.min(1, open * 5);
        leaves[0].position.z = rear - (span + .03) * Math.max(0, (open - .2) / .8);
      } else {
        stepLamp.visible = open > 0;
        signal.visible = flash;
        leaves[0].rotation.y = -open * Math.PI / 2;
        leaves[1].rotation.y = open * Math.PI / 2;
      }
    };
  }

  // Run the livery strip up to the stepwell, including the opposite side.
  function sillBand(group, width, height, length, paint, y, z) {
    const {entry} = group.userData;
    function strip(a,b,w=width,x=0) {
      if (b<=a) return;
      const band = box(w,height,b-a,paint,x,y,(a+b)/2);
      band.userData.noCast=true;
      group.add(band);
    }
    if (!entry) return strip(z-length/2,z+length/2);
    strip(z-length/2,entry.rear);
    strip(entry.rear,entry.front,.08,-width/2+.04);
    strip(entry.front,z+length/2);
  }

  function sidePanes(group, y, h, z0, z1, step, halfW, tint, frame, fill = 0.76) {
    const {entry} = group.userData;
    const inDoor = (sx,z,r) => entry && sx>0 && y<entry.top && z+r>entry.rear && z-r<entry.front;
    for (let z = z0; z <= z1 + 0.01; z += step) {
      for (const sx of [1, -1]) {
        if (inDoor(sx,z,step*fill/2)) continue;
        const pane = box(0.04, h, step * fill, tint, sx * (halfW + 0.02), y, z);
        pane.userData.noCast = true;
        group.add(pane);
      }
    }
    for (let z = z0 - step * 0.5; z <= z1 + step * 0.55; z += step) {
      for (const sx of [1, -1]) {
        if (inDoor(sx,z,.023)) continue;
        const mullion = box(0.04, h + 0.05, 0.045, frame, sx * (halfW + 0.03), y, z);
        mullion.userData.noCast = true;
        group.add(mullion);
      }
    }
  }
  function pane(group, w, h, d, material, x, y, z, rx = 0) {
    const mesh = box(w, h, d, material, x, y, z);
    mesh.rotation.x = rx;
    mesh.userData.noCast = true;
    group.add(mesh);
    return mesh;
  }
  function addWheelArches(group, halfW, wheelZs, radius) {
    const archMat = mat(0x16191c, { roughness: 0.85 });
    const archGeo = new THREE.CylinderGeometry(radius + 0.08, radius + 0.08, 0.08, 16, 1, false, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    for (const wz of wheelZs) {
      for (const sx of [-1, 1]) {
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.position.set(sx * (halfW - 0.01), radius + 0.02, wz);
        arch.userData.noCast = true;
        group.add(arch);
      }
    }
  }
  function addPlate(group, w, h, x, y, z, yellow = false, flip = false) {
    const m = box(w, h, 0.02, mat(yellow ? 0xf2c938 : 0xf4f5f2, { roughness: 0.4 }), x, y, z);
    if (flip) m.rotation.y = Math.PI;
    m.userData.noCast = true;
    group.add(m);
  }

  // KMB champagne double-decker (Enviro500 / B9TL), or the bright green decker beside Cheng Yu Tung.
  // Local +Z is the front. Flush two-level glazed front, integrated amber destination blind, 3 axles.
  function makeDeckBus(route, livery) {
    const bus = new THREE.Group();
    const green = livery === 'green', red = livery === 'red';
    const paint = mat(green ? 0x28b850 : red ? 0xbe2330 : 0xcfb98b, { roughness: 0.38, metalness: 0.1 });
    const roofPaint = mat(green ? 0x38c960 : red ? 0xd23a3f : 0xdccaa2, { roughness: 0.42, metalness: 0.06 });
    const skirt = mat(0x202428, { roughness: 0.72 });
    const frame = mat(0x141a20, { roughness: 0.34, metalness: 0.28 });
    const trim = mat(green ? 0xeef6ee : 0xebe1cc, { roughness: 0.42 });
    const bumper = mat(0x282d32, { roughness: 0.48, metalness: 0.2 });
    const grille = mat(0x181c20, { roughness: 0.55 });
    const amber = mat(0xb36712, { roughness: .3 });
    const tint = busGlass();
    const L = 10.8;
    const W = 2.44;
    const front = L / 2; // 5.40

    // Main body shell: keep front nose flush & clean (accounting for 0.06 bevel -> front surface ~front+0.02)
    const shell = new THREE.Shape();
    shell.moveTo(-front + 0.16, 0.46);
    boardingDoor(bus, shell, W, front - 1.3, front - .39, .46, 2.24, paint, [.98, .86, front]);
    shell.lineTo(front - 0.28, 0.46);
    shell.quadraticCurveTo(front - 0.04, 0.5, front - 0.04, 0.92);
    shell.lineTo(front - 0.06, 2.25);
    shell.lineTo(front - 0.14, 3.85);
    shell.quadraticCurveTo(front - 0.2, 4.24, front - 0.65, 4.28);
    shell.lineTo(-front + 0.55, 4.28);
    shell.quadraticCurveTo(-front + 0.06, 4.22, -front + 0.02, 3.8);
    shell.lineTo(-front + 0.02, 0.85);
    shell.quadraticCurveTo(-front + 0.04, 0.5, -front + 0.16, 0.46);
    bus.add(bodyFromProfile(shell, W, paint, 0, 0, 0, 0.06));

    // Roof panel + compact roof AC pod
    const roof = box(W - 0.28, 0.06, L - 1.3, roofPaint, 0, 4.35, -0.06);
    roof.userData.noCast = true;
    bus.add(roof);
    const acPod = box(W - 0.72, 0.18, 2.8, mat(0xd8d2c4, { roughness: 0.5 }), 0, 4.44, -0.4);
    acPod.userData.noCast = true;
    bus.add(acPod);

    // Lower dark skirt & subtle mid-deck beltline
    sillBand(bus, W + .02, .24, L - .6, skirt, .58, -.04);
    const belt = box(W + 0.04, 0.08, L - 0.5, trim, 0, 2.34, -0.04);
    belt.userData.noCast = true;
    bus.add(belt);

    // Continuous flush dark window bands on both decks (wrap close to front & rear)
    sidePanes(bus, 1.62, 1.06, -4.15, 3.95, 0.9, W / 2, tint, frame, 0.92);
    sidePanes(bus, 3.24, 1.18, -4.15, 3.95, 0.9, W / 2, tint, frame, 0.92);

    // FRONT: Two-level glazed KMB face clearly proud of the shell (bevel front is ~front+0.02 lower, front-0.06 upper)
    // Lower-deck driver windscreen + dark surround + twin wipers
    pane(bus, W - 0.12, 1.18, 0.05, frame, 0, 1.66, front + 0.015, -0.04);
    pane(bus, W - 0.22, 1.06, 0.04, tint, 0, 1.66, front + 0.032, -0.04);
    pane(bus, 0.68, 0.025, 0.03, frame, -0.35, 1.18, front + 0.062, 0);
    pane(bus, 0.68, 0.025, 0.03, frame, 0.35, 1.18, front + 0.062, 0);

    // Upper-deck panoramic windscreen + integrated black destination blind housing at bottom of upper glass
    pane(bus, W - 0.12, 1.52, 0.05, frame, 0, 3.26, front - 0.045, -0.05);
    pane(bus, W - 0.22, 1.02, 0.04, tint, 0, 3.44, front - 0.025, -0.05);
    const dest = fleetLabel(route, 1.56, '#101214', '#ffb820');
    dest.position.set(0, 2.74, front + 0.015);
    dest.rotation.x = -0.05;
    bus.add(dest);

    // Shaped lower front fascia: bumper, recessed grille slats, headlight clusters, indicators, plate
    pane(bus, W - 0.04, 0.18, 0.12, bumper, 0, 0.54, front + 0.04);
    pane(bus, 1.12, 0.24, 0.04, grille, 0, 0.84, front + 0.03);
    for (const gy of [0.78, 0.84, 0.9]) {
      pane(bus, 1.04, 0.02, 0.03, mat(0x50565c, { roughness: 0.4 }), 0, gy, front + 0.045);
    }
    addPlate(bus, 0.46, 0.11, 0, 0.58, front + 0.105, false);
    const lamp = lampMat();
    const tail = mat(0xe53935, { emissive: 0xb71c1c, emissiveIntensity: 0.45 });
    for (const sx of [-1, 1]) {
      // Sculpted headlight housing + lamp + amber turn indicator
      pane(bus, 0.44, 0.2, 0.05, frame, sx * 0.84, 0.86, front + 0.03);
      pane(bus, 0.26, 0.13, 0.04, lamp, sx * 0.78, 0.86, front + 0.05);
      pane(bus, 0.11, 0.12, 0.04, amber, sx * 0.98, 0.86, front + 0.05);
      // High-mounted bus wing mirrors on stalks
      bus.add(box(0.04, 0.04, 0.26, frame, sx * (W / 2 + 0.08), 2.18, front - 0.08));
      bus.add(box(0.11, 0.38, 0.14, frame, sx * (W / 2 + 0.12), 2.02, front + 0.04));
      // Rear vertical tail-light cluster (red brake + amber indicator + reverse)
      pane(bus, 0.16, 0.52, 0.04, frame, sx * 0.96, 1.08, -front - 0.04);
      pane(bus, 0.11, 0.22, 0.04, tail, sx * 0.96, 1.18, -front - 0.055);
      pane(bus, 0.11, 0.14, 0.04, amber, sx * 0.96, 0.96, -front - 0.055);
    }

    // REAR: upper window, integrated rear route display, engine louvres, rear bumper & yellow HK plate
    pane(bus, W - 0.24, 1.06, 0.05, frame, 0, 3.24, -front - 0.04);
    pane(bus, W - 0.34, 0.94, 0.04, tint, 0, 3.24, -front - 0.055);
    const destRear = fleetLabel(route, 0.92, '#101214', '#ffb820');
    destRear.position.set(0, 3.92, -front - 0.06);
    destRear.rotation.y = Math.PI;
    bus.add(destRear);
    pane(bus, W - 0.6, 0.55, 0.04, grille, 0, 1.28, -front - 0.04);
    pane(bus, W - 0.06, 0.18, 0.1, bumper, 0, 0.54, -front - 0.04);
    addPlate(bus, 0.46, 0.11, 0, 0.72, -front - 0.06, true, true);

    // Iconic 3-axle KMB double-decker wheels + wheel arches
    const axleZs = [front - 1.85, -front + 2.55, -front + 1.35];
    addWheelArches(bus, W / 2, axleZs, 0.5);
    addAxles(bus, [-W / 2 - 0.02, W / 2 + 0.02], axleZs, 0.48, 0.24);
    const shade = contactDisc(1.38, 4.9);
    shade.position.y = 0.08;
    bus.add(shade);
    return bus;
  }

  // Champagne single-decker (Enviro200 / 272A): shaped bus fascia, integrated destination blind, large glazing.
  function makeSingleBus(route) {
    const bus = new THREE.Group();
    const paint = mat(0xcfb98b, { roughness: 0.38, metalness: 0.1 });
    const roofPaint = mat(0xdccaa2, { roughness: 0.42 });
    const skirt = mat(0x202428, { roughness: 0.72 });
    const frame = mat(0x141a20, { roughness: 0.34, metalness: 0.28 });
    const bumper = mat(0x282d32, { roughness: 0.48, metalness: 0.2 });
    const grille = mat(0x181c20, { roughness: 0.55 });
    const amber = mat(0xb36712, { roughness: .3 });
    const tint = busGlass();
    const L = 8.6;
    const W = 2.38;
    const front = L / 2; // 4.30

    const shell = new THREE.Shape();
    shell.moveTo(-front + 0.16, 0.44);
    boardingDoor(bus, shell, W, front - 1.16, front - .33, .44, 2.36, paint, [.96, .84, front]);
    shell.lineTo(front - 0.24, 0.44);
    shell.quadraticCurveTo(front - 0.04, 0.48, front - 0.04, 0.92);
    shell.lineTo(front - 0.12, 2.65);
    shell.quadraticCurveTo(front - 0.18, 2.98, front - 0.56, 3.04);
    shell.lineTo(-front + 0.46, 3.04);
    shell.quadraticCurveTo(-front + 0.06, 2.98, -front + 0.02, 2.55);
    shell.lineTo(-front + 0.02, 0.85);
    shell.quadraticCurveTo(-front + 0.04, 0.48, -front + 0.16, 0.44);
    bus.add(bodyFromProfile(shell, W, paint, 0, 0, 0, 0.06));

    // Roof + compact AC pod
    const roof = box(W - 0.26, 0.06, L - 1.1, roofPaint, 0, 3.1, -0.04);
    roof.userData.noCast = true;
    bus.add(roof);
    const acPod = box(W - 0.76, 0.16, 2.2, mat(0xd8d2c4, { roughness: 0.5 }), 0, 3.18, -0.35);
    acPod.userData.noCast = true;
    bus.add(acPod);

    sillBand(bus, W + .02, .22, L - .5, skirt, .56, -.02);

    // Large continuous side glazing
    sidePanes(bus, 1.84, 1.12, -3.15, 2.95, 0.88, W / 2, tint, frame, 0.92);

    // Integrated front windscreen + flush top destination display (matching 272A in pti.jpg)
    pane(bus, W - 0.12, 1.64, 0.05, frame, 0, 1.94, front - 0.02, -0.06);
    pane(bus, W - 0.22, 1.14, 0.04, tint, 0, 1.74, front + 0.005, -0.06);
    const dest = fleetLabel(route, 1.44, '#101214', '#ffb820');
    dest.position.set(0, 2.52, front - 0.025);
    dest.rotation.x = -0.06;
    bus.add(dest);
    pane(bus, 0.64, 0.024, 0.03, frame, -0.34, 1.22, front + 0.05, 0);
    pane(bus, 0.64, 0.024, 0.03, frame, 0.34, 1.22, front + 0.05, 0);

    // Shaped lower front fascia, grille, headlight clusters, bumper & plate
    pane(bus, W - 0.04, 0.16, 0.12, bumper, 0, 0.52, front + 0.04);
    pane(bus, 1.02, 0.22, 0.04, grille, 0, 0.82, front + 0.03);
    addPlate(bus, 0.44, 0.1, 0, 0.55, front + 0.105, false);
    const lamp = lampMat();
    const tail = mat(0xe53935, { emissive: 0xb71c1c, emissiveIntensity: 0.45 });
    for (const sx of [-1, 1]) {
      pane(bus, 0.42, 0.18, 0.05, frame, sx * 0.82, 0.84, front + 0.03);
      pane(bus, 0.25, 0.12, 0.04, lamp, sx * 0.76, 0.84, front + 0.05);
      pane(bus, 0.1, 0.11, 0.04, amber, sx * 0.96, 0.84, front + 0.05);
      bus.add(box(0.04, 0.04, 0.22, frame, sx * (W / 2 + 0.07), 2.1, front - 0.08));
      bus.add(box(0.1, 0.34, 0.12, frame, sx * (W / 2 + 0.11), 1.96, front + 0.02));
      pane(bus, 0.15, 0.44, 0.04, frame, sx * 0.94, 1.0, -front - 0.04);
      pane(bus, 0.1, 0.2, 0.04, tail, sx * 0.94, 1.08, -front - 0.055);
      pane(bus, 0.1, 0.12, 0.04, amber, sx * 0.94, 0.88, -front - 0.055);
    }

    // Rear window, engine grille & yellow plate
    pane(bus, W - 0.28, 0.9, 0.05, frame, 0, 1.88, -front - 0.04);
    pane(bus, W - 0.38, 0.8, 0.04, tint, 0, 1.88, -front - 0.055);
    pane(bus, W - 0.06, 0.16, 0.1, bumper, 0, 0.52, -front - 0.04);
    addPlate(bus, 0.44, 0.1, 0, 0.68, -front - 0.06, true, true);

    const axleZs = [front - 1.65, -front + 1.55];
    addWheelArches(bus, W / 2, axleZs, 0.47);
    addAxles(bus, [-W / 2 - 0.02, W / 2 + 0.02], axleZs, 0.45, 0.22);
    const shade = contactDisc(1.28, 3.85);
    shade.position.y = 0.08;
    bus.add(shade);
    return bus;
  }

  // Hong Kong Green Public Light Bus (Toyota Coaster): cream body, shallow emerald-green roof dome,
  // large panoramic side windows, compact rounded van nose, recessed destination sign.
  function makeMinibus(route = '807A') {
    const van = new THREE.Group();
    const cream = mat(0xf5f2e9, { roughness: 0.4 });
    const green = mat(0x1ea866, { roughness: 0.36, metalness: 0.06 });
    const greenBand = mat(0x198f54, { roughness: 0.4 });
    const frame = mat(0x1a2420, { roughness: 0.38, metalness: 0.22 });
    const grilleMat = mat(0x464e4a, { roughness: 0.45, metalness: 0.3 });
    const amber = mat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.3 });
    const tint = busGlass();
    const L = 6.2;
    const W = 2.0;
    const front = L / 2; // 3.10

    // Main cream body from sill (0.42) up to upper window header (2.02) — true Toyota Coaster height
    const shell = new THREE.Shape();
    shell.moveTo(-front + 0.14, 0.42);
    boardingDoor(van, shell, W, .46, 1.34, .42, 1.93, cream);
    shell.lineTo(front - 0.22, 0.42);
    shell.quadraticCurveTo(front - 0.02, 0.46, front - 0.02, 0.88);
    shell.lineTo(front - 0.06, 1.12);
    shell.lineTo(front - 0.34, 2.02);
    shell.lineTo(-front + 0.14, 2.02);
    shell.quadraticCurveTo(-front + 0.02, 1.94, -front + 0.02, 1.65);
    shell.lineTo(-front + 0.02, 0.78);
    shell.quadraticCurveTo(-front + 0.04, 0.46, -front + 0.14, 0.42);
    van.add(bodyFromProfile(shell, W, cream, 0, 0, 0, 0.045));

    // Shallow, sleek emerald-green roof dome (y = 2.00..2.40 — ~0.40m tall, matching pti.jpg!)
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-front + 0.12, 1.98);
    roofShape.lineTo(front - 0.32, 1.98);
    roofShape.quadraticCurveTo(front - 0.36, 2.34, front - 0.78, 2.38);
    roofShape.lineTo(-front + 0.46, 2.38);
    roofShape.quadraticCurveTo(-front + 0.08, 2.34, -front + 0.06, 2.06);
    roofShape.lineTo(-front + 0.12, 1.98);
    van.add(bodyFromProfile(roofShape, W - 0.04, green, 0, 0, 0, 0.04));

    // Green lower sill stripe & green front/rear bumpers
    sillBand(van, W + .02, .18, L - .4, greenBand, .51, -.02);
    const frontBumper = box(W + 0.02, 0.18, 0.14, greenBand, 0, 0.51, front - 0.01);
    frontBumper.userData.noCast = true;
    van.add(frontBumper);
    const rearBumper = box(W + 0.02, 0.18, 0.12, greenBand, 0, 0.51, -front + 0.01);
    rearBumper.userData.noCast = true;
    van.add(rearBumper);

    // Large panoramic side windows (h = 0.78, y = 1.54 — dominating the upper body like real Coasters!)
    sidePanes(van, 1.54, 0.78, -2.25, 1.85, 0.78, W / 2 - 0.005, tint, frame, 0.92);

    // Sloped wide front windshield flush with the raked A-pillars
    pane(van, W - 0.14, 0.88, 0.05, frame, 0, 1.56, front - 0.17, -0.28);
    pane(van, W - 0.24, 0.78, 0.04, tint, 0, 1.56, front - 0.15, -0.28);

    // Recessed destination sign tucked cleanly into the mint-green forehead
    pane(van, 1.14, 0.26, 0.05, frame, 0, 2.18, front - 0.30, -0.22);
    const dest = fleetLabel(route, 1.04, '#141a16', '#ffca49');
    dest.scale.y *= .58;
    dest.position.set(0, 2.18, front - 0.265);
    dest.rotation.x = -0.22;
    van.add(dest);

    // Compact Toyota Coaster nose: silver/dark horizontal grille, rectangular headlights + amber indicators, plate
    pane(van, 0.86, 0.16, 0.04, grilleMat, 0, 0.82, front + 0.02);
    pane(van, 0.78, 0.024, 0.03, mat(0xd0d6d2, { metalness: 0.4, roughness: 0.3 }), 0, 0.82, front + 0.038);
    addPlate(van, 0.38, 0.09, 0, 0.53, front + 0.068, false);
    const lamp = lampMat();
    const tail = mat(0xd32f2f, { emissive: 0x8a1818, emissiveIntensity: 0.45 });
    for (const sx of [-1, 1]) {
      pane(van, 0.34, 0.16, 0.05, frame, sx * 0.68, 0.82, front + 0.015);
      pane(van, 0.21, 0.12, 0.04, lamp, sx * 0.63, 0.82, front + 0.035);
      pane(van, 0.09, 0.11, 0.04, amber, sx * 0.79, 0.82, front + 0.035);
      // Coaster wing mirrors on slim stalks
      van.add(box(0.03, 0.03, 0.18, frame, sx * (W / 2 + 0.06), 1.62, front - 0.45));
      van.add(box(0.08, 0.26, 0.1, frame, sx * (W / 2 + 0.1), 1.48, front - 0.36));
      // Rear vertical tail-lights
      pane(van, 0.14, 0.36, 0.04, frame, sx * 0.8, 0.92, -front - 0.025);
      pane(van, 0.1, 0.18, 0.04, tail, sx * 0.8, 0.98, -front - 0.04);
      pane(van, 0.1, 0.1, 0.04, amber, sx * 0.8, 0.82, -front - 0.04);
    }

    // Rear window & yellow HK rear plate
    pane(van, W - 0.26, 0.66, 0.05, frame, 0, 1.54, -front - 0.025);
    pane(van, W - 0.36, 0.56, 0.04, tint, 0, 1.54, -front - 0.04);
    addPlate(van, 0.38, 0.09, 0, 0.72, -front - 0.04, true, true);

    const axleZs = [front - 1.25, -front + 1.15];
    addWheelArches(van, W / 2, axleZs, 0.4);
    addAxles(van, [-W / 2 + 0.04, W / 2 - 0.04], axleZs, 0.38, 0.2);
    const shade = contactDisc(1.12, 2.8);
    shade.position.y = 0.08;
    van.add(shade);
    return van;
  }

  // Hong Kong Toyota Crown Comfort taxi: true 3-box sedan (distinct flat bonnet, tall glazed
  // 4-door greenhouse with silver roof & TAXI sign, distinct rear boot).
  function makeTaxi(isGreen) {
    const taxi = new THREE.Group();
    const paint = mat(isGreen ? 0x168a46 : 0xc81e24, { roughness: 0.3, metalness: 0.14 });
    const silver = mat(0xe2e8ec, { roughness: 0.24, metalness: 0.48 });
    const chrome = mat(0xd8e0e6, { roughness: 0.2, metalness: 0.65 });
    const grille = mat(0x202528, { roughness: 0.42, metalness: 0.3 });
    const frame = mat(0x161c20, { roughness: 0.38, metalness: 0.25 });
    const amber = mat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.3 });
    const tint = busGlass();
    const W = 1.72;
    const front = 2.30; // L = 4.60

    // 1. Lower 3-box sedan body ONLY (y = 0.30..0.90): clear horizontal bonnet + cabin waist + rear boot
    const lowerBody = new THREE.Shape();
    lowerBody.moveTo(-front + 0.14, 0.30);
    lowerBody.lineTo(front - 0.14, 0.30);
    lowerBody.quadraticCurveTo(front - 0.02, 0.34, front - 0.02, 0.66);
    lowerBody.quadraticCurveTo(front - 0.04, 0.80, front - 0.18, 0.82); // nose brow
    lowerBody.lineTo(0.84, 0.89); // long flat bonnet back to windscreen cowl
    lowerBody.lineTo(-1.38, 0.90); // cabin waist beltline
    lowerBody.lineTo(-front + 0.14, 0.86); // distinct rear boot deck
    lowerBody.quadraticCurveTo(-front + 0.02, 0.82, -front + 0.02, 0.64);
    lowerBody.lineTo(-front + 0.04, 0.38);
    lowerBody.quadraticCurveTo(-front + 0.06, 0.31, -front + 0.14, 0.30);
    taxi.add(bodyFromProfile(lowerBody, W, paint, 0, 0, 0, 0.035));

    // 2. Separate tapered 4-door passenger cabin greenhouse (y = 0.88..1.48, narrower than lower body)
    const cabinW = W - 0.22; // 1.50m wide greenhouse
    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-1.36, 0.86);
    cabinShape.lineTo(0.82, 0.86);
    cabinShape.lineTo(0.42, 1.46); // crisp raked front A-pillar
    cabinShape.lineTo(-1.02, 1.46); // flat Crown Comfort roofline
    cabinShape.lineTo(-1.36, 0.86); // crisp raked rear C-pillar
    taxi.add(bodyFromProfile(cabinShape, cabinW, frame, 0, 0, 0, 0.025));

    // Silver roof panel + painted silver A/C-pillar roof crown (iconic HK taxi two-tone look)
    const roofCap = box(cabinW - 0.02, 0.065, 1.48, silver, 0, 1.495, -0.30);
    roofCap.userData.noCast = true;
    taxi.add(roofCap);

    // Large, unmistakable front windshield & rear backlight sitting cleanly on the raked greenhouse
    pane(taxi, cabinW - 0.12, 0.66, 0.04, tint, 0, 1.18, 0.64, -0.58);
    pane(taxi, cabinW - 0.14, 0.62, 0.04, tint, 0, 1.18, -1.21, 0.52);

    // Tall 4-door side glazing with slim B-pillar, front/rear door separation & side mirrors
    for (const sx of [-1, 1]) {
      // Front & rear side windows flush on greenhouse sides
      pane(taxi, 0.04, 0.48, 0.68, tint, sx * (cabinW / 2 + 0.018), 1.17, 0.05);
      pane(taxi, 0.04, 0.48, 0.72, tint, sx * (cabinW / 2 + 0.018), 1.17, -0.68);
      // Slim B-pillar divider & door seam line
      pane(taxi, 0.045, 0.52, 0.055, frame, sx * (cabinW / 2 + 0.022), 1.17, -0.31);
      // Classic HK Crown Comfort side mirrors
      taxi.add(box(0.12, 0.075, 0.13, frame, sx * (W / 2 + 0.04), 0.98, 0.62));
      // Subtle chrome door handles
      pane(taxi, 0.025, 0.025, 0.12, chrome, sx * (W / 2 + 0.015), 0.78, 0.02);
      pane(taxi, 0.025, 0.025, 0.12, chrome, sx * (W / 2 + 0.015), 0.78, -0.68);
    }

    // Chrome/silver front & rear bumpers, radiator grille, headlights, indicators, taillights & plates
    pane(taxi, W + 0.02, 0.14, 0.14, chrome, 0, 0.42, front + 0.02);
    pane(taxi, W + 0.02, 0.14, 0.12, chrome, 0, 0.42, -front - 0.01);
    pane(taxi, 0.72, 0.2, 0.04, chrome, 0, 0.64, front + 0.02);
    pane(taxi, 0.64, 0.15, 0.04, grille, 0, 0.64, front + 0.032);
    addPlate(taxi, 0.36, 0.085, 0, 0.43, front + 0.095, false);
    addPlate(taxi, 0.36, 0.085, 0, 0.62, -front - 0.035, true, true);

    const lamp = lampMat();
    const tail = mat(0xe53935, { emissive: 0xb71c1c, emissiveIntensity: 0.5 });
    for (const sx of [-1, 1]) {
      // Rectangular Crown Comfort headlight + amber outer indicator
      pane(taxi, 0.34, 0.16, 0.04, frame, sx * 0.58, 0.64, front + 0.02);
      pane(taxi, 0.22, 0.12, 0.04, lamp, sx * 0.54, 0.64, front + 0.035);
      pane(taxi, 0.09, 0.12, 0.04, amber, sx * 0.70, 0.64, front + 0.035);
      // Horizontal rear tail-light cluster
      pane(taxi, 0.34, 0.14, 0.04, frame, sx * 0.58, 0.66, -front - 0.02);
      pane(taxi, 0.22, 0.11, 0.04, tail, sx * 0.54, 0.66, -front - 0.035);
      pane(taxi, 0.09, 0.11, 0.04, amber, sx * 0.70, 0.66, -front - 0.035);
    }

    // Illuminated white TAXI roof sign
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 256;
    signCanvas.height = 96;
    const signCtx = signCanvas.getContext('2d');
    signCtx.fillStyle = '#f8f8f5';
    signCtx.fillRect(0, 0, 256, 96);
    signCtx.fillStyle = '#181818';
    signCtx.textAlign = 'center';
    signCtx.textBaseline = 'middle';
    signCtx.font = 'bold 64px ' + FONT;
    signCtx.fillText('TAXI', 128, 52);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const roofSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.14, 0.18),
      new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })
    );
    roofSign.position.set(0, 1.59, -0.24);
    roofSign.userData.noCast = true;
    taxi.add(roofSign);

    const axleZs = [1.38, -1.36];
    addWheelArches(taxi, W / 2, axleZs, 0.33);
    addAxles(taxi, [-W / 2 + 0.06, W / 2 - 0.06], axleZs, 0.31, 0.17);
    const shade = contactDisc(0.95, 2.05);
    shade.position.y = 0.08;
    taxi.add(shade);
    return taxi;
  }
  function park(obj, x, z, yaw) {
    obj.position.set(x, 0.06, z);
    obj.rotation.y = yaw;
    geo.add(obj);
  }
  function onRoad(obj, u, lateral) {
    placeOnPath(obj, BUS_LOOP, roadLen * u, lateral);
    obj.position.y = 0.06;
    geo.add(obj);
  }
  if (interactive) {
    // Every bay has a through lane. Shelters sit on the left of the
    // westbound vehicles, leaving the station end clear for the crossings.
    const vehicles = fleet.map(({profile,wheelbase,route},i) => {
      const taxi = profile >= 4;
      const vehicle = taxi ? makeTaxi(profile === 5) :
        profile === 0 ? makeDeckBus(route,'red') :
        profile === 1 ? makeMinibus(route) :
        profile === 2 ? makeDeckBus(route,'kmb') : makeSingleBus(route);
      vehicle.name = 'interchange-' + (taxi ? 'taxi-' : 'bus-') + i;
      vehicle.userData.taxi = taxi;
      vehicle.userData.route = route;
      vehicle.userData.wheelbase = wheelbase;
      vehicle.scale.setScalar(.55);
      geo.add(vehicle);
      return vehicle;
    });
    g.userData.interchange = createInterchange(vehicles);

    buildForecourt(geo, g.userData.paving, { extrudeFootprint, mat, cartoonTree, makeNoiseCanvas });
  } else {
    // South leg, beside the covered walk and Cheng Yu Tung. Same stations as before.
    onRoad(makeDeckBus('87K', 'kmb'), 0.70, -0.05);
    onRoad(makeDeckBus('272K', 'kmb'), 0.55, 0.05);
    // Foreground of the curving bus road.
    onRoad(makeDeckBus('289', 'kmb'), 0.10, -0.12);
    // Green double-decker on the east leg, the one beside the Hyatt in the photos.
    onRoad(makeDeckBus('87K', 'green'), 0.46, 0.1);
    // Green minibuses queued on the hospital side of the north leg.
    for (const u of [0.17, 0.225, 0.28, 0.335]) onRoad(makeMinibus(), u, 3.2);
    // Minibus rank inside the terminus, west of the bays.
    park(makeMinibus(), -3.2, 14.2, Math.PI / 2);
    park(makeMinibus(), -3.2, 17.6, Math.PI / 2);
    park(makeMinibus(), -3.2, 21.0, Math.PI / 2);
    // Red urban taxis and green New Territories taxis along the island kerb.
    onRoad(makeTaxi(false), 0.20, -3.05);
    onRoad(makeTaxi(true), 0.232, -3.05);
    onRoad(makeTaxi(false), 0.264, -3.05);
    onRoad(makeTaxi(true), 0.296, -3.05);
    park(makeTaxi(false), 22.4, 15.6, Math.PI / 2);
    park(makeTaxi(true), 22.4, 18.8, Math.PI / 2);

    // Covered bays on the island inside the loop. Buses nose west, shelter on the north side.
    const bayPaint = mat(0xf4f7f5, { roughness: 0.5 });
    const bayZs = [14.0, 17.5, 21.0];
    bayZs.forEach((z, i) => {
      const line = box(12.4, 0.02, 0.08, bayPaint, 8.2, 0.16, z - 1.7);
      line.userData.noCast = true;
      geo.add(line);
      park(makeDeckBus(['87K', '272K', '289'][i], 'kmb'), 8.4, z, -Math.PI / 2);
    });
    park(makeSingleBus('82K'), 8.4, 24.4, -Math.PI / 2);
    const bayEnd = box(12.4, 0.02, 0.08, bayPaint, 8.2, 0.16, 25.9);
    bayEnd.userData.noCast = true;
    geo.add(bayEnd);

    const shelter = new THREE.Group();
    const roofMat = mat(0xd5e4dc, { roughness: 0.38, metalness: 0.16 });
    const postMat = mat(0xc5ccd2, { roughness: 0.35, metalness: 0.5 });
    shelter.add(box(16.5, 0.08, 2.5, roofMat, 0, 3.05, 0));
    const fascia = box(16.5, 0.16, 0.08, mat(0xeef3f0, { roughness: 0.4, metalness: 0.2 }), 0, 2.92, 1.2);
    fascia.userData.noCast = true;
    shelter.add(fascia);
    for (const px of [-7.6, -3.8, 0, 3.8, 7.6]) {
      shelter.add(box(0.1, 3.0, 0.1, postMat, px, 1.5, -0.95));
      shelter.add(box(0.1, 3.0, 0.1, postMat, px, 1.5, 0.95));
    }
    shelter.add(box(16.2, 0.05, 0.04, postMat, 0, 0.95, 1.15));
    shelter.add(box(16.2, 0.04, 0.04, postMat, 0, 0.55, 1.15));
    const routes = ['87K', '272K', '289', '82K'];
    routes.forEach((route, i) => {
      const plate = fleetLabel(route, 1.15, '#0b3d2e', '#f4f7f2');
      plate.position.set(-6.2 + i * 4.1, 2.55, -1.28);
      plate.rotation.y = Math.PI;
      shelter.add(plate);
    });
    shelter.position.set(8.2, 0, 11.35);
    geo.add(shelter);
    const islandKerb = box(16.8, 0.14, 0.28, mat(0xd7dbde, { roughness: 0.7 }), 8.2, 0.12, 12.55);
    islandKerb.userData.noCast = true;
    geo.add(islandKerb);

    const totemN = signPlane(['馬料水巴士總站', 'Bus Terminus'], 6.4, {
      bg: '#0b3d2e', color: '#f4f7f2', canvasWidth: 1600, canvasHeight: 560,
    });
    totemN.position.set(-1.4, 3.3, 16.55);
    geo.add(totemN);
    const totemS = signPlane(['馬料水巴士總站', 'Bus Terminus'], 6.4, {
      bg: '#0b3d2e', color: '#f4f7f2', canvasWidth: 1600, canvasHeight: 560,
    });
    totemS.rotation.y = 0;
    totemS.position.set(-1.4, 3.3, 16.7);
    geo.add(totemS);
    geo.add(box(0.12, 3.2, 0.12, mat(0xd5dadc, { metalness: 0.4, roughness: 0.4 }), -4.4, 1.6, 16.62));
    geo.add(box(0.12, 3.2, 0.12, mat(0xd5dadc, { metalness: 0.4, roughness: 0.4 }), 1.6, 1.6, 16.62));

    // Yellow box on the island apron, the junction paint in front of the bays.
    const yellow = mat(0xf0c400, { roughness: 0.45, emissive: 0xc9a000, emissiveIntensity: 0.25 });
    for (let i = -3; i <= 3; i++) {
      const stripe = box(7.2, 0.015, 0.1, yellow, 1.2, 0.155, 26.2 + i * 0.7);
      stripe.userData.noCast = true;
      geo.add(stripe);
    }
    for (const binX of [3.6, 12.8]) {
      const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.85, 16), mat(0xe36a12, { roughness: 0.55 }));
      bin.position.set(binX, 0.48, 12.7);
      bin.castShadow = true;
      geo.add(bin);
    }

  }

  // Keep the close-up hospital and adjoining road with the station
  // backdrop. The campus view has its own surveyed tower and drive.
  const hospitalStart = geo.children.length;
  // CUHK Medical Centre. The podium footprint stays where revision 61 put it,
  // clear of Chak Cheung Street and the bus interchange. The glass above is
  // one wide hospital, not two towers.
  const dark = mat(0x243038, { roughness: 0.55 });
  const stone = mat(0xa7adb2, { roughness: 0.84, metalness: 0.04 });
  const groove = mat(0x8a9298, { roughness: 0.8 });
  // The towers stand on this base. The northwest corner is a solid rounded
  // podium. The southwest corner, toward the bus interchange, is the entrance.
  geo.add(box(30, 10, 33, stone, 33, 5, -25.5));
  geo.add(box(12, 10, 12, stone, 12, 5, -24));
  geo.add(box(8, 10, 4.2, stone, 10, 5, -16.1));
  geo.add(box(3.5, 10, 9, stone, 16.25, 5, -13.5));
  const podiumGlass = mat(0x1a3c44, { roughness: 0.16, metalness: 0.35, envMapIntensity: 0.8 });
  const podiumBand = box(24, 1.4, 0.16, podiumGlass, 34, 7.5, -41.85);
  podiumBand.userData.noCast = true;
  geo.add(podiumBand);
  const podiumBandS = box(28, 1.5, 0.16, podiumGlass, 32, 7.8, -9.1);
  podiumBandS.userData.noCast = true;
  geo.add(podiumBandS);
  // Foreground north corner: solid stone from the ground to the deck.
  const cornerCx = 16;
  const cornerCz = -32;
  const cornerTheta = Math.PI * 0.90;
  const cornerSweep = Math.PI * 0.70;
  const northWall = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11, 7.35, 48, 1, false, cornerTheta, cornerSweep),
    stone
  );
  northWall.name = 'mc-podium-corner';
  northWall.position.set(cornerCx, 6.28, cornerCz);
  northWall.castShadow = true;
  geo.add(northWall);
  const podiumBaseGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(11.02, 11.02, 2.4, 40, 1, true, cornerTheta, cornerSweep),
    mat(0x243e48, { roughness: 0.18, metalness: 0.32, side: THREE.DoubleSide })
  );
  podiumBaseGlass.position.set(cornerCx, 1.32, cornerCz);
  podiumBaseGlass.userData.noCast = true;
  geo.add(podiumBaseGlass);
  for (let y = 2.95; y < 9.5; y += 0.78) {
    const line = box(18.5, 0.12, 0.12, groove, 38.2, y, -42.1);
    line.userData.noCast = true;
    geo.add(line);
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(11.1, 11.1, 0.07, 40, 1, true, cornerTheta, cornerSweep),
      groove
    );
    ring.position.set(cornerCx, y, cornerCz);
    ring.userData.noCast = true;
    geo.add(ring);
  }
  // Curved grey roof. Same parapet and panel joints as revision 58, on the
  // deck that now sits at the Medical Centre corner.
  const podiumRoof = makeNoiseCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b3b7b8';
    ctx.fillRect(0, 0, w, h);
    const shade = ctx.createLinearGradient(0, 0, w, h);
    shade.addColorStop(0, 'rgba(255,255,255,0.16)');
    shade.addColorStop(1, 'rgba(50, 54, 58, 0.18)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(72, 76, 80, 0.55)';
    ctx.lineWidth = 4;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo((i * w) / 4, 8);
      ctx.lineTo((i * w) / 4, h - 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8, (i * h) / 4);
      ctx.lineTo(w - 8, (i * h) / 4);
      ctx.stroke();
    }
  });
  const podiumRoofMat = new THREE.MeshStandardMaterial({
    map: podiumRoof, color: 0xffffff, roughness: 0.9, metalness: 0.02,
  });
  const curvedCap = new THREE.Mesh(new THREE.CircleGeometry(10.82, 48), podiumRoofMat);
  curvedCap.rotation.x = -Math.PI / 2;
  curvedCap.position.set(cornerCx, 10.04, cornerCz);
  curvedCap.userData.noCast = true;
  geo.add(curvedCap);
  const curvedLip = new THREE.Mesh(
    new THREE.CylinderGeometry(11.16, 11.16, 0.32, 40, 1, true, cornerTheta, cornerSweep),
    mat(0xc6cbce, { roughness: 0.58, side: THREE.DoubleSide })
  );
  curvedLip.position.set(cornerCx, 10.16, cornerCz);
  curvedLip.userData.noCast = true;
  geo.add(curvedLip);
  // Southwest entrance, at the Medical Centre corner that faces the bus
  // interchange and University Station. Thick banded fascia, recessed dark
  // glass, a framed door, and upright piers. No signs.
  const swCx = 10;
  const swCz = -12;
  const swTheta0 = Math.PI * 1.35;
  const swSweep = Math.PI * 0.77;
  const doorTheta = Math.PI * 1.72;
  const doorGap = 0.36;
  const bandStone = [0x9aa3a8, 0xb7bec2, 0x8e989e, 0xa8b0b4];
  const bandRadius = [9.32, 9.58, 9.32, 9.62];
  const bandY = [7.08, 7.82, 8.52, 9.26];
  const bandH = [0.68, 0.58, 0.68, 0.7];
  for (let i = 0; i < 4; i++) {
    const course = new THREE.Mesh(
      new THREE.CylinderGeometry(bandRadius[i], bandRadius[i], bandH[i], 40, 1, true, swTheta0, swSweep),
      mat(bandStone[i], { roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide })
    );
    course.position.set(swCx, bandY[i], swCz);
    course.castShadow = true;
    if (i === 0) course.name = 'mc-podium-entrance';
    geo.add(course);
  }
  const swSoffit = new THREE.Mesh(
    new THREE.CircleGeometry(8.95, 40, swTheta0 - Math.PI / 2, swSweep),
    mat(0xa7abad, { roughness: 0.9, side: THREE.DoubleSide })
  );
  swSoffit.rotation.x = -Math.PI / 2;
  swSoffit.position.set(swCx, 6.7, swCz);
  swSoffit.userData.noCast = true;
  geo.add(swSoffit);
  const entryGlass = glassMat({ color: 0x1a242c, opacity: 0.82, extra: { roughness: 0.16, metalness: 0.18, depthWrite: true } });
  for (const [start, sweep] of [
    [swTheta0, doorTheta - doorGap - swTheta0],
    [doorTheta + doorGap, swTheta0 + swSweep - (doorTheta + doorGap)],
  ]) {
    const pane = new THREE.Mesh(
      new THREE.CylinderGeometry(8.35, 8.35, 6.35, 32, 1, true, start, Math.max(0.05, sweep)),
      entryGlass
    );
    pane.position.set(swCx, 3.28, swCz);
    pane.userData.noCast = true;
    geo.add(pane);
  }
  const mullion = mat(0x8d9498, { metalness: 0.4, roughness: 0.4 });
  for (let a = swTheta0 + 0.12; a < swTheta0 + swSweep - 0.08; a += 0.24) {
    const gap = Math.abs(a - doorTheta);
    if (gap < doorGap + 0.08) continue;
    const fin = box(0.08, 6.15, 0.1, mullion, swCx + Math.sin(a) * 8.5, 3.2, swCz + Math.cos(a) * 8.5);
    fin.userData.noCast = true;
    geo.add(fin);
  }
  const lobby = box(4.4, 6.2, 3.8, mat(0x14181c, { roughness: 0.94 }), 12.4, 3.15, -13.8);
  lobby.userData.noCast = true;
  geo.add(lobby);
  const entryFloor = box(5.2, 0.08, 4.2, mat(0xcfc6b8, { roughness: 0.9 }), 11.2, 0.08, -13.2);
  entryFloor.userData.noCast = true;
  geo.add(entryFloor);
  const frameMat = mat(0xf2f5f4, { roughness: 0.4, metalness: 0.08 });
  const jambR = 8.5;
  for (const side of [-1, 1]) {
    const a = doorTheta + side * 0.22;
    const jamb = box(0.28, 3.05, 0.32, frameMat, swCx + Math.sin(a) * jambR, 1.52, swCz + Math.cos(a) * jambR);
    jamb.rotation.y = doorTheta;
    geo.add(jamb);
  }
  const head = box(1.85, 0.24, 0.34, frameMat, swCx + Math.sin(doorTheta) * jambR, 3.02, swCz + Math.cos(doorTheta) * jambR);
  head.rotation.y = doorTheta;
  geo.add(head);
  const doorLeaf = box(1.28, 2.55, 0.1, mat(0x243038, { roughness: 0.35, metalness: 0.2 }), swCx + Math.sin(doorTheta) * 8.35, 1.32, swCz + Math.cos(doorTheta) * 8.35);
  doorLeaf.rotation.y = doorTheta;
  doorLeaf.userData.noCast = true;
  geo.add(doorLeaf);
  const swCap = new THREE.Mesh(new THREE.CircleGeometry(9.05, 40, swTheta0 - Math.PI / 2, swSweep), podiumRoofMat);
  swCap.rotation.x = -Math.PI / 2;
  swCap.position.set(swCx, 10.04, swCz);
  swCap.userData.noCast = true;
  geo.add(swCap);
  const swLip = new THREE.Mesh(
    new THREE.CylinderGeometry(9.72, 9.72, 0.34, 40, 1, true, swTheta0, swSweep),
    mat(0xc6cbce, { roughness: 0.58, side: THREE.DoubleSide })
  );
  swLip.position.set(swCx, 10.18, swCz);
  swLip.userData.noCast = true;
  geo.add(swLip);
  for (let k = 0; k < 5; k++) {
    const a = swTheta0 + 0.18 + k * (swSweep - 0.36) / 4;
    if (Math.abs(a - doorTheta) < 0.28) continue;
    geo.add(cartoonTree(swCx + Math.sin(a) * 7.5, 10.05, swCz + Math.cos(a) * 7.5, 0.46));
  }
  const podiumDeck = box(28.6, 0.05, 30.6, podiumRoofMat, 33.1, 10.04, -25.7);
  podiumDeck.userData.noCast = true;
  geo.add(podiumDeck);
  geo.add(box(30, 0.22, 0.16, mat(0x8e9498, { roughness: 0.58 }), 33, 10.12, -9.15));
  geo.add(box(0.16, 0.22, 31.4, mat(0x8e9498, { roughness: 0.58 }), 47.9, 10.12, -25.5));
  const terrace = mat(0x6c9a5c, { roughness: 0.92 });
  const bedN = box(18.4, 0.14, 1.35, terrace, 36.2, 10.2, -41.15);
  bedN.userData.noCast = true;
  geo.add(bedN);
  for (let x = 22.4; x <= 45.4; x += 2.3) geo.add(cartoonTree(x, 10.24, -41.05, 0.58));
  const rimBed = new THREE.Mesh(
    new THREE.RingGeometry(8.15, 10.7, 28, 1, cornerTheta - Math.PI / 2, cornerSweep),
    terrace,
  );
  rimBed.rotation.x = -Math.PI / 2;
  rimBed.position.set(cornerCx, 10.18, cornerCz);
  rimBed.userData.noCast = true;
  geo.add(rimBed);
  for (let k = 0; k < 22; k++) {
    const a = cornerTheta + 0.03 + k * (cornerSweep - 0.06) / 21;
    geo.add(cartoonTree(cornerCx + Math.sin(a) * 9.55, 10.28, cornerCz + Math.cos(a) * 9.55, 0.72));
  }
  for (let z = -39.2; z <= -23.4; z += 1.25) {
    const dz = z - cornerCz;
    const remain = 11 * 11 - dz * dz;
    if (remain < 6) continue;
    const rim = cornerCx - Math.sqrt(remain);
    for (const inset of [1.05, 2.15]) {
      const tx = rim + inset;
      if (tx > 7.2) continue;
      geo.add(cartoonTree(tx, 10.28, z, inset < 1.5 ? 0.7 : 0.58));
    }
  }
  const finMat = verticalFinMat(5);
  const finLow = verticalFinMat(4);
  const fin = mat(0xd7e2e6, { roughness: 0.32, metalness: 0.5 });
  const crownMat = mat(0x1b2430, { roughness: 0.45 });
  const coreMat = mat(0x2a3138, { roughness: 0.5 });
  const column = mat(0xf4f6f5, { roughness: 0.4 });
  const addQuiet = (mesh) => {
    mesh.userData.noCast = true;
    geo.add(mesh);
    return mesh;
  };
  // The glass sits close to the podium rim so the street terrace is a narrow planted edge.
  // The opening camera looks at the west face, so the fins, colonnade and signs sit there.
  const xW = 8.0;
  const xE = 46.2;
  const zN = -37.6;
  const zS = -24.6;
  const xC = (xW + xE) / 2;
  const zC = (zN + zS) / 2;
  const w = xE - xW;
  const d = zS - zN;
  const y0 = 10.22;
  const y1 = 17.2;
  const y2 = 18.05;
  const y3 = 25.25;
  const y4 = 26.7;
  const joint = verticalFinMat(4);
  joint.color.set(0x9eb4c4);
  const zJoint0 = -32.4;
  const zJoint1 = -29.8;
  const northD = zJoint0 - zN;
  const northZ = (zN + zJoint0) / 2;
  const southD = zS - zJoint1;
  const southZ = (zJoint1 + zS) / 2;
  const southW = 18.0;
  const southX = xW + southW / 2;
  addQuiet(box(w, y1 - y0, northD, finLow, xC, (y0 + y1) / 2, northZ));
  addQuiet(box(southW, y1 - y0, southD, finLow, southX, (y0 + y1) / 2, southZ));
  // Recessed darker glass in the joint, behind both wing faces.
  const jointW = w - 0.85;
  addQuiet(box(jointW, y4 - y0, zJoint1 - zJoint0 + 0.2, joint, xW + 0.85 + jointW / 2, (y0 + y4) / 2, (zJoint0 + zJoint1) / 2));
  addQuiet(box(1.15, 4.85, northD - 1.2, joint, xW + 0.9, y0 + 2.55, northZ));
  for (let z = zN + 0.7; z <= zJoint0 - 0.5; z += 1.25) geo.add(box(0.34, 4.65, 0.34, column, xW - 0.22, y0 + 2.42, z));
  geo.add(box(0.46, 0.24, northD - 0.8, column, xW - 0.08, y0 + 4.85, northZ));
  const mcLogo = mcFacadeMark();
  mcLogo.position.set(xW - 0.42, y0 + 3.55, southZ);
  mcLogo.rotation.y = -Math.PI / 2;
  geo.add(mcLogo);
  const mcLogoSouth = mcFacadeMark();
  // Campus and road photos place the facade mark toward the right of the lower finned face.
  mcLogoSouth.position.set(22.4, y0 + 3.35, zS + 0.36);
  mcLogoSouth.rotation.y = 0;
  geo.add(mcLogoSouth);
  const mcLogoNorth = mcFacadeMark();
  // Viewed from the north, screen right is -X, so the mark sits on the right of that face.
  mcLogoNorth.position.set(xC - 7.2, y0 + 3.35, zN - 0.36);
  mcLogoNorth.rotation.y = Math.PI;
  geo.add(mcLogoNorth);
  addQuiet(box(w, y2 - y1, northD, dark, xC, (y1 + y2) / 2, northZ));
  addQuiet(box(southW, y2 - y1, southD, dark, southX, (y1 + y2) / 2, southZ));
  const notch = box(1.15, 0.1, 2.6, terrace, xW - 0.05, y2 + 0.06, northZ);
  notch.userData.noCast = true;
  geo.add(notch);
  geo.add(cartoonTree(xW - 0.15, y2 + 0.12, northZ - 0.7, 0.22));
  geo.add(cartoonTree(xW - 0.1, y2 + 0.12, northZ + 0.7, 0.2));
  const wingY = (y2 + y3) / 2;
  const wingH = y3 - y2;
  addQuiet(box(w, wingH, northD, finMat, xC, wingY, northZ));
  addQuiet(box(southW, wingH, southD, finMat, southX, wingY, southZ));
  addQuiet(box(0.58, y4 - y3, northD - 1.4, crownMat, xW - 0.05, (y3 + y4) / 2, northZ));
  addQuiet(box(0.55, y4 - y3, southD - 0.6, crownMat, southX - southW / 2 - 0.05, (y3 + y4) / 2, southZ));
  addQuiet(box(w * 0.45, y4 - y3, 0.48, crownMat, xC - 2.2, (y3 + y4) / 2, zN + 0.16));
  // Dark south roof band, so the Jockey Club sign sits on the face the photos show.
  addQuiet(box(southW - 0.8, y4 - y3, 0.46, crownMat, southX, (y3 + y4) / 2, zS - 0.18));
  for (let z = zN + 0.4; z <= zJoint0 - 0.25; z += 0.46) {
    const blade = box(0.1, wingH - 0.3, 0.08, fin, xW - 0.18, wingY, z);
    blade.userData.noCast = true;
    geo.add(blade);
  }
  for (let z = zJoint1 + 0.35; z <= zS - 0.4; z += 0.48) {
    const blade = box(0.1, wingH - 0.3, 0.08, fin, southX - southW / 2 - 0.12, wingY, z);
    blade.userData.noCast = true;
    geo.add(blade);
  }
  const jockey = mcRoofBand('賽馬會醫療大樓', 'Jockey Club Clinical Tower', 8.2);
  jockey.position.set(southX, (y3 + y4) / 2, zS + 0.34);
  jockey.rotation.y = 0;
  geo.add(jockey);
  const liKaShing = mcRoofBand('李嘉誠醫療大樓', 'Li Ka Shing Medical Tower', 8.0);
  liKaShing.position.set(xC - 4.2, (y3 + y4) / 2, zN - 0.28);
  liKaShing.rotation.y = Math.PI;
  geo.add(liKaShing);
  const verticalName = mcVerticalName();
  // Road photo: left roof edge carries the name vertically.
  verticalName.position.set(xW - 0.38, (y3 + y4) / 2, zS - 2.05);
  verticalName.rotation.y = -Math.PI / 2;
  geo.add(verticalName);
  // Campus photo looks at the south face. The left roof edge carries the name in two lines.
  const edgeName = mcEdgeName();
  edgeName.position.set(xW + 2.15, (y3 + y4) / 2, zS + 0.36);
  edgeName.rotation.y = 0;
  edgeName.material.side = THREE.FrontSide;
  geo.add(edgeName);
  stationSlope.add(...geo.children.slice(hospitalStart));

  g.add(geo);

  // The entrance is part of the exterior in both aerial and Ground view.
  // Only the furnishings and inner rooms are hidden in the overview.
  addCytShell(g, foot);
  if (!interactive) addHyatt(g);
  const FZ = 53.7;
  function glassPaneLeaf(w, h, x, z, rotY) {
    const leaf = new THREE.Group();
    const pane = box(w, h, 0.04, glassMat({ color: 0x9fc9dc, opacity: 0.34, extra: { side: THREE.DoubleSide } }), 0, h / 2, 0);
    leaf.add(pane);
    const bw = 0.05;
    const frm = mat(0x3a4045, { metalness: 0.55, roughness: 0.38 });
    leaf.add(box(bw, h + 0.05, 0.05, frm, -w / 2, h / 2, 0.01));
    leaf.add(box(bw, h + 0.05, 0.05, frm, w / 2, h / 2, 0.01));
    leaf.add(box(w, bw, 0.05, frm, 0, h, 0.01));
    leaf.add(box(w, bw, 0.05, frm, 0, 0.04, 0.01));
    leaf.add(box(w, 0.035, 0.045, frm, 0, h / 2, 0.01));
    leaf.position.set(x, 0, z);
    leaf.rotation.y = rotY;
    return leaf;
  }
  // Screen left (+X) is the automatic bay. Screen right (-X) is the manual door.
  const entry = new THREE.Group();
  const [entryX,entryZ] = portalPoint(0);
  entry.position.set(entryX,0,entryZ);
  entry.rotation.y = -portalAngle;
  entry.scale.y = .75;
  g.add(entry);
  const autoZ = 0;
  const jamb = mat(0x313b42, { metalness: 0.55, roughness: 0.38 });
  entry.add(box(0.12, 3.85, 0.14, jamb, 0.2, 1.92, autoZ));
  entry.add(box(0.12, 3.85, 0.14, jamb, 3.5, 1.92, autoZ));
  entry.add(box(3.4, 0.12, 0.14, jamb, 1.85, 3.85, autoZ));
  entry.add(glassPaneLeaf(0.82, 3.55, 0.68, autoZ, 0));
  entry.add(glassPaneLeaf(0.82, 3.55, 3.02, autoZ, 0));
  entry.add(box(0.12, 3.85, 0.14, jamb, -3.5, 1.92, autoZ));
  entry.add(box(0.12, 3.85, 0.14, jamb, -0.2, 1.92, autoZ));
  entry.add(box(3.4, 0.12, 0.14, jamb, -1.85, 3.85, autoZ));
  const manualPivot = new THREE.Group();
  manualPivot.position.set(-0.28, 0, autoZ);
  manualPivot.rotation.y = 0.18;
  const manualLeaf = glassPaneLeaf(1.5, 3.55, -0.75, 0, 0);
  const satin = mat(0xd4d8dc, { metalness: .73, roughness: .3 });
  for (const side of [-1,1]) {
    manualLeaf.add(box(.047, 1.16, .047, satin, -.52, 1.6, side * .11));
    for (const y of [1.12, 2.08]) manualLeaf.add(box(.05, .05, .1, satin, -.52, y, side * .06));
  }
  manualPivot.add(manualLeaf);
  entry.add(manualPivot);
  // The glazed head and narrow stainless sill frame both pairs of doors.
  entry.add(box(7.2, 0.26, 0.18, jamb, 0, 3.74, autoZ));
  const sill = mat(0xaaa8a2, { roughness: .46, metalness: .28 });
  entry.add(box(7.2, .08, .28, sill, 0, .164, autoZ));
  entry.add(box(7.2, .094, 1.08, sill, 0, .095, autoZ + .57));
  // Paired threshold mats across the angled glass line (station walk,
  // step 1 frame 14). Leave the clear slide and swing openings unchanged.
  const ribbed = makeNoiseCanvas(64, 32, ctx => {
    ctx.fillStyle = '#31393c';
    ctx.fillRect(0, 0, 64, 32);
    ctx.fillStyle = '#454b4e';
    for (let i = 0; i < 32; i += 4) ctx.fillRect(0, i, 64, 1);
  });
  ribbed.repeat.y = 6;
  const doorMat = mat(0xffffff, {map: ribbed});
  for (const x of [-1.85, 1.85]) {
    entry.add(box(3.14, .032, .92, doorMat, x, .216, autoZ - .54));
    entry.add(box(3.14, .02, .96, doorMat, x, .152, autoZ + .64));
  }
  // The moving leaves sit behind the sidelights while open.
  for (const x of [.65, 3.05]) entry.add(glassPaneLeaf(.79, 3.55, x, autoZ + .085, 0));
  entry.add(box(3.32, .26, .29, satin, 1.85, 3.51, autoZ));
  entry.add(box(.45, .085, .15, jamb, 1.85, 3.4, autoZ - .16));
  for (const x of [-3.55, 0, 3.55]) entry.add(box(.32, 3.52, .27, jamb, x, 1.76, autoZ + .03));
  const cytInteriorFrom = g.children.length;
  // The entrance opens into a narrower aisle before the recessed lift bank.
  const ceilingHeight = 3.48;
  const aisleLeft = 7.35;
  const aisleRight = 0.85;
  const stairReturn = 52.4;
  // Estimated from the lift walk (ONuqnSEsL64, frames 01–06). In frame
  // 04 the light end wall spans about 1.35 ceiling heights. The dark
  // glazed return is recessed behind it. Stay inside the angled east
  // facade, which turns across the old fourth doorway near z = 68.4.
  const bankStart = 56.4;
  const endWallZ = 67.85;
  const suiteZ = 69.54;
  const hallRight = .35;
  const suiteEdge = 3.42;
  // Extrusion cap UVs use local metres. Carry one stone grid all the way
  // through the diagonal vestibule instead of stretching tiles on each slab.
  const tiles = stoneTileTex();
  // A projection onto the floor in the lift walk gives .84 by .405 m
  // stones. Offset one column of the two-by-two pattern by half a stone.
  const joints = tiles.image.getContext('2d');
  const half = tiles.image.width / 2, shift = tiles.image.height / 4;
  const tileColumn = joints.getImageData(0, 0, half, tiles.image.height);
  joints.putImageData(tileColumn, 0, shift);
  joints.putImageData(tileColumn, 0, shift - tiles.image.height);
  tiles.repeat.set(1 / 1.68, 1 / .81);
  const wallX = cytStair.wallX;
  const lobbyFloor = extrudeFootprint([[wallX,44.83], [-7.5,44.98], portalPoint(-3.58), portalPoint(3.58),
    [7.38,52.55], [7.65,54], [8.85,bankStart], [8.85,66.58], [8.2,endWallZ],
    [suiteEdge,endWallZ], [suiteEdge,suiteZ], [-7.5,suiteZ], [wallX,62]], 0, .05, 0xe0e6e9,
    {roughness: .29, metalness: .08});
  lobbyFloor.material.map = tiles;
  lobbyFloor.material.envMapIntensity = .28;
  g.add(lobbyFloor);
  const wallFinish = plasterMat(0xedeae4);

  const stoneBase = mat(0x746e67, { roughness: 0.48 });
  const panelJoint = mat(0x715742);
  const aisleWood = mat(0xffffff, { map: veneerTex('#806046'), roughness: 0.54 });
  function aisleWall(x, side, start, end, finish, spacing) {
    const depth = end - start;
    const center = (start + end) / 2;
    g.add(box(0.24, ceilingHeight, depth, finish, x - side * 0.12, ceilingHeight / 2, center));
    g.add(box(0.035, 0.14, depth, stoneBase, x, 0.12, center));
    g.add(floorShadowStrip(depth, 0.48, x + side * 0.24, 0.053, center, side * Math.PI / 2));
    for (let z = start + spacing; z < end - 0.05; z += spacing) {
      g.add(box(0.012, ceilingHeight - 0.2, 0.012, panelJoint, x, ceilingHeight / 2 + 0.1, z));
    }
  }
  aisleWall(aisleLeft, -1, FZ, bankStart, aisleWood, .9);
  g.add(box(2.64, ceilingHeight, .24, wallFinish, 6.82, ceilingHeight / 2, bankStart));
  g.add(box(2.64, .14, .04, stoneBase, 6.82, .12, bankStart - .12));
  // The stair remains visible from the glass doors. The wing wall screens the
  // open volume beneath its landing once the camera turns toward the lifts.
  g.add(box(1.9, 8.72, 0.24, wallFinish, aisleRight - 0.95, 4.36, stairReturn));
  g.add(box(1.9, 0.14, 0.05, stoneBase, aisleRight - 0.95, 0.12, stairReturn - 0.12));
  aisleWall(aisleRight, 1, stairReturn, bankStart, aisleWood, 1.16);
  // Suspended timber ceiling over the entrance aisle. Keep the double-height
  // stairwell open on the right until the upper landing clears the lift hall.
  const ceilingBack = mat(0x392b22, { roughness: 0.86 });
  const slatWood = mat(0xffffff, { map: woodTex('#895634'), roughness: 0.56 });
  const warmStrip = mat(0xffedcd, { emissive: 0xffc279, emissiveIntensity: 1.55 });
  const atriumWhite = plasterMat(0xf1eee9);
  // Follow the glass at the stairwell head. Its raised ceiling meets the
  // downstand above the timber aisle so the roof garden stays outside.
  const stairLid = [[wallX,44.9],[-7.5,45.1],[-3.1,45.58],[3.32,48.78],[7.52,52.76],
    [7.52,54.06],[-.54,54.06],[-.54,62],[wallX,62]];
  g.add(extrudeFootprint(stairLid,8.72,8.87,0xf1eee9));
  const aisleLength = bankStart - FZ;
  const aisleCenter = FZ + aisleLength / 2;
  g.add(box(8.1, 0.16, aisleLength, ceilingBack, 3.45, ceilingHeight + 0.08, aisleCenter));
  // In frame 01 the white fascia is just over half the height of
  // the opening below. Thin vertical blinds show behind the glazing.
  const gallerySill = 5.26;
  g.add(box(8.1, gallerySill - ceilingHeight, .24, atriumWhite, 3.45, (ceilingHeight + gallerySill) / 2, FZ));
  g.add(box(8.1, 3.5, .16, aisleWood, 3.45, gallerySill + 1.75, FZ + .85));
  g.add(box(8.1, .16, .94, wallFinish, 3.45, gallerySill - .08, FZ + .37));
  g.add(box(8.1, 1.44, .24, atriumWhite, 3.45, gallerySill + 2.82, FZ));
  g.add(box(.18, 2.1, 1, wallFinish, 7.4, gallerySill + 1.05, FZ + .38));
  const galleryGlass = glassMat({ color: 0xbdd6d8, opacity: .32 });
  g.add(box(7.95, 2.1, .03, galleryGlass, 3.4, gallerySill + 1.05, FZ + .05));
  for (let i = 0; i <= 64; i++) {
    const mullion = i % 8 === 0;
    g.add(box(mullion ? .055 : .024, 2.1, .09, mullion ? satin : atriumWhite,
      -.55 + i * .124, gallerySill + 1.05, FZ + (mullion ? 0 : .22)));
  }
  const returnDepth = FZ - stairReturn;
  g.add(box(.16, 5.24, returnDepth, atriumWhite, aisleRight - .08, 6.10, stairReturn + returnDepth / 2));
  g.add(box(.16, 5.36, 62-stairReturn, atriumWhite, -.6, 6.16, (62+stairReturn)/2));
  const galleryWidth = -.6 - wallX, galleryX = wallX + galleryWidth / 2;
  g.add(box(galleryWidth, 8.8, .16, atriumWhite, galleryX, 4.4, 62));
  // Timber soffit and glazing across the full width of the landing.
  const reveal = mat(0x45545c);
  const span = galleryWidth - .44;
  g.add(box(span, .14, 3.94, slatWood, galleryX, 8.59, 59.92));
  g.add(box(span, .39, .16, atriumWhite, galleryX, 8.515, 57.94));
  for (const x of [galleryX - 2.5, galleryX, galleryX + 2.5]) {
    for (const z of [58.85, 60.6]) g.add(box(1.65, .024, .092, warmStrip, x, 8.508, z));
  }
  g.add(box(span, 3.26, .074, reveal, galleryX, gallerySill + 1.63, 61.86));
  for (let i = 0; i <= 7; i++) {
    const x = galleryX + (i / 7 - .5) * span;
    g.add(box(.053, 3.14, .086, satin, x, gallerySill + 1.57, 61.77));
    if (i < 7) g.add(box(span / 7 - .053, 2.96, .035, galleryGlass,
      x + span / 14, gallerySill + 1.57, 61.79));
  }
  g.add(box(span, .085, .084, satin, galleryX, gallerySill + 2.38, 61.735));
  g.add(box(span, .16, 1.04, stoneBase, galleryX, gallerySill - .08, 61.42));
  // Keep the fluted column on the return, clear of the entrance-to-lift
  // aisle. The flutes are painted into a repeat for the mobile renderer.
  const lobbyFlutes = makeNoiseCanvas(32, 8, ctx => {
    const gradient = ctx.createLinearGradient(0, 0, 32, 0);
    gradient.addColorStop(0, '#775539');
    gradient.addColorStop(.17, '#c59f73');
    gradient.addColorStop(.42, '#d4b285');
    gradient.addColorStop(1, '#966944');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 32, 8);
  });
  lobbyFlutes.repeat.x = 58;
  function lobbyCylinder(radius, height, material, x, y, z, segments = 12) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material);
    mesh.position.set(x, y, z);
    g.add(mesh);
  }
  // White column (583,124) relative to the stair foot (607,112).
  const stairColumnX = cytStair.x + cytStair.width / 2 + cytStair.railInset + 1.2;
  const stairColumnZ = cytStair.z + 2.4;
  lobbyCylinder(.8, 8.56, atriumWhite, stairColumnX, 4.44, stairColumnZ, 32);
  lobbyCylinder(.8, .14, satin, stairColumnX, .12, stairColumnZ, 32);
  const columnX = 5.46, columnZ = 54.55;
  lobbyCylinder(.78, ceilingHeight - .18, mat(0xffffff, {map: lobbyFlutes}),
    columnX, (ceilingHeight + .18) / 2, columnZ, 32);
  lobbyCylinder(.77, .15, satin, columnX, .12, columnZ, 32);

  const columnShade = contactDisc(1.13);
  columnShade.position.set(columnX, .054, columnZ);
  g.add(columnShade);
  // The seat wraps round the return on the entrance plan. Shorten
  // the wall end of its curve to leave the lift approach unobstructed.
  function benchStrip(outer, inner, bottom, top, color) {
    function profile(r) {
      const points = [[6.18 + r, 53.87]];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI / 2 * i / 12;
        points.push([6.18 + r * Math.cos(a), 55.12 + r * Math.sin(a)]);
      }
      return points;
    }
    g.add(extrudeFootprint([...profile(outer), ...profile(inner).reverse()], bottom, top, color));
  }
  benchStrip(1.13, .80, .05, .17, 0x685950);
  benchStrip(1.16, .73, .17, .423, 0x845e40);
  benchStrip(1.17, .68, .423, .48, 0xa17b56);
  g.add(floorShadowStrip(1.38, .53, aisleLeft - .62, .053, 54.5, -Math.PI / 2));
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(.15, .12, .46, 16), satin);
  bin.position.set(7.12, .28, 53.63);
  g.add(bin);
  lobbyCylinder(.16, .035, wallFinish, 7.12, .515, 53.63, 16);
  lobbyCylinder(.124, .006, ceilingBack, 7.12, .535, 53.63, 16);

  // purple-riser staircase on the RIGHT (screen-right = -X when looking +Z);
  // open lobby / path to lifts stays on the LEFT (+X).
  const stairIn = tallLobbyStair();
  stairIn.position.set(cytStair.x, 0, cytStair.z);
  g.add(stairIn);
  g.add(box(.3, 8.7, 17.17, wallFinish, wallX, 4.35, 53.415));

  // Four lifts on the left. Keep the second bay open for the walk-in.
  const wtex2 = veneerTex('#c48b48');
  wtex2.repeat.set(2.2, 3.0);
  const woodWall = new THREE.MeshStandardMaterial({
    map: wtex2, roughness: 0.44, metalness: 0.04, emissive: 0x6a4520, emissiveIntensity: 0.018,
  });
  // LEFT wall (+X): honey-wood piers alternating with deeply recessed full-height stainless lift bays
  const LX = 8.2; // front plane of wood piers (x = LX - 0.14)
  // CUHK Business School Grad18_CYT-Floor-Map, Level 1. From the
  // entrance, door centres are at x=338,302,275,248 px. The plan has
  // no scale bar. A perspective fit to frames 03–05 gives about 2.7
  // per regular bay. Retain the walkable cabin as the shared anchor.
  const liftZs = [338, 302, 275, 248].map(x => LIFT_DOOR[2] + (302 - x) / 10);
  const halfWidths = [.74, .85, .74, .74];
  const bayRecess = .34;
  const pierFrontX = LX - .14;
  const doorPlaneX = pierFrontX + bayRecess;
  const pierRanges = liftZs.map((z, i) => [
    i ? liftZs[i - 1] + halfWidths[i - 1] : bankStart, z - halfWidths[i],
  ]);
  pierRanges.push([liftZs.at(-1) + halfWidths.at(-1), endWallZ]);
  const grooveMat = mat(0x9a6b35, { roughness: 0.55 });
  const kickSteel = brushedMetalMat(0xc8cfd4, 0.24);
  for (const [za, zb] of pierRanges) {
    const len = zb - za;
    const zc = (za + zb) / 2;
    g.add(box(0.32, ceilingHeight, len, woodWall, LX + 0.02, ceilingHeight / 2, zc));
    // Horizontal wood panel joints matching the real CYT wood piers
    for (const py of [1.45, 2.75]) {
      g.add(box(0.012, 0.016, len - 0.04, grooveMat, pierFrontX - 0.005, py, zc));
    }
    // Brushed stainless baseboard / kickplate along each wood pier
    g.add(box(0.03, 0.14, len, kickSteel, pierFrontX - 0.01, 0.07, zc));
  }

  // Brushed stainless steel materials for the recessed portals, headers, and reflective doors
  const portalSteel = brushedMetalMat(0xcfd5da, 0.22);
  const headerSteel = new THREE.MeshStandardMaterial({
    map: brushedMetalTex(),
    color: 0xd4dae0,
    metalness: 0.86,
    roughness: 0.2,
    envMapIntensity: 1.55,
  });
  const doorLeafSteel = new THREE.MeshStandardMaterial({
    map: brushedMetalTex(),
    color: 0xd8dee3,
    metalness: 0.82,
    roughness: 0.24,
    envMapIntensity: 1.45,
  });
  const revealShadow = mat(0x4b5258, { metalness: 0.72, roughness: 0.36 });

  function drawLiftFloorLed(numStr) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#121518';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#23282e';
    ctx.fillRect(0, 0, 256, 4);
    ctx.fillRect(0, 60, 256, 4);
    ctx.font = 'bold 34px monospace';
    ctx.fillStyle = '#ff3b30';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numStr, 128, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function drawCallPanelTex(accessible) {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 640;
    const ctx = c.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 96, 0);
    grd.addColorStop(0, '#9ea5ab');
    grd.addColorStop(0.5, '#d4dade');
    grd.addColorStop(1, '#969da3');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 96, 640);
    // Subtle dark bezel + round stainless call button near top
    ctx.beginPath();
    ctx.arc(48, 86, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#586068';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(48, 86, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#e0e6ea';
    ctx.fill();
    ctx.strokeStyle = '#6c747c';
    ctx.lineWidth = 2;
    ctx.stroke();
    // The nearer panel has a blue accessibility mark below the button.
    if (!accessible) return new THREE.CanvasTexture(c);
    ctx.fillStyle = '#18599e';
    ctx.fillRect(14, 340, 68, 74);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(48, 358, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(46, 366);
    ctx.lineTo(46, 384);
    ctx.lineTo(62, 384);
    ctx.lineTo(66, 400);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(44, 390, 12, 0.25 * Math.PI, 1.45 * Math.PI);
    ctx.stroke();
    return new THREE.CanvasTexture(c);
  }
  const callPanelMats = [true, false].map(accessible => {
    const map = drawCallPanelTex(accessible);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map, metalness: .55, roughness: .28, envMapIntensity: 1.2 });
  });

  const pierCenters = pierRanges.slice(1, -1).map(([a, b]) => (a + b) / 2);
  const leafBand = mat(0x7e965a, {roughness: .54});
  const ledNums = ['G', 'G', '1', '1'];
  liftZs.forEach((z, i) => {
    const open = i === 1; // walk into this bay
    const bayHalfW = halfWidths[i];
    // The door tops sit about two thirds of the way up the wall.
    // Allow for the higher moving cabin leaf in the second opening.
    const doorH = open ? 2.44 : 2.28;
    const innerHalfW = bayHalfW - .14;

    // Wide flush stainless cheek trims on the pier edges (full height up to ceiling)
    g.add(box(0.03, ceilingHeight, 0.18, portalSteel, pierFrontX - 0.008, ceilingHeight / 2, z - bayHalfW + 0.04));
    g.add(box(0.03, ceilingHeight, 0.18, portalSteel, pierFrontX - 0.008, ceilingHeight / 2, z + bayHalfW - 0.04));

    // Deep stainless side reveals returning inward from pierFrontX to doorPlaneX (full height)
    g.add(box(bayRecess + 0.08, ceilingHeight, 0.04, portalSteel, pierFrontX + bayRecess / 2, ceilingHeight / 2, z - innerHalfW));
    g.add(box(bayRecess + 0.08, ceilingHeight, 0.04, portalSteel, pierFrontX + bayRecess / 2, ceilingHeight / 2, z + innerHalfW));

    // Recessed stainless soffit directly over the lift doorway
    g.add(box(bayRecess + 0.06, 0.05, innerHalfW * 2, portalSteel, pierFrontX + bayRecess / 2, doorH + 0.025, z));

    // Full-width dark transom indicator bar right above the door opening
    const transomY = doorH + 0.133;
    g.add(box(0.08, 0.19, innerHalfW * 2 + 0.04, mat(0x181b1e, { roughness: 0.35, metalness: 0.3 }), pierFrontX + 0.06, transomY, z));
    const ledTex = drawLiftFloorLed(ledNums[i]);
    const ledMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.12),
      new THREE.MeshStandardMaterial({
        map: ledTex, emissive: 0xffffff, emissiveMap: ledTex, emissiveIntensity: 0.75, roughness: 0.3,
      })
    );
    ledMesh.rotation.y = -Math.PI / 2;
    ledMesh.position.set(pierFrontX + 0.015, transomY, z);
    g.add(ledMesh);

    // Tall brushed stainless overhead header panel extending from transom all the way to the ceiling
    const hdrBottom = transomY + 0.10;
    const hdrH = ceilingHeight - hdrBottom;
    g.add(box(0.08, hdrH, innerHalfW * 2 + 0.02, headerSteel, pierFrontX + 0.12, hdrBottom + hdrH / 2, z));

    if (!open) {
      // Recessed double stainless steel lift doors
      const leafW = innerHalfW - 0.015;
      for (const side of [-1, 1]) {
        const leafZ = z + side * (leafW / 2 + .01);
        g.add(box(.06, doorH, leafW, doorLeafSteel, doorPlaneX, doorH / 2, leafZ));
        // The green bands on the closed doors stop at the centre joint.
        g.add(box(.007, .25, leafW, leafBand, doorPlaneX - .033, 1.46, leafZ));
      }
      // Crisp dark center seam and threshold sill
      g.add(box(0.04, doorH, 0.02, revealShadow, doorPlaneX - 0.018, doorH / 2, z));
      g.add(box(0.18, 0.025, innerHalfW * 2, portalSteel, doorPlaneX - 0.04, 0.058, z));
    }

    // Slim flush stainless call panel on the wood pier beside each lift (extending to floor)
    const callZ = pierCenters[i];
    if (callZ !== undefined) {
      // Only the first panel is the broad accessible unit in frame 05.
      const panelWidth = i === 0 ? .142 : .084;
      g.add(box(.032, 1.18, panelWidth, portalSteel, pierFrontX - .016, .64, callZ));
      const callFace = new THREE.Mesh(new THREE.PlaneGeometry(panelWidth, 1.16), callPanelMats[i === 0 ? 0 : 1]);
      callFace.rotation.y = -Math.PI / 2;
      callFace.position.set(pierFrontX - .034, .64, callZ);
      g.add(callFace);
    }
  });

  // From the first recess to the accessible call button in frames
  // 03–06. The white outline sits directly on the grey tile.
  const wait = mat(0xeae7e0, { roughness: 0.55, emissive: 0xfff6e8, emissiveIntensity: 0.04 });
  const padStart = bankStart + .32, padEnd = pierCenters[0] + .14;
  const padWidth = 1.32, padDepth = padEnd - padStart;
  for (const z of [padStart, padEnd]) {
    g.add(box(padWidth, .009, .035, wait, pierFrontX - padWidth / 2, .056, z));
  }
  g.add(box(.035, .009, padDepth, wait, pierFrontX - padWidth, .056, (padStart + padEnd) / 2));

  // Varied colourful event posters + white notices mounted on the wood piers (matching 06-lift-bank.jpg)
  function drawEventPoster(style) {
    const c = document.createElement('canvas');
    c.width = 360;
    c.height = 500;
    const ctx = c.getContext('2d');
    if (style === 'festival') {
      // Bright warm yellow / magenta event poster
      const g1 = ctx.createLinearGradient(0, 0, 0, 500);
      g1.addColorStop(0, '#f5e4b8');
      g1.addColorStop(0.65, '#f2c15a');
      g1.addColorStop(1, '#e8963c');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, 360, 500);
      ctx.fillStyle = '#8b2468';
      ctx.beginPath();
      ctx.moveTo(0, 260); ctx.quadraticCurveTo(180, 390, 360, 220);
      ctx.lineTo(360, 320); ctx.quadraticCurveTo(180, 440, 0, 330);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#24589c';
      ctx.fillRect(92, 62, 176, 36);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(110, 74, 140, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 452, 360, 48);
    } else if (style === 'symposium') {
      // Dark navy header over clean white schedule block
      ctx.fillStyle = '#f6f7f9';
      ctx.fillRect(0, 0, 360, 500);
      ctx.fillStyle = '#182438';
      ctx.fillRect(0, 0, 360, 250);
      ctx.fillStyle = '#d4e0ec';
      ctx.fillRect(42, 46, 276, 20);
      ctx.fillRect(68, 82, 224, 16);
      ctx.fillStyle = '#7e9ab8';
      for (let r = 0; r < 5; r++) ctx.fillRect(36, 126 + r * 18, 288 - (r % 2) * 32, 8);
      ctx.fillStyle = '#2d3748';
      for (let r = 0; r < 4; r++) ctx.fillRect(32, 284 + r * 28, 190, 10);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(268, 372, 62, 62);
    } else if (style === 'concert') {
      // Deep indigo/blue poster with warm gold horizon
      const g2 = ctx.createLinearGradient(0, 0, 0, 500);
      g2.addColorStop(0, '#3a4a7a');
      g2.addColorStop(0.55, '#5b6c9e');
      g2.addColorStop(1, '#3a352c');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, 360, 500);
      ctx.fillStyle = '#f4ebd4';
      ctx.beginPath(); ctx.arc(270, 95, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(110, 130, 140, 28);
      ctx.fillStyle = '#c4a878';
      ctx.fillRect(0, 360, 360, 90);
    } else {
      // Small white university notice card
      ctx.fillStyle = '#f8f7f4';
      ctx.fillRect(0, 0, 360, 500);
      ctx.fillStyle = '#5c2d91';
      ctx.fillRect(156, 28, 48, 34);
      ctx.fillStyle = '#2d3136';
      for (let r = 0; r < 7; r++) {
        const w = 260 - (r % 3) * 36;
        ctx.fillRect((360 - w) / 2, 92 + r * 44, w, 16);
      }
    }
    return c;
  }

  function wallPoster(x, y, z, w, canvas) {
    const m = artMesh(canvas, w);
    m.rotation.y = -Math.PI / 2;
    m.position.set(x, y, z);
    return m;
  }

  // First pier (left of open bay): trio of colourful posters + small white notice above
  g.add(wallPoster(pierFrontX - 0.012, 1.8, pierCenters[0] - 0.42, 0.36, drawEventPoster('concert')));
  g.add(wallPoster(pierFrontX - 0.012, 1.8, pierCenters[0] - 0.02, 0.36, drawEventPoster('symposium')));
  g.add(wallPoster(pierFrontX - 0.012, 1.8, pierCenters[0] + 0.38, 0.36, drawEventPoster('festival')));
  g.add(wallPoster(pierFrontX - 0.012, 2.31, pierCenters[0] - 0.06, 0.24, drawEventPoster('notice')));
  // Second pier (right of open bay): slim dark digital wall screen + small white notice above
  g.add(box(0.04, 0.68, 0.21, mat(0x181c20, { roughness: 0.35 }), pierFrontX - 0.02, 1.78, pierCenters[1] - 0.155));
  g.add(box(0.01, 0.58, 0.16, mat(0x283440, { emissive: 0x1e2c3a, emissiveIntensity: 0.4, roughness: 0.2 }), pierFrontX - 0.042, 1.78, pierCenters[1] - 0.155));
  g.add(wallPoster(pierFrontX - 0.012, 2.31, pierCenters[1] - 0.155, 0.22, drawEventPoster('notice')));
  // Third pier: bright event poster
  g.add(wallPoster(pierFrontX - 0.012, 1.8, pierCenters[2] - 0.10, 0.36, drawEventPoster('festival')));

  // In frames 03–05 the paired runs of warm light pass the much
  // narrower steel channels. Each channel contains two rows of spots.
  const hallLength = endWallZ - bankStart;
  const hallCenter = bankStart + hallLength / 2;
  g.add(box(8.2, .16, hallLength, ceilingBack, 4.1, ceilingHeight + .08, hallCenter));
  const lamp = mat(0xfff5e0, { emissive: 0xffebca, emissiveIntensity: 1.8 });
  for (let i = 0; i < (aisleLength + hallLength) / .14; i++) {
    const z = FZ + .07 + .14 * i;
    const channel = liftZs.some(center => Math.abs(z - center) < .33);
    const left = z < bankStart ? 7.45 : channel ? 4.28 : 8.2;
    const right = z < bankStart ? -.6 : 0;
    const slat = box(left - right, .085, .108, slatWood, (left + right) / 2, ceilingHeight - .04, z);
    slat.userData.noCast = true;
    g.add(slat);
    if (i % 6 === 2) {
      for (const x of [1.34, 3.21]) g.add(box(1.19, .025, .061, warmStrip, x, ceilingHeight - .092, z));
    }
  }
  for (const z of liftZs) {
    g.add(box(3.8, .08, .8, portalSteel, 6.2, ceilingHeight - .06, z));
    g.add(box(.46, .03, .8, ceilingBack, 4.51, ceilingHeight - .10, z));
    for (const x of [5.24, 6.31, 7.38]) {
      for (const dz of [-.18, .18]) lobbyCylinder(.045, .018, lamp, x, ceilingHeight - .112, z + dz);
    }
  }

  // Frame 01 shows the thin silver edge and castors on both entrance
  // screens. Two more stand at the far return in frames 02–04.
  const bezel = mat(0x16191b, {roughness: .28});
  const screenGlare = makeNoiseCanvas(64, 64, ctx => {
    const tint = ctx.createLinearGradient(0, 0, 64, 12);
    tint.addColorStop(0, '#272f39');
    tint.addColorStop(.23, '#4a5461');
    tint.addColorStop(.24, '#36404c');
    tint.addColorStop(.72, '#29323e');
    tint.addColorStop(1, '#424752');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 64, 64);
  });
  const screen = mat(0xffffff, {map: screenGlare, metalness: .24, roughness: .16});
  const bronze = mat(0xd3ad69, {metalness: .32, roughness: .4});
  function castor(parent, radius, x, z) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, .045, 10), bezel);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, .05 + radius, z);
    parent.add(wheel);
  }
  function infoKiosk(x, z, yaw, band) {
    const k = new THREE.Group();
    k.add(box(.77, 1.82, .105, satin, 0, 1.125, 0));
    k.add(box(.75, 1.8, .02, bezel, 0, 1.125, .056));
    k.add(box(.66, 1.17, .012, screen, 0, 1.38, .067));
    if (band) k.add(box(.75, .135, .012, bronze, 0, .66, .067));
    k.add(box(.81, .052, .45, bezel, 0, .159, 0));
    k.add(box(.47, .055, .12, bezel, 0, .198, 0));
    for (const dx of [-.31, .31]) {
      for (const dz of [-.15, .15]) castor(k, .045, dx, dz);
    }
    const shade = contactDisc(.68, .42);
    shade.position.y = .054;
    k.add(shade);
    k.position.set(x, 0, z);
    k.rotation.y = yaw;
    g.add(k);
  }
  // On the door side of the white column, at the foot of the stair.
  // Keep the pedestal just to its left as seen from the entrance.
  const stairDisplayZ = stairColumnZ - 1.15;
  infoKiosk(stairColumnX, stairDisplayZ, Math.PI * .94, true);
  infoKiosk(columnX - .13, columnZ - 1.12, -Math.PI * .86, true);
  g.add(floorShadowStrip(1.9, .42, aisleRight - .95, .053, stairReturn - .33, Math.PI));
  // Slim silver pedestal beside the display in frame 01.
  g.add(box(.36, 1.21, .09, satin, .46, .68, stairDisplayZ + .05));
  g.add(box(.29, .45, .016, wallFinish, .46, 1, stairDisplayZ));
  g.add(box(.4, .04, .34, satin, .46, .07, stairDisplayZ + .05));

  // The light wall stops short of the opposite side. Set the dark
  // doors back into the recess and leave a narrow strip for the screen.
  aisleWall(hallRight, 1, bankStart, suiteZ, aisleWood, .89);
  g.add(box(aisleRight - hallRight, ceilingHeight, .18, aisleWood,
    (aisleRight + hallRight) / 2, ceilingHeight / 2, bankStart));
  const endWidth = pierFrontX - suiteEdge;
  const endCenter = (suiteEdge + pierFrontX) / 2;
  g.add(box(endWidth, ceilingHeight, .24, wallFinish, endCenter, ceilingHeight / 2, endWallZ));
  g.add(box(endWidth, .14, .04, kickSteel, endCenter, .12, endWallZ - .13));
  g.add(floorShadowStrip(endWidth, .5, endCenter, .053, endWallZ - .38, Math.PI));
  aisleWall(suiteEdge, -1, endWallZ, suiteZ, wallFinish, 1);
  const suiteWidth = suiteEdge - hallRight;
  const suiteCenter = (hallRight + suiteEdge) / 2;
  const darkGlass = mat(0x465254, { metalness: .38, roughness: .19 });
  g.add(box(suiteWidth, ceilingHeight, .09, darkGlass, suiteCenter, ceilingHeight / 2, suiteZ));
  g.add(box(suiteWidth, .14, suiteZ - endWallZ, slatWood, suiteCenter,
    ceilingHeight - .04, (endWallZ + suiteZ) / 2));
  for (const z of [68.1, 69.04]) g.add(box(1.14, .025, .34, lamp, 1.52, ceilingHeight - .12, z));
  const suiteDoorGlass = mat(0x697675, {metalness: .24, roughness: .13});
  for (const x of [1.06, 2]) {
    g.add(box(.94, 2.36, .08, portalSteel, x, 1.23, suiteZ - .08));
    g.add(box(.89, 2.29, .035, suiteDoorGlass, x, 1.23, suiteZ - .14));
    g.add(box(.035, .84, .06, kickSteel, x + Math.sign(1.53 - x) * .37, 1.14, suiteZ - .18));
  }
  infoKiosk(suiteEdge - .49, suiteZ - .48, Math.PI, false);
  infoKiosk(.86, 66.51, Math.PI * .90, true);

  // Frame 04 shows six chrome posts with their feet nearly touching
  // beneath a monitor roughly 1/4 of the width of the light wall.
  g.add(box(1.24, .77, .08, bezel, endCenter, 1.92, endWallZ - .18));
  g.add(box(1.16, .69, .02, screen, endCenter, 1.92, endWallZ - .23));
  for (let i = 0; i < 6; i++) {
    const x = pierFrontX - .27 - .374 * i, z = endWallZ - .48;
    lobbyCylinder(.176, .032, kickSteel, x, .068, z);
    lobbyCylinder(.067, .047, satin, x, .099, z);
    lobbyCylinder(.027, .76, satin, x, .5, z);
    lobbyCylinder(.045, .10, bezel, x, .914, z);
    lobbyCylinder(.046, .012, kickSteel, x, .97, z);
  }

  // The two folded mobile units line up with the first lift bays in
  // frame 02. Their tops are about 1.13 m above the floor.
  const cabinetFinish = mat(0xd6c09d);
  for (const z of [59.5, 61.45]) {
    const x = hallRight + .36;
    g.add(box(.46, .07, 1.73, bezel, x, .23, z));
    g.add(box(.52, .25, 1.79, stoneBase, x, .39, z));
    g.add(box(.56, .64, 1.79, cabinetFinish, x, .835, z));
    g.add(box(.58, .036, 1.81, cabinetFinish, x, 1.17, z));
    for (const dz of [-.72, .72]) {
      g.add(box(.022, .07, .045, kickSteel, x + .285, .56, z + dz));
      for (const dx of [-.18, .18]) castor(g, .072, x + dx, z + dz);
    }
    g.add(box(.016, .046, .046, bezel, x + .28, .77, z));
    g.add(floorShadowStrip(1.83, .62, x + .28, .053, z, Math.PI / 2));
  }
  g.add(floorShadowStrip(hallLength, .5, 7.81, .053, hallCenter, -Math.PI / 2));
  for (const [x, z] of [[3.8, 49], [3.32, 54], [5.8, liftZs[0]], [5.8, liftZs[2]], [4.4, 66.4]]) {
    const pool = new THREE.PointLight(0xffd8a6, 8, 9, 2);
    pool.position.set(x, ceilingHeight - 0.4, z);
    g.add(pool);
  }

  // Batch the furnishing and interior walls independently so hiding them
  // above the roof leaves the public doors and arcade in place.
  const cytInterior = g.children.slice(cytInteriorFrom);
  const cytInteriorGroup = new THREE.Group();
  cytInteriorGroup.name = 'cyt-walkthrough-interior';
  cytInteriorGroup.userData.noBatch = true;
  // The new group has an identity transform beneath the original parent,
  // so reparenting preserves every child's local and world placement.
  for (const child of cytInterior) cytInteriorGroup.add(child);
  g.add(cytInteriorGroup);

  // Keep the callback mesh outside the gated group so it continues to run
  // when the interior is hidden. The batcher preserves custom render hooks.
  const aerialGate = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.02, 0.02),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  aerialGate.frustumCulled = false;
  aerialGate.position.set(0, 2, 52);
  aerialGate.onBeforeRender = (_renderer, _scene, camera) => {
    const showInterior = camera.position.y < 40;
    cytInteriorGroup.visible = showInterior;
  };
  g.add(aerialGate);

  return g;
}

function buildLiftInterior(interactive) {
  const g = new THREE.Group();
  const wtex = veneerTex('#8d5c38');
  wtex.repeat.set(1.8, 2.6);
  const wood = new THREE.MeshStandardMaterial({
    map: wtex, roughness: 0.5, emissive: 0x5a3c22, emissiveIntensity: 0.008,
  });
  const steel = brushedMetalMat(0xb0b8be, 0.3);
  const floorMat = mat(0xe4ddd0, { roughness: 0.4 });
  // Cabin. Door plane is z = 1.48. Back wall is the wood wall you see from the doorway.
  g.add(box(2.5, 0.08, 2.7, floorMat, 0, 0.04, 0.05));
  g.add(box(2.45, 2.55, 0.1, wood, 0, 1.3, -1.28));
  g.add(box(0.1, 2.55, 2.74, wood, -1.22, 1.3, 0.05));
  g.add(box(0.1, 2.55, 2.74, wood, 1.22, 1.3, 0.05));
  const seam = mat(0x8a6844, { roughness: 0.55 });
  for (let i = -2; i <= 2; i++) {
    g.add(box(0.006, 2.42, 0.006, seam, i * 0.46, 1.28, -1.22));
  }
  for (let i = -2; i <= 2; i++) {
    g.add(box(0.006, 2.42, 0.006, seam, -1.16, 1.28, 0.05 + i * 0.46));
    g.add(box(0.006, 2.42, 0.006, seam, 1.16, 1.28, 0.05 + i * 0.46));
  }
  const cabinCeil = box(2.6, 0.08, 2.8, mat(0xf3efe6, { emissive: 0xfff4e0, emissiveIntensity: 0.12 }), 0, 2.58, 0.05);
  cabinCeil.userData.noCast = true;
  g.add(cabinCeil);
  g.add(box(1.2, 0.04, 0.28, mat(0xfff6e0, { emissive: 0xffefc0, emissiveIntensity: 0.5 }), 0, 2.52, 0.05));
  const rail = mat(0xd5dbe0, { metalness: 0.86, roughness: 0.2 });
  // Frame 07 shows the rail running along the mirrored wall at right.
  // In the cabin's coordinates +Z points back to the entrance.
  const railBar = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2, 16), rail);
  railBar.rotation.x = Math.PI / 2;
  railBar.position.set(1.016, 1.08, -.08);
  g.add(railBar);
  for (const z of [-.9, -.08, .74]) {
    g.add(box(.043, .086, .043, rail, 1.016, 1.038, z));
    g.add(box(.14, .043, .043, rail, 1.08, 1, z));
  }
  g.add(box(2.4, 0.08, 0.02, steel, 0, 0.08, -1.22));
  g.add(box(0.02, 0.08, 2.35, steel, -1.16, 0.08, 0.05));
  g.add(box(0.02, 0.08, 2.35, steel, 1.16, 0.08, 0.05));
  const joint = mat(0x7a5838, { roughness: 0.55 });
  g.add(box(2.38, 0.014, 0.012, joint, 0, 1.28, -1.222));
  g.add(box(0.012, 0.014, 2.38, joint, -1.162, 1.28, 0.05));
  g.add(box(0.012, 0.014, 2.38, joint, 1.162, 1.28, 0.05));
  if (!interactive) {
    const poster = artMesh(drawConferencePoster(), 0.46);
    poster.position.set(-0.34, 1.72, -1.21);
    g.add(poster);
  }
  const notice = artMesh(drawNoticePoster('warm'), 0.26);
  notice.position.set(interactive ? -.16 : .28, 1.74, -1.21);
  g.add(notice);
  const noticeB = artMesh(drawNoticePoster('dark'), 0.24);
  noticeB.position.set(interactive ? .16 : .56, 1.72, -1.21);
  g.add(noticeB);
  if (interactive) {
    // Reflect only the cabin finishes and existing rear notices. Project
    // the view ray onto the back wall in mirror-local coordinates so the
    // reflection moves at both landings without rendering the map twice.
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 2.46),
      new THREE.ShaderMaterial({
        uniforms: {
          veneer: {value: wtex},
          first: {value: notice.material.map},
          second: {value: noticeB.material.map},
        },
        vertexShader: `
          varying vec3 ray;
          varying vec2 panel;
          void main() {
            panel = position.xy;
            ray = position + modelViewMatrix[3].xyz * mat3(modelViewMatrix);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }`,
        fragmentShader: `
          varying vec3 ray;
          varying vec2 panel;
          uniform sampler2D veneer, first, second;
          void main() {
            float back = (1.22 + panel.x) / max(.0001, -ray.x);
            float side = 2.31 / max(.0001, -ray.z);
            float t = min(back, side);
            float x = 1.15 + ray.z * t;
            float y = 1.31 + panel.y + ray.y * t;
            vec2 uv = vec2(back < side ? x : panel.x + ray.x * t, y);
            vec3 c = texture2D(veneer, uv * .84).rgb;
            float joint = abs(fract(uv.x / .46 + .5) - .5);
            c *= .82 + .18 * smoothstep(.0, .022, joint);
            if (abs(y - 1.28) < .007) c *= .6;
            if (y < .08) c = vec3(.76, .66, .52);
            if (y > 2.54) c = vec3(.92, .86, .76);
            if (back < side && abs(x + .16) < .13 && abs(y - 1.74) < .173)
              c = texture2D(first, (vec2(x,y) - vec2(-.16,1.74)) / vec2(.26,.346) + .5).rgb;
            if (back < side && abs(x - .16) < .12 && abs(y - 1.72) < .16)
              c = texture2D(second, (vec2(x,y) - vec2(.16,1.72)) / vec2(.24,.32) + .5).rgb;
            // The steel bar stands .129 out from the glass.
            vec2 bar = panel + ray.xy * (.129 / max(.0001, -ray.z)) + vec2(.08,.23);
            if (abs(bar.x) < 1. && abs(bar.y) < .03)
              c = vec3(.65, .59, .51) * (.53 + .47 * smoothstep(-.02, .02, bar.y));
            gl_FragColor = vec4(c * .92 + .012, 1.);
            #include <colorspace_fragment>
          }`,
      }));
    mirror.rotation.y = -Math.PI / 2;
    mirror.position.set(1.145, 1.31, 0);
    mirror.userData.noCast = true;
    g.add(mirror);
  }
  // Sill, tracks and sliding leaves travel with the same cabin at both landings.
  g.add(box(2.48, 0.07, 0.44, steel, 0, 0.043, 1.61));
  for (const z of [1.47, 1.55, 1.63]) {
    g.add(box(1.9, 0.006, 0.012, mat(0x393839), 0, 0.079, z));
  }
  g.userData.doors = [];
  for (const side of [-1, 1]) {
    g.add(box(0.53, 2.54, 0.16, steel, side * 0.97, 1.27, 1.35));
    const leaf = box(0.72, 2.46, 0.06, steel, side * 1.06, 1.27, 1.47);
    leaf.userData.side = side;
    g.userData.doors.push(leaf);
    g.add(leaf);
  }
  g.add(box(2.6, 0.18, 0.28, steel, 0, 2.53, 1.45));
  // Continuous full-height warm brushed stainless cabin wall bay (no separate floating grey slab)
  const liftWallSteelTex = (() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 1024;
    const ctx = c.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 512, 0);
    grd.addColorStop(0, '#8d877f');
    grd.addColorStop(0.28, '#aba59c');
    grd.addColorStop(0.54, '#c2bcb2');
    grd.addColorStop(0.82, '#9d978e');
    grd.addColorStop(1, '#7e7870');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 512, 1024);
    // Warm horizontal reflection band like the real stainless lift wall
    const sheen = ctx.createLinearGradient(0, 260, 0, 740);
    sheen.addColorStop(0, 'rgba(255,248,236,0)');
    sheen.addColorStop(0.35, 'rgba(255,248,236,0.16)');
    sheen.addColorStop(0.65, 'rgba(255,244,228,0.08)');
    sheen.addColorStop(1, 'rgba(30,26,22,0.12)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 260, 512, 480);
    // Subtle horizontal brushed stainless grain
    for (let y = 0; y < 1024; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(20,18,16,0.04)';
      ctx.fillRect(0, y, 512, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const liftWallSteel = new THREE.MeshStandardMaterial({
    map: liftWallSteelTex,
    metalness: 0.84,
    roughness: 0.24,
    envMapIntensity: 1.45,
  });
  g.add(box(0.022, 2.54, 1.56, liftWallSteel, -1.158, 1.28, 0.35));
  // Crisp vertical architectural panel seam to the screen-left (+Z) of the button column
  g.add(box(0.024, 2.54, 0.009, mat(0x22201e, { roughness: 0.6 }), -1.155, 1.28, 0.66));
  const panelMaps = drawLiftPanelCanvases();
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 1.28),
    new THREE.MeshStandardMaterial({
      map: panelMaps.color,
      emissive: 0xffffff,
      emissiveMap: panelMaps.emissive,
      emissiveIntensity: 0.85,
      metalness: 0.55,
      roughness: 0.28,
      transparent: true,
      alphaTest: 0.02,
      side: THREE.FrontSide,
    })
  );
  // On the -X wall, facing into the cabin (+X), so both columns read unmirrored.
  panel.position.set(-1.145, 1.28, 0.35);
  panel.rotation.y = Math.PI / 2;
  g.add(panel);
  const pl = new THREE.PointLight(0xfff3e4, 3.5, 7, 2);
  pl.position.set(0, 2.35, 0.1);
  g.add(pl);
  return g;
}

function drawLiftPanelCanvases() {
  const W = 640;
  const H = 1320;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const em = document.createElement('canvas');
  em.width = W;
  em.height = H;
  const ectx = em.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  // Floor 15 uses normal unlit styling; only floor 9 is highlighted pink.
  const left = [['15', ''], ['13', ''], ['11', ''], ['9', 'pink'], ['7', ''], ['5', ''], ['3', ''], ['1', ''], ['open', 'door']];
  const right = [['', 'alarm'], ['14', ''], ['12', ''], ['10', ''], ['8', ''], ['6', ''], ['4', ''], ['2', ''], ['close', 'door']];

  function drawDoorGlyph(gctx, label, x, y) {
    gctx.fillStyle = '#eef3f6';
    gctx.strokeStyle = '#eef3f6';
    gctx.lineWidth = 3.5;
    // Vertical centre bar
    gctx.beginPath();
    gctx.moveTo(x, y - 13);
    gctx.lineTo(x, y + 13);
    gctx.stroke();
    if (label === 'open') {
      // Door OPEN: <| | |> (triangles pointing OUTWARD)
      gctx.beginPath();
      gctx.moveTo(x - 21, y);
      gctx.lineTo(x - 8, y - 12);
      gctx.lineTo(x - 8, y + 12);
      gctx.closePath();
      gctx.fill();
      gctx.beginPath();
      gctx.moveTo(x + 21, y);
      gctx.lineTo(x + 8, y - 12);
      gctx.lineTo(x + 8, y + 12);
      gctx.closePath();
      gctx.fill();
    } else {
      // Door CLOSE: |> | <| (triangles pointing INWARD)
      gctx.beginPath();
      gctx.moveTo(x - 7, y);
      gctx.lineTo(x - 20, y - 12);
      gctx.lineTo(x - 20, y + 12);
      gctx.closePath();
      gctx.fill();
      gctx.beginPath();
      gctx.moveTo(x + 7, y);
      gctx.lineTo(x + 20, y - 12);
      gctx.lineTo(x + 20, y + 12);
      gctx.closePath();
      gctx.fill();
    }
  }

  function button(label, kind, x, y) {
    if (!label && kind !== 'alarm') return;
    // Subtle dark recess shadow ring on stainless wall
    ctx.beginPath();
    ctx.arc(x, y, 52, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(28, 26, 24, 0.55)';
    ctx.fill();

    if (kind === 'alarm') {
      ctx.beginPath();
      ctx.arc(x, y, 47, 0, Math.PI * 2);
      ctx.fillStyle = '#c8c4bc';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 40, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c310';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#b88d00';
      ctx.stroke();
      // Emissive glow for yellow alarm button
      ectx.beginPath();
      ectx.arc(x, y, 39, 0, Math.PI * 2);
      ectx.fillStyle = '#5a4604';
      ectx.fill();
      // Bell icon
      ctx.fillStyle = '#2d2200';
      ctx.beginPath();
      ctx.arc(x, y - 4, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x - 13, y - 4, 26, 12);
      ctx.fillRect(x - 17, y + 7, 34, 4);
      ctx.beginPath();
      ctx.arc(x, y + 14, 4, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // Brushed metallic outer bezel
    const rim = ctx.createLinearGradient(x - 47, y - 47, x + 47, y + 47);
    rim.addColorStop(0, '#dde1e4');
    rim.addColorStop(0.5, '#9ea4a8');
    rim.addColorStop(1, '#c8cdd0');
    ctx.beginPath();
    ctx.arc(x, y, 47, 0, Math.PI * 2);
    ctx.fillStyle = rim;
    ctx.fill();

    if (kind === 'pink') {
      // Floor 9: glowing magenta/pink ring AND filled pink centre
      ctx.beginPath();
      ctx.arc(x, y, 47, 0, Math.PI * 2);
      ctx.strokeStyle = '#ff2e88';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.fillStyle = '#ff388c';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ectx.beginPath();
      ectx.arc(x, y, 47, 0, Math.PI * 2);
      ectx.strokeStyle = '#ff2e88';
      ectx.lineWidth = 9;
      ectx.stroke();
      ectx.beginPath();
      ectx.arc(x, y, 36, 0, Math.PI * 2);
      ectx.fillStyle = '#ff388c';
      ectx.fill();
    } else {
      // Standard dark metallic push-button with crisp light inner ring
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.fillStyle = '#262b31';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#cfd6dc';
      ctx.stroke();
      ctx.fillStyle = '#f0f4f7';
    }

    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (kind === 'door') {
      drawDoorGlyph(ctx, label, x, y);
      drawDoorGlyph(ectx, label, x, y);
    } else {
      ctx.fillText(label, x, y + 1);
      ectx.font = 'bold 34px sans-serif';
      ectx.textAlign = 'center';
      ectx.textBaseline = 'middle';
      ectx.fillStyle = kind === 'pink' ? '#ffffff' : '#6c747c';
      ectx.fillText(label, x, y + 1);
    }
  }

  left.forEach((b, i) => button(b[0], b[1], 215, 92 + i * 141));
  right.forEach((b, i) => button(b[0], b[1], 425, 92 + i * 141));

  const color = new THREE.CanvasTexture(c);
  color.colorSpace = THREE.SRGBColorSpace;
  const emissive = new THREE.CanvasTexture(em);
  emissive.colorSpace = THREE.SRGBColorSpace;
  return { color, emissive };
}

// The guide uses the curve to place labels before the interior is requested.
function corridorLayout() {
  const g = new THREE.Group();
  const wing = new THREE.Group();
  wing.name = '9F curved corridor';
  wing.rotation.y = -Math.PI / 2;
  wing.position.set(-24.8, 0, 7.0);


  // Curved 9/F corridor in wing-local coordinates.
  const CURVE_R = 20.0;
  const CURVE_A = 0.92; // radians (~53°) left bend
  const START_Z = 3.2;
  const CURVE_X0 = -8.2; // offset curve into connector exit
  g.userData.curve = { R: CURVE_R, A: CURVE_A, z0: START_Z, x0: CURVE_X0, doorU: 1 };
  g.userData.wing = wing;
  return g;
}

function buildCorridor(g) {
  // Stone field with a dark perimeter and a lighter inset on the lift axis.
  const tiles = stoneTileTex();
  tiles.repeat.set(5, 5);
  const stone = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.38 });
  const border = mat(0x514438, { roughness: 0.36 });
  const brass = mat(0xcaa674, { metalness: 0.45, roughness: 0.34 });
  g.add(box(7.4, 0.05, 7.6, stone, 0, 0.02, -2.95));
  const inset = stone.clone();
  inset.map = tiles.clone();
  inset.map.repeat.set(2, 2);
  inset.emissive.setHex(0x41382d);
  g.add(box(3.1, 0.006, 2.4, inset, 0, 0.046, -2.9));
  for (const side of [-1, 1]) {
    g.add(box(0.42, 0.006, 7.1, border, side * 3.39, 0.046, -2.8));
    g.add(box(6.36, 0.006, 0.42, border, 0, 0.046, -2.8 + side * 3.34));
    g.add(box(0.08, 0.006, 2.56, border, side * 1.59, 0.046, -2.9));
    g.add(box(3.1, 0.006, 0.08, border, 0, 0.046, -2.9 + side * 1.24));
  }
  // Recessed ceiling with warm light at the edge of the timber fascia.
  const ivory = mat(0xfff3dd, { roughness: 0.8 });
  const glow = mat(0xffe5af, { emissive: 0xffbc62, emissiveIntensity: 1.6 });
  const oak = new THREE.MeshStandardMaterial({ map: veneerTex('#af7846'), roughness: 0.48 });
  const vestCeil = box(8.2, 0.08, 8, ivory, 0, 3.28, -2.4);
  vestCeil.userData.noCast = true;
  g.add(vestCeil);
  for (const side of [-1, 1]) {
    for (const alongX of [true, false]) {
      const soffit = new THREE.Group();
      soffit.position.set(0, 0, -2.8);
      soffit.rotation.y = alongX ? 0 : Math.PI / 2;
      const len = alongX ? 7.2 : 5.4;
      soffit.add(box(len, 0.26, 0.9, ivory, 0, 2.91, side * 3.15));
      soffit.add(box(len, 0.16, 0.05, oak, 0, 2.86, side * 2.7));
      soffit.add(box(len, 0.08, 0.05, glow, 0, 3, side * 2.7));
      g.add(soffit);
    }
    for (const z of [-4.35, -2.8, -1.25]) {
      g.add(box(1.05, 0.04, 0.36, glow, side * 1.18, 3.21, z));
    }
  }
  const lobby9 = new THREE.PointLight(0xffd7a0, 11, 16, 2);
  lobby9.position.set(0.4, 2.7, -2.2);
  g.add(lobby9);
  const wtex = veneerTex('#c9a66e');
  wtex.repeat.set(2.2, 2.6);
  const wood = new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.55 });
  // lift wall (behind camera at start) — open centre bay so walk-out reads continuously
  g.add(box(2.6, 3.4, 0.2, wood, -3.0, 1.7, -6.4));
  g.add(box(2.6, 3.4, 0.2, wood, 3.0, 1.7, -6.4));
  g.add(box(8.5, 0.7, 0.2, wood, 0, 3.05, -6.4)); // header over open bay
  for (const x of [-3.0, 3.0]) {
    g.add(box(1.5, 2.6, 0.06, mat(0x5e656c, { metalness: 0.76, roughness: 0.38 }), x, 1.3, -6.28));
  }
  // open lift doorway behind (continuous exit)
  g.add(box(0.08, 2.6, 0.08, mat(0x888888, { metalness: 0.55 }), -1.1, 1.3, -6.35));
  g.add(box(0.08, 2.6, 0.08, mat(0x888888, { metalness: 0.55 }), 1.1, 1.3, -6.35));
  // large floor digit beside lifts
  const nineBig = signPlane('9', 1.6, { bg: '#1a1a1a', color: '#ffffff', border: '#1a1a1a' });
  nineBig.position.set(3.2, 2.15, -6.25);
  g.add(nineBig);

  // Close both returns against the oak jambs. The opening is centred on z = -1.2.
  const landingWall = plasterMat(0xf2ebdd);
  for (const [x, start, end] of [[-3.7, -6.5, -2.25], [-3.7, -0.15, 0.85], [3.7, -6.5, 0.85]]) {
    const mid = (start + end) / 2;
    const len = end - start;
    g.add(box(0.2, 3.4, len, landingWall, x, 1.7, mid));
    const face = Math.sign(x) * 3.57;
    g.add(box(0.06, 1.04, len, oak, face, 0.55, mid));
    g.add(box(0.09, 0.025, len, brass, face, 1.08, mid));
    g.add(box(0.09, 0.12, len, border, face, 0.09, mid));
  }
  g.add(box(0.2, 0.8, 2.1, landingWall, -3.7, 3, -1.2));
  const GZ = 0.85;
  const frame = mat(0x41372e, { metalness: 0.55, roughness: 0.4 });
  // Panel joints and bronze base below the department plaque.
  for (const [start, end, count] of [[-3.6, 0.15, 5], [2.15, 3.6, 2]]) {
    const width = (end - start) / count;
    g.add(box(end - start, 3.4, 0.08, border, (start + end) / 2, 1.7, GZ));
    for (let i = 0; i < count; i++) {
      g.add(box(width - 0.012, 2.7, 0.06, oak, start + width * (i + 0.5), 1.47, GZ - 0.06));
    }
    g.add(box(end - start, 0.14, 0.12, border, (start + end) / 2, 0.105, GZ - 0.04));
  }
  g.add(box(2.05, 0.75, 0.16, oak, 1.15, 3.025, GZ));
  const glassX = 1.15;
  const lobbyPane = glassMat({ color: 0xb7d4e2, opacity: 0.46, envMapIntensity: 2.2, extra: { roughness: 0.04, metalness: 0.4 } });
  const lobbySheen = glassMat({ color: 0xf4fbff, opacity: 0.28, envMapIntensity: 1.6, extra: { roughness: 0.02, metalness: 0.08, depthWrite: false } });
  const lobbyBack = glassMat({
    color: 0x8eafc2, opacity: 0.28, envMapIntensity: 1.7,
    extra: { roughness: 0.06, metalness: 0.28, depthWrite: false },
  });
  const doorHandle = mat(0xd7dee4, { metalness: 0.86, roughness: 0.2 });
  for (const x of [glassX - 0.5, glassX + 0.5]) {
    g.add(box(0.85, 2.55, 0.04, lobbyPane, x, 1.3, GZ));
    const backPane = box(0.74, 2.28, 0.02, lobbyBack, x, 1.28, GZ + 0.045);
    backPane.userData.noCast = true;
    g.add(backPane);
    const streak = box(0.09, 2.15, 0.012, lobbySheen, x - 0.24, 1.5, GZ - 0.035);
    streak.userData.noCast = true;
    g.add(streak);
    const streak2 = box(0.035, 1.35, 0.01, lobbySheen, x + 0.22, 1.7, GZ - 0.03);
    streak2.userData.noCast = true;
    g.add(streak2);
    g.add(box(0.85, 0.045, 0.05, frame, x, 1.32, GZ));
  }
  g.add(box(0.028, 0.46, 0.03, doorHandle, glassX - 0.2, 1.12, GZ - 0.05));
  g.add(box(0.028, 0.46, 0.03, doorHandle, glassX + 0.2, 1.12, GZ - 0.05));
  for (const x of [glassX - 1.0, glassX, glassX + 1.0]) {
    g.add(box(0.07, 2.65, 0.07, frame, x, 1.32, GZ));
  }
  g.add(box(2.1, 0.1, 0.08, frame, glassX, 2.65, GZ));

  // Department plaque on the front-right. The shield is the official phoenix.
  const logoX = -1.45;
  const deptLogo = artMesh(drawDeptPlaque(), 2.05);
  deptLogo.rotation.y = Math.PI;
  deptLogo.position.set(logoX, 1.78, GZ - 0.12);
  g.add(deptLogo);

  // SECOND door on the right (-X): wood-framed glass leaf ajar — THIS is the path
  const d2frame = mat(0xb08960, { roughness: 0.55 });
  // jambs in vestibule wall plane
  g.add(box(0.14, 2.6, 0.14, d2frame, -3.62, 1.3, -2.25));
  g.add(box(0.14, 2.6, 0.14, d2frame, -3.62, 1.3, -0.15));
  g.add(box(0.14, 0.14, 2.2, d2frame, -3.62, 2.62, -1.2));
  // ajar glass leaf (hinged on far jamb, swung into vestibule so opening is clear)
  const leaf2 = new THREE.Group();
  leaf2.add(box(0.04, 2.4, 1.05, glassMat({ color: 0xe8f6fc, opacity: 0.22, extra: { side: THREE.DoubleSide } }), 0, 1.2, 0));
  leaf2.add(box(0.05, 2.45, 0.05, mat(0x2a2e32, { metalness: 0.5 }), 0, 1.2, -0.52));
  leaf2.add(box(0.05, 2.45, 0.05, mat(0x2a2e32, { metalness: 0.5 }), 0, 1.2, 0.52));
  leaf2.add(box(0.05, 0.05, 1.05, mat(0x2a2e32, { metalness: 0.5 }), 0, 2.4, 0));
  leaf2.add(box(0.04, 1.1, 0.04, mat(0x1a1a1a, { metalness: 0.7 }), 0.06, 1.25, 0.25));
  leaf2.position.set(-3.35, 0, -0.35);
  leaf2.rotation.y = 0.95; // swung open toward +Z / into room
  g.add(leaf2);

  // Straight hall beyond the right-hand door. The curved corridor continues this
  // direction. There is no second corner.
  const HALF_W = 1.55;
  const hallZ = -1.2;
  const connCarpMat = corridorFloorMat(12, 3);
  const connWall = plasterMat(0xf5f4f0);
  const slimSkirtMat = mat(0x3c3e42, { roughness: 0.72 });
  const corrCeilMat = mat(0xf0f1f2, { roughness: 0.82 });
  const corrGridMat = mat(0xaeb1b4, { roughness: 0.65 });
  const corrStripLight = mat(0xfaf8f2, { emissive: 0xfff8e8, emissiveIntensity: 0.92, roughness: 0.25 });
  const corrCoveShadow = mat(0x676b70, { roughness: 0.75 });
  const connFrm = new THREE.MeshStandardMaterial({
    map: veneerTex('#c39a68'), roughness: 0.56, metalness: 0.02,
  });
  const doorWoodMat = new THREE.MeshStandardMaterial({
    map: paintedDoorTex('#c69f73', { panels: false }),
    roughness: 0.54,
    metalness: 0.02,
  });
  const doorEdgeMat = mat(0x7c5936, { roughness: 0.58 });
  const doorRevealMat = mat(0x4a3520, { roughness: 0.65 });
  const leverHandleMat = mat(0xcad0d6, { metalness: 0.82, roughness: 0.24 });

  g.add(box(24.4, 0.05, HALF_W * 2, connCarpMat, -15.9, 0.02, hallZ));
  const connCeil = box(24.4, 0.1, HALF_W * 2, corrCeilMat, -15.9, 3.25, hallZ);
  connCeil.userData.noCast = true;
  connCeil.userData.noReceive = true;
  g.add(connCeil);
  for (const side of [-1, 1]) {
    const wallZ = hallZ + side * HALF_W;
    const wall = box(24.4, 3.2, 0.14, connWall, -15.9, 1.6, wallZ);
    wall.userData.noReceive = true;
    g.add(wall);
    g.add(floorShadowStrip(24.2, 0.36, -15.9, 0.048, wallZ - side * 0.25, side < 0 ? Math.PI : 0));
    g.add(box(24.2, 0.075, 0.03, slimSkirtMat, -15.9, 0.075, wallZ - side * 0.085));
    const trim = box(24.2, 0.035, 0.05, corrCoveShadow, -15.9, 3.185, wallZ - side * 0.12);
    trim.userData.noCast = true;
    g.add(trim);
  }
  for (let gx = -4.6; gx >= -27.4; gx -= 1.2) {
    const rib = box(0.025, 0.015, HALF_W * 2 - 0.24, corrGridMat, gx, 3.192, -1.2);
    rib.userData.noCast = true;
    g.add(rib);
  }
  // Paired continuous recessed linear ceiling light strips (smooth illumination, no isolated squares)
  for (const lz of [-1.72, -0.68]) {
    const trough = box(23.6, 0.024, 0.13, corrGridMat, -15.9, 3.19, lz);
    trough.userData.noCast = true;
    g.add(trough);
    const strip = box(23.5, 0.016, 0.085, corrStripLight, -15.9, 3.178, lz);
    strip.userData.noCast = true;
    g.add(strip);
  }

  const hallDoorXs = [-8.2, -12.8, -17.4, -22.0];
  hallDoorXs.forEach((zx, index) => {
    for (const dir of [-1, 1]) {
      const zFace = hallZ - dir * (HALF_W - 0.072);
      // Leave the long painted wall opposite the office doors visible.
      if (dir === 1 && index !== 2) continue;
      g.add(box(1.05, 2.3, 0.018, doorRevealMat, zx, 1.18, zFace));
      // Flush wood door leaf set inside slim mitered wood architrave
      g.add(doorSlab(1.02, 2.24, 0.036, doorWoodMat, doorEdgeMat, zx, 1.15, zFace));
      g.add(box(0.055, 2.34, 0.048, connFrm, zx - 0.545, 1.18, zFace + dir * 0.02));
      g.add(box(0.055, 2.34, 0.048, connFrm, zx + 0.545, 1.18, zFace + dir * 0.02));
      g.add(box(1.145, 0.055, 0.048, connFrm, zx, 2.325, zFace + dir * 0.02));
      // Brushed stainless lever handle
      g.add(box(0.025, 0.055, 0.022, leverHandleMat, zx + 0.36, 1.04, zFace + dir * 0.026));
      g.add(box(0.11, 0.02, 0.02, leverHandleMat, zx + 0.31, 1.04, zFace + dir * 0.048));
    }
  });
  // Even, continuous warm-neutral fill illumination along straight hall
  for (const lx of [-5.5, -9.5, -13.5, -17.5, -21.5, -25.5]) {
    const lampLight = new THREE.PointLight(0xfffbf3, 2.65, 10, 2);
    lampLight.position.set(lx, 2.75, -1.2);
    g.add(lampLight);
  }

  // Local +Z of the curve becomes world -X, so the hall continues straight, then bends.
  const { wing, curve } = g.userData;
  g.add(wing);
  const { R: CURVE_R, A: CURVE_A, z0: START_Z, x0: CURVE_X0 } = curve;
  const carpMat = corridorFloorMat(1, 2);
  const wallMat = plasterMat(0xf5f4f0);
  const frameMat = connFrm;
  const baseMat = slimSkirtMat;
  const segs = 16;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * CURVE_A;
    const a1 = ((i + 1) / segs) * CURVE_A;
    const am = (a0 + a1) / 2;
    const segLen = (CURVE_R + HALF_W) * (a1 - a0) + 0.025;
    const cx = CURVE_X0 - CURVE_R * (1 - Math.cos(am));
    const cz = START_Z + CURVE_R * Math.sin(am);
    const seg = new THREE.Group();
    seg.position.set(cx, 0, cz);
    seg.rotation.y = -am;
    seg.add(box(HALF_W * 2, 0.05, segLen, carpMat, 0, 0.02, 0));
    const wallL = box(0.14, 3.25, segLen, wallMat, -HALF_W, 1.62, 0);
    const wallR = box(0.14, 3.25, segLen, wallMat, HALF_W, 1.62, 0);
    wallL.userData.noReceive = true;
    wallR.userData.noReceive = true;
    seg.add(wallL);
    seg.add(wallR);
    // Slim restrained dark-charcoal skirting
    seg.add(box(0.03, 0.075, segLen, baseMat, -HALF_W + 0.085, 0.075, 0));
    seg.add(box(0.03, 0.075, segLen, baseMat, HALF_W - 0.085, 0.075, 0));
    const doorHere = i % 3 === 1 && i < segs - 2;
    seg.add(floorShadowStrip(segLen, 0.3, -HALF_W + 0.22, 0.048, 0, -Math.PI / 2));
    seg.add(floorShadowStrip(segLen, 0.3, HALF_W - 0.22, 0.048, 0, Math.PI / 2));
    // Acoustic panel ceiling with perimeter cove trim, transverse joint, and continuous paired linear lights
    const segCeil = box(HALF_W * 2, 0.1, segLen, corrCeilMat, 0, 3.28, 0);
    segCeil.userData.noCast = true;
    seg.add(segCeil);
    for (const sx of [-HALF_W + 0.12, HALF_W - 0.12]) {
      const cTrim = box(0.05, 0.035, segLen, corrCoveShadow, sx, 3.215, 0);
      cTrim.userData.noCast = true;
      seg.add(cTrim);
    }
    const cRib = box(HALF_W * 2 - 0.24, 0.015, 0.025, corrGridMat, 0, 3.222, 0);
    cRib.userData.noCast = true;
    seg.add(cRib);
    for (const lx of [-0.52, 0.52]) {
      const sTrough = box(0.13, 0.024, segLen, corrGridMat, lx, 3.22, 0);
      sTrough.userData.noCast = true;
      seg.add(sTrough);
      const sStrip = box(0.085, 0.016, segLen, corrStripLight, lx, 3.208, 0);
      sStrip.userData.noCast = true;
      seg.add(sStrip);
    }
    if (doorHere) {
      for (const s of [-1, 1]) {
        if (s === 1 && i !== 7) continue;
        const xFace = s * (HALF_W - 0.075);
        seg.add(box(0.018, 2.3, 1.05, doorRevealMat, xFace, 1.18, 0));
        seg.add(doorSlab(0.036, 2.24, 1.02, doorWoodMat, doorEdgeMat, xFace, 1.15, 0));
        seg.add(box(0.048, 2.34, 0.055, frameMat, xFace - s * 0.02, 1.18, -0.545));
        seg.add(box(0.048, 2.34, 0.055, frameMat, xFace - s * 0.02, 1.18, 0.545));
        seg.add(box(0.048, 0.055, 1.145, frameMat, xFace - s * 0.02, 2.325, 0));
        // Brushed stainless lever handle
        seg.add(box(0.022, 0.055, 0.025, leverHandleMat, xFace - s * 0.026, 1.04, 0.36));
        seg.add(box(0.02, 0.02, 0.11, leverHandleMat, xFace - s * 0.048, 1.04, 0.31));
      }
    }
    if (i % 4 === 2) {
      const curveLight = new THREE.PointLight(0xfffbf3, 2.65, 10, 2);
      curveLight.position.set(0, 2.78, 0);
      seg.add(curveLight);
    }
    wing.add(seg);
  }
  const endA = CURVE_A;
  const endCap = new THREE.Group();
  endCap.position.set(
    CURVE_X0 - CURVE_R * (1 - Math.cos(endA)),
    0,
    START_Z + CURVE_R * Math.sin(endA)
  );
  endCap.rotation.y = -endA;
  const doorHalf = 0.95;
  const sideW = HALF_W - doorHalf;
  endCap.add(box(sideW, 3.3, 1.1, wallMat, -(doorHalf + sideW / 2), 1.65, -0.2));
  endCap.add(box(sideW, 3.3, 1.1, wallMat, doorHalf + sideW / 2, 1.65, -0.2));
  endCap.add(box(sideW, 0.075, 1.12, baseMat, -(doorHalf + sideW / 2), 0.075, -0.2));
  endCap.add(box(sideW, 0.075, 1.12, baseMat, doorHalf + sideW / 2, 0.075, -0.2));
  endCap.add(box(doorHalf * 2, 0.72, 0.16, wallMat, 0, 2.95, 0.18));
  const jambMat = new THREE.MeshStandardMaterial({
    map: paintedDoorTex('#b8956a', { panels: false }),
    roughness: 0.56,
    metalness: 0,
  });
  endCap.add(box(0.11, 2.55, 0.14, jambMat, -doorHalf, 1.28, 0.26));
  endCap.add(box(0.11, 2.55, 0.14, jambMat, doorHalf, 1.28, 0.26));
  endCap.add(box(doorHalf * 2 + 0.16, 0.11, 0.14, jambMat, 0, 2.55, 0.26));
  endCap.add(box(HALF_W * 2 + 0.6, 0.05, 2.0, carpMat, 0, 0.02, 0.35));
  const door928 = signPlane('Room 928', 1.18, { bg: '#10243a', canvasWidth: 1100, canvasHeight: 200 });
  door928.material.side = THREE.FrontSide; // Lettering faces the corridor only.
  door928.position.set(0, 2.58, -0.22);
  endCap.add(door928);
  wing.add(endCap);

  const travelX = -Math.sin(endA);
  const travelZ = Math.cos(endA);
  const endX = CURVE_X0 - CURVE_R * (1 - Math.cos(endA));
  const endZ = START_Z + CURVE_R * Math.sin(endA);
  const room = new THREE.Group();
  const doorAdvance = 0.22;
  // R928A + R928B: long straight side on the corridor, slanted outer wall opposite.
  // Facing along the room (+Z), the slanted glass is on the right (+X).
  const z0 = -4.6;
  const z1 = 9.0;
  // The room uses its original local datum, independent of the corridor width.
  const roomOffset = 1.85;
  const xS = roomOffset;
  const xNear = roomOffset + 7.8;
  const xFar = roomOffset + 12.6;
  // Turn the room so the doorway stays on the corridor end and the glass sits on the right.
  const oldYaw = -endA - Math.PI / 2;
  const newYaw = oldYaw - Math.PI / 2;
  const oldPosX = endX + travelX * (doorAdvance - roomOffset);
  const oldPosZ = endZ + travelZ * (doorAdvance - roomOffset);
  const yawPoint = (x, z, yaw) => {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return [x * c + z * s, -x * s + z * c];
  };
  const oldDoor = yawPoint(xS, 0, oldYaw);
  // Keep the corridor and zoom fixed. Register the room by the southeast
  // entrance, leaving only a short return before the east window wall.
  const roomDoorHalf = 1.0;
  const eastReturn = 0.5;
  const doorCx = xNear - eastReturn - roomDoorHalf;
  const newDoor = yawPoint(doorCx, -z0, newYaw);
  room.position.set(
    oldPosX + oldDoor[0] - newDoor[0],
    0,
    oldPosZ + oldDoor[1] - newDoor[1]
  );
  room.rotation.y = newYaw;
  const xOuter = (z) => xNear + (xFar - xNear) * ((z - z0) / (z1 - z0));
  const trap = [[xS, z0], [xS, z1], [xFar, z1], [xNear, z0]];
  room.add(extrudeFootprint(trap, 0, 0.04, 0x45494d, { roughness: 0.96 }));
  const roomCarp = carpetTex();
  // Carry the same carpet right up to the diagonal window sill.
  const carpet = new THREE.BufferGeometry();
  carpet.setAttribute('position', new THREE.Float32BufferAttribute(trap.flatMap(([x, z]) => [x, 0.042, z]), 3));
  carpet.setAttribute('uv', new THREE.Float32BufferAttribute(trap.flatMap(([x, z]) => [(x - xS) / 2, (z - z0) / 2]), 2));
  carpet.setIndex([0, 1, 2, 0, 2, 3]);
  carpet.computeVertexNormals();
  room.add(new THREE.Mesh(carpet, new THREE.MeshStandardMaterial({ map: roomCarp, roughness: 0.96 })));

  // Soft contact shadows keep the furniture grounded in diffuse window light.
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const shadowCtx = shadowCanvas.getContext('2d');
  const falloff = shadowCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  falloff.addColorStop(0, 'rgba(15,20,29,0.48)');
  falloff.addColorStop(1, 'rgba(15,20,29,0)');
  shadowCtx.fillStyle = falloff;
  shadowCtx.fillRect(0, 0, 128, 128);
  const contact = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false,
  });
  function floorContact(x, z, w, d) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(w, d), contact);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0.046, z);
    room.add(patch);
  }

  // Modular warm-oak seminar tables with dark edge trim, recessed modesty panel, T-legs & power strip
  const tableWoodTex = veneerTex('#dcd1be');
  tableWoodTex.repeat.set(1.2, 3.2);
  const tableTop = new THREE.MeshStandardMaterial({ map: tableWoodTex, roughness: 0.44, metalness: 0.03 });
  const tableTrim = mat(0x524c44, { roughness: 0.52 });
  const tableModesty = mat(0x88847c, { roughness: 0.62 });
  const tableLeg = mat(0x282b2e, { metalness: 0.45, roughness: 0.42 });
  const grommetMat = mat(0xa8a39a, { metalness: 0.35, roughness: 0.45 });

  // Contoured olive-green ergonomic seminar chair materials
  const seatGreen = mat(0x608834, { roughness: 0.56 });
  const seatTrim = mat(0x4b6e26, { roughness: 0.62 });
  const chairMetal = mat(0x24272a, { metalness: 0.55, roughness: 0.38 });
  const chairPad = mat(0x2d3034, { roughness: 0.52 });

  function seminarTable(x, z, len) {
    floorContact(x, z, 2.1, len + 1.25);
    // Tabletop with chamfered dark under-edge
    room.add(box(1.16, 0.032, len, tableTrim, x, 0.722, z));
    room.add(box(1.12, 0.028, len - 0.04, tableTop, x, 0.748, z));
    // Modular tops have narrow joints and recessed cable covers.
    for (const offset of [-len / 4, 0, len / 4]) {
      room.add(box(1.11, 0.002, 0.008, tableTrim, x, 0.762, z + offset));
    }
    for (const offset of [-3, -1, 1, 3].map(i => i * len / 8)) {
      room.add(box(0.13, 0.009, 0.29, tableLeg, x, 0.765, z + offset));
      room.add(box(0.11, 0.008, 0.255, grommetMat, x, 0.77, z + offset));
    }
    // Subtle slim brushed power/data channel
    room.add(box(0.045, 0.006, len - 1.1, grommetMat, x, 0.763, z));
    // Recessed under-table modesty apron
    room.add(box(0.04, 0.24, len - 0.4, tableModesty, x, 0.57, z));
    // Sleek dark metal T-legs with floor glides
    const numLegs = Math.max(2, Math.round(len / 2.2) + 1);
    for (let k = 0; k < numLegs; k++) {
      const dz = -len / 2 + 0.35 + (k / (numLegs - 1)) * (len - 0.7);
      // Horizontal floor foot bar
      room.add(box(0.86, 0.032, 0.055, tableLeg, x, 0.059, z + dz));
      // Twin upright columns
      room.add(box(0.045, 0.66, 0.045, tableLeg, x - 0.32, 0.38, z + dz));
      room.add(box(0.045, 0.66, 0.045, tableLeg, x + 0.32, 0.38, z + dz));
      // Upper cross-beam
      room.add(box(0.92, 0.04, 0.045, tableLeg, x, 0.69, z + dz));
    }
  }

  function seminarChair(x, z, rot) {
    const c = new THREE.Group();
    // Contoured rounded seat pan with waterfall front
    const pan = new THREE.Mesh(new RoundedBoxGeometry(0.43, 0.055, 0.41, 2, 0.02), seatGreen);
    pan.position.set(0, 0.455, 0.01);
    pan.rotation.x = -0.04;
    pan.castShadow = true;
    c.add(pan);
    // Dark molded under-seat shell
    const under = new THREE.Mesh(new RoundedBoxGeometry(0.39, 0.028, 0.36, 2, 0.01), chairPad);
    under.position.set(0, 0.422, 0.0);
    c.add(under);
    // Slightly splayed tubular steel 4-leg frame
    for (const sx of [-0.175, 0.175]) {
      for (const [sz, tiltX] of [[-0.16, 0.07], [0.16, -0.07]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.43, 8), chairMetal);
        leg.position.set(sx, 0.215, sz);
        leg.rotation.x = tiltX;
        leg.castShadow = true;
        c.add(leg);
      }
      // Side armrest & back support loop
      const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.24, 8), chairMetal);
      armPost.position.set(sx * 1.12, 0.55, -0.04);
      c.add(armPost);
      const armRest = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.022, 0.24, 2, 0.008), chairPad);
      armRest.position.set(sx * 1.12, 0.665, 0.0);
      c.add(armRest);
      // Curved backrest support spine
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.38, 8), chairMetal);
      spine.position.set(sx * 0.72, 0.61, -0.175);
      spine.rotation.x = -0.14;
      c.add(spine);
    }
    // Ergonomic slightly reclined rounded backrest with dark rear shell
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.41, 0.34, 0.045, 2, 0.02), seatGreen);
    back.position.set(0, 0.74, -0.175);
    back.rotation.x = -0.14;
    back.castShadow = true;
    c.add(back);
    const backShell = new THREE.Mesh(new RoundedBoxGeometry(0.39, 0.32, 0.018, 2, 0.012), seatTrim);
    backShell.position.set(0, 0.74, -0.194);
    backShell.rotation.x = -0.14;
    c.add(backShell);
    floorContact(x, z, 0.96, 0.88);
    c.position.set(x, 0.042, z);
    c.rotation.y = rot;
    room.add(c);
  }

  // Centre the pair across the usable width at mid-room, reserving the
  // outer 0.9 m for window seating along the sloping east wall.
  const tableMidZ = (z0 + z1) / 2;
  const aisleX = (xS + xOuter(tableMidZ) - 0.9) / 2;
  const count = 8;
  const pitch = 0.85;
  const length = count * pitch;
  const start = tableMidZ - length / 2;
  for (const x of [aisleX - 1.55, aisleX + 1.55]) {
    seminarTable(x, tableMidZ, length);
    for (let i = 0; i < count; i++) {
      const z = start + (i + 0.5) * pitch;
      seminarChair(x - 0.81, z, Math.PI / 2);
      seminarChair(x + 0.81, z, -Math.PI / 2);
    }
  }
  // Follow the east glazing, leaving the entrance and north cupboard clear.
  const windowYaw = Math.atan2(xFar - xNear, z1 - z0);
  const windowSeats = 16;
  for (let i = 0; i < windowSeats; i++) {
    const z = z0 + 1.4 + i * 0.68;
    seminarChair(xOuter(z) - 0.62, z, windowYaw - Math.PI / 2);
  }

  // Refined modern walnut wooden lectern (kept per standing rule)
  const lecWoodTex = veneerTex('#7a4f2d');
  const lecWood = new THREE.MeshStandardMaterial({ map: lecWoodTex, roughness: 0.46 });
  const lecDark = mat(0x2d2219, { roughness: 0.55 });
  // Room-local south is the entrance wall (z0), west is xS. The speaker
  // stands behind the southwest lectern, facing north toward the tables.
  const lecX = xS + 0.78;
  const lecZ = z0 + 1.47;
  floorContact(lecX, lecZ, 1.32, 1.1);
  room.add(box(0.68, 0.05, 0.5, lecDark, lecX, 0.068, lecZ));
  room.add(box(0.56, 0.92, 0.4, lecWood, lecX, 0.52, lecZ));
  room.add(box(0.46, 0.78, 0.03, mat(0x5b391f, { roughness: 0.52 }), lecX, 0.53, lecZ - 0.195));
  const podiumTop = box(0.66, 0.045, 0.48, lecWood, lecX, 1.02, lecZ - 0.02);
  podiumTop.rotation.x = 0.16;
  room.add(podiumTop);
  const podiumLip = box(0.64, 0.035, 0.025, lecDark, lecX, 0.995, lecZ - 0.24);
  room.add(podiumLip);
  // Slim gooseneck microphone on lectern
  const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.19, 8), chairMetal);
  micStem.position.set(lecX + 0.18, 1.11, lecZ - 0.06);
  micStem.rotation.x = -0.22;
  room.add(micStem);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), mat(0x181a1c, { roughness: 0.7 }));
  micHead.position.set(lecX + 0.18, 1.20, lecZ - 0.08);
  room.add(micHead);

  // Flush writing panels flank the display on the north wall.
  const boardFace = mat(0xf4fafb, { roughness: 0.26, envMapIntensity: 0.25 });
  const boardTrim = mat(0xb1babd, { metalness: 0.45, roughness: 0.34 });
  for (const [center, width] of [[0.95, 1.48], [4.7, 1.48], [6.22, 1.48]]) {
    room.add(box(width + 0.035, 1.32, 0.035, boardTrim, xS + center, 1.78, z1 - 0.11));
    room.add(box(width, 1.28, 0.018, boardFace, xS + center, 1.78, z1 - 0.135));
    room.add(box(width, 0.026, 0.09, boardTrim, xS + center, 1.115, z1 - 0.15));
  }
  // Sleek 16:9 wall-mounted conference display opposite the larger south screen
  room.add(box(2.16, 1.22, 0.055, mat(0x16181a, { roughness: 0.35 }), xS + 2.8, 1.78, z1 - 0.1));
  room.add(box(2.048, 1.152, 0.025, mat(0x132b42, { emissive: 0x1a3e5e, emissiveIntensity: 0.35, roughness: 0.22 }), xS + 2.8, 1.78, z1 - 0.13));

  const roomWall = plasterMat(0xf2f4f6);
  const mullion = mat(0x524e47, { roughness: 0.38, metalness: 0.35 });
  const sillLedgeMat = mat(0xe6e1d6, { roughness: 0.45 });
  const roomSkirt = mat(0x3a3c40, { roughness: 0.72 });
  function quiet(mesh) {
    mesh.userData.noReceive = true;
    return mesh;
  }
  // West glazing is shaded throughout. Recess each pane behind its roller
  // blind, keeping the lower rails, sill and vertical reveals visible.
  const blindFabric = mat(0xe7e9e8, { roughness: 0.92 });
  const westGlass = mat(0xc2d6df, { emissive: 0x9dbccb, roughness: 0.25 });
  const westShade = mat(0xe8e6dd, { emissive: 0x373b3c, roughness: 0.95 });
  const westLength = z1 - z0;
  const westMid = (z0 + z1) / 2;
  room.add(quiet(box(0.16, 0.6, westLength, roomWall, xS, 0.3, westMid)));
  room.add(quiet(box(0.16, 0.48, westLength, roomWall, xS, 3.11, westMid)));
  room.add(box(0.03, 0.08, westLength, roomSkirt, xS + 0.09, 0.08, westMid));
  room.add(box(0.24, 0.045, westLength, sillLedgeMat, xS + 0.055, 0.6, westMid));
  room.add(box(0.25, 0.16, westLength, blindFabric, xS + 0.06, 2.87, westMid));
  const westBays = 6;
  const bay = (westLength - 0.6) / westBays;
  for (const end of [z0 + 0.15, z1 - 0.15]) {
    room.add(quiet(box(0.16, 2.3, 0.3, roomWall, xS, 1.74, end)));
  }
  for (let i = 0; i < westBays; i++) {
    const z = z0 + 0.3 + (i + 0.5) * bay;
    const hem = 0.68 + (i % 3) * 0.012;
    room.add(box(0.04, 2.29, bay, westGlass, xS, 1.74, z));
    room.add(box(0.09, 2.29, 0.055, mullion, xS + 0.03, 1.74, z - bay / 2));
    room.add(quiet(box(0.02, 2.84 - hem, bay - 0.018, westShade, xS + 0.105, (2.84 + hem) / 2, z)));
    room.add(box(0.035, 0.032, bay - 0.018, boardTrim, xS + 0.105, hem, z));
  }
  const end1 = xFar - xS;
  const leftW = doorCx - roomDoorHalf - xS;
  const rightW = xNear - (doorCx + roomDoorHalf);
  room.add(quiet(box(leftW, 3.35, 0.16, roomWall, xS + leftW / 2, 1.68, z0)));
  room.add(quiet(box(rightW, 3.35, 0.16, roomWall, doorCx + roomDoorHalf + rightW / 2, 1.68, z0)));
  room.add(quiet(box(roomDoorHalf * 2, 0.7, 0.16, roomWall, doorCx, 3.0, z0)));
  room.add(quiet(box(end1, 3.35, 0.16, roomWall, xS + end1 / 2, 1.68, z1)));
  room.add(box(end1, 0.08, 0.03, roomSkirt, xS + end1 / 2, 0.08, z1 - 0.09));

  // Low cupboard below the north display and boards. Leave clearance at
  // both ends for the blind rails and the sloping east window sill.
  const cupboardWidth = end1 - 1.1;
  const cupboardX = xS + 0.35 + cupboardWidth / 2;
  const cupboardWood = new THREE.MeshStandardMaterial({
    map: veneerTex('#b18259'), roughness: 0.56,
  });
  const cupboardReveal = mat(0x4c3526, { roughness: 0.7 });
  const cupboardTop = mat(0xd5c6ae, { roughness: 0.4 });
  room.add(box(cupboardWidth - 0.1, 0.12, 0.42, roomSkirt, cupboardX, 0.1, z1 - 0.31));
  room.add(box(cupboardWidth, 0.71, 0.48, cupboardReveal, cupboardX, 0.515, z1 - 0.34));
  room.add(box(cupboardWidth + 0.04, 0.043, 0.57, cupboardTop, cupboardX, 0.89, z1 - 0.375));
  const pairs = 10;
  const leafWidth = cupboardWidth / (2 * pairs);
  for (let i = 0; i < pairs; i++) {
    const seam = cupboardX - cupboardWidth / 2 + (2 * i + 1) * leafWidth;
    for (const side of [-1, 1]) {
      room.add(box(leafWidth - 0.009, 0.692, 0.027, cupboardWood,
        seam + side * leafWidth / 2, 0.514, z1 - 0.592));
      room.add(box(0.014, 0.13, 0.026, boardTrim,
        seam + side * 0.045, 0.72, z1 - 0.617));
    }
  }
  room.add(floorShadowStrip(cupboardWidth, 0.32, cupboardX, 0.045, z1 - 0.68));

  // Large 16:9 screen on the south wall, clear of the entrance jamb.
  const screenW = Math.min(3.36, leftW - 0.5);
  const screenX = xS + leftW / 2 + 0.3; // Offset clear of the southwest lectern.
  const screenH = screenW * 9 / 16;
  room.add(box(screenW + 0.075, screenH + 0.075, 0.07, mat(0x16181a, { roughness: 0.35 }), screenX, 1.96, z0 + 0.13));
  room.add(box(screenW, screenH, 0.015, mat(0x132b42, { emissive: 0x1a3e5e, emissiveIntensity: 0.35, roughness: 0.35 }), screenX, 1.96, z0 + 0.17));
  const welcome = artMesh(drawWelcomeSlide(), screenW);
  welcome.position.set(screenX, 1.96, z0 + 0.18);
  room.add(welcome);
  g.userData.welcome = welcome;

  // Right-hand panoramic window wall with crisp dark champagne-bronze mullions, sill ledge & blind valance
  const dx = xFar - xNear;
  const dz = z1 - z0;
  const wallLen = Math.hypot(dx, dz);
  const panes = 5;
  for (let i = 0; i < panes; i++) {
    const u0 = i / panes;
    const u1 = (i + 1) / panes;
    const um = (u0 + u1) / 2;
    const px = xNear + dx * um;
    const pz = z0 + dz * um;
    const seg = wallLen / panes - 0.08;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(seg, 2.36),
      new THREE.MeshBasicMaterial({ color: 0xd3efff, transparent: true, opacity: 0.46, depthWrite: false }));
    pane.position.set(px, 1.7, pz);
    pane.rotation.y = windowYaw - Math.PI / 2;
    room.add(pane);
    const drop = [0.34, 0.42, 0.36, 0.48, 0.46][i];
    const shade = box(0.025, drop, seg, blindFabric, px - 0.105, 2.87 - drop / 2, pz);
    const hem = box(0.035, 0.027, seg, boardTrim, px - 0.105, 2.87 - drop, pz);
    shade.rotation.y = hem.rotation.y = windowYaw;
    room.add(shade, hem);
    const mull = box(0.11, 2.66, 0.085, mullion, xNear + dx * u0, 1.72, z0 + dz * u0);
    mull.rotation.y = windowYaw;
    room.add(mull);
    const transom = box(0.09, 0.07, seg, mullion, px, 2.86, pz);
    transom.rotation.y = windowYaw;
    room.add(transom);
    const mid = box(0.07, 0.055, seg, mullion, px, 1.56, pz);
    mid.rotation.y = windowYaw;
    room.add(mid);
  }
  const sill = box(0.18, 0.46, wallLen, roomWall, (xNear + xFar) / 2, 0.25, (z0 + z1) / 2);
  sill.rotation.y = windowYaw;
  room.add(sill);
  const sillCap = box(0.28, 0.05, wallLen, sillLedgeMat, (xNear + xFar) / 2 - 0.05, 0.50, (z0 + z1) / 2);
  sillCap.rotation.y = windowYaw;
  room.add(sillCap);
  const head = box(0.24, 0.48, wallLen, roomWall, (xNear + xFar) / 2 - 0.04, 3.12, (z0 + z1) / 2);
  head.rotation.y = windowYaw;
  room.add(head);

  // Ceiling matching Prof. Ko's R928A/B blueprint (cyt-r928-user.jpg) and real photo (11-seminar-room.jpg):
  // Dark acoustic plenum backing + dense deep walnut slats + 3 longitudinal supply-air/LED channels
  const roomCeilDark = extrudeFootprint(trap, 3.28, 3.36, 0x2a2622, { roughness: 0.92 });
  roomCeilDark.userData.noCast = true;
  room.add(roomCeilDark);
  // White perimeter soffit bulkhead along window wall
  const winSoffit = box(1.05, 0.14, wallLen, roomWall, (xNear + xFar) / 2 - 0.45, 3.22, (z0 + z1) / 2);
  winSoffit.rotation.y = windowYaw;
  winSoffit.userData.noCast = true;
  room.add(winSoffit);
  // Dense medium-dark walnut vertical ceiling baffles
  const slatWood = woodTex('#6d4a2d');
  slatWood.repeat.set(1, 3);
  const slatMat = new THREE.MeshStandardMaterial({ map: slatWood, roughness: 0.52 });
  for (let z = z0 + 0.32; z < z1 - 0.24; z += 0.16) {
    const span = Math.max(1.2, xOuter(z) - xS - 1.05);
    const slat = box(span, 0.088, 0.048, slatMat, xS + 0.18 + span / 2, 3.20, z);
    slat.userData.noCast = true;
    room.add(slat);
  }
  // 3 longitudinal supply-air louver channels + recessed linear LED light tubes matching the floor plan
  const ductChanMat = mat(0xdcd8d0, { roughness: 0.58 });
  const ledTubeMat = mat(0xfffaf0, { emissive: 0xfff2d6, emissiveIntensity: 0.95, roughness: 0.25 });
  for (const cx of [xS + 1.75, xS + 3.55, xS + 5.35]) {
    const zMin = z0 + 0.35;
    const zMax = z1 - 0.35;
    if (cx < xOuter(zMin) - 0.85) {
      const chanLen = zMax - zMin;
      const chan = box(0.22, 0.095, chanLen, ductChanMat, cx, 3.195, (zMin + zMax) / 2);
      chan.userData.noCast = true;
      room.add(chan);
      // Recessed 1000mm LED linear tubes integrated along the bays
      for (const lz of [-2.4, 0.1, 2.6, 5.1, 7.4]) {
        const tube = box(0.08, 0.025, 1.15, ledTubeMat, cx - 0.42, 3.155, lz);
        tube.userData.noCast = true;
        room.add(tube);
      }
    }
  }
  // Hillside campus beyond the slanted wall: cream blocks, a tiled roof, slopes, trees, harbour.
  const campus = new THREE.Group();
  const mx = (xNear + xFar) / 2 + 18;
  const mz = (z0 + z1) / 2;
  campus.position.set(mx, -10.5, mz);
  // Cover grazing sightlines through the far panes from the entrance as well.
  const daylightSky = makeNoiseCanvas(16, 256, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#78b7ed');
    gradient.addColorStop(0.46, '#c0e5ff');
    gradient.addColorStop(0.58, '#f4fbff');
    gradient.addColorStop(1, '#cddfe3');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  });
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 48),
    new THREE.MeshBasicMaterial({ map: daylightSky, side: THREE.DoubleSide, toneMapped: false, fog: false })
  );
  sky.rotation.y = Math.PI / 2;
  sky.position.set(36, 12, 2);
  campus.add(sky);
  campus.add(box(70, 0.45, 56, grassMat(0xcfe0b4), 14, 0.2, 0));
  campus.add(box(36, 2.2, 28, grassMat(0xb7d09a), 28, 1.2, 2));
  campus.add(box(22, 3.4, 18, grassMat(0xa8c48c), 38, 2.2, -4));
  const campusWall = facadeMat({
    wall: '#efe4d2', glass: '#4a6c84', glassAlt: '#35586e', band: '#f6eee4', mullion: '#e7dcc8',
    floors: 8, cols: 5, roughness: 0.64, metalness: 0.04, envMapIntensity: 0.28, recess: true,
  });
  const campusSide = campusWall.clone();
  campusSide.color = new THREE.Color(0xcfc3b0);
  const corner = mat(0xc4b49e, { roughness: 0.8 });
  function campusBlock(x, z, w, d, h, roof) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const body = new THREE.Mesh(geo, [campusWall, campusWall, campusWall, campusWall, campusSide, campusSide]);
    body.position.set(x, h / 2, z);
    body.castShadow = true;
    body.receiveShadow = true;
    campus.add(body);
    const face = x - w / 2;
    campus.add(box(0.16, h, 0.16, corner, face + 0.02, h / 2, z - d / 2));
    campus.add(box(0.16, h, 0.16, corner, face + 0.02, h / 2, z + d / 2));
    campus.add(box(w + 0.3, 0.1, d + 0.24, mat(0xcbb89a, { roughness: 0.75 }), x, h + 0.02, z));
    if (roof) campus.add(box(w + 0.5, 0.4, d + 0.5, mat(0xc4532c, { roughness: 0.72 }), x, h + 0.28, z));
  }
  campusBlock(2, -10, 12, 9, 12, false);
  campusBlock(4, 0, 10, 8, 10, true);
  campusBlock(3, 11, 11, 8, 14, false);
  campusBlock(14, -4, 13, 9, 16, false);
  campusBlock(16, 8, 9, 8, 11, true);
  campusBlock(26, 1, 14, 10, 18, false);
  campusBlock(24, -14, 10, 8, 13, true);
  for (const [tx, tz] of [[0, -4], [1, 6], [8, -8], [9, 4], [12, 12], [18, -1], [20, 6], [7, 0], [28, -6]]) {
    campus.add(cartoonTree(tx, 0.4, tz, 2.1));
  }
  campus.add(box(36, 0.25, 16, mat(0x7eafc4, { roughness: 0.22, metalness: 0.12 }), 46, 0.4, 3));
  room.add(campus);
  // Distribute cool daylight along the glazing, with short falloff to keep
  // it confined to the seminar room and away from the corridor.
  for (const z of [-2.6, 1.85, 6.35]) {
    const daylight = new THREE.PointLight(0xc2e3ff, 24, 10, 2);
    daylight.position.set(xOuter(z) - 0.78, 2.32, z);
    room.add(daylight);
  }
  const fillRm = new THREE.PointLight(0xfff4e3, 8, 16, 2);
  fillRm.position.set(xS + 3, 2.8, 2);
  room.add(fillRm);

  // Mirror the trapezoid, then the room yaw above puts the campus glass on the
  // right when looking into Room 928 from the doorway.
  const roomFlip = new THREE.Group();
  roomFlip.name = 'room-z-mirror';
  while (room.children.length) roomFlip.add(room.children[0]);
  roomFlip.scale.z = -1;
  roomFlip.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    const cloned = list.map((m) => {
      const c = m.clone();
      c.side = THREE.DoubleSide;
      return c;
    });
    obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
    if (obj.geometry && obj.geometry.type === 'PlaneGeometry') obj.scale.x *= -1;
  });
  room.add(roomFlip);

  wing.add(room);

  g.userData.room = room;

  const corrLight = new THREE.PointLight(0xf4f1ea, 6, 24, 2);
  corrLight.position.set(-4, 2.8, 12);
  wing.add(corrLight);
  return g;
}

const SUN_OFFSET = new THREE.Vector3(32, 18, -14);
const INTERIOR_SUN = new THREE.Vector3(6, 38, 5);
let sunOffset = SUN_OFFSET;

function setupLights(sc) {
  sc.add(new THREE.HemisphereLight(0xfff1df, 0x8d7860, 0.42));
  sun = new THREE.DirectionalLight(0xffc27a, 2.05);
  sun.position.copy(SUN_OFFSET);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 2;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 320;
  sc.add(sun);
  sc.add(sun.target);
  const fill = new THREE.DirectionalLight(0xe7d7c4, 0.16);
  fill.position.set(-24, 16, 28);
  sc.add(fill);
}

function updateSunShadow(direction, terrain) {
  const origin = camera.position;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const lookDist = dir.y < -0.05
    ? THREE.MathUtils.clamp((1.2 - origin.y) / dir.y, 10, 110)
    : 32;
  const ahead = origin.clone().addScaledVector(dir, lookDist);
  const near = origin.clone();
  near.y = Math.min(origin.y, 6);
  const focus = near.lerp(ahead, 0.45);
  focus.y = Math.min(Math.max(focus.y, 0.5), 8);
  let span = THREE.MathUtils.clamp(lookDist * 0.55 + 12, 18, 120);
  let offset = sunOffset;
  if (direction) {
    // Fit the interactive shadow frustum around the hillside being viewed.
    // Video frames, the lift and corridor retain their authored lighting.
    const floor = terrain(origin.x, origin.z);
    let reach = 20;
    if (dir.y < -.1) {
      for (let i = 0; i < 3; i++) {
        const ground = i ? terrain(focus.x, focus.z) : floor;
        reach = THREE.MathUtils.clamp((ground - origin.y) / dir.y, 12, 950);
        focus.copy(origin).addScaledVector(dir, reach);
      }
    } else {
      focus.copy(origin).addScaledVector(dir, reach);
    }
    focus.y = terrain(focus.x, focus.z);
    span = THREE.MathUtils.clamp(reach * .78 + 25, 38, 510);
    offset = new THREE.Vector3().fromArray(direction).multiplyScalar(span * 2 + 90);
  }
  sun.position.copy(focus).add(offset);
  sun.target.position.copy(focus);
  const shadowCam = sun.shadow.camera;
  shadowCam.left = -span;
  shadowCam.right = span;
  shadowCam.top = span;
  shadowCam.bottom = -span;
  shadowCam.near = 0.5;
  shadowCam.far = offset.length() + span * 2.4;
  shadowCam.updateProjectionMatrix();
}

function smoother(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t * t * (t * (t * 6 - 15) + 10);
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function unit(v) { return v.clone().normalize(); }
function dirBetween(a, b) { return unit(V(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }

function slerpDir(a, b, t) {
  const dot = Math.max(-1, Math.min(1, a.dot(b)));
  const ang = Math.acos(dot);
  if (ang < 1e-4) return a.clone();
  const s = Math.sin(ang);
  return a.clone().multiplyScalar(Math.sin((1 - t) * ang) / s)
    .add(b.clone().multiplyScalar(Math.sin(t * ang) / s));
}

// Straight walks look along travel. Head turns and zooms happen only while stopped.
const STATION_POS = [-1.2, 2.35, -10.2];
const STATION_LOOK = [-17.6, 3.3, -10.0];
const STATION_FOV = 72;
const PLAQUE_LOOK = [-1.45, 1.50, 0.73];
const EXIT_STAND = [-10.9, 2.05, -8.4];
const EXIT_LOOK = [-15.5, 1.85, -4.1];
const SHELTER_START = [-14.5, 1.83, 1.33];
// Pause on the kerb side to see the full name past the gutter.
const CYT_POS = [-13.78, 1.83, 1.33];
const CYT_LOOK = [-5.4, 14.5, 44.85];
const WALK_A = [-16.3, 1.72, 6.2];
const WALK_B = [-20.1, 1.72, 16.9];
const WALK_C = [-16.75, 1.72, 32.7];
const WALK_D = [-7.80, 1.72, 41.00];
const FRONT = [1.20, 1.66, 43.60];
const LIFT_STAGE = [5.05, 1.60, 58.30];
const LIFT_DOOR = [7.35, 1.58, 61.20];
const LOBBY_PAUSE = [2.37, 1.64, 48.90];
const DOOR_FACE = [1.85, 1.58, 47.65];
// Rotate local +Z towards -X at G/F. On 9/F the door faces +Z.
const CABIN_X = 8.40 + 1.48;
const CABIN_Z = -6.47 - 1.48;
const GROUND_STOP = [CABIN_X - 0.70, 1.56, LIFT_DOOR[2]];
const LIFT_STOP = [0, 1.56, CABIN_Z + 0.70];
const FLOOR9_IN = [0, 1.62, -5.60];
const PLAQUE_STOP = [0.00, 1.62, -1.20];
const HALL_END = [-28.0, 1.62, -1.20];
const STAIRS = [cytStair.x, 1.40, cytStair.z + .6];
const PANEL = [-1.12, 1.28, CABIN_Z + 0.35];
const PLAQUE = [-1.45, 1.78, 0.73];

let built = null;

function curveFrame(u, eye = 1.62) {
  const c = corridor.userData.curve;
  const wing = corridor.userData.wing;
  const a = Math.max(0, Math.min(1, u)) * c.A;
  const lx = c.x0 - c.R * (1 - Math.cos(a));
  const lz = c.z0 + c.R * Math.sin(a);
  const pos = wing.localToWorld(new THREE.Vector3(lx, eye, lz));
  const tx = -Math.sin(a);
  const tz = Math.cos(a);
  const ahead = wing.localToWorld(new THREE.Vector3(lx + tx, eye, lz + tz));
  const tan = ahead.sub(pos);
  if (tan.lengthSq() < 1e-8) tan.set(-1, 0, 0);
  return { pos, tan: unit(tan) };
}

function screenRight(forward) {
  const h = Math.hypot(forward.x, forward.z) || 1;
  return V(-forward.z / h, 0, forward.x / h);
}

function asPoint(p) { return p.isVector3 ? p.clone() : V(p[0], p[1], p[2]); }

function densify(points, radius) {
  const pts = points.map(asPoint);
  const raw = [];
  const pushLine = (a, b) => {
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.3));
    for (let i = 0; i < n; i++) raw.push(a.clone().lerp(b, i / n));
  };
  let cursor = pts[0].clone();
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const cur = pts[i];
    const next = pts[i + 1];
    const inV = cur.clone().sub(prev);
    const outV = next.clone().sub(cur);
    const r = Math.min(radius, inV.length() * 0.42, outV.length() * 0.42);
    if (r < 0.05) {
      pushLine(cursor, cur);
      cursor = cur.clone();
      continue;
    }
    const a = cur.clone().addScaledVector(inV.normalize(), -r);
    const b = cur.clone().addScaledVector(outV.normalize(), r);
    pushLine(cursor, a);
    for (let s = 1; s <= 10; s++) {
      const u = s / 10;
      raw.push(
        a.clone().multiplyScalar((1 - u) * (1 - u))
          .add(cur.clone().multiplyScalar(2 * (1 - u) * u))
          .add(b.clone().multiplyScalar(u * u))
      );
    }
    cursor = b;
  }
  pushLine(cursor, pts[pts.length - 1]);
  raw.push(pts[pts.length - 1].clone());
  const dist = [0];
  for (let i = 1; i < raw.length; i++) dist.push(dist[i - 1] + raw[i].distanceTo(raw[i - 1]));
  return { samples: raw, dist, length: dist[dist.length - 1] };
}

function pointAt(path, d) {
  const dist = path.dist;
  const samples = path.samples;
  const target = Math.max(0, Math.min(path.length, d));
  let i = 1;
  while (i < dist.length - 1 && dist[i] < target) i++;
  const span = Math.max(dist[i] - dist[i - 1], 1e-6);
  const u = (target - dist[i - 1]) / span;
  return samples[i - 1].clone().lerp(samples[i], u);
}

function tangentAt(path, d) {
  const a = pointAt(path, d - 0.25);
  const b = pointAt(path, d + 0.25);
  const tan = b.sub(a);
  if (tan.lengthSq() < 1e-8) return V(0, 0, 1);
  return tan.normalize();
}

function ensurePath() {
  if (built) return built;
  corridor.updateMatrixWorld(true);
  const end = curveFrame(1, 1.62);
  const fwd = end.tan.clone();
  const right = screenRight(fwd);
  const stand = end.pos.clone().addScaledVector(fwd, 2.6);
  const pan = unit(fwd.clone().multiplyScalar(Math.cos(0.42)).add(right.clone().multiplyScalar(Math.sin(0.42))));
  pan.y = -0.06;
  pan.normalize();

  const segs = [];
  const hold = (t0, t1, pos, dir, scene, fov = 60) => segs.push({
    kind: 'hold', t0, t1, scene, pos: asPoint(pos), dir: dir.clone(), fov,
  });
  const turn = (t0, t1, pos, scene, looks, fovs) => segs.push({
    kind: 'turn', t0, t1, scene, pos: asPoint(pos),
    looks: looks.map((k) => ({ t: k.t, dir: k.dir.clone() })),
    fovs: (fovs || [{ t: t0, fov: 60 }, { t: t1, fov: 60 }]).map((k) => ({ t: k.t, fov: k.fov })),
  });
  const move = (t0, t1, points, scene, lookA, lookB, radius = 1.4) => {
    const path = densify(points, radius);
    segs.push({
      kind: 'move', t0, t1, scene, path,
      lookA: lookA ? lookA.clone() : null,
      lookB: lookB ? lookB.clone() : null,
    });
    return path;
  };

  const stationDir = dirBetween(STATION_POS, STATION_LOOK);
  const exitDir = dirBetween(EXIT_STAND, EXIT_LOOK);
  const cytDir = dirBetween(CYT_POS, CYT_LOOK);
  const leaveCyt = dirBetween(CYT_POS, WALK_A);
  const frontDir = dirBetween(FRONT, WALK_D).multiplyScalar(-1);
  const doorDir = dirBetween(FRONT, DOOR_FACE);
  const entryDir = dirBetween(FRONT, LOBBY_PAUSE);
  const lobbyLook = slerpDir(dirBetween(LOBBY_PAUSE, STAIRS), entryDir, 0.48);
  const stageDir = dirBetween(LOBBY_PAUSE, LIFT_STAGE);
  const bayDir = V(1, 0, 0);
  const liftInDir = V(0, 0, -1);
  const liftOutDir = V(0, 0, 1);
  const outDir = dirBetween(FLOOR9_IN, PLAQUE_STOP);
  const plaqueDir = dirBetween(PLAQUE_STOP, PLAQUE_LOOK);
  const hallDir = dirBetween(PLAQUE_STOP, HALL_END);
  const doorU = 0.88;
  const doorFrame = curveFrame(doorU, 1.62);
  const doorSign = curveFrame(1, 2.58);
  const doorSignLook = doorSign.pos.clone().addScaledVector(doorSign.tan, -0.15);

  const opening = densify([
    STATION_POS,
    [-7.6, 2.10, -9.5],
    [-9.6, 2.06, -8.8],
    EXIT_STAND,
  ], 2.2);
  const openLeave = levelDir(tangentAt(opening, 0));
  const openArrive = levelDir(tangentAt(opening, opening.length));
  const toCyt = densify([EXIT_STAND, CYT_POS], 0.4);
  const cytLeave = tangentAt(toCyt, 0);
  const cytArrive = tangentAt(toCyt, toCyt.length);
  const toFront = densify([CYT_POS, WALK_A, WALK_B, WALK_C, WALK_D, FRONT], 3.4);
  // Ease toward the rail around the blue wall's end (world z = 10.71).
  // Keep the original distance schedule so the rest of the shot stays in sync.
  // tangentAt follows the adjusted samples while the pavement stays fixed.
  toFront.samples.forEach((point, i) => {
    const d = toFront.dist[i];
    const approach = smoother((d - 0.6) / 9.4);
    const departure = smoother((d - 10) / 12.5);
    point.x += approach - departure;
  });
  const frontLeave = tangentAt(toFront, 0);
  const frontArrive = tangentAt(toFront, toFront.length);
  const toLift = densify([LOBBY_PAUSE, LIFT_STAGE, LIFT_DOOR], 1.8);
  const liftLeave = tangentAt(toLift, 0);
  const liftArrive = tangentAt(toLift, toLift.length);

  hold(0.00, 1.40, STATION_POS, stationDir, 'route', STATION_FOV);
  turn(1.40, 2.60, STATION_POS, 'route', [
    { t: 1.40, dir: stationDir },
    { t: 2.60, dir: openLeave },
  ], [
    { t: 1.40, fov: STATION_FOV },
    { t: 2.60, fov: 60 },
  ]);
  segs.push({ kind: 'move', t0: 2.60, t1: 8.20, scene: 'route', path: opening, lookA: null, lookB: null, levelLook: true });
  turn(8.20, 11.80, EXIT_STAND, 'route', [
    { t: 8.20, dir: openArrive },
    { t: 10.30, dir: exitDir },
    { t: 11.00, dir: exitDir },
    { t: 11.80, dir: cytLeave },
  ]);
  segs.push({ kind: 'move', t0: 11.80, t1: 14.60, scene: 'route', path: toCyt, lookA: null, lookB: null });
  turn(14.60, 19.80, CYT_POS, 'route', [
    { t: 14.60, dir: cytArrive },
    { t: 15.60, dir: cytDir },
    { t: 17.90, dir: cytDir },
    { t: 19.80, dir: frontLeave },
  ], [
    { t: 14.60, fov: 60 },
    { t: 15.60, fov: 60 },
    { t: 16.90, fov: 24 },
    { t: 17.90, fov: 24 },
    { t: 19.10, fov: 60 },
    { t: 19.80, fov: 60 },
  ]);
  segs.push({ kind: 'move', t0: 19.80, t1: 28.20, scene: 'route', path: toFront, lookA: null, lookB: null });
  turn(28.20, 31.20, FRONT, 'route', [
    { t: 28.20, dir: frontArrive },
    { t: 29.50, dir: doorDir },
    { t: 30.20, dir: doorDir },
    { t: 31.20, dir: entryDir },
  ]);
  move(31.20, 33.40, [FRONT, LOBBY_PAUSE], 'route', null, null, 0.4);
  turn(33.40, 36.60, LOBBY_PAUSE, 'route', [
    { t: 33.40, dir: entryDir },
    { t: 34.40, dir: lobbyLook },
    { t: 35.50, dir: lobbyLook },
    { t: 36.60, dir: liftLeave },
  ]);
  segs.push({ kind: 'move', t0: 36.60, t1: 41.80, scene: 'route', path: toLift, lookA: null, lookB: null });
  turn(41.80, 43.40, LIFT_DOOR, 'route', [
    { t: 41.80, dir: liftArrive },
    { t: 43.40, dir: bayDir },
  ]);
  move(43.40, 46.40, [LIFT_DOOR, GROUND_STOP], 'route', bayDir, bayDir);
  turn(46.40, 51.20, LIFT_STOP, 'corridor', [
    { t: 46.40, dir: liftInDir },
    { t: 47.20, dir: liftInDir },
    { t: 48.50, dir: dirBetween(LIFT_STOP, PANEL) },
    { t: 49.30, dir: dirBetween(LIFT_STOP, PANEL) },
    { t: 51.20, dir: liftOutDir },
  ]);
  move(51.20, 53.20, [LIFT_STOP, FLOOR9_IN], 'corridor', liftOutDir, liftOutDir, 0.2);
  move(53.20, 55.30, [FLOOR9_IN, PLAQUE_STOP], 'corridor', null, null, 0.3);
  turn(55.30, 59.70, PLAQUE_STOP, 'corridor', [
    { t: 55.30, dir: outDir },
    { t: 56.30, dir: plaqueDir },
    { t: 58.40, dir: plaqueDir },
    { t: 59.70, dir: hallDir },
  ], [
    { t: 55.30, fov: 60 },
    { t: 56.30, fov: 60 },
    { t: 57.30, fov: 50 },
    { t: 58.20, fov: 50 },
    { t: 59.10, fov: 60 },
    { t: 59.70, fov: 60 },
  ]);
  move(59.70, 64.90, [PLAQUE_STOP, HALL_END], 'corridor', null, null, 0.3);
  segs.push({ kind: 'curve', t0: 64.90, t1: 68.10, scene: 'corridor', u0: 0, u1: doorU });
  const doorSignDir = unit(doorSignLook.clone().sub(doorFrame.pos));
  turn(68.10, 73.50, doorFrame.pos, 'corridor', [
    { t: 68.10, dir: doorFrame.tan.clone() },
    { t: 69.00, dir: doorSignDir },
    { t: 72.30, dir: doorSignDir },
    { t: 73.50, dir: doorFrame.tan.clone() },
  ], [
    { t: 68.10, fov: 60 },
    { t: 69.00, fov: 60 },
    { t: 70.20, fov: 30 },
    { t: 71.10, fov: 30 },
    { t: 72.30, fov: 60 },
    { t: 73.50, fov: 60 },
  ]);
  segs.push({ kind: 'curve', t0: 73.50, t1: 75.30, scene: 'corridor', u0: doorU, u1: 1 });
  move(75.30, 76.70, [end.pos, stand], 'corridor', null, null, 0.2);
  turn(76.70, 78.50, stand, 'corridor', [
    { t: 76.70, dir: fwd.clone() },
    { t: 78.50, dir: pan.clone() },
  ]);
  hold(78.50, ROOM_TURN, stand, pan, 'corridor');
  // The final turn targets the screen mesh, which is created on first use.
  if (!corridor.userData.welcome) {
    built = segs;
    return built;
  }
  // Stay in the aisle and turn back across the tables toward the south screen.
  const screenDir = corridor.userData.welcome.getWorldPosition(new THREE.Vector3()).sub(stand).normalize();
  turn(ROOM_TURN, SCREEN_HOLD, stand, 'corridor', [
    { t: ROOM_TURN, dir: pan },
    { t: SCREEN_HOLD, dir: screenDir },
  ], [
    { t: ROOM_TURN, fov: 60 },
    { t: SCREEN_HOLD - 2, fov: 60 },
    { t: SCREEN_HOLD, fov: 50 },
  ]);
  hold(SCREEN_HOLD, DURATION, stand, screenDir, 'corridor', 50);
  built = segs;
  return built;
}

function sampleKeys(keys, t, field, ease) {
  if (t <= keys[0].t) return keys[0][field];
  if (t >= keys[keys.length - 1].t) return keys[keys.length - 1][field];
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const u = ease((t - a.t) / Math.max(b.t - a.t, 1e-4));
  if (field === 'dir') return slerpDir(a.dir, b.dir, u);
  return a.fov + (b.fov - a.fov) * u;
}

function evalHold(seg) {
  return {
    key: seg.scene, mode: 'hold', fov: seg.fov,
    pos: seg.pos.clone(), look: seg.pos.clone().addScaledVector(seg.dir, 4),
  };
}

function evalTurn(seg, t) {
  const dir = sampleKeys(seg.looks, t, 'dir', smoother);
  const fov = sampleKeys(seg.fovs, t, 'fov', smoother);
  return {
    key: seg.scene, mode: 'turn', fov,
    pos: seg.pos.clone(), look: seg.pos.clone().addScaledVector(dir, 4),
  };
}

function levelDir(dir) {
  const flat = dir.clone();
  flat.y = -0.05;
  if (Math.hypot(flat.x, flat.z) < 1e-6) flat.set(0, -0.05, 1);
  return flat.normalize();
}

function evalMove(seg, t) {
  const u = smoother(THREE.MathUtils.clamp((t - seg.t0) / (seg.t1 - seg.t0), 0, 1));
  const d = u * seg.path.length;
  const pos = pointAt(seg.path, d);
  let dir = seg.lookA && seg.lookB ? slerpDir(seg.lookA, seg.lookB, u) : tangentAt(seg.path, d);
  if (seg.levelLook) dir = levelDir(dir);
  return {
    key: seg.scene, mode: 'move', fov: 60,
    pos, look: pos.clone().addScaledVector(dir, 4),
  };
}

function evalCurve(seg, t) {
  const u = smoother(THREE.MathUtils.clamp((t - seg.t0) / (seg.t1 - seg.t0), 0, 1));
  const f = curveFrame(THREE.MathUtils.lerp(seg.u0, seg.u1, u), 1.62);
  return { key: seg.scene, mode: 'curve', fov: 60, pos: f.pos, look: f.pos.clone().addScaledVector(f.tan, 4) };
}

function pose(tSec) {
  if (tSec >= ROOM_TURN) prepareCorridor();
  const segs = ensurePath();
  const t = Math.max(0, Math.min(tSec, DURATION));
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const last = i === segs.length - 1;
    if (t < s.t1 || (last && t <= s.t1) || (last && t >= s.t0)) {
      const tt = Math.min(t, s.t1);
      if (s.kind === 'hold') return evalHold(s);
      if (s.kind === 'turn') return evalTurn(s, tt);
      if (s.kind === 'curve') return evalCurve(s, tt);
      return evalMove(s, tt);
    }
  }
  return evalHold(segs[segs.length - 1]);
}

export function cameraSample(tSec) {
  const t = Math.max(0, Math.min(tSec, DURATION - 0.001));
  const p = pose(t);
  const lookN = unit(p.look.clone().sub(p.pos));
  const dt = 1 / 30;
  const t2 = Math.min(DURATION - 0.001, t + dt);
  const q = pose(t2);
  const sameScene = q.key === p.key;
  const vel = q.pos.clone().sub(p.pos).multiplyScalar(1 / Math.max(t2 - t, 1e-4));
  const speed = sameScene ? vel.length() : 0;
  let lookMinusMove = null;
  if (sameScene && speed > 0.05) {
    const dot = Math.max(-1, Math.min(1, lookN.dot(unit(vel))));
    lookMinusMove = Math.acos(dot) * 180 / Math.PI;
  }
  const look2 = unit(q.look.clone().sub(q.pos));
  const headingDelta = sameScene
    ? Math.acos(Math.max(-1, Math.min(1, lookN.dot(look2)))) * 180 / Math.PI
    : 0;
  return {
    t: tSec,
    scene: p.key,
    mode: p.mode,
    speed: Math.round(speed * 1000) / 1000,
    heading: Math.atan2(lookN.x, lookN.z) * 180 / Math.PI,
    headingDelta: Math.round(headingDelta * 100) / 100,
    fov: Math.round(p.fov * 100) / 100,
    lookMinusMove,
    pos: [Math.round(p.pos.x * 1000) / 1000, Math.round(p.pos.y * 1000) / 1000, Math.round(p.pos.z * 1000) / 1000],
  };
}

function currentStep(tSec) {
  return STEPS.find((s) => tSec >= s.t0 && tSec < s.t1) || STEPS[STEPS.length - 1];
}

function setVisible(key, t = 0) {
  if (key === 'corridor') prepareCorridor();
  route.visible = key === 'route';
  corridor.visible = !route.visible;
  // Transfer the cabin while stationary, facing the rear wall.
  lift.rotation.y = route.visible ? -Math.PI / 2 : 0;
  if (route.visible) lift.position.set(CABIN_X, route.userData.liftBase || 0, LIFT_DOOR[2]);
  else lift.position.set(0, 0, CABIN_Z);
  const opening = route.visible ? 1 - smoother((t - 45.3) / 1.1) :
    smoother((t - 49.8) / 1.3);
  for (const door of lift.userData.doors) {
    door.position.x = door.userData.side * (0.36 + 0.70 * opening);
  }
  if (skyDome) skyDome.visible = key === 'route';
  if (key === 'route') {
    sunOffset = SUN_OFFSET;
    sun.shadow.bias = -0.00018;
    sun.shadow.normalBias = 0.018;
    sun.shadow.radius = 2;
    scene.background = new THREE.Color(0xf0d4b4);
    scene.fog = new THREE.Fog(0xf0d4b4, 70, 360);
    sun.intensity = 2.05;
    sun.color.setHex(0xffc27a);
    scene.environmentIntensity = 0.72;
  } else {
    sunOffset = INTERIOR_SUN;
    sun.shadow.bias = -0.00045;
    sun.shadow.normalBias = 0.06;
    sun.shadow.radius = 3;
    scene.background = new THREE.Color(0xddd4c8);
    scene.fog = null;
    sun.intensity = 0.62;
    sun.color.setHex(0xffe2c0);
    scene.environmentIntensity = 0.4;
  }
  // Fade landing spill as the doors shut. Keep cabin light and reflections
  // constant across the change of coordinate systems at 46.40 s.
  const enclosed = smoother((t - 45.3) / 1.1) * (1 - smoother((t - 46.4) / 0.8));
  for (const [light, intensity] of landingLights) light.intensity = intensity * (1 - enclosed);
  sun.intensity *= 1 - enclosed;
  scene.environmentIntensity = THREE.MathUtils.lerp(scene.environmentIntensity, 0.4, enclosed);
  scene.environmentRotation.y = lift.rotation.y * enclosed;
}

function gradeFrame(ctx) {
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const cx = W * 0.5;
  const cy = H * 0.5;
  for (let y = 0; y < H; y++) {
    const dy = (y - cy) / cy;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      let r = d[i] / 255;
      let g = d[i + 1] / 255;
      let b = d[i + 2] / 255;
      const contrast = 1.07;
      r = (r - 0.5) * contrast + 0.5;
      g = (g - 0.5) * contrast + 0.5;
      b = (b - 0.5) * contrast + 0.5;
      const l = r * 0.2126 + g * 0.7152 + b * 0.0722;
      const sat = 1.08;
      r = l + (r - l) * sat;
      g = l + (g - l) * sat;
      b = l + (b - l) * sat;
      const hi = Math.max(0, l - 0.62);
      const sh = Math.max(0, 0.42 - l);
      r += hi * 0.035;
      b += sh * 0.025 - hi * 0.02;
      const dx = (x - cx) / cx;
      const vig = 1 - 0.14 * (dx * dx + dy * dy);
      r = Math.min(1, Math.max(0, r * vig));
      g = Math.min(1, Math.max(0, g * vig));
      b = Math.min(1, Math.max(0, b * vig));
      d[i] = r * 255;
      d[i + 1] = g * 255;
      d[i + 2] = b * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function drawHud(tSec) {
  const step = currentStep(tSec);
  const s = H / 720;
  recordCtx.setTransform(1, 0, 0, 1, 0, 0);
  recordCtx.imageSmoothingEnabled = true;
  recordCtx.imageSmoothingQuality = 'high';
  recordCtx.clearRect(0, 0, W, H);
  recordCtx.drawImage(renderer.domElement, 0, 0, W, H);
  gradeFrame(recordCtx);
  // Let the welcome slide take over from the route instructions.
  recordCtx.save();
  recordCtx.globalAlpha = 1 - smoother((tSec - ROOM_TURN) / 0.8);
  const badgeText = step.badge || step.label;
  recordCtx.font = 'bold ' + Math.round(20 * s) + 'px ' + FONT;
  const badgeW = Math.max(190 * s, Math.min(460 * s, recordCtx.measureText(badgeText).width + 44 * s));
  recordCtx.fillStyle = 'rgba(180, 90, 20, 0.92)';
  roundRect(recordCtx, 24 * s, 10 * s, badgeW, 42 * s, 21 * s);
  recordCtx.fill();
  recordCtx.fillStyle = '#fff';
  recordCtx.textAlign = 'left';
  recordCtx.textBaseline = 'middle';
  recordCtx.fillText(badgeText, 44 * s, 31 * s);
  recordCtx.fillStyle = 'rgba(10, 28, 48, 0.88)';
  roundRect(recordCtx, 24 * s, H - 92 * s, W - 48 * s, 68 * s, 14 * s);
  recordCtx.fill();
  recordCtx.fillStyle = '#fff';
  recordCtx.font = 'bold ' + Math.round(30 * s) + 'px ' + FONT;
  recordCtx.fillText(step.label, 48 * s, H - 58 * s);
  recordCtx.restore();
}

// Original walkthrough lighting. Also used by tools/bake_reflections.py.
export function skyReflections(renderer) {
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(
    new THREE.SphereGeometry(12, 48, 32),
    new THREE.MeshBasicMaterial({ map: skyGradientTex(), side: THREE.BackSide })
  ));
  envScene.add(new THREE.Mesh(
    new THREE.SphereGeometry(12, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xc4b6a2, side: THREE.BackSide })
  ));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return target;
}

export async function init(footprintData, viewport) {
  if (document.fonts) {
    try {
      await document.fonts.load('bold 72px "WenQuanYi Micro Hei"');
      await document.fonts.ready;
    } catch (e) { /* signs fall back to the next installed face */ }
  }
  footprint = footprintData;
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(viewport ? Math.min(window.devicePixelRatio || 1, 2) : 2);
  renderer.setSize(viewport?.clientWidth || W, viewport?.clientHeight || H);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  recordCanvas = document.createElement('canvas');
  recordCanvas.width = W;
  recordCanvas.height = H;
  recordCtx = recordCanvas.getContext('2d');

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, W / H, 0.05, 560);
  setupLights(scene);
  // The interactive camera tracks a local patch of campus. A 2K shadow
  // target uses a quarter of the texels. Keep the video target at 4K.
  if (viewport) sun.shadow.mapSize.set(2048, 2048);
  skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(440, 48, 32),
    new THREE.MeshBasicMaterial({ map: skyGradientTex(), side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false })
  );
  skyDome.frustumCulled = false;
  scene.add(skyDome);
  let reflections;
  [conferenceArt, officialLogoImage, mtrOvalImage, mcFacadeMarkImage, mcCrestImage, reflections] = await Promise.all([
    loadHtmlImage(new URL('./gba-hero.svg', import.meta.url).href),
    loadHtmlImage(new URL('./cuhk-bschool-logo.jpg', import.meta.url).href),
    loadHtmlImage(new URL('./mtr-oval.webp', import.meta.url).href),
    loadHtmlImage(new URL('./mc-facade-mark.webp', import.meta.url).href),
    loadHtmlImage(new URL('./mc-crest.webp', import.meta.url).href),
    viewport ? loadHtmlImage(new URL('./sky-reflections.webp', import.meta.url).href).catch(() => null) : null,
  ]);
  try {
    if (reflections) {
      // The atlas already contains the linear, filtered mip levels in
      // WebGL row order. Do not flip, apply sRGB or generate mipmaps.
      const texture = new THREE.Texture(reflections);
      texture.mapping = THREE.CubeUVReflectionMapping;
      texture.flipY = texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      scene.environment = texture;
    } else {
      scene.environment = skyReflections(renderer).texture;
    }
    scene.environmentIntensity = 0.72;
  } catch (e) { /* reflections fall back to the lit materials */ }

  // The outdoor lawns differ only in tint. Reuse their canvas and GPU texture.
  interactiveGrass = viewport ? grassTex() : null;
  if (viewport) routeBoxes = new Map();
  try {
    route = buildRoute(footprint, !!viewport);
  } finally {
    routeBoxes = null;
  }
  if (viewport) route.userData.liftBase = -stationDrop(CABIN_X,LIFT_DOOR[2]);
  lift = buildLiftInterior(!!viewport);
  // The ninth floor has a separate coordinate system. Keep a stable root
  // for the explorer and build it only for the tour or a direct indoor jump.
  built = null;
  corridor = corridorLayout();
  if (!viewport) buildCorridor(corridor);
  corridor.visible = !viewport;
  scene.add(route, corridor);
  landingLights.length = 0;
  collectLandingLights(scene);
  scene.add(lift);
  configureShadows(scene);
  skyDome.castShadow = false;
  skyDome.receiveShadow = false;
  return true;
}

function collectLandingLights(root) {
  root.traverse(obj => {
    if (obj.isPointLight || (obj.isDirectionalLight && obj !== sun)) {
      landingLights.push([obj, obj.intensity]);
    }
  });
}

function configureShadows(root) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const basic = mats.some((m) => m && m.isMeshBasicMaterial);
    const glassy = mats.some((m) => m && m.transparent && m.opacity < 0.85);
    obj.receiveShadow = !basic && !obj.userData.noReceive;
    if (obj.userData.roof) {
      obj.castShadow = true;
      return;
    }
    if (basic || glassy || obj.userData.noCast) {
      obj.castShadow = false;
      return;
    }
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    const h = bb.max.y - bb.min.y;
    const midY = (bb.min.y + bb.max.y) / 2 + obj.position.y;
    const sx = bb.max.x - bb.min.x;
    const sz = bb.max.z - bb.min.z;
    const thin = h < 0.4;
    const hugeGround = thin && sx > 80 && sz > 80;
    const interiorCeil = thin && sx > 8 && sz > 8 && midY > 5.2;
    obj.castShadow = !hugeGround && !interiorCeil;
  });
}

export function prepareCorridor() {
  if (corridor.userData.welcome) return;
  built = null;
  buildCorridor(corridor);
  collectLandingLights(corridor);
  configureShadows(corridor);
  corridor.updateMatrixWorld(true);
}

export const REVIEW_KEYS = [
  { t: 0.7, name: '01-university-station' },
  { t: 10.6, name: '02-exit-b' },
  { t: 17.4, name: '03-cyt-building-name' },
  { t: 21.0, name: '04-covered-walk' },
  { t: 26.6, name: '05-cyt-entrance' },
  { t: 29.9, name: '06-entrance-doors' },
  { t: 35.0, name: '07-lobby' },
  { t: 38.2, name: '08-four-lifts' },
  { t: 46.0, name: '09-inside-lift' },
  { t: 48.9, name: '10-lift-panel' },
  { t: 57.7, name: '11-business-school-plaque' },
  { t: 62.0, name: '12-corridor' },
  { t: 66.3, name: '13-curved-corridor' },
  { t: 70.6, name: '14-room-928' },
  { t: 79.2, name: '15-seminar-room' },
  { t: 88, name: '16-gbaec-welcome' },
];

export function renderAt(tSec) {
  const p = pose(Math.min(tSec, DURATION - 0.001));
  setVisible(p.key, tSec);
  camera.fov = p.fov || 60;
  camera.updateProjectionMatrix();
  camera.position.copy(p.pos);
  camera.lookAt(p.look);
  updateSunShadow();
  renderer.render(scene, camera);
  drawHud(tSec);
  return recordCanvas.toDataURL('image/png');
}

export function renderProbe(pos, look, fov = 50, sceneKey = 'route') {
  // Lift probes use cabin-local coordinates.
  const dz = sceneKey === 'lift' ? CABIN_Z : 0;
  setVisible(sceneKey === 'lift' ? 'corridor' : sceneKey, 51.2);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.position.set(pos[0], pos[1], pos[2] + dz);
  camera.lookAt(look[0], look[1], look[2] + dz);
  updateSunShadow();
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
}
