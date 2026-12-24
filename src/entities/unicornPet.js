/* =====================================================================
   Unicorn Island 3D — Realistic Sculpted PBR Unicorn Pet Rig & AI
   Exports: createUnicornPet(initialAppearance, initialBondLevel)
   ===================================================================== */

import * as THREE from 'three';
import {
  UNICORN_COATS,
  UNICORN_MANES,
  UNICORN_HORNS,
  findCatalogItem,
} from '../data/catalog.js';
import { getDeviceProfile, createSafePBRMaterial } from '../utils/device.js';
import { loadGLB, createBoundPart, getPartGeometry } from '../assets/modelLoader.js';

const MANE_PALETTES = {
  rosePink: [0xdb2777, 0xec4899, 0xf472b6, 0xf9a8d4],
  skyBlue: [0x0284c7, 0x0ea5e9, 0x38bdf8, 0xbae6fd],
  honeyGold: [0xb45309, 0xd97706, 0xf59e0b, 0xfde68a],
  rainbowPrism: [0xec4899, 0xf97316, 0xfacc15, 0x34d399, 0x38bdf8, 0xa855f7],
  northernLights: [0x0d9488, 0x2dd4bf, 0x38bdf8, 0x818cf8, 0xc084fc],
  berrySwirl: [0x6b21a8, 0x9333ea, 0xc026d3, 0xf472b6],
  crystalSilver: [0x64748b, 0x94a3b8, 0xcbd5e1, 0xf8fafc],
};

function heightToNormalDataTexture(heights, size, strength = 2.6, repeatX = 1, repeatY = 1) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const len = Math.hypot(dx, dy, 1.0);
      const idx = (y * size + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(((-dx / len) * 0.5 + 0.5) * 255)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(((-dy / len) * 0.5 + 0.5) * 255)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(((1.0 / len) * 0.5 + 0.5) * 255)));
      data[idx + 3] = 255;
    }
  }
  const normalMap = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);
  if (getDeviceProfile().useDataTextureMipmaps) {
    normalMap.generateMipmaps = true;
  } else {
    normalMap.generateMipmaps = false;
    normalMap.minFilter = THREE.LinearFilter;
  }
  normalMap.needsUpdate = true;
  return normalMap;
}

function createSilkHairTexture() {
  const size = 256;
  const heights = new Float32Array(size * size);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2;
      const strand =
        Math.sin(nx * 24 + Math.sin(ny * 2) * 0.8) * 0.42
        + Math.sin(nx * 52 + ny * 1.5) * 0.24
        + Math.cos(nx * 11 - Math.sin(ny * 3) * 0.5) * 0.18;
      const h = Math.max(0, Math.min(1, 0.5 + strand * 0.45));
      heights[y * size + x] = h;
      const v = Math.round(188 + (h - 0.5) * 62);
      const idx = (y * size + x) * 4;
      d[idx] = v;
      d[idx + 1] = v;
      d[idx + 2] = v;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);
  const normalMap = heightToNormalDataTexture(heights, size, 2.8, 2, 3);
  return { map, normalMap };
}

function createCoatFurTexture() {
  const size = 256;
  const heights = new Float32Array(size * size);
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const mCtx = mapCanvas.getContext('2d');
  const mImg = mCtx.createImageData(size, size);
  const md = mImg.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);
  const rd = rImg.data;

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2;
      // Fine directional horsehair flow + subtle organic coat dappling
      const dapple = Math.sin(nx * 3 + Math.cos(ny * 2) * 0.9) * Math.cos(ny * 4) * 0.16;
      const fine =
        Math.sin(nx * 18 + ny * 38 + Math.sin(nx * 4) * 1.1) * 0.25
        + Math.cos(nx * 42 - ny * 26) * 0.18;
      const h = Math.max(0, Math.min(1, 0.5 + dapple + fine * 0.48));
      heights[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const mv = Math.max(210, Math.min(255, Math.round(238 + dapple * 34 + fine * 14)));
      md[idx] = mv;
      md[idx + 1] = mv;
      md[idx + 2] = Math.min(255, mv + 2);
      md[idx + 3] = 255;

      const rv = Math.max(92, Math.min(198, Math.round(142 - dapple * 45 - fine * 28)));
      rd[idx] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }
  mCtx.putImageData(mImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);

  const normalMap = heightToNormalDataTexture(heights, size, 1.9, 3, 3);
  return { map, roughnessMap, normalMap };
}

const _tattooTextureCache = new Map();

function createTattooTexture(tattooId) {
  if (!tattooId || tattooId === 'none' || typeof document === 'undefined') return null;
  if (_tattooTextureCache.has(tattooId)) return _tattooTextureCache.get(tattooId);

  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  function drawStar(x, y, spikes, outerR, innerR, fill, stroke, lw = 5) {
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function drawRibbon(yOff, amp, col, lw = 12, darkBorder = null) {
    if (darkBorder) {
      ctx.beginPath();
      ctx.moveTo(26, cy + yOff + amp);
      ctx.bezierCurveTo(160, cy + yOff - amp * 1.6, 352, cy + yOff + amp * 1.6, 486, cy + yOff - amp * 0.7);
      ctx.strokeStyle = darkBorder;
      ctx.lineWidth = lw + 8;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(26, cy + yOff + amp);
    ctx.bezierCurveTo(160, cy + yOff - amp * 1.6, 352, cy + yOff + amp * 1.6, 486, cy + yOff - amp * 0.7);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  if (tattooId === 'starBurst') {
    // Full-body sweeping shooting-star ribbons from hip -> barrel -> shoulder
    drawRibbon(24, 34, '#ec4899', 14, '#500724');
    drawRibbon(0, 26, '#38bdf8', 12, '#0c4a6e');
    drawRibbon(-24, 22, '#fbbf24', 10, '#78350f');

    drawStar(105, cy - 18, 4, 28, 10, '#fde047', '#78350f', 5);
    drawStar(cx, cy, 5, 62, 27, '#fbbf24', '#7c2d12', 8);
    drawStar(cx, cy, 5, 34, 15, '#fef08a', null);
    drawStar(396, cy - 12, 5, 34, 15, '#f472b6', '#831843', 5);
    drawStar(446, cy + 28, 4, 20, 7, '#38bdf8', '#0c4a6e', 4);
    drawStar(64, cy + 36, 4, 18, 6, '#a855f7', '#2e1065', 4);
  } else if (tattooId === 'rainbowHeart') {
    // Sweeping full-body rainbow arc stream
    const cols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    cols.forEach((col, i) => {
      const yo = -35 + i * 14;
      ctx.beginPath();
      ctx.moveTo(28, cy + yo + 18);
      ctx.bezierCurveTo(170, cy + yo - 38, 342, cy + yo + 38, 484, cy + yo - 16);
      ctx.strokeStyle = col;
      ctx.lineWidth = 12;
      ctx.stroke();
    });
    // Centerpiece heart
    function drawHeart(hx, hy, sc) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(sc, sc);
      ctx.beginPath();
      ctx.moveTo(0, 62);
      ctx.bezierCurveTo(-76, 16, -72, -48, 0, -14);
      ctx.bezierCurveTo(72, -48, 76, 16, 0, 62);
      ctx.closePath();
      const hg = ctx.createLinearGradient(0, -34, 0, 62);
      hg.addColorStop(0, '#f9a8d4');
      hg.addColorStop(0.5, '#ec4899');
      hg.addColorStop(1, '#be185d');
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#500724';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-22, -12, 10, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.restore();
    }
    drawHeart(102, cy + 8, 0.54);
    drawHeart(cx, cy - 2, 1.0);
    drawHeart(410, cy - 8, 0.54);
    drawStar(166, cy - 46, 4, 16, 5, '#fef08a', '#78350f', 4);
    drawStar(346, cy + 44, 4, 16, 5, '#fef08a', '#78350f', 4);
  } else if (tattooId === 'crystalSnowflake') {
    drawRibbon(14, 28, '#0284c7', 12, '#082f49');
    drawRibbon(-16, 26, '#7dd3fc', 10, '#0c4a6e');

    function drawFlake(fx, fy, armLen, lwScale) {
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate((i * Math.PI) / 3);
        ctx.strokeStyle = '#0c4a6e';
        ctx.lineWidth = 14 * lwScale;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -armLen);
        ctx.moveTo(0, -armLen * 0.62);
        ctx.lineTo(-armLen * 0.28, -armLen * 0.82);
        ctx.moveTo(0, -armLen * 0.62);
        ctx.lineTo(armLen * 0.28, -armLen * 0.82);
        ctx.stroke();

        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 7 * lwScale;
        ctx.stroke();
        ctx.strokeStyle = '#f0f9ff';
        ctx.lineWidth = 3 * lwScale;
        ctx.stroke();
        ctx.restore();
      }
      drawStar(fx, fy, 6, 18 * lwScale, 9 * lwScale, '#fde047', '#0c4a6e', 4);
    }
    drawFlake(108, cy + 4, 44, 0.72);
    drawFlake(cx, cy, 68, 1.0);
    drawFlake(404, cy - 6, 44, 0.72);
  } else if (tattooId === 'moonCrescent') {
    drawRibbon(16, 30, '#6d28d9', 14, '#2e1065');
    drawRibbon(-12, 26, '#c4b5fd', 10, '#2e1065');

    // Centerpiece crescent moon
    ctx.save();
    ctx.translate(cx - 8, cy + 2);
    ctx.beginPath();
    ctx.arc(0, 0, 62, Math.PI * 0.26, Math.PI * 1.74, false);
    ctx.arc(26, -8, 48, Math.PI * 1.56, Math.PI * 0.44, true);
    ctx.closePath();
    const mg = ctx.createLinearGradient(-46, -54, 36, 56);
    mg.addColorStop(0, '#f3e8ff');
    mg.addColorStop(0.55, '#8b5cf6');
    mg.addColorStop(1, '#4c1d95');
    ctx.fillStyle = mg;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#2e1065';
    ctx.stroke();
    ctx.restore();

    drawStar(86, cy - 22, 4, 24, 9, '#fde047', '#78350f', 4);
    drawStar(150, cy + 28, 4, 18, 6, '#7dd3fc', '#1e3a8a', 4);
    drawStar(366, cy - 28, 4, 28, 10, '#fde047', '#78350f', 5);
    drawStar(430, cy + 20, 4, 20, 7, '#f9a8d4', '#831843', 4);
  } else if (tattooId === 'mapleLeaf') {
    drawRibbon(18, 28, '#dc2626', 14, '#7f1d1d');
    drawRibbon(-16, 26, '#fde047', 10, '#991b1b');

    function drawLeaf(lx, ly, sc) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(sc, sc);
      ctx.beginPath();
      ctx.moveTo(0, -76);
      ctx.lineTo(16, -38);
      ctx.lineTo(38, -48);
      ctx.lineTo(28, -14);
      ctx.lineTo(70, -10);
      ctx.lineTo(54, 14);
      ctx.lineTo(62, 28);
      ctx.lineTo(16, 34);
      ctx.lineTo(8, 56);
      ctx.lineTo(6, 74);
      ctx.lineTo(-6, 74);
      ctx.lineTo(-8, 56);
      ctx.lineTo(-16, 34);
      ctx.lineTo(-62, 28);
      ctx.lineTo(-54, 14);
      ctx.lineTo(-70, -10);
      ctx.lineTo(-28, -14);
      ctx.lineTo(-38, -48);
      ctx.lineTo(-16, -38);
      ctx.closePath();
      const lg = ctx.createLinearGradient(0, -76, 0, 74);
      lg.addColorStop(0, '#f87171');
      lg.addColorStop(0.5, '#dc2626');
      lg.addColorStop(1, '#991b1b');
      ctx.fillStyle = lg;
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#fef08a';
      ctx.stroke();
      ctx.restore();
    }
    drawLeaf(106, cy + 4, 0.62);
    drawLeaf(cx, cy, 0.96);
    drawLeaf(406, cy - 4, 0.62);
  } else if (tattooId === 'lightningBolt') {
    drawRibbon(20, 26, '#0ea5e9', 14, '#0c4a6e');
    drawRibbon(-18, 26, '#facc15', 14, '#1e1b4b');

    function drawBolt(bx, by, sc) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(sc, sc);
      ctx.beginPath();
      ctx.moveTo(16, -74);
      ctx.lineTo(-42, 6);
      ctx.lineTo(-2, 6);
      ctx.lineTo(-20, 74);
      ctx.lineTo(46, -12);
      ctx.lineTo(4, -12);
      ctx.closePath();
      const bg = ctx.createLinearGradient(-34, -70, 34, 70);
      bg.addColorStop(0, '#fef08a');
      bg.addColorStop(0.5, '#facc15');
      bg.addColorStop(1, '#06b6d4');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#1e1b4b';
      ctx.stroke();
      ctx.restore();
    }
    drawBolt(108, cy + 6, 0.62);
    drawBolt(cx, cy, 1.02);
    drawBolt(404, cy - 6, 0.62);
    drawStar(178, cy - 48, 4, 18, 6, '#38bdf8', '#1e1b4b', 4);
    drawStar(336, cy + 48, 4, 18, 6, '#ec4899', '#1e1b4b', 4);
  } else if (tattooId === 'auroraButterfly') {
    // Sweeping Northern Lights ribbons connecting hip, barrel & shoulder
    drawRibbon(22, 34, '#2dd4bf', 15, '#134e4a');
    drawRibbon(-6, 30, '#8b5cf6', 14, '#2e1065');
    drawRibbon(-28, 24, '#ec4899', 11, '#831843');

    function drawButterfly(bx, by, sc) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(sc, sc);
      function wing(dir) {
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.bezierCurveTo(dir * 28, -74, dir * 82, -48, dir * 64, 2);
        ctx.bezierCurveTo(dir * 50, 20, dir * 18, 14, 0, 6);
        ctx.closePath();
        const wg = ctx.createLinearGradient(0, -64, dir * 68, 8);
        wg.addColorStop(0, '#2dd4bf');
        wg.addColorStop(0.5, '#8b5cf6');
        wg.addColorStop(1, '#ec4899');
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#1e1b4b';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.bezierCurveTo(dir * 46, 8, dir * 56, 58, dir * 16, 62);
        ctx.bezierCurveTo(dir * 5, 62, dir * 2, 38, 0, 18);
        ctx.closePath();
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(dir * 36, -22, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();
      }
      wing(-1);
      wing(1);
      ctx.beginPath();
      ctx.ellipse(0, 8, 8, 38, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#1e1b4b';
      ctx.fill();
      drawStar(0, -36, 4, 13, 5, '#fde047', '#1e1b4b', 3);
      ctx.restore();
    }
    drawButterfly(104, cy + 6, 0.62);
    drawButterfly(cx, cy - 4, 1.05);
    drawButterfly(410, cy - 10, 0.62);
    drawStar(182, cy - 54, 4, 14, 5, '#fde047', '#1e1b4b', 3);
    drawStar(330, cy + 52, 4, 14, 5, '#7dd3fc', '#1e1b4b', 3);
  } else {
    return null;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _tattooTextureCache.set(tattooId, tex);
  return tex;
}

function getHex(id, list, fallback) {
  const found = findCatalogItem(id) || list?.find((i) => i.id === id);
  return found?.hex ?? fallback;
}

function tagEntity(obj, name) {
  obj.traverse((child) => {
    child.userData.entity = name;
  });
}

function disposeGroup(root) {
  root.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData?.sharedAsset) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

function lerpAngle(a, b, t) {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * Math.min(1, t);
}

/* Soft radial contact ambient-occlusion disc under hooves */
function createContactShadowTexture() {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(30, 41, 59, 0.38)');
  grad.addColorStop(0.55, 'rgba(30, 41, 59, 0.16)');
  grad.addColorStop(1, 'rgba(30, 41, 59, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/* Rich multi-tone iris texture for glossy equine eyes */
function createIrisTexture(primary = '#3b82f6', outer = '#1e3a8a', inner = '#93c5fd') {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const cx = size / 2;
  const cy = size / 2;
  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.48);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.45, primary);
  grad.addColorStop(0.88, outer);
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  // Delicate radial iris fibres
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.lineTo(cx + Math.cos(a) * 56, cy + Math.sin(a) * 56);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* Tapered smooth TubeGeometry helper for silky mane, tail, forelock & arched neck */
function createTaperedTubeGeometry(curve, tubularSegments, radialSegments, radiusFn) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);
    const rVal = radiusFn(t);
    const rx = typeof rVal === 'number' ? Math.max(0.002, rVal) : Math.max(0.002, rVal.x);
    const ry = typeof rVal === 'number' ? Math.max(0.002, rVal) : Math.max(0.002, rVal.y);
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const vx = p.x + rx * cos * n.x + ry * sin * b.x;
      const vy = p.y + rx * cos * n.y + ry * sin * b.y;
      const vz = p.z + rx * cos * n.z + ry * sin * b.z;
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const bIdx = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, bIdx, d);
      indices.push(bIdx, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/* True slender helical spiral horn geometry (twisted fluted cone — NO stacked donuts!) */
function createSpiralHornGeometry(height = 0.42, baseRadius = 0.044, turns = 5.5, flutes = 3, isRainbow = false) {
  const heightSegs = 54;
  const radialSegs = 28;
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const rainbowColors = MANE_PALETTES.rainbowPrism.map((hex) => new THREE.Color(hex));
  const cTmp = new THREE.Color();

  for (let i = 0; i <= heightSegs; i++) {
    const t = i / heightSegs;
    const y = t * height;
    const taper = Math.pow(1 - t, 0.92);
    const twist = t * Math.PI * 2 * turns;

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const fluteWave = Math.sin(theta * flutes - twist);
      const ridge = 1 + fluteWave * 0.22 * (1 - t * 0.4);
      const r = Math.max(0.0025, baseRadius * taper * ridge);
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      positions.push(x, y, z);
      uvs.push(u, t);

      if (isRainbow) {
        const idxFloat = ((t * 2.5 + u * 0.5) % 1) * rainbowColors.length;
        const i0 = Math.floor(idxFloat) % rainbowColors.length;
        const i1 = (i0 + 1) % rainbowColors.length;
        cTmp.lerpColors(rainbowColors[i0], rainbowColors[i1], idxFloat - Math.floor(idxFloat));
        colors.push(cTmp.r, cTmp.g, cTmp.b);
      }
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < heightSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (isRainbow) {
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/* Sculpted feathered wing feather shape */
function createFeatherGeometry(length = 0.55, width = 0.11) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.72, length * 0.25, width * 0.52, length * 0.68);
  shape.quadraticCurveTo(width * 0.24, length * 0.96, 0, length);
  shape.quadraticCurveTo(-width * 0.24, length * 0.96, -width * 0.44, length * 0.68);
  shape.quadraticCurveTo(-width * 0.56, length * 0.25, 0, 0);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geom.center();
  geom.translate(0, length * 0.45, 0);
  return geom;
}

function createNeedBubbleTexture(text, borderHex = '#f59e0b', bgHex = 'rgba(255, 255, 255, 0.96)') {
  if (typeof document === 'undefined') return null;
  const w = 256;
  const h = 84;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const r = 34;
  const x = 10;
  const y = 8;
  const rw = w - 20;
  const rh = h - 18;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + rw - r, y);
  ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
  ctx.lineTo(x + rw, y + rh - r);
  ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
  ctx.lineTo(x + r, y + rh);
  ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = bgHex;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = borderHex;
  ctx.stroke();

  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1e1b4b';
  ctx.fillText(text, w / 2, y + rh / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createZzzTexture() {
  if (typeof document === 'undefined') return null;
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  ctx.font = '900 54px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeText('💤', size / 2, size / 2 + 2);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('💤', size / 2, size / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createUnicornPet(initialAppearance = {}, initialBondLevel = 1) {
  const group = new THREE.Group();
  group.name = 'UnicornPet';

  // Floating 3D Need Thought-Bubble Sprite (shown when any care meter < 50%)
  const needBubbleDefs = {
    hunger: { text: "🍎 Hungry!", border: '#f59e0b' },
    energy: { text: "😴 Sleepy!", border: '#0284c7' },
    sparkle: { text: "🪮 Brush me!", border: '#6366f1' },
    happiness: { text: "💖 Pet me!", border: '#ec4899' },
  };
  const needBubbleTexCache = {};
  const needBubbleMat = new THREE.SpriteMaterial({
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
  });
  const needBubbleSprite = new THREE.Sprite(needBubbleMat);
  needBubbleSprite.scale.set(1.5, 0.5, 1);
  needBubbleSprite.position.set(0, 1.98, 0.15);
  needBubbleSprite.visible = false;
  let activeNeedKey = null;
  group.add(needBubbleSprite);

  // Floating 3D Zzz sprites during cozy Rest nap
  const zzzTex = createZzzTexture();
  const zzzSprites = [];
  for (let i = 0; i < 3; i++) {
    const zMat = new THREE.SpriteMaterial({
      map: zzzTex || undefined,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const zSp = new THREE.Sprite(zMat);
    zSp.visible = false;
    zSp.scale.set(0.38, 0.38, 1);
    group.add(zSp);
    zzzSprites.push(zSp);
  }

  // Soft radial contact shadow disc under hooves
  const shadowTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.95),
    new THREE.MeshBasicMaterial({
      map: shadowTex || undefined,
      color: shadowTex ? 0xffffff : 0x1e293b,
      transparent: true,
      opacity: shadowTex ? 0.95 : 0.22,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.016;
  group.add(contactShadow);

  const BODY_BASE_Y = 0.84;
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, BODY_BASE_Y, 0);
  group.add(bodyPivot);

  // Saddle world anchor for locked, fluid rider seating across hills, turns & gallops
  const saddleAnchor = new THREE.Object3D();
  saddleAnchor.position.set(0, -0.28, 0.02);
  bodyPivot.add(saddleAnchor);
  let followVelX = 0;
  let followVelZ = 0;
  let smoothSlopePitch = 0;
  let smoothTurnBank = 0;

  // Materials — realistic equine PBR satin coat with velvet sheen, gleaming metallic hooves, glossy eyes
  const coatTex = createCoatFurTexture();
  const silkTex = createSilkHairTexture();
  const coatMat = createSafePBRMaterial(THREE, {
    color: 0xf8fafc,
    map: coatTex.map,
    roughnessMap: coatTex.roughnessMap,
    normalMap: coatTex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.52,
    metalness: 0.02,
    sheen: 0.58,
    sheenRoughness: 0.44,
    sheenColor: new THREE.Color(0xf8fafc),
    clearcoat: 0.14,
    clearcoatRoughness: 0.48,
    envMapIntensity: 1.25,
  });
  const hoofMat = createSafePBRMaterial(THREE, {
    color: 0xfbbf24,
    metalness: 0.68,
    roughness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.4,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0xf4a8c8,
    roughness: 0.78,
  });
  const snoutMat = createSafePBRMaterial(THREE, {
    color: 0xf7dce6,
    roughness: 0.72,
    metalness: 0.01,
    sheen: 0.85,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(0xffffff),
  });
  const nostrilMat = new THREE.MeshStandardMaterial({
    color: 0x5c3044,
    roughness: 0.62,
  });
  const eyeScleraMat = new THREE.MeshStandardMaterial({
    color: 0xfefefe,
    roughness: 0.14,
  });
  const irisTex = createIrisTexture('#6366f1', '#1e1b4b', '#a5b4fc');
  const eyeIrisMat = new THREE.MeshStandardMaterial({
    map: irisTex || undefined,
    color: irisTex ? 0xffffff : 0x4f46e5,
    roughness: 0.14,
    metalness: 0.06,
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: 0x090710,
    roughness: 0.08,
    metalness: 0.12,
  });
  const eyeCorneaMat = createSafePBRMaterial(THREE, {
    color: 0xffffff,
    transparent: true,
    opacity: 0.22,
    roughness: 0.04,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    depthWrite: false,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyelashMat = new THREE.MeshStandardMaterial({ color: 0x1e1628, roughness: 0.55 });

  // -------------------------------------------------------------------
  // Sculpted Anatomically Proportioned Equine Torso
  // -------------------------------------------------------------------
  // Smooth LatheGeometry along Z for graceful chest, slight saddle dip, contoured barrel & hindquarters
  const torsoProfile = [
    new THREE.Vector2(0.01, -0.54),
    new THREE.Vector2(0.14, -0.51),
    new THREE.Vector2(0.24, -0.43),
    new THREE.Vector2(0.275, -0.30),
    new THREE.Vector2(0.258, -0.14),
    new THREE.Vector2(0.238, 0.02),
    new THREE.Vector2(0.258, 0.18),
    new THREE.Vector2(0.285, 0.31),
    new THREE.Vector2(0.255, 0.43),
    new THREE.Vector2(0.155, 0.51),
    new THREE.Vector2(0.01, 0.54),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 26);
  torsoGeo.rotateX(Math.PI / 2);
  const torsoMesh = new THREE.Mesh(torsoGeo, coatMat);
  torsoMesh.scale.set(0.92, 0.98, 1.0);
  torsoMesh.position.set(0, 0.02, 0.0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyPivot.add(torsoMesh);

  // Muscular rounded shoulders / withers blend
  const withers = new THREE.Mesh(new THREE.SphereGeometry(0.235, 18, 14), coatMat);
  withers.position.set(0, 0.10, 0.28);
  withers.scale.set(0.96, 0.88, 1.02);
  withers.castShadow = true;
  bodyPivot.add(withers);

  const chestFront = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 16), coatMat);
  chestFront.position.set(0, -0.02, 0.33);
  chestFront.scale.set(0.92, 0.96, 0.85);
  chestFront.castShadow = true;
  bodyPivot.add(chestFront);

  // Smooth rounded hindquarters / croup
  const croup = new THREE.Mesh(new THREE.SphereGeometry(0.255, 18, 16), coatMat);
  croup.position.set(0, 0.055, -0.32);
  croup.scale.set(0.95, 0.94, 0.96);
  croup.castShadow = true;
  bodyPivot.add(croup);

  // Full-body curved flank tattoo shells hugging Starlight's ENTIRE torso (rump -> barrel -> shoulder)
  const tattooContainer = new THREE.Group();
  bodyPivot.add(tattooContainer);
  const tattooProfile = [
    new THREE.Vector2(0.18, -0.49),
    new THREE.Vector2(0.258, -0.43),
    new THREE.Vector2(0.292, -0.30),
    new THREE.Vector2(0.274, -0.14),
    new THREE.Vector2(0.254, 0.02),
    new THREE.Vector2(0.274, 0.18),
    new THREE.Vector2(0.302, 0.31),
    new THREE.Vector2(0.270, 0.43),
    new THREE.Vector2(0.18, 0.48),
  ];

  function makeFullBodyTattooShell(phiStart, phiLength, flipV) {
    const geo = new THREE.LatheGeometry(tattooProfile, 22, phiStart, phiLength);
    geo.rotateX(Math.PI / 2);
    const uvAttr = geo.getAttribute('uv');
    for (let i = 0; i < uvAttr.count; i++) {
      const origU = uvAttr.getX(i);
      const origV = uvAttr.getY(i);
      uvAttr.setXY(i, origV, flipV ? 1 - origU : origU);
    }
    uvAttr.needsUpdate = true;
    return geo;
  }

  let tattooLeftGeo = makeFullBodyTattooShell(Math.PI * 0.28, Math.PI * 0.54, false);
  let tattooRightGeo = makeFullBodyTattooShell(Math.PI * 1.18, Math.PI * 0.54, true);
  let usingGLBTattoo = false;
  let activeTattooMat = null;

  function buildTattoo(tattooId) {
    while (tattooContainer.children.length > 0) {
      tattooContainer.remove(tattooContainer.children[0]);
    }
    if (activeTattooMat) {
      activeTattooMat.dispose();
      activeTattooMat = null;
    }
    const tex = createTattooTexture(tattooId);
    if (!tex) return;
    activeTattooMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.26,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      roughness: 0.35,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const rMesh = new THREE.Mesh(tattooRightGeo, activeTattooMat);
    const lMesh = new THREE.Mesh(tattooLeftGeo, activeTattooMat);
    if (!usingGLBTattoo) {
      rMesh.position.set(0, 0.024, 0);
      rMesh.scale.set(0.95, 1.015, 1.005);
      lMesh.position.set(0, 0.024, 0);
      lMesh.scale.set(0.95, 1.015, 1.005);
    }
    tattooContainer.add(rMesh, lMesh);
  }

  // Subtle galaxy stars container (visible for starlightGalaxy coat)
  const galaxyStars = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.017, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xbae6fd })
    );
    const side = i % 2 === 0 ? 1 : -1;
    s.position.set(
      side * (0.23 + (i % 3) * 0.012),
      0.06 + Math.sin(i * 1.7) * 0.12,
      -0.36 + i * 0.042
    );
    galaxyStars.add(s);
  }
  bodyPivot.add(galaxyStars);

  // -------------------------------------------------------------------
  // 4 Articulated Realistic 2-Joint Equine Legs (Hip/Shoulder -> Knee/Hock)
  // -------------------------------------------------------------------
  const anklets = [];
  const hoofProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.070, 0.018),
    new THREE.Vector2(0.059, 0.056),
    new THREE.Vector2(0.049, 0.088),
    new THREE.Vector2(0.0, 0.092),
  ];
  const sharedHoofGeo = new THREE.LatheGeometry(hoofProfile, 18);

  function buildLeg(x, z, isHind) {
    const upperPivot = new THREE.Group();
    // Leg pivot at BODY_BASE_Y - 0.08 = 0.76 -> lower knee at -0.34 -> hoof bottom at -0.42 => world y = 0
    upperPivot.position.set(x, -0.08, z);

    // Muscular upper leg (sculpted forearm / gaskin-thigh)
    const upperProfile = isHind
      ? [
          new THREE.Vector2(0.01, -0.34),
          new THREE.Vector2(0.052, -0.32),
          new THREE.Vector2(0.066, -0.22),
          new THREE.Vector2(0.096, -0.10),
          new THREE.Vector2(0.118, 0.0),
          new THREE.Vector2(0.092, 0.08),
          new THREE.Vector2(0.01, 0.10),
        ]
      : [
          new THREE.Vector2(0.01, -0.34),
          new THREE.Vector2(0.050, -0.32),
          new THREE.Vector2(0.058, -0.22),
          new THREE.Vector2(0.082, -0.08),
          new THREE.Vector2(0.098, 0.0),
          new THREE.Vector2(0.078, 0.07),
          new THREE.Vector2(0.01, 0.09),
        ];
    const upperGeo = new THREE.LatheGeometry(upperProfile, 16);
    const upperMesh = new THREE.Mesh(upperGeo, coatMat);
    upperMesh.scale.set(0.84, 1.0, 1.08);
    upperMesh.position.set(0, 0, isHind ? -0.025 : 0.0);
    upperMesh.rotation.x = isHind ? 0.13 : -0.03;
    upperMesh.castShadow = true;
    upperMesh.receiveShadow = true;
    upperPivot.add(upperMesh);

    // 2nd Joint Pivot: Equine Knee (front) / Hock (hind)
    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -0.34, isHind ? -0.065 : 0.006);
    upperPivot.add(lowerPivot);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(isHind ? 0.056 : 0.050, 14, 12), coatMat);
    knee.scale.set(0.92, 1.05, 1.08);
    lowerPivot.add(knee);

    // Slender sculpted cannon bone with tendon taper
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.036, 0.26, 14), coatMat);
    cannon.position.set(0, -0.13, isHind ? 0.022 : 0.0);
    cannon.rotation.x = isHind ? -0.14 : 0.02;
    cannon.castShadow = true;
    lowerPivot.add(cannon);

    // Delicate fetlock joint
    const fetlockJoint = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), coatMat);
    fetlockJoint.position.set(0, -0.26, isHind ? 0.040 : 0.004);
    lowerPivot.add(fetlockJoint);

    // Angled pastern sloping forward to hoof
    const pastern = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.09, 12), coatMat);
    pastern.position.set(0, -0.305, isHind ? 0.056 : 0.020);
    pastern.rotation.x = -0.38;
    lowerPivot.add(pastern);

    // Soft feathered fetlock tufts draping gently over heel
    for (let f = -1; f <= 1; f++) {
      const baseZ = isHind ? 0.028 : -0.008;
      const tuftCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(f * 0.020, -0.22, baseZ),
        new THREE.Vector3(f * 0.026, -0.30, baseZ - 0.036),
        new THREE.Vector3(f * 0.016, -0.37, baseZ - 0.064),
      ]);
      const tuftGeo = createTaperedTubeGeometry(tuftCurve, 10, 7, (t) => 0.024 * (1 - t * 0.8));
      const tuft = new THREE.Mesh(tuftGeo, coatMat);
      tuft.castShadow = true;
      lowerPivot.add(tuft);
    }

    // Gleaming beveled metallic hoof resting cleanly at local y = -0.42 (world y = 0)
    const hoof = new THREE.Mesh(sharedHoofGeo, hoofMat);
    hoof.position.set(0, -0.42, isHind ? 0.072 : 0.036);
    hoof.scale.set(0.95, 1.0, 1.12);
    hoof.castShadow = true;
    lowerPivot.add(hoof);

    // Starlight anklet ring (toggled by accessory)
    const anklet = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.012, 8, 18),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.78,
        metalness: 0.55,
        roughness: 0.18,
      })
    );
    anklet.rotation.x = Math.PI / 2;
    anklet.position.set(0, -0.25, isHind ? 0.040 : 0.004);
    anklet.visible = false;
    lowerPivot.add(anklet);
    anklets.push(anklet);

    const upperBodyMeshes = [upperMesh];
    const lowerBodyMeshes = [knee, cannon, fetlockJoint, pastern, hoof];
    // Include feathered fetlock tufts so hydration cleanly replaces the entire lower leg
    lowerPivot.children.forEach((ch) => {
      if (ch !== anklet && !lowerBodyMeshes.includes(ch)) lowerBodyMeshes.push(ch);
    });

    return { upper: upperPivot, lower: lowerPivot, upperBodyMeshes, lowerBodyMeshes, anklet };
  }

  const legFL = buildLeg(-0.142, 0.30, false);
  const legFR = buildLeg(0.142, 0.30, false);
  const legBL = buildLeg(-0.152, -0.32, true);
  const legBR = buildLeg(0.152, -0.32, true);
  bodyPivot.add(legFL.upper, legFR.upper, legBL.upper, legBR.upper);

  // -------------------------------------------------------------------
  // Gracefully Arched S-Neck & Refined Equine Head
  // -------------------------------------------------------------------
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.10, 0.34);
  bodyPivot.add(neckPivot);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.06, -0.04),
    new THREE.Vector3(0, 0.14, 0.10),
    new THREE.Vector3(0, 0.38, 0.19),
    new THREE.Vector3(0, 0.56, 0.25),
  ]);
  const neckGeo = createTaperedTubeGeometry(neckCurve, 22, 18, (t) => ({
    x: 0.168 * (1 - t * 0.44),
    y: 0.205 * (1 - t * 0.46),
  }));
  const neckMesh = new THREE.Mesh(neckGeo, coatMat);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;
  neckPivot.add(neckMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.56, 0.26);
  neckPivot.add(headPivot);

  // Continuous sculpted equine cranium -> dished nasal bridge -> soft velvety muzzle
  const headGeo = new THREE.SphereGeometry(0.175, 28, 22);
  const hp = headGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i);
    let y = hp.getY(i);
    let z = hp.getZ(i);
    const zNorm = z / 0.175; // -1 poll -> +1 front muzzle
    const yNorm = y / 0.175;
    if (zNorm > 0.0) {
      // Elongate smoothly forward along the nasal bridge into a graceful equine muzzle
      const ext = zNorm;
      z += ext * 0.24;
      y -= ext * 0.11;
      const taper = 1.0 - ext * 0.44;
      x *= taper * 0.88;
      y *= 0.90 - ext * 0.26;
      // Subtle Arabian dished forehead/bridge
      if (yNorm > 0.15 && ext > 0.2 && ext < 0.82) {
        y -= Math.sin((ext - 0.2) * Math.PI / 0.62) * 0.014;
      }
    } else {
      x *= 0.86;
      y *= 0.94;
      z *= 0.98;
    }
    // Gentle jaw fullness on lower sides
    if (yNorm < -0.25 && zNorm > -0.4 && zNorm < 0.35) {
      x *= 1.08;
    }
    hp.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  const cranium = new THREE.Mesh(headGeo, coatMat);
  cranium.position.set(0, 0.02, 0.0);
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  headPivot.add(cranium);

  // Blended soft velvety muzzle cap
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 16), snoutMat);
  snout.position.set(0, -0.095, 0.335);
  snout.scale.set(0.90, 0.82, 1.02);
  snout.castShadow = true;
  headPivot.add(snout);

  // Subtle sculpted chin
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), snoutMat);
  chin.position.set(0, -0.145, 0.312);
  chin.scale.set(1.06, 0.62, 0.92);
  headPivot.add(chin);

  // Sculpted flared nostrils
  const nostrilMeshes = [];
  [-0.042, 0.042].forEach((nx) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), nostrilMat);
    nostril.position.set(nx, -0.086, 0.412);
    nostril.scale.set(0.76, 1.28, 0.55);
    nostril.rotation.z = nx < 0 ? 0.32 : -0.32;
    headPivot.add(nostril);
    nostrilMeshes.push(nostril);
  });

  // Gentle warm muzzle smile line
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.044, -0.132, 0.362),
    new THREE.Vector3(0, -0.142, 0.398),
    new THREE.Vector3(0.044, -0.132, 0.362),
  ]);
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, 0.0048, 6, false), nostrilMat);
  headPivot.add(smile);
  const headBodyMeshes = [cranium, snout, chin, ...nostrilMeshes, smile];

  // Sculpted hollowed cupped ears
  function buildEar(side) {
    const ear = new THREE.Group();
    ear.position.set(side * 0.088, 0.162, -0.028);
    ear.rotation.z = -side * 0.22;
    ear.rotation.x = 0.18;
    ear.rotation.y = side * 0.24;

    const outerGeo = new THREE.ConeGeometry(0.046, 0.195, 16, 6);
    const op = outerGeo.attributes.position;
    for (let i = 0; i < op.count; i++) {
      let ex = op.getX(i);
      let ey = op.getY(i);
      let ez = op.getZ(i);
      const t = (ey + 0.0975) / 0.195;
      // Cup forward slightly
      if (ez > 0) ez *= 0.45;
      ez -= Math.sin(t * Math.PI) * 0.016;
      ex *= 0.80 * (1 + Math.sin(t * Math.PI) * 0.14);
      op.setXYZ(i, ex, ey, ez);
    }
    outerGeo.computeVertexNormals();
    const outer = new THREE.Mesh(outerGeo, coatMat);
    outer.position.y = 0.068;
    outer.castShadow = true;

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.027, 0.135, 12), innerEarMat);
    inner.scale.set(0.76, 1.0, 0.38);
    inner.position.set(0, 0.058, 0.012);

    ear.add(outer, inner);
    return ear;
  }
  const earL = buildEar(-1);
  const earR = buildEar(1);
  headPivot.add(earL, earR);

  // Glossy lifelike multi-layer eyes (sclera + iris + pupil + clearcoat cornea + catchlights + lashes)
  function buildEye(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.118, 0.04, 0.125);
    g.rotation.y = side * 0.66;
    g.rotation.x = -0.05;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 14), eyeScleraMat);
    sclera.scale.set(1.06, 0.96, 0.56);
    g.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 14), eyeIrisMat);
    iris.scale.set(1.0, 1.04, 0.52);
    iris.position.set(side * -0.002, 0, 0.014);
    g.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.020, 14, 12), eyePupilMat);
    pupil.scale.set(0.95, 1.05, 0.5);
    pupil.position.set(side * -0.002, 0, 0.025);
    g.add(pupil);

    // Glossy clearcoat cornea dome
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 14), eyeCorneaMat);
    cornea.scale.set(1.02, 0.98, 0.62);
    cornea.position.set(0, 0, 0.014);
    g.add(cornea);

    // Crisp bright catchlights
    const sp1 = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), catchlightMat);
    sp1.position.set(0.013, 0.016, 0.036);
    const sp2 = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), catchlightMat);
    sp2.position.set(-0.012, -0.012, 0.035);
    g.add(sp1, sp2);

    // Curved upper eyelash arch
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.038, 0.018, 0.018),
      new THREE.Vector3(0, 0.042, 0.028),
      new THREE.Vector3(0.042, 0.018, 0.016),
    ]);
    const lash = new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 12, 0.0055, 6, false), eyelashMat);
    g.add(lash);

    return g;
  }
  const eyeL = buildEye(-1);
  const eyeR = buildEye(1);
  headPivot.add(eyeL, eyeR);

  // Head anchor for apple/pet targeting
  const headTipAnchor = new THREE.Object3D();
  headTipAnchor.position.set(0, -0.08, 0.36);
  headPivot.add(headTipAnchor);

  // -------------------------------------------------------------------
  // Dynamic Containers for Mane, Tail, Horn, Accessories, Aura
  // -------------------------------------------------------------------
  const maneContainer = new THREE.Group();
  neckPivot.add(maneContainer);

  const forelockContainer = new THREE.Group();
  headPivot.add(forelockContainer);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.14, -0.50);
  bodyPivot.add(tailPivot);

  const hornContainer = new THREE.Group();
  hornContainer.position.set(0, 0.155, 0.095);
  hornContainer.rotation.x = 0.62;
  headPivot.add(hornContainer);

  // Sibling horn-tip overlay so buildHorn()/clearContainer never disposes the power-up flare
  const hornTipOverlay = new THREE.Group();
  hornTipOverlay.position.set(0, 0.155, 0.095);
  hornTipOverlay.rotation.x = 0.62;
  headPivot.add(hornTipOverlay);

  const hornFlareGroup = new THREE.Group();
  hornFlareGroup.position.set(0, 0.43, 0);
  hornFlareGroup.visible = false;
  const hornFlareCoreGeo = new THREE.SphereGeometry(0.14, 12, 10);
  const hornFlareCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const hornFlareCore = new THREE.Mesh(hornFlareCoreGeo, hornFlareCoreMat);
  const hornFlareRingGeo = new THREE.TorusGeometry(0.22, 0.025, 8, 24);
  const hornFlareRingMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const hornFlareRing = new THREE.Mesh(hornFlareRingGeo, hornFlareRingMat);
  hornFlareRing.rotation.x = Math.PI / 2;
  hornFlareGroup.add(hornFlareCore, hornFlareRing);
  hornTipOverlay.add(hornFlareGroup);

  // Power-Up Magic Burst Rig (shockwave rings + light column + spiraling star orbs)
  const powerBurstGroup = new THREE.Group();
  powerBurstGroup.name = 'UnicornPowerBurst';
  powerBurstGroup.visible = false;
  const pbRingColors = [0xf472b6, 0xfde047, 0x38bdf8];
  const pbRingGeo = new THREE.TorusGeometry(0.55, 0.045, 8, 32);
  const pbRings = pbRingColors.map((hex) => {
    const mat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(pbRingGeo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = 0.9;
    powerBurstGroup.add(mesh);
    return { mesh, mat };
  });

  const pbColGeo = new THREE.CylinderGeometry(0.85, 1.3, 4.2, 18, 1, true);
  const pbColMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const pbCol = new THREE.Mesh(pbColGeo, pbColMat);
  pbCol.position.y = 2.1;
  powerBurstGroup.add(pbCol);

  const pbOrbColors = [0xf472b6, 0xfde047, 0x38bdf8, 0xa855f7, 0x34d399, 0xfb923c];
  const pbOrbGeo = new THREE.OctahedronGeometry(0.11, 0);
  const pbOrbs = [];
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: pbOrbColors[i % pbOrbColors.length],
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(pbOrbGeo, mat);
    powerBurstGroup.add(mesh);
    pbOrbs.push({ mesh, mat, angleOffset: (i / 12) * Math.PI * 2, helixSign: i % 2 === 0 ? 1 : -1 });
  }
  group.add(powerBurstGroup);

  const neckAccContainer = new THREE.Group();
  neckPivot.add(neckAccContainer);

  const bodyAccContainer = new THREE.Group();
  bodyPivot.add(bodyAccContainer);

  const headAccContainer = new THREE.Group();
  headPivot.add(headAccContainer);

  // Glowing golden Bond Aura ring at bondLevel >= 4
  const auraGroup = new THREE.Group();
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.80, 0.026, 10, 44),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.72,
    })
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.04;
  auraGroup.add(auraRing);
  const auraOrbList = [];
  for (let i = 0; i < 6; i++) {
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.045, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    auraGroup.add(orb);
    auraOrbList.push(orb);
  }
  auraGroup.visible = initialBondLevel >= 4;
  group.add(auraGroup);

  // State tracking
  let currentAppearance = {
    coat: 'snowWhite',
    mane: 'rosePink',
    horn: 'classicGold',
    accessory: 'cozyScarf',
    ...initialAppearance,
  };
  let bondLevel = initialBondLevel;
  let hornHaloMesh = null;
  let activeHornMat = null;
  let activeHornBaseEmissive = 0.14;
  let powerBurstTime = 0;
  let powerBurstDuration = 0;
  let powerBurstPeakFired = false;
  let powerBurstPeakCb = null;
  let wingL = null;
  let wingR = null;
  let scarfTail = null;
  let disposed = false;
  let unicornGLTF = null;
  let earBaseRotX = 0.18;

  let state = 'follow';
  let stateTimer = 0;
  let idleStillTime = 0;
  let manualApple = null;
  let targetStall = null;
  let sleepingInStall = false;
  let stallMode = 'sleep'; // 'sleep' | 'park'
  let parkedInStall = false;
  let parkedStall = null;
  let blinkTimer = 2.1;
  let isBlinking = false;
  let gaitPhase = 0;
  let lastSpeed = 0;
  let posInitialized = false;

  const tmpVec = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();

  function clearContainer(c) {
    while (c.children.length) {
      const ch = c.children[0];
      disposeGroup(ch);
      c.remove(ch);
    }
  }

  function buildManeAndTail(maneId) {
    clearContainer(maneContainer);
    clearContainer(forelockContainer);
    clearContainer(tailPivot);

    const palette = MANE_PALETTES[maneId] || MANE_PALETTES.rosePink;
    const mats = palette.map((hex) => createSafePBRMaterial(THREE, {
      color: hex,
      map: silkTex.map,
      normalMap: silkTex.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: maneId === 'crystalSilver' ? 0.22 : 0.34,
      metalness: maneId === 'crystalSilver' ? 0.4 : 0.06,
      sheen: 0.78,
      sheenRoughness: 0.36,
      sheenColor: new THREE.Color(hex).offsetHSL(0, 0, 0.22),
      clearcoat: 0.24,
      clearcoatRoughness: 0.28,
      emissive: hex,
      emissiveIntensity: maneId === 'northernLights' || maneId === 'rainbowPrism' ? 0.18 : 0.04,
      envMapIntensity: 1.3,
    }));

    if (unicornGLTF) {
      let anyHair = false;
      for (let i = 0; i < 4; i++) {
        const part = createBoundPart(unicornGLTF, `Unicorn_Mane_${i}`, mats[i % mats.length]);
        if (part) { maneContainer.add(part); anyHair = true; }
      }
      for (let i = 0; i < 3; i++) {
        const part = createBoundPart(unicornGLTF, `Unicorn_Forelock_${i}`, mats[i % mats.length]);
        if (part) { forelockContainer.add(part); anyHair = true; }
      }
      for (let i = 0; i < 4; i++) {
        const part = createBoundPart(unicornGLTF, `Unicorn_Tail_${i}`, mats[i % mats.length]);
        if (part) { tailPivot.add(part); anyHair = true; }
      }
      if (anyHair) return;
    }

    // 20 fine silky layered elliptical mane ribbon locks draping organically along the neck crest
    const maneCount = 20;
    for (let i = 0; i < maneCount; i++) {
      const t = i / (maneCount - 1);
      const side = i % 3 === 0 ? -1 : 1; // Sweeps predominantly right for graceful 3/4 view
      const startY = 0.57 - t * 0.56;
      const startZ = 0.17 - t * 0.26;
      const waveLen = 0.22 + (1 - Math.abs(t - 0.45)) * 0.15 + (i % 2) * 0.04;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, startY + 0.035, startZ + 0.02),
        new THREE.Vector3(side * 0.095, startY - 0.015, startZ - 0.045),
        new THREE.Vector3(side * (0.14 + (i % 3) * 0.018), startY - waveLen * 0.56, startZ - 0.105),
        new THREE.Vector3(side * (0.105 + (i % 2) * 0.028), startY - waveLen, startZ - 0.165),
      ]);
      const geo = createTaperedTubeGeometry(curve, 16, 8, (u) => ({
        x: 0.018 * (1 - u * 0.78) + Math.sin(u * Math.PI) * 0.006,
        y: 0.038 * (1 - u * 0.80) + Math.sin(u * Math.PI) * 0.010,
      }));
      const mesh = new THREE.Mesh(geo, mats[i % mats.length]);
      mesh.castShadow = true;
      maneContainer.add(mesh);
    }

    // 6 delicate swept forelock curls framing forehead beside the spiral horn
    for (let i = 0; i < 6; i++) {
      const spread = (i - 2.5) * 0.032;
      const side = i < 3 ? -1 : 1;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(spread * 0.35, 0.165, 0.04),
        new THREE.Vector3(spread + side * 0.022, 0.145, 0.142),
        new THREE.Vector3(spread * 1.45 + side * 0.03, 0.072, 0.195),
        new THREE.Vector3(spread * 1.65 + side * 0.024, -0.012, 0.212),
      ]);
      const geo = createTaperedTubeGeometry(curve, 14, 7, (u) => ({
        x: 0.014 * (1 - u * 0.82),
        y: 0.026 * (1 - u * 0.82),
      }));
      const lock = new THREE.Mesh(geo, mats[i % mats.length]);
      lock.castShadow = true;
      forelockContainer.add(lock);
    }

    // 16 lush flowing tapered silky tail strands cascading from the dock
    const tailCount = 16;
    for (let i = 0; i < tailCount; i++) {
      const frac = i / (tailCount - 1) - 0.5;
      const layer = (i % 3) * 0.038;
      const len = 0.68 + (1 - Math.abs(frac) * 1.4) * 0.20 + (i % 2) * 0.05;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(frac * 0.04, 0.02, 0.0),
        new THREE.Vector3(frac * 0.12, 0.04 - layer * 0.4, -0.16),
        new THREE.Vector3(frac * 0.24 + Math.sin(i) * 0.032, -len * 0.42, -0.28 - layer),
        new THREE.Vector3(frac * 0.20 - Math.cos(i) * 0.036, -len * 0.82, -0.24 - layer * 0.6),
        new THREE.Vector3(frac * 0.16, -len, -0.34 - layer * 0.5),
      ]);
      const geo = createTaperedTubeGeometry(curve, 18, 8, (u) => ({
        x: 0.018 * (1 - u * 0.80) + Math.sin(u * Math.PI) * 0.008,
        y: 0.038 * (1 - u * 0.82) + Math.sin(u * Math.PI) * 0.012,
      }));
      const strand = new THREE.Mesh(geo, mats[i % mats.length]);
      strand.castShadow = true;
      tailPivot.add(strand);
    }
  }

  function buildHorn(hornId) {
    clearContainer(hornContainer);
    hornHaloMesh = null;

    const hex = getHex(hornId, UNICORN_HORNS, 0xfbbf24);
    const isCrystal = hornId === 'crystalSpiral';
    const isRainbow = hornId === 'rainbowGem';
    const isHalo = hornId === 'starlightHalo';

    const hornMat = createSafePBRMaterial(THREE, {
      color: isRainbow ? 0xffffff : hex,
      vertexColors: isRainbow,
      metalness: isCrystal ? 0.18 : 0.25,
      roughness: isCrystal ? 0.08 : 0.12,
      iridescence: 0.9,
      iridescenceIOR: 1.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: isCrystal,
      opacity: isCrystal ? 0.86 : 1,
      emissive: hex,
      emissiveIntensity: isRainbow ? 0.28 : isHalo ? 0.36 : 0.14,
    });

    let hornMesh = null;
    if (unicornGLTF) {
      const srcHorn = createBoundPart(unicornGLTF, 'Unicorn_Horn', hornMat);
      if (srcHorn) {
        if (isRainbow) {
          // Lightweight per-instance clone so we can paint vertex colors without mutating sharedAsset
          const rainbowCols = MANE_PALETTES.rainbowPrism.map((h) => new THREE.Color(h));
          const cTmp = new THREE.Color();
          srcHorn.traverse((ch) => {
            if (!ch.isMesh || !ch.geometry) return;
            const g = ch.geometry.clone();
            g.userData.sharedAsset = false;
            const pos = g.attributes.position;
            const cols = new Float32Array(pos.count * 3);
            for (let i = 0; i < pos.count; i++) {
              const px = pos.getX(i);
              const py = pos.getY(i);
              const pz = pos.getZ(i);
              const t = Math.max(0, Math.min(1, py / 0.42));
              const u = (Math.atan2(pz, px) / (Math.PI * 2) + 0.5);
              const idxF = ((t * 2.5 + u * 0.5) % 1) * rainbowCols.length;
              const i0 = Math.floor(idxF) % rainbowCols.length;
              const i1 = (i0 + 1) % rainbowCols.length;
              cTmp.lerpColors(rainbowCols[i0], rainbowCols[i1], idxF - Math.floor(idxF));
              cols[i * 3] = cTmp.r;
              cols[i * 3 + 1] = cTmp.g;
              cols[i * 3 + 2] = cTmp.b;
            }
            g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
            ch.geometry = g;
          });
        }
        hornMesh = srcHorn;
      }
    }
    if (!hornMesh) {
      const hornGeo = createSpiralHornGeometry(0.42, 0.042, 5.5, 3, isRainbow);
      hornMesh = new THREE.Mesh(hornGeo, hornMat);
      hornMesh.castShadow = true;
    }
    hornContainer.add(hornMesh);
    activeHornMat = hornMat;
    activeHornBaseEmissive = hornMat.emissiveIntensity;

    if (isHalo) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.013, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.45;
      hornContainer.add(halo);
      hornHaloMesh = halo;
    }
  }

  function buildAccessories(accId) {
    clearContainer(neckAccContainer);
    clearContainer(bodyAccContainer);
    clearContainer(headAccContainer);
    wingL = null;
    wingR = null;
    scarfTail = null;
    anklets.forEach((a) => { a.visible = accId === 'starlightAnklets'; });

    if (accId === 'cozyScarf') {
      const scarfMat = new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        roughness: 0.86,
      });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 });
      const glbScarf = unicornGLTF
        ? createBoundPart(unicornGLTF, 'Unicorn_Scarf', (matName) => (
            matName.includes('Stripe') ? stripeMat : scarfMat
          ))
        : null;
      if (glbScarf) {
        neckAccContainer.add(glbScarf);
        scarfTail = glbScarf;
      } else {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.044, 12, 24), scarfMat);
        loop.rotation.x = Math.PI / 2 - 0.32;
        loop.position.set(0, 0.12, 0.08);
        loop.castShadow = true;
        neckAccContainer.add(loop);

        scarfTail = new THREE.Group();
        scarfTail.position.set(0.14, 0.11, 0.16);
        const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.27, 0.026), scarfMat);
        tail1.position.set(0, -0.12, 0);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.036, 0.03), stripeMat);
        stripe.position.set(0, -0.21, 0);
        const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.19, 0.022), scarfMat);
        tail2.position.set(-0.045, -0.09, -0.02);
        tail2.rotation.z = -0.22;
        scarfTail.add(tail1, stripe, tail2);
        neckAccContainer.add(scarfTail);
      }
    } else if (accId === 'pegasusWings') {
      const wMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xbae6fd,
        emissiveIntensity: 0.14,
        roughness: 0.28,
        metalness: 0.12,
        envMapIntensity: 1.25,
      });
      const glbWingL = unicornGLTF ? createBoundPart(unicornGLTF, 'Unicorn_Wing_L', wMat) : null;
      const glbWingR = unicornGLTF ? createBoundPart(unicornGLTF, 'Unicorn_Wing_R', wMat) : null;
      if (glbWingL && glbWingR) {
        wingL = new THREE.Group();
        wingL.position.set(-0.20, 0.16, 0.12);
        wingL.add(glbWingL);
        wingR = new THREE.Group();
        wingR.position.set(0.20, 0.16, 0.12);
        wingR.add(glbWingR);
        bodyAccContainer.add(wingL, wingR);
      } else {
        const primaryGeo = createFeatherGeometry(0.56, 0.115);
        const secondaryGeo = createFeatherGeometry(0.36, 0.095);
        function makeWing(side) {
          const pivot = new THREE.Group();
          pivot.position.set(side * 0.20, 0.16, 0.12);
          // Sculpted primary feathers
          for (let i = 0; i < 6; i++) {
            const feather = new THREE.Mesh(primaryGeo, wMat);
            const fScale = 1.0 - i * 0.09;
            feather.scale.set(fScale, fScale * 1.05, 1);
            feather.position.set(side * (0.08 + i * 0.042), 0.04 - i * 0.048, -0.02 - i * 0.068);
            feather.rotation.z = -side * (0.88 - i * 0.12);
            feather.rotation.x = -0.18 - i * 0.09;
            feather.rotation.y = side * 0.22;
            feather.castShadow = true;
            pivot.add(feather);
          }
          // Overlapping soft covert feathers
          for (let i = 0; i < 5; i++) {
            const covert = new THREE.Mesh(secondaryGeo, wMat);
            covert.position.set(side * (0.06 + i * 0.036), 0.02 - i * 0.032, 0.025 - i * 0.055);
            covert.rotation.z = -side * (0.95 - i * 0.13);
            covert.rotation.x = -0.14 - i * 0.07;
            covert.rotation.y = side * 0.24;
            covert.castShadow = true;
            pivot.add(covert);
          }
          return pivot;
        }
        wingL = makeWing(-1);
        wingR = makeWing(1);
        bodyAccContainer.add(wingL, wingR);
      }
    } else if (accId === 'rainbowSaddle') {
      const blanketMat = createSafePBRMaterial(THREE, {
        color: 0x9333ea,
        roughness: 0.62,
        sheen: 0.7,
        side: THREE.DoubleSide,
      });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.72, roughness: 0.24 });
      const glbSaddle = unicornGLTF
        ? createBoundPart(unicornGLTF, 'Unicorn_Saddle', (matName) => (
            matName.includes('Trim') ? trimMat : blanketMat
          ))
        : null;
      if (glbSaddle) {
        bodyAccContainer.add(glbSaddle);
      } else {
        const blanket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.268, 0.268, 0.40, 22, 1, true, Math.PI * 0.20, Math.PI * 0.60),
          blanketMat
        );
        blanket.rotation.z = Math.PI / 2;
        blanket.rotation.y = Math.PI / 2;
        blanket.position.set(0, 0.025, 0.0);
        bodyAccContainer.add(blanket);

        [-0.18, 0.18].forEach((zOff) => {
          const trim = new THREE.Mesh(
            new THREE.TorusGeometry(0.272, 0.020, 8, 24, Math.PI),
            trimMat
          );
          trim.position.set(0, 0.025, zOff);
          bodyAccContainer.add(trim);
        });
      }
    } else if (accId === 'flowerCrown') {
      const vine = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.012, 8, 24, Math.PI * 1.1),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 })
      );
      vine.position.set(0, 0.145, 0.05);
      vine.rotation.x = Math.PI / 2 - 0.35;
      headAccContainer.add(vine);
      const colors = [0xfb7185, 0xfde047, 0xf472b6, 0xfff7ed, 0x67e8f9, 0xc084fc];
      for (let i = 0; i < 6; i++) {
        const a = -0.78 + (i / 5) * 1.56;
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.032, 10, 8),
          new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.45 })
        );
        fl.position.set(Math.sin(a) * 0.135, 0.155, Math.cos(a) * 0.115);
        headAccContainer.add(fl);
      }
    } else if (accId === 'royalTiara') {
      const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.18 });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.014, 8, 22, Math.PI * 0.8), gold);
      arc.position.set(0, 0.165, 0.06);
      arc.rotation.z = Math.PI * 0.1;
      headAccContainer.add(arc);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.032, 0),
        new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 0.48, roughness: 0.1, metalness: 0.28, envMapIntensity: 1.4 })
      );
      gem.position.set(0, 0.22, 0.135);
      headAccContainer.add(gem);
    }
  }

  function applyAppearance(unicornConfig = {}, nextBondLevel = bondLevel) {
    currentAppearance = { ...currentAppearance, ...unicornConfig };
    bondLevel = nextBondLevel;

    const coatHex = getHex(currentAppearance.coat, UNICORN_COATS, 0xf8fafc);
    coatMat.color.setHex(coatHex);
    const isGalaxy = currentAppearance.coat === 'starlightGalaxy';
    coatMat.emissive.setHex(isGalaxy ? 0x1e1b4b : 0x000000);
    coatMat.emissiveIntensity = isGalaxy ? 0.28 : 0;
    snoutMat.color.setHex(isGalaxy ? 0x4f4b78 : 0xf7dce6);
    if (coatMat.sheenColor) {
      coatMat.sheenColor.setHex(isGalaxy ? 0xa5b4fc : 0xffffff);
    }
    galaxyStars.visible = isGalaxy;

    buildManeAndTail(currentAppearance.mane || 'rosePink');
    buildHorn(currentAppearance.horn || 'classicGold');
    buildAccessories(currentAppearance.accessory || 'none');
    buildTattoo(currentAppearance.tattoo || 'none');

    auraGroup.visible = bondLevel >= 4;
    tagEntity(group, 'unicorn');
  }

  function returnToParkedStall() {
    if (!parkedInStall || !parkedStall) return false;
    targetStall = parkedStall;
    stallMode = 'park';
    sleepingInStall = false;
    const dist = Math.hypot(parkedStall.x - group.position.x, parkedStall.z - group.position.z);
    state = dist > 0.45 ? 'walkToStall' : 'parked';
    stateTimer = 0;
    return true;
  }

  function setState(name) {
    if (parkedInStall && (name === 'follow' || name === 'graze')) {
      returnToParkedStall();
      return;
    }
    state = name;
    stateTimer = 0;
    if (!parkedInStall && name !== 'walkToStall' && name !== 'rest' && name !== 'parked') {
      sleepingInStall = false;
      targetStall = null;
      stallMode = 'sleep';
    }
  }

  function sendToStableStall(stall) {
    if (!stall) return;
    targetStall = { x: stall.x, z: stall.z, yaw: stall.yaw ?? 0, num: stall.num ?? 1 };
    if (parkedInStall) {
      parkedStall = targetStall;
    }
    sleepingInStall = true;
    stallMode = 'sleep';
    state = 'walkToStall';
    stateTimer = 0;
  }

  function parkInStall(stall) {
    if (!stall) return;
    parkedInStall = true;
    parkedStall = { x: stall.x, z: stall.z, yaw: stall.yaw ?? 0, num: stall.num ?? 1 };
    targetStall = parkedStall;
    sleepingInStall = false;
    stallMode = 'park';
    state = 'walkToStall';
    stateTimer = 0;
  }

  function callFromStall() {
    parkedInStall = false;
    parkedStall = null;
    sleepingInStall = false;
    targetStall = null;
    stallMode = 'sleep';
    state = 'follow';
    stateTimer = 0;
  }

  function setTargetApple(appleObj) {
    manualApple = appleObj || null;
    if (manualApple) {
      state = 'seekApple';
      stateTimer = 0;
    }
  }

  function getHeadWorldPos() {
    headTipAnchor.getWorldPosition(tmpVec);
    return tmpVec.clone();
  }

  function getSaddleWorldPos(outVec) {
    group.updateMatrixWorld(true);
    const target = outVec || new THREE.Vector3();
    saddleAnchor.getWorldPosition(target);
    return target;
  }

  function getHornWorldPos(outVec) {
    group.updateMatrixWorld(true);
    const target = outVec || new THREE.Vector3();
    hornFlareGroup.getWorldPosition(target);
    return target;
  }

  function getBodyWorldPos(outVec) {
    group.updateMatrixWorld(true);
    const target = outVec || new THREE.Vector3();
    bodyPivot.getWorldPosition(target);
    target.y += 0.25;
    return target;
  }

  function triggerPowerBurst({ duration = 3.0, onBurstPeak = null } = {}) {
    powerBurstTime = 0.0001;
    powerBurstDuration = Math.max(1.5, duration);
    powerBurstPeakFired = false;
    powerBurstPeakCb = onBurstPeak;
    powerBurstGroup.visible = true;
    hornFlareGroup.visible = true;
    setState('powerup');
  }

  function update(dt, elapsed, ctx = {}) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const dampFast = Math.exp(-10 * safeDt);
    const blendFast = 1 - Math.exp(-10 * safeDt);
    const {
      playerPos,
      playerYaw = 0,
      isMoving = false,
      isRiding = false,
      speedRatio = 0,
      moveSpeed = 0,
      turnBank = 0,
      slopePitch = 0,
      isGrounded = true,
      velocityY = 0,
      landingDip = 0,
      studioMode = false,
      careState = null,
      getTerrainHeight = () => 0,
      activeApple = null,
      onEatApple = null,
      colliders = null,
      resolveCollisions = null,
      stableInfo = null,
    } = ctx;

    // Blink animation (peacefully closed eyes while resting!)
    blinkTimer -= safeDt;
    if (blinkTimer <= 0) {
      isBlinking = !isBlinking;
      blinkTimer = isBlinking ? 0.13 : 2.2 + Math.random() * 2.5;
    }
    const eyeY = state === 'rest' ? 0.10 : (isBlinking ? 0.12 : 1.0);
    eyeL.scale.y += (eyeY - eyeL.scale.y) * Math.min(1, safeDt * (state === 'rest' ? 8 : 22));
    eyeR.scale.y += (eyeY - eyeR.scale.y) * Math.min(1, safeDt * (state === 'rest' ? 8 : 22));

    // Bond Aura animation
    if (auraGroup.visible) {
      auraRing.rotation.z = elapsed * 0.7;
      const pulse = 1 + Math.sin(elapsed * 3.0) * 0.05;
      auraRing.scale.set(pulse, pulse, 1);
      auraOrbList.forEach((orb, i) => {
        const a = elapsed * (bondLevel >= 5 ? 2.2 : 1.3) + (i / auraOrbList.length) * Math.PI * 2;
        const r = 0.85;
        orb.position.set(Math.cos(a) * r, 0.35 + Math.sin(elapsed * 3 + i) * 0.25, Math.sin(a) * r);
        orb.visible = bondLevel >= 5 || i % 2 === 0;
      });
    }

    if (hornHaloMesh) {
      hornHaloMesh.rotation.z = elapsed * 2.4;
      hornHaloMesh.position.y = 0.45 + Math.sin(elapsed * 4) * 0.02;
    }

    if (scarfTail && scarfTail.name !== 'Unicorn_Scarf') {
      scarfTail.rotation.x = 0.14 + Math.sin(elapsed * 5.2) * 0.14 + Math.min(0.45, lastSpeed * 0.08);
    }

    // Multi-feather wings flap
    if (wingL && wingR) {
      const activeSpeed = isRiding ? Math.max(0, moveSpeed) : lastSpeed;
      const flapRate = isRiding && !isGrounded ? 11.5 : (isRiding || state === 'celebrate' || state === 'powerup' ? 8.5 : 3.0 + Math.min(4.0, activeSpeed * 0.6));
      const flapAmp = isRiding || state === 'celebrate' || state === 'powerup' ? (isGrounded ? 0.32 : 0.56) : 0.11;
      const flap = Math.sin(elapsed * flapRate) * flapAmp;
      wingL.rotation.z = 0.16 + flap;
      wingR.rotation.z = -0.16 - flap;
    }

    // Animated Unicorn Power-Up Magic Burst (runs whether mounted or standing!)
    if (powerBurstTime > 0) {
      powerBurstTime += safeDt;
      const chargeEnd = 0.45;
      if (powerBurstTime < chargeEnd) {
        const c = powerBurstTime / chargeEnd;
        const pulse = 1 + Math.sin(elapsed * 28) * 0.14;
        hornFlareGroup.visible = true;
        hornFlareGroup.scale.setScalar((0.2 + c * 1.65) * pulse);
        hornFlareRing.rotation.z = elapsed * 8;
        hornFlareCoreMat.opacity = Math.min(1, 0.5 + c * 0.5);
        hornFlareRingMat.opacity = Math.min(1, 0.4 + c * 0.6);
        if (activeHornMat) {
          activeHornMat.emissiveIntensity = activeHornBaseEmissive + c * 2.2;
        }
        pbColMat.opacity = c * 0.14;
        pbCol.scale.set(0.4 + c * 0.2, 0.6 + c * 0.4, 0.4 + c * 0.2);
      } else {
        if (!powerBurstPeakFired) {
          powerBurstPeakFired = true;
          const cb = powerBurstPeakCb;
          powerBurstPeakCb = null;
          cb?.();
        }
        const postT = powerBurstTime - chargeEnd;
        const postDur = Math.max(0.5, powerBurstDuration - chargeEnd);
        const norm = Math.min(1, postT / postDur);

        // Staggered expanding shockwave rings
        const ringDelays = [0.0, 0.33, 0.67];
        pbRings.forEach((r, idx) => {
          const rt = (postT - ringDelays[idx]) / 1.35;
          if (rt > 0 && rt < 1) {
            r.mesh.visible = true;
            const easeOut = 1 - Math.pow(1 - rt, 2);
            const sc = 0.6 + easeOut * 6.2;
            r.mesh.scale.set(sc, sc, 1);
            r.mesh.position.y = 0.9 + easeOut * 1.1;
            r.mesh.rotation.x = Math.PI / 2 + Math.sin(elapsed * 2.2 + idx) * 0.14;
            r.mat.opacity = Math.max(0, (1 - rt) * 0.85);
          } else {
            r.mesh.visible = false;
            r.mat.opacity = 0;
          }
        });

        // Radiant vertical light column
        const colFade = norm < 0.2 ? norm / 0.2 : Math.max(0, 1 - (norm - 0.2) / 0.8);
        pbColMat.opacity = colFade * 0.34;
        const colScale = 0.55 + Math.sin(Math.min(1, norm * 1.3) * Math.PI * 0.5) * 0.9;
        pbCol.scale.set(colScale, 1.0, colScale);

        // 12 double-helix spiraling star orbs
        pbOrbs.forEach((orb, idx) => {
          const oNorm = Math.min(1, postT / (postDur * 0.92));
          const rad = 0.55 + oNorm * 2.05;
          const ang = orb.angleOffset + postT * 3.8 * orb.helixSign;
          orb.mesh.position.set(
            Math.cos(ang) * rad,
            0.35 + oNorm * 4.15 + Math.sin(elapsed * 6 + idx) * 0.14,
            Math.sin(ang) * rad
          );
          orb.mesh.rotation.x = elapsed * 4.5 + idx;
          orb.mesh.rotation.y = elapsed * 3.5;
          const oFade = oNorm < 0.15 ? oNorm / 0.15 : Math.max(0, 1 - (oNorm - 0.15) / 0.85);
          orb.mat.opacity = oFade * 0.95;
          orb.mesh.scale.setScalar(0.75 + Math.sin(oNorm * Math.PI) * 0.85);
        });

        // Horn flare burst & decay
        const flareT = Math.min(1, postT / 1.45);
        if (flareT < 1) {
          const fScale = 1.85 * (1 - flareT) + Math.sin(flareT * Math.PI) * 0.9;
          hornFlareGroup.scale.setScalar(Math.max(0.05, fScale));
          hornFlareRing.rotation.z = elapsed * 10;
          hornFlareCoreMat.opacity = Math.max(0, 1 - flareT);
          hornFlareRingMat.opacity = Math.max(0, 1 - flareT);
        } else {
          hornFlareGroup.visible = false;
        }
        if (activeHornMat) {
          activeHornMat.emissiveIntensity = activeHornBaseEmissive + Math.max(0, 1 - norm * 1.15) * 2.2;
        }
      }

      if (powerBurstTime >= powerBurstDuration) {
        powerBurstTime = 0;
        powerBurstPeakFired = false;
        powerBurstPeakCb = null;
        powerBurstGroup.visible = false;
        hornFlareGroup.visible = false;
        pbRings.forEach((r) => { r.mat.opacity = 0; r.mesh.visible = false; });
        pbOrbs.forEach((o) => { o.mat.opacity = 0; });
        pbColMat.opacity = 0;
        if (activeHornMat) activeHornMat.emissiveIntensity = activeHornBaseEmissive;
        if (state === 'powerup' && !returnToParkedStall()) setState('follow');
      }
    }

    // Initial spawn next to player
    if (!posInitialized && playerPos && !parkedInStall) {
      const px = playerPos.x + 1.65;
      const pz = playerPos.z - 0.55;
      group.position.set(px, getTerrainHeight(px, pz), pz);
      posInitialized = true;
    }

    stateTimer += safeDt;
    const apple = activeApple || manualApple;

    // Subtle lifelike ear flick
    earL.rotation.x = earBaseRotX + Math.sin(elapsed * 1.4) * 0.04;
    earR.rotation.x = earBaseRotX + Math.sin(elapsed * 1.7 + 1.2) * 0.04;

    // Riding mode: controller drives position/heading; we animate continuous walk -> trot -> canter/gallop
    if (isRiding) {
      if (state === 'rest' || state === 'walkToStall' || state === 'parked') setState('follow');
      needBubbleSprite.visible = false;
      for (const zSp of zzzSprites) zSp.visible = false;
      idleStillTime = 0;
      followVelX = 0;
      followVelZ = 0;

      const sRatio = Math.min(1.35, Math.max(0, isMoving ? Math.max(speedRatio, 0.08) : speedRatio));
      lastSpeed = Math.max(0, moveSpeed);
      gaitPhase += safeDt * (2.0 + sRatio * 10.4);

      const gallopBlend = THREE.MathUtils.smoothstep(sRatio, 0.42, 0.95);
      const tNorm = Math.min(1, sRatio);

      smoothSlopePitch += (slopePitch - smoothSlopePitch) * blendFast;
      smoothTurnBank += (turnBank - smoothTurnBank) * blendFast;

      // Diagonal 2-beat trot phases
      const trotFL = gaitPhase;
      const trotFR = gaitPhase + Math.PI;
      const trotBL = gaitPhase + Math.PI;
      const trotBR = gaitPhase;

      // Asymmetric rolling 3-beat canter / gallop phases
      const galFL = gaitPhase;
      const galFR = gaitPhase - 0.62;
      const galBL = gaitPhase - 2.35;
      const galBR = gaitPhase - 2.95;

      const stride = 0.04 + tNorm * 0.62;
      const bounceAmp = tNorm * (0.055 + gallopBlend * 0.06);
      const idleBreath = Math.sin(elapsed * 2.5) * 0.015 * (1 - tNorm);
      const targetBodyY = BODY_BASE_Y + (isGrounded ? Math.abs(Math.sin(gaitPhase)) * bounceAmp + idleBreath + landingDip * 0.65 : 0.14);
      const targetPitch = smoothSlopePitch + (isGrounded ? Math.sin(gaitPhase) * (0.045 + gallopBlend * 0.065) * tNorm : THREE.MathUtils.clamp(-velocityY * 0.032, -0.28, 0.24));

      bodyPivot.position.y += (targetBodyY - bodyPivot.position.y) * blendFast;
      bodyPivot.rotation.x += (targetPitch - bodyPivot.rotation.x) * blendFast;
      bodyPivot.rotation.z += (smoothTurnBank - bodyPivot.rotation.z) * blendFast;

      if (!isGrounded) {
        // Graceful soaring jump pose
        legFL.upper.rotation.x += (-0.72 - legFL.upper.rotation.x) * blendFast;
        legFR.upper.rotation.x += (-0.58 - legFR.upper.rotation.x) * blendFast;
        legFL.lower.rotation.x += (1.12 - legFL.lower.rotation.x) * blendFast;
        legFR.lower.rotation.x += (0.98 - legFR.lower.rotation.x) * blendFast;
        legBL.upper.rotation.x += (0.56 - legBL.upper.rotation.x) * blendFast;
        legBR.upper.rotation.x += (0.68 - legBR.upper.rotation.x) * blendFast;
        legBL.lower.rotation.x += (-0.42 - legBL.lower.rotation.x) * blendFast;
        legBR.lower.rotation.x += (-0.52 - legBR.lower.rotation.x) * blendFast;
        neckPivot.rotation.x += (-0.12 - neckPivot.rotation.x) * blendFast;
      } else {
        const mixLeg = (phTrot, phGal, isHind) => {
          const s = THREE.MathUtils.lerp(Math.sin(phTrot), Math.sin(phGal), gallopBlend);
          const c = THREE.MathUtils.lerp(Math.cos(phTrot), Math.cos(phGal), gallopBlend);
          const upper = s * stride;
          const bendAmt = tNorm * (isHind ? -0.58 : 0.72);
          const lower = isHind
            ? Math.min(0, -Math.max(0, c) * Math.abs(bendAmt))
            : Math.max(0, -c) * bendAmt;
          return { upper, lower };
        };
        const fl = mixLeg(trotFL, galFL, false);
        const fr = mixLeg(trotFR, galFR, false);
        const bl = mixLeg(trotBL, galBL, true);
        const br = mixLeg(trotBR, galBR, true);

        legFL.upper.rotation.x += (fl.upper - legFL.upper.rotation.x) * blendFast;
        legFR.upper.rotation.x += (fr.upper - legFR.upper.rotation.x) * blendFast;
        legBL.upper.rotation.x += (bl.upper - legBL.upper.rotation.x) * blendFast;
        legBR.upper.rotation.x += (br.upper - legBR.upper.rotation.x) * blendFast;
        legFL.lower.rotation.x += (fl.lower - legFL.lower.rotation.x) * blendFast;
        legFR.lower.rotation.x += (fr.lower - legFR.lower.rotation.x) * blendFast;
        legBL.lower.rotation.x += (bl.lower - legBL.lower.rotation.x) * blendFast;
        legBR.lower.rotation.x += (br.lower - legBR.lower.rotation.x) * blendFast;
        neckPivot.rotation.x += ((0.03 + tNorm * 0.08 + Math.sin(gaitPhase) * 0.075 * gallopBlend) - neckPivot.rotation.x) * blendFast;
      }

      // Look naturally into turns
      neckPivot.rotation.y += (-smoothTurnBank * 1.4 - neckPivot.rotation.y) * blendFast;
      headPivot.rotation.x += (Math.sin(gaitPhase - 0.5) * 0.06 * tNorm - headPivot.rotation.x) * blendFast;
      headPivot.rotation.z *= dampFast;
      tailPivot.rotation.y = Math.sin(elapsed * (3.0 + tNorm * 6.5)) * (0.20 + tNorm * 0.14);
      tailPivot.rotation.x = 0.06 + tNorm * 0.30;
      return;
    }

    // Choose state transitions when not riding
    const appleAllowed = Boolean(
      apple && (!parkedInStall || !parkedStall || Math.hypot(apple.x - parkedStall.x, apple.z - parkedStall.z) < 9.0)
    );
    if (appleAllowed && state !== 'seekApple' && state !== 'celebrate' && state !== 'powerup' && state !== 'walkToStall' && state !== 'approachMount' && state !== 'mountWait') {
      state = 'seekApple';
      stateTimer = 0;
    }

    if (studioMode && !parkedInStall && (state === 'graze' || state === 'rest' || state === 'walkToStall' || state === 'parked' || state === 'approachMount' || state === 'mountWait')) {
      setState('follow');
    } else if (state === 'parked') {
      const stallYaw = targetStall?.yaw ?? parkedStall?.yaw;
      if (typeof stallYaw === 'number') {
        group.rotation.y = lerpAngle(group.rotation.y, stallYaw, 1 - Math.exp(-6 * safeDt));
      }
    } else if (state === 'rest') {
      const farFromPlayer = playerPos && Math.hypot(playerPos.x - group.position.x, playerPos.z - group.position.z) > 5.2;
      if (sleepingInStall) {
        const stallYaw = targetStall?.yaw ?? parkedStall?.yaw;
        if (typeof stallYaw === 'number') {
          group.rotation.y = lerpAngle(group.rotation.y, stallYaw, 1 - Math.exp(-6 * safeDt));
        }
      } else if (stateTimer > 4.4 || (isMoving && farFromPlayer)) {
        setState('follow');
      }
    } else if (state === 'walkToStall' || state === 'approachMount' || state === 'mountWait') {
      // Hold steady in mount / stall-approach state until controller transitions
    } else if (isMoving) {
      idleStillTime = 0;
      if (state === 'graze') setState('follow');
    } else if (state === 'follow' && !studioMode) {
      idleStillTime += safeDt;
      if (idleStillTime > 2.5) {
        setState('graze');
      }
    }

    if ((state === 'pet' || state === 'groom' || state === 'celebrate') && stateTimer > 2.3) {
      if (!returnToParkedStall()) setState('follow');
    }

    const isLowEnergyOrHungry = Boolean(
      careState && (careState.energy < 25 || careState.hunger < 25)
    );
    const tirednessFactor = isLowEnergyOrHungry ? 0.78 : 1.0;

    // Floating 3D Need Thought-Bubble when any meter < 50%
    if (!studioMode && state !== 'rest' && careState) {
      const pairs = [
        ['hunger', Number(careState.hunger ?? 100)],
        ['energy', Number(careState.energy ?? 100)],
        ['sparkle', Number(careState.sparkle ?? 100)],
        ['happiness', Number(careState.happiness ?? 100)],
      ];
      pairs.sort((a, b) => a[1] - b[1]);
      const [worstKey, worstVal] = pairs[0];
      if (worstVal < 50) {
        if (activeNeedKey !== worstKey) {
          activeNeedKey = worstKey;
          if (!needBubbleTexCache[worstKey]) {
            const def = needBubbleDefs[worstKey];
            needBubbleTexCache[worstKey] = createNeedBubbleTexture(def.text, def.border);
          }
          needBubbleMat.map = needBubbleTexCache[worstKey] || null;
          needBubbleMat.needsUpdate = true;
        }
        needBubbleSprite.visible = Boolean(needBubbleMat.map);
        needBubbleSprite.position.set(0, 1.98 + Math.sin(elapsed * 3.0) * 0.07, 0.15);
      } else {
        needBubbleSprite.visible = false;
      }
    } else {
      needBubbleSprite.visible = false;
    }

    // Floating Zzz sprites during cozy nap
    if (state === 'rest') {
      for (let i = 0; i < zzzSprites.length; i++) {
        const zSp = zzzSprites[i];
        const phase = ((elapsed * 0.42 + i / zzzSprites.length) % 1);
        zSp.visible = true;
        zSp.position.set(
          0.18 + Math.sin(elapsed * 1.8 + i * 2.1) * 0.14,
          0.95 + phase * 0.85,
          0.42 + i * 0.05
        );
        const sc = 0.28 + phase * 0.22;
        zSp.scale.set(sc, sc, 1);
        zSp.material.opacity = Math.sin(phase * Math.PI) * 0.95;
      }
    } else {
      for (const zSp of zzzSprites) zSp.visible = false;
    }

    let targetFollowVX = 0;
    let targetFollowVZ = 0;
    let appleEating = false;

    const resolveStableWaypoint = (curX, curZ, destX, destZ) => {
      if (!stableInfo?.center || !stableInfo?.doorway || !stableInfo?.doorInner) {
        return { x: destX, z: destZ };
      }
      const cx = stableInfo.center.x;
      const cz = stableInfo.center.z;
      const r = stableInfo.radius || 5.2;
      const uDx = curX - cx;
      const uDz = curZ - cz;
      const uDist = Math.hypot(uDx, uDz);
      const tDist = Math.hypot(destX - cx, destZ - cz);
      const uIn = uDist < r - 0.05;
      const tIn = tDist < r - 0.05;
      if (uIn === tIn) return { x: destX, z: destZ };

      const rotY = stableInfo.rotY || 0;
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      const lx = uDx * cos - uDz * sin;
      const lz = uDx * sin + uDz * cos;
      const ang = Math.atan2(lx, lz);
      const aligned = Math.abs(ang) < (stableInfo.doorHalfAngle || 0.39) * 0.55;

      if (!uIn && tIn) {
        return aligned && uDist < r + 1.1 ? stableInfo.doorInner : stableInfo.doorway;
      }
      return aligned && uDist > r - 1.8 ? stableInfo.doorway : stableInfo.doorInner;
    };

    if (state === 'walkToStall' && targetStall) {
      const dxDirect = targetStall.x - group.position.x;
      const dzDirect = targetStall.z - group.position.z;
      const distDirect = Math.hypot(dxDirect, dzDirect);
      if (distDirect > 0.35) {
        const wp = resolveStableWaypoint(group.position.x, group.position.z, targetStall.x, targetStall.z);
        const dx = wp.x - group.position.x;
        const dz = wp.z - group.position.z;
        const dist = Math.hypot(dx, dz) || 0.0001;
        targetFollowVX = (dx / dist) * 4.8;
        targetFollowVZ = (dz / dist) * 4.8;
        group.rotation.y = lerpAngle(group.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-8 * safeDt));
      } else {
        group.position.x = targetStall.x;
        group.position.z = targetStall.z;
        followVelX = 0;
        followVelZ = 0;
        group.rotation.y = lerpAngle(group.rotation.y, targetStall.yaw, 1 - Math.exp(-10 * safeDt));
        if (stallMode === 'park') {
          sleepingInStall = false;
          state = 'parked';
        } else {
          sleepingInStall = true;
          state = 'rest';
        }
        stateTimer = 0;
      }
    } else if (state === 'approachMount' && playerPos) {
      const dxDirect = playerPos.x - group.position.x;
      const dzDirect = playerPos.z - group.position.z;
      const distDirect = Math.hypot(dxDirect, dzDirect);
      if (distDirect > 1.05) {
        const wp = resolveStableWaypoint(group.position.x, group.position.z, playerPos.x, playerPos.z);
        const dx = wp.x - group.position.x;
        const dz = wp.z - group.position.z;
        const dist = Math.hypot(dx, dz) || 0.0001;
        const approachSpeed = Math.min(8.4, 4.2 + distDirect * 1.1) * tirednessFactor;
        targetFollowVX = (dx / dist) * approachSpeed;
        targetFollowVZ = (dz / dist) * approachSpeed;
        group.rotation.y = lerpAngle(group.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-10 * safeDt));
      } else {
        targetFollowVX = 0;
        targetFollowVZ = 0;
        group.rotation.y = lerpAngle(group.rotation.y, playerYaw, 1 - Math.exp(-9 * safeDt));
      }
    } else if (state === 'mountWait') {
      targetFollowVX = 0;
      targetFollowVZ = 0;
      followVelX *= Math.exp(-20 * safeDt);
      followVelZ *= Math.exp(-20 * safeDt);
      group.rotation.y = lerpAngle(group.rotation.y, playerYaw, 1 - Math.exp(-9 * safeDt));
    } else if (state === 'seekApple' && apple) {
      const dxDirect = apple.x - group.position.x;
      const dzDirect = apple.z - group.position.z;
      const distDirect = Math.hypot(dxDirect, dzDirect);
      if (distDirect > 0.78) {
        const wp = resolveStableWaypoint(group.position.x, group.position.z, apple.x, apple.z);
        const dx = wp.x - group.position.x;
        const dz = wp.z - group.position.z;
        const dist = Math.hypot(dx, dz) || 0.0001;
        targetFollowVX = (dx / dist) * 5.2;
        targetFollowVZ = (dz / dist) * 5.2;
        const targetYaw = Math.atan2(dx, dz);
        group.rotation.y = lerpAngle(group.rotation.y, targetYaw, 1 - Math.exp(-8 * safeDt));
        neckPivot.rotation.x += (0.18 - neckPivot.rotation.x) * Math.min(1, safeDt * 6);
      } else {
        appleEating = true;
        neckPivot.rotation.x += (1.15 - neckPivot.rotation.x) * Math.min(1, safeDt * 8);
        headPivot.rotation.x += (-0.25 + Math.sin(elapsed * 16) * 0.12 - headPivot.rotation.x) * Math.min(1, safeDt * 10);
        if (stateTimer > 0.9 || (distDirect < 0.78 && neckPivot.rotation.x > 0.85)) {
          const eatenId = apple.id;
          manualApple = null;
          if (typeof onEatApple === 'function') onEatApple(eatenId);
          setState('celebrate');
        }
      }
    } else if (playerPos && (state === 'follow' || state === 'graze')) {
      const sideOffsetX = Math.cos(playerYaw) * 1.55 - Math.sin(playerYaw) * 0.6;
      const sideOffsetZ = -Math.sin(playerYaw) * 1.55 - Math.cos(playerYaw) * 0.6;
      desiredPos.set(playerPos.x + sideOffsetX, 0, playerPos.z + sideOffsetZ);

      const dxDirect = desiredPos.x - group.position.x;
      const dzDirect = desiredPos.z - group.position.z;
      const distDirect = Math.hypot(dxDirect, dzDirect);

      if (distDirect > 0.50 && (state === 'follow' || distDirect > 2.2)) {
        if (state === 'graze') setState('follow');
        const wp = resolveStableWaypoint(group.position.x, group.position.z, desiredPos.x, desiredPos.z);
        const dx = wp.x - group.position.x;
        const dz = wp.z - group.position.z;
        const dist = Math.hypot(dx, dz) || 0.0001;
        const targetSpeed = Math.min(6.4, 1.4 + distDirect * 1.35) * tirednessFactor;
        targetFollowVX = (dx / dist) * targetSpeed;
        targetFollowVZ = (dz / dist) * targetSpeed;
        const targetYaw = Math.atan2(dx, dz);
        group.rotation.y = lerpAngle(group.rotation.y, targetYaw, 1 - Math.exp(-7 * safeDt));
      } else if (state === 'follow') {
        const targetYaw = Math.atan2(playerPos.x - group.position.x, playerPos.z - group.position.z);
        group.rotation.y = lerpAngle(group.rotation.y, targetYaw, 1 - Math.exp(-2.4 * safeDt));
      }
    }

    const followAlpha = 1 - Math.exp(-(appleEating ? 12 : (Math.hypot(targetFollowVX, targetFollowVZ) > 0.1 ? 6.5 : 8.5)) * safeDt);
    followVelX += (targetFollowVX - followVelX) * followAlpha;
    followVelZ += (targetFollowVZ - followVelZ) * followAlpha;
    const speed = Math.hypot(followVelX, followVelZ);
    const prevUX = group.position.x;
    const prevUZ = group.position.z;
    if (speed > 0.04) {
      group.position.x += followVelX * safeDt;
      group.position.z += followVelZ * safeDt;
    }

    lastSpeed = speed;
    if (colliders && typeof resolveCollisions === 'function' && speed > 0.04) {
      const safeU = resolveCollisions(
        group.position.x,
        group.position.z,
        state === 'walkToStall' ? 0.46 : 0.56,
        colliders,
        prevUX,
        prevUZ
      );
      group.position.x = safeU.x;
      group.position.z = safeU.z;
    }
    const terrainY = getTerrainHeight(group.position.x, group.position.z);
    group.position.y = terrainY;

    // Gentle slope pitch on Starlight when following across hills/valleys
    const targetFollowPitch = studioMode
      ? 0
      : THREE.MathUtils.clamp(
          Math.atan2(
            getTerrainHeight(group.position.x - Math.sin(group.rotation.y) * 0.65, group.position.z - Math.cos(group.rotation.y) * 0.65) -
              getTerrainHeight(group.position.x + Math.sin(group.rotation.y) * 0.65, group.position.z + Math.cos(group.rotation.y) * 0.65),
            1.3
          ),
          -0.28,
          0.28
        );
    smoothSlopePitch += (targetFollowPitch - smoothSlopePitch) * (1 - Math.exp(-7 * safeDt));
    bodyPivot.rotation.z *= dampFast;
    neckPivot.rotation.y *= dampFast;

    // Animate body, neck, 2-joint legs & tail
    if (state === 'graze' && speed < 0.2) {
      neckPivot.rotation.x += (1.26 - neckPivot.rotation.x) * Math.min(1, safeDt * 4.5);
      headPivot.rotation.x += (-0.28 + Math.sin(elapsed * 9.5) * 0.08 - headPivot.rotation.x) * Math.min(1, safeDt * 8);
      bodyPivot.position.y += (BODY_BASE_Y - 0.02 - bodyPivot.position.y) * Math.min(1, safeDt * 6);
      bodyPivot.rotation.x += (0.06 + smoothSlopePitch - bodyPivot.rotation.x) * Math.min(1, safeDt * 6);
      legFL.upper.rotation.x += (0.08 - legFL.upper.rotation.x) * Math.min(1, safeDt * 6);
      legFR.upper.rotation.x += (-0.08 - legFR.upper.rotation.x) * Math.min(1, safeDt * 6);
      legBL.upper.rotation.x *= dampFast;
      legBR.upper.rotation.x *= dampFast;
      legFL.lower.rotation.x *= dampFast;
      legFR.lower.rotation.x *= dampFast;
      legBL.lower.rotation.x *= dampFast;
      legBR.lower.rotation.x *= dampFast;
      tailPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.35;
    } else if (state === 'groom') {
      group.rotation.y += safeDt * 4.2;
      bodyPivot.position.y = BODY_BASE_Y + Math.abs(Math.sin(elapsed * 10)) * 0.12;
      neckPivot.rotation.x += (-0.1 - neckPivot.rotation.x) * Math.min(1, safeDt * 8);
      legFL.upper.rotation.x = Math.sin(elapsed * 14) * 0.38;
      legFR.upper.rotation.x = -Math.sin(elapsed * 14) * 0.38;
      legBL.upper.rotation.x = -Math.sin(elapsed * 14) * 0.32;
      legBR.upper.rotation.x = Math.sin(elapsed * 14) * 0.32;
      legFL.lower.rotation.x = Math.max(0, -Math.cos(elapsed * 14)) * 0.55;
      legFR.lower.rotation.x = Math.max(0, Math.cos(elapsed * 14)) * 0.55;
      tailPivot.rotation.y = Math.sin(elapsed * 10) * 0.5;
    } else if (state === 'pet') {
      bodyPivot.position.y = BODY_BASE_Y + Math.sin(elapsed * 4.5) * 0.025;
      neckPivot.rotation.x += (0.14 + Math.sin(elapsed * 6) * 0.14 - neckPivot.rotation.x) * Math.min(1, safeDt * 8);
      headPivot.rotation.z = Math.sin(elapsed * 5.2) * 0.14;
      legFL.upper.rotation.x *= dampFast;
      legFR.upper.rotation.x *= dampFast;
      legBL.upper.rotation.x *= dampFast;
      legBR.upper.rotation.x *= dampFast;
      legFL.lower.rotation.x *= dampFast;
      legFR.lower.rotation.x *= dampFast;
      legBL.lower.rotation.x *= dampFast;
      legBR.lower.rotation.x *= dampFast;
      tailPivot.rotation.y = Math.sin(elapsed * 8.5) * 0.42;
    } else if (state === 'rest') {
      const restLerp = Math.min(1, safeDt * 5.0);
      bodyPivot.position.y += (BODY_BASE_Y - 0.42 + Math.sin(elapsed * 2.0) * 0.016 - bodyPivot.position.y) * restLerp;
      bodyPivot.rotation.x += (0.04 - bodyPivot.rotation.x) * restLerp;
      legFL.upper.rotation.x += (-0.85 - legFL.upper.rotation.x) * restLerp;
      legFR.upper.rotation.x += (-0.78 - legFR.upper.rotation.x) * restLerp;
      legFL.lower.rotation.x += (1.75 - legFL.lower.rotation.x) * restLerp;
      legFR.lower.rotation.x += (1.68 - legFR.lower.rotation.x) * restLerp;
      legBL.upper.rotation.x += (0.72 - legBL.upper.rotation.x) * restLerp;
      legBR.upper.rotation.x += (0.80 - legBR.upper.rotation.x) * restLerp;
      legBL.lower.rotation.x += (-1.52 - legBL.lower.rotation.x) * restLerp;
      legBR.lower.rotation.x += (-1.58 - legBR.lower.rotation.x) * restLerp;
      neckPivot.rotation.x += (0.48 - neckPivot.rotation.x) * restLerp;
      headPivot.rotation.x += (-0.16 - headPivot.rotation.x) * restLerp;
      headPivot.rotation.z += (0.14 - headPivot.rotation.z) * restLerp;
      tailPivot.rotation.y = Math.sin(elapsed * 1.2) * 0.08;
    } else if (state === 'powerup') {
      const t = powerBurstTime;
      if (t < 0.45) {
        const c = t / 0.45;
        bodyPivot.position.y = BODY_BASE_Y - c * 0.12;
        bodyPivot.rotation.x = c * 0.12;
        neckPivot.rotation.x += (0.28 - neckPivot.rotation.x) * blendFast;
        legFL.upper.rotation.x = c * 0.25;
        legFR.upper.rotation.x = c * 0.25;
        legBL.upper.rotation.x = -c * 0.22;
        legBR.upper.rotation.x = -c * 0.22;
        tailPivot.rotation.y = Math.sin(elapsed * 14) * 0.35;
      } else {
        const lift = t < 2.0
          ? Math.sin(Math.min(1, (t - 0.45) / 0.45) * (Math.PI / 2))
          : Math.max(0, 1 - (t - 2.0) / Math.max(0.4, powerBurstDuration - 2.0));
        bodyPivot.position.y = BODY_BASE_Y + 0.38 * lift + Math.sin(elapsed * 9) * 0.04 * lift;
        bodyPivot.rotation.x = -0.44 * lift;
        neckPivot.rotation.x += (-0.28 * lift - neckPivot.rotation.x) * blendFast;
        legFL.upper.rotation.x = -0.95 * lift + Math.sin(elapsed * 12) * 0.18 * lift;
        legFR.upper.rotation.x = -0.78 * lift - Math.sin(elapsed * 12) * 0.18 * lift;
        legFL.lower.rotation.x = 1.05 * lift;
        legFR.lower.rotation.x = 0.85 * lift;
        legBL.upper.rotation.x = 0.34 * lift;
        legBR.upper.rotation.x = 0.34 * lift;
        legBL.lower.rotation.x = -0.32 * lift;
        legBR.lower.rotation.x = -0.32 * lift;
        tailPivot.rotation.y = Math.sin(elapsed * 14) * 0.6;
        tailPivot.rotation.x = 0.28 * lift;
      }
    } else if (state === 'celebrate') {
      const rear = Math.max(0, Math.sin(elapsed * 7.5));
      bodyPivot.position.y = BODY_BASE_Y + rear * 0.24;
      bodyPivot.rotation.x = -rear * 0.34;
      neckPivot.rotation.x += (-0.22 - neckPivot.rotation.x) * Math.min(1, safeDt * 8);
      legFL.upper.rotation.x = -rear * 0.85;
      legFR.upper.rotation.x = -rear * 0.58;
      legFL.lower.rotation.x = rear * 0.95;
      legFR.lower.rotation.x = rear * 0.72;
      legBL.upper.rotation.x = rear * 0.22;
      legBR.upper.rotation.x = rear * 0.22;
      legBL.lower.rotation.x = -rear * 0.25;
      legBR.lower.rotation.x = -rear * 0.25;
      tailPivot.rotation.y = Math.sin(elapsed * 11) * 0.52;
    } else if (speed > 0.20) {
      gaitPhase += safeDt * (4.2 + speed * 1.45);
      const stride = Math.min(0.58, speed * 0.11);
      bodyPivot.position.y = BODY_BASE_Y + Math.abs(Math.sin(gaitPhase)) * Math.min(0.09, speed * 0.018);
      bodyPivot.rotation.x = smoothSlopePitch + Math.sin(gaitPhase) * 0.04;
      const sFL = Math.sin(gaitPhase);
      const sFR = -sFL;
      legFL.upper.rotation.x = sFL * stride;
      legBR.upper.rotation.x = sFL * stride;
      legFR.upper.rotation.x = sFR * stride;
      legBL.upper.rotation.x = sFR * stride;
      legFL.lower.rotation.x = Math.max(0, -Math.cos(gaitPhase)) * Math.min(0.68, speed * 0.14);
      legFR.lower.rotation.x = Math.max(0, Math.cos(gaitPhase)) * Math.min(0.68, speed * 0.14);
      legBL.lower.rotation.x = -Math.max(0, Math.cos(gaitPhase)) * Math.min(0.54, speed * 0.11);
      legBR.lower.rotation.x = -Math.max(0, -Math.cos(gaitPhase)) * Math.min(0.54, speed * 0.11);
      neckPivot.rotation.x += (0.08 - neckPivot.rotation.x) * Math.min(1, safeDt * 6);
      headPivot.rotation.x += (0 - headPivot.rotation.x) * Math.min(1, safeDt * 6);
      headPivot.rotation.z *= dampFast;
      tailPivot.rotation.y = Math.sin(elapsed * 7) * 0.28;
    } else {
      bodyPivot.position.y = BODY_BASE_Y + Math.sin(elapsed * 2.2) * 0.015;
      bodyPivot.rotation.x += (smoothSlopePitch - bodyPivot.rotation.x) * blendFast;
      const idleNeckTarget = isLowEnergyOrHungry ? 0.18 : 0.02;
      neckPivot.rotation.x += (idleNeckTarget - neckPivot.rotation.x) * Math.min(1, safeDt * 5);
      headPivot.rotation.x += (0 - headPivot.rotation.x) * Math.min(1, safeDt * 5);
      headPivot.rotation.z = Math.sin(elapsed * 1.5) * 0.04;
      legFL.upper.rotation.x *= dampFast;
      legFR.upper.rotation.x *= dampFast;
      legBL.upper.rotation.x *= dampFast;
      legBR.upper.rotation.x *= dampFast;
      legFL.lower.rotation.x *= dampFast;
      legFR.lower.rotation.x *= dampFast;
      legBL.lower.rotation.x *= dampFast;
      legBR.lower.rotation.x *= dampFast;
      tailPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.22;
    }
  }

  function hydrateFromGLB(gltf) {
    if (!gltf || disposed) return;
    unicornGLTF = gltf;

    // 1. Torso
    const glbTorso = createBoundPart(gltf, 'Unicorn_Torso', coatMat);
    if (glbTorso) {
      [torsoMesh, withers, chestFront, croup].forEach((m) => {
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        bodyPivot.remove(m);
      });
      bodyPivot.add(glbTorso);
    }

    // 2. Conformal Tattoo Shells
    const glbTatL = getPartGeometry(gltf, 'Unicorn_Tattoo_L');
    const glbTatR = getPartGeometry(gltf, 'Unicorn_Tattoo_R');
    if (glbTatL && glbTatR) {
      if (!tattooLeftGeo.userData?.sharedAsset) tattooLeftGeo.dispose();
      if (!tattooRightGeo.userData?.sharedAsset) tattooRightGeo.dispose();
      tattooLeftGeo = glbTatL;
      tattooRightGeo = glbTatR;
      usingGLBTattoo = true;
    }

    // 3. Neck
    const glbNeck = createBoundPart(gltf, 'Unicorn_Neck', coatMat);
    if (glbNeck) {
      if (neckMesh.geometry && !neckMesh.geometry.userData?.sharedAsset) neckMesh.geometry.dispose();
      neckPivot.remove(neckMesh);
      neckPivot.add(glbNeck);
    }

    // 4. Head (Coat + Snout + Nostril)
    const headResolver = (matName) => {
      if (matName.includes('Snout')) return snoutMat;
      if (matName.includes('Nostril')) return nostrilMat;
      return coatMat;
    };
    const glbHead = createBoundPart(gltf, 'Unicorn_Head', headResolver);
    if (glbHead) {
      headBodyMeshes.forEach((m) => {
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        headPivot.remove(m);
      });
      headPivot.add(glbHead);
    }

    // 5. Ears (Coat + InnerEar; Blender bakes the rest pose rotation)
    const earResolver = (matName) => (matName.includes('InnerEar') ? innerEarMat : coatMat);
    const glbEarL = createBoundPart(gltf, 'Unicorn_Ear_L', earResolver);
    const glbEarR = createBoundPart(gltf, 'Unicorn_Ear_R', earResolver);
    if (glbEarL && glbEarR) {
      [earL, earR].forEach((ear) => {
        while (ear.children.length) {
          const ch = ear.children[0];
          if (ch.geometry && !ch.geometry.userData?.sharedAsset) ch.geometry.dispose();
          ear.remove(ch);
        }
        ear.rotation.set(0, 0, 0);
      });
      earL.add(glbEarL);
      earR.add(glbEarR);
      earBaseRotX = 0.0;
    }

    // 6. Articulated Legs (Coat + Hoof)
    const legResolver = (matName) => (matName.includes('Hoof') ? hoofMat : coatMat);
    const legPairs = [
      ['FL', legFL],
      ['FR', legFR],
      ['BL', legBL],
      ['BR', legBR],
    ];
    legPairs.forEach(([tag, leg]) => {
      const glbUpper = createBoundPart(gltf, `Unicorn_Leg${tag}_Upper`, legResolver);
      if (glbUpper) {
        leg.upperBodyMeshes.forEach((m) => {
          if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
          leg.upper.remove(m);
        });
        leg.upper.add(glbUpper);
      }
      const glbLower = createBoundPart(gltf, `Unicorn_Leg${tag}_Lower`, legResolver);
      if (glbLower) {
        leg.lowerBodyMeshes.forEach((m) => {
          if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
          leg.lower.remove(m);
        });
        leg.lower.add(glbLower);
      }
    });

    // Re-apply Wardrobe selections (mane, forelock, tail, horn, accessories, tattoos)
    applyAppearance(currentAppearance, bondLevel);
  }

  function dispose() {
    disposed = true;
    Object.values(needBubbleTexCache).forEach((t) => t?.dispose());
    needBubbleMat.dispose();
    if (zzzTex) zzzTex.dispose();
    for (const zSp of zzzSprites) zSp.material.dispose();
    if (activeTattooMat) {
      activeTattooMat.dispose();
      activeTattooMat = null;
    }
    if (tattooRightGeo && !tattooRightGeo.userData?.sharedAsset) tattooRightGeo.dispose();
    if (tattooLeftGeo && !tattooLeftGeo.userData?.sharedAsset) tattooLeftGeo.dispose();
    hornFlareCoreGeo.dispose();
    hornFlareCoreMat.dispose();
    hornFlareRingGeo.dispose();
    hornFlareRingMat.dispose();
    pbRingGeo.dispose();
    pbRings.forEach((r) => r.mat.dispose());
    pbColGeo.dispose();
    pbColMat.dispose();
    pbOrbGeo.dispose();
    pbOrbs.forEach((o) => o.mat.dispose());
    disposeGroup(group);
  }

  applyAppearance(currentAppearance, initialBondLevel);

  loadGLB('./models/unicorn.glb').then((gltf) => {
    if (disposed || !gltf) return;
    hydrateFromGLB(gltf);
  });

  return {
    group,
    applyAppearance,
    setState,
    setTargetApple,
    sendToStableStall,
    parkInStall,
    callFromStall,
    isStrictlyParked: () => Boolean(parkedInStall),
    getParkedStall: () => parkedStall,
    isParkedInStall: () => Boolean(parkedInStall || state === 'parked' || state === 'walkToStall' || (state === 'rest' && sleepingInStall)),
    triggerPowerBurst,
    update,
    getHeadWorldPos,
    getHornWorldPos,
    getBodyWorldPos,
    getSaddleWorldPos,
    dispose,
  };
}
