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

const MANE_PALETTES = {
  rosePink: [0xdb2777, 0xec4899, 0xf472b6, 0xf9a8d4],
  skyBlue: [0x0284c7, 0x0ea5e9, 0x38bdf8, 0xbae6fd],
  honeyGold: [0xb45309, 0xd97706, 0xf59e0b, 0xfde68a],
  rainbowPrism: [0xec4899, 0xf97316, 0xfacc15, 0x34d399, 0x38bdf8, 0xa855f7],
  northernLights: [0x0d9488, 0x2dd4bf, 0x38bdf8, 0x818cf8, 0xc084fc],
  berrySwirl: [0x6b21a8, 0x9333ea, 0xc026d3, 0xf472b6],
  crystalSilver: [0x64748b, 0x94a3b8, 0xcbd5e1, 0xf8fafc],
};

function createSilkHairTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    const v = 90 + Math.floor(Math.sin(y * 0.55) * 32 + Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  return tex;
}

function createCoatFurTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 104 + Math.floor(Math.random() * 54);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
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
    if (obj.geometry) obj.geometry.dispose();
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

  // Materials — luminous satin PBR coat, gleaming metallic hooves, glossy eyes
  const coatBump = createCoatFurTexture();
  const silkBump = createSilkHairTexture();
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    bumpMap: coatBump,
    bumpScale: 0.008,
    roughness: 0.42,
    metalness: 0.04,
    envMapIntensity: 1.25,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.82,
    roughness: 0.18,
    envMapIntensity: 1.35,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    roughness: 0.72,
  });
  const snoutMat = new THREE.MeshStandardMaterial({
    color: 0xfce7f3,
    roughness: 0.56,
  });
  const nostrilMat = new THREE.MeshStandardMaterial({
    color: 0x6b3a50,
    roughness: 0.65,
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
  const eyeCorneaMat = new THREE.MeshPhysicalMaterial({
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

  const tattooLeftGeo = makeFullBodyTattooShell(Math.PI * 0.28, Math.PI * 0.54, false);
  const tattooRightGeo = makeFullBodyTattooShell(Math.PI * 1.18, Math.PI * 0.54, true);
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
    rMesh.position.set(0, 0.024, 0);
    rMesh.scale.set(0.95, 1.015, 1.005);
    const lMesh = new THREE.Mesh(tattooLeftGeo, activeTattooMat);
    lMesh.position.set(0, 0.024, 0);
    lMesh.scale.set(0.95, 1.015, 1.005);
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
  // 4 Articulated Realistic Legs (upper leg, knee/hock, cannon bone,
  // feathered fetlock tuft, gleaming beveled metallic hoof at y = 0)
  // -------------------------------------------------------------------
  const anklets = [];
  // Beveled hoof lathe profile (bottom flat at local y = 0, height = 0.095)
  const hoofProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.070, 0.0),
    new THREE.Vector2(0.072, 0.018),
    new THREE.Vector2(0.062, 0.055),
    new THREE.Vector2(0.052, 0.09),
    new THREE.Vector2(0.0, 0.095),
  ];
  const sharedHoofGeo = new THREE.LatheGeometry(hoofProfile, 16);

  function buildLeg(x, z, isHind) {
    const pivot = new THREE.Group();
    // Leg pivot at BODY_BASE_Y - 0.08 = 0.76 -> hoof bottom must reach local y = -0.76
    pivot.position.set(x, -0.08, z);

    // Muscular upper leg (forearm / gaskin)
    const upperGeo = new THREE.CylinderGeometry(isHind ? 0.105 : 0.088, 0.052, 0.34, 14);
    const upper = new THREE.Mesh(upperGeo, coatMat);
    upper.position.set(0, -0.16, isHind ? -0.025 : 0.0);
    upper.rotation.x = isHind ? 0.12 : -0.04;
    upper.castShadow = true;
    pivot.add(upper);

    // Sculpted hip / shoulder cap
    const jointTop = new THREE.Mesh(new THREE.SphereGeometry(isHind ? 0.112 : 0.095, 14, 12), coatMat);
    jointTop.scale.set(0.85, 1.0, 1.05);
    jointTop.position.set(0, -0.01, isHind ? -0.02 : 0.0);
    pivot.add(jointTop);

    // Knee / Hock joint
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), coatMat);
    knee.position.set(0, -0.33, isHind ? -0.05 : 0.008);
    pivot.add(knee);

    // Slender tapered cannon bone
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.039, 0.28, 12), coatMat);
    cannon.position.set(0, -0.47, isHind ? -0.028 : 0.004);
    cannon.rotation.x = isHind ? -0.09 : 0.02;
    cannon.castShadow = true;
    pivot.add(cannon);

    // Subtle ankle / fetlock joint
    const fetlockJoint = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), coatMat);
    fetlockJoint.position.set(0, -0.60, isHind ? -0.015 : 0.0);
    pivot.add(fetlockJoint);

    // Angled pastern
    const pastern = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.046, 0.09, 12), coatMat);
    pastern.position.set(0, -0.645, 0.016);
    pastern.rotation.x = -0.36;
    pivot.add(pastern);

    // Soft feathered fetlock tufts draping gently over heel
    for (let f = -1; f <= 1; f++) {
      const tuftCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(f * 0.022, -0.56, -0.028),
        new THREE.Vector3(f * 0.028, -0.64, -0.062),
        new THREE.Vector3(f * 0.018, -0.71, -0.088),
      ]);
      const tuftGeo = createTaperedTubeGeometry(tuftCurve, 10, 7, (t) => 0.026 * (1 - t * 0.78));
      const tuft = new THREE.Mesh(tuftGeo, coatMat);
      tuft.castShadow = true;
      pivot.add(tuft);
    }

    // Gleaming beveled metallic hoof resting cleanly at local y = -0.76 (world y = 0)
    const hoof = new THREE.Mesh(sharedHoofGeo, hoofMat);
    hoof.position.set(0, -0.76, 0.032);
    hoof.scale.set(0.95, 1.0, 1.12);
    hoof.castShadow = true;
    pivot.add(hoof);

    // Starlight anklet ring (toggled by accessory)
    const anklet = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.013, 8, 18),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.78,
        metalness: 0.55,
        roughness: 0.18,
      })
    );
    anklet.rotation.x = Math.PI / 2;
    anklet.position.set(0, -0.59, isHind ? -0.015 : 0.0);
    anklet.visible = false;
    pivot.add(anklet);
    anklets.push(anklet);

    return pivot;
  }

  const legFL = buildLeg(-0.145, 0.30, false);
  const legFR = buildLeg(0.145, 0.30, false);
  const legBL = buildLeg(-0.155, -0.33, true);
  const legBR = buildLeg(0.155, -0.33, true);
  bodyPivot.add(legFL, legFR, legBL, legBR);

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

  // Refined equine cranium with slightly sculpted cheekbones
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.175, 24, 20), coatMat);
  cranium.scale.set(0.84, 0.90, 1.06);
  cranium.position.set(0, 0.02, 0.02);
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Soft jaw cheeks
  [-0.078, 0.078].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), coatMat);
    cheek.position.set(cx, -0.055, 0.02);
    cheek.scale.set(0.72, 0.85, 0.95);
    headPivot.add(cheek);
  });

  // Tapered nasal bridge blending forehead to muzzle
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.118, 0.26, 16), coatMat);
  bridge.rotation.x = Math.PI / 2 + 0.36;
  bridge.position.set(0, -0.035, 0.19);
  bridge.scale.set(0.92, 1.0, 0.84);
  bridge.castShadow = true;
  headPivot.add(bridge);

  // Soft velvety muzzle
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.094, 18, 16), snoutMat);
  snout.position.set(0, -0.095, 0.315);
  snout.scale.set(0.92, 0.82, 1.12);
  snout.castShadow = true;
  headPivot.add(snout);

  // Chin / lower lip
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), snoutMat);
  chin.position.set(0, -0.145, 0.295);
  chin.scale.set(1.1, 0.65, 0.95);
  headPivot.add(chin);

  // Subtle sculpted nostrils
  [-0.044, 0.044].forEach((nx) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), nostrilMat);
    nostril.position.set(nx, -0.088, 0.398);
    nostril.scale.set(0.78, 1.25, 0.55);
    nostril.rotation.z = nx < 0 ? 0.3 : -0.3;
    headPivot.add(nostril);
  });

  // Gentle warm smile line
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.045, -0.132, 0.348),
    new THREE.Vector3(0, -0.142, 0.382),
    new THREE.Vector3(0.045, -0.132, 0.348),
  ]);
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, 0.0055, 6, false), nostrilMat);
  headPivot.add(smile);

  // Delicate cupped ears
  function buildEar(side) {
    const ear = new THREE.Group();
    ear.position.set(side * 0.092, 0.165, -0.025);
    ear.rotation.z = -side * 0.24;
    ear.rotation.x = 0.18;
    ear.rotation.y = side * 0.22;

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.19, 14), coatMat);
    outer.scale.set(0.78, 1.0, 0.62);
    outer.position.y = 0.065;
    outer.castShadow = true;

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.13, 12), innerEarMat);
    inner.scale.set(0.76, 1.0, 0.45);
    inner.position.set(0, 0.055, 0.02);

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
  let wingL = null;
  let wingR = null;
  let scarfTail = null;

  let state = 'follow';
  let stateTimer = 0;
  let idleStillTime = 0;
  let manualApple = null;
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
    const mats = palette.map((hex) => new THREE.MeshStandardMaterial({
      color: hex,
      bumpMap: silkBump,
      bumpScale: 0.018,
      roughness: maneId === 'crystalSilver' ? 0.22 : 0.34,
      metalness: maneId === 'crystalSilver' ? 0.4 : 0.09,
      emissive: hex,
      emissiveIntensity: maneId === 'northernLights' || maneId === 'rainbowPrism' ? 0.2 : 0.05,
      envMapIntensity: 1.25,
    }));

    // 10 silky tapered S-curve mane curls draping naturally along neck crest
    const maneCount = 10;
    for (let i = 0; i < maneCount; i++) {
      const t = i / (maneCount - 1);
      const side = i % 3 === 0 ? -1 : 1; // Sweeps predominantly right for charming 3/4 view
      const startY = 0.56 - t * 0.56;
      const startZ = 0.16 - t * 0.26;
      const waveLen = 0.22 + (1 - Math.abs(t - 0.45)) * 0.12;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, startY + 0.04, startZ + 0.02),
        new THREE.Vector3(side * 0.10, startY - 0.02, startZ - 0.05),
        new THREE.Vector3(side * (0.145 + (i % 2) * 0.025), startY - waveLen * 0.58, startZ - 0.11),
        new THREE.Vector3(side * (0.11 + (i % 2) * 0.03), startY - waveLen, startZ - 0.17),
      ]);
      const geo = createTaperedTubeGeometry(curve, 16, 10, (u) => 0.044 * (1 - u * 0.82) + Math.sin(u * Math.PI) * 0.014);
      const mesh = new THREE.Mesh(geo, mats[i % mats.length]);
      mesh.castShadow = true;
      maneContainer.add(mesh);
    }

    // 4 delicate swept forelock curls framing forehead beside the spiral horn
    for (let i = 0; i < 4; i++) {
      const spread = (i - 1.5) * 0.042;
      const side = i < 2 ? -1 : 1;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(spread * 0.4, 0.165, 0.04),
        new THREE.Vector3(spread + side * 0.025, 0.145, 0.145),
        new THREE.Vector3(spread * 1.4 + side * 0.035, 0.065, 0.20),
        new THREE.Vector3(spread * 1.6 + side * 0.025, -0.015, 0.215),
      ]);
      const geo = createTaperedTubeGeometry(curve, 14, 8, (u) => 0.032 * (1 - u * 0.84));
      const lock = new THREE.Mesh(geo, mats[i % mats.length]);
      lock.castShadow = true;
      forelockContainer.add(lock);
    }

    // 10 lush flowing tapered tail curls cascading gracefully from the dock
    const tailCount = 10;
    for (let i = 0; i < tailCount; i++) {
      const frac = i / (tailCount - 1) - 0.5;
      const layer = (i % 3) * 0.04;
      const len = 0.68 + (1 - Math.abs(frac) * 1.4) * 0.18;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(frac * 0.04, 0.02, 0.0),
        new THREE.Vector3(frac * 0.12, 0.04 - layer * 0.4, -0.16),
        new THREE.Vector3(frac * 0.24 + Math.sin(i) * 0.035, -len * 0.42, -0.28 - layer),
        new THREE.Vector3(frac * 0.20 - Math.cos(i) * 0.04, -len * 0.82, -0.24 - layer * 0.6),
        new THREE.Vector3(frac * 0.16, -len, -0.34 - layer * 0.5),
      ]);
      const geo = createTaperedTubeGeometry(curve, 20, 10, (u) => 0.046 * (1 - u * 0.82) + Math.sin(u * Math.PI) * 0.016);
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

    const hornGeo = createSpiralHornGeometry(0.42, 0.042, 5.5, 3, isRainbow);
    const hornMat = new THREE.MeshPhysicalMaterial({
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

    const hornMesh = new THREE.Mesh(hornGeo, hornMat);
    hornMesh.castShadow = true;
    hornContainer.add(hornMesh);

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
    } else if (accId === 'pegasusWings') {
      const wMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xbae6fd,
        emissiveIntensity: 0.14,
        roughness: 0.28,
        metalness: 0.12,
        envMapIntensity: 1.25,
      });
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
    } else if (accId === 'rainbowSaddle') {
      const blanket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.268, 0.268, 0.40, 22, 1, true, Math.PI * 0.20, Math.PI * 0.60),
        new THREE.MeshPhysicalMaterial({
          color: 0x9333ea,
          roughness: 0.62,
          sheen: 0.7,
          side: THREE.DoubleSide,
        })
      );
      blanket.rotation.z = Math.PI / 2;
      blanket.rotation.y = Math.PI / 2;
      blanket.position.set(0, 0.025, 0.0);
      bodyAccContainer.add(blanket);

      [-0.18, 0.18].forEach((zOff) => {
        const trim = new THREE.Mesh(
          new THREE.TorusGeometry(0.272, 0.020, 8, 24, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.72, roughness: 0.24 })
        );
        trim.position.set(0, 0.025, zOff);
        bodyAccContainer.add(trim);
      });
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
    galaxyStars.visible = isGalaxy;

    buildManeAndTail(currentAppearance.mane || 'rosePink');
    buildHorn(currentAppearance.horn || 'classicGold');
    buildAccessories(currentAppearance.accessory || 'none');
    buildTattoo(currentAppearance.tattoo || 'none');

    auraGroup.visible = bondLevel >= 4;
    tagEntity(group, 'unicorn');
  }

  function setState(name) {
    state = name;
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

  function update(dt, elapsed, ctx = {}) {
    const {
      playerPos,
      playerYaw = 0,
      isMoving = false,
      isRiding = false,
      studioMode = false,
      careState = null,
      getTerrainHeight = () => 0,
      activeApple = null,
      onEatApple = null,
      colliders = null,
      resolveCollisions = null,
    } = ctx;

    // Blink animation (peacefully closed eyes while resting!)
    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      isBlinking = !isBlinking;
      blinkTimer = isBlinking ? 0.13 : 2.2 + Math.random() * 2.5;
    }
    const eyeY = state === 'rest' ? 0.10 : (isBlinking ? 0.12 : 1.0);
    eyeL.scale.y += (eyeY - eyeL.scale.y) * Math.min(1, dt * (state === 'rest' ? 8 : 22));
    eyeR.scale.y += (eyeY - eyeR.scale.y) * Math.min(1, dt * (state === 'rest' ? 8 : 22));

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

    if (scarfTail) {
      scarfTail.rotation.x = 0.14 + Math.sin(elapsed * 5.2) * 0.14 + Math.min(0.45, lastSpeed * 0.08);
    }

    // Multi-feather wings flap
    if (wingL && wingR) {
      const flapRate = isRiding || state === 'celebrate' ? 9.5 : 3.0;
      const flapAmp = isRiding || state === 'celebrate' ? 0.46 : 0.11;
      const flap = Math.sin(elapsed * flapRate) * flapAmp;
      wingL.rotation.z = 0.16 + flap;
      wingR.rotation.z = -0.16 - flap;
    }

    // Initial spawn next to player
    if (!posInitialized && playerPos) {
      const px = playerPos.x + 1.65;
      const pz = playerPos.z - 0.55;
      group.position.set(px, getTerrainHeight(px, pz), pz);
      posInitialized = true;
    }

    stateTimer += dt;
    const apple = activeApple || manualApple;

    // Riding mode: parent controller drives group position, we animate galloping smoothly
    if (isRiding) {
      if (state === 'rest') setState('follow');
      needBubbleSprite.visible = false;
      for (const zSp of zzzSprites) zSp.visible = false;
      idleStillTime = 0;
      if (isMoving) gaitPhase += dt * 11.5;
      else gaitPhase += dt * 1.8;

      const stride = isMoving ? 0.58 : 0.03;
      const bodyBounce = isMoving ? Math.abs(Math.sin(gaitPhase)) * 0.095 : Math.sin(elapsed * 2.5) * 0.015;
      bodyPivot.position.y = BODY_BASE_Y + bodyBounce;
      bodyPivot.rotation.x = isMoving ? Math.sin(gaitPhase) * 0.055 : 0;
      legFL.rotation.x = Math.sin(gaitPhase) * stride;
      legBR.rotation.x = Math.sin(gaitPhase) * stride;
      legFR.rotation.x = -Math.sin(gaitPhase) * stride;
      legBL.rotation.x = -Math.sin(gaitPhase) * stride;
      neckPivot.rotation.x += (0.04 - neckPivot.rotation.x) * Math.min(1, dt * 8);
      headPivot.rotation.x += (0 - headPivot.rotation.x) * Math.min(1, dt * 8);
      tailPivot.rotation.y = Math.sin(elapsed * (isMoving ? 9 : 3)) * 0.25;
      tailPivot.rotation.x = isMoving ? 0.26 : 0.05;
      return;
    }

    // Choose state transitions when not riding
    if (apple && state !== 'seekApple' && state !== 'celebrate') {
      state = 'seekApple';
      stateTimer = 0;
    }

    if (studioMode && (state === 'graze' || state === 'rest')) {
      setState('follow');
    } else if (state === 'rest') {
      const farFromPlayer = playerPos && Math.hypot(playerPos.x - group.position.x, playerPos.z - group.position.z) > 5.2;
      if (stateTimer > 4.4 || (isMoving && farFromPlayer)) {
        setState('follow');
      }
    } else if (isMoving) {
      idleStillTime = 0;
      if (state === 'graze') setState('follow');
    } else if (state === 'follow' && !studioMode) {
      idleStillTime += dt;
      if (idleStillTime > 2.5) {
        setState('graze');
      }
    }

    if ((state === 'pet' || state === 'groom' || state === 'celebrate') && stateTimer > 2.3) {
      setState('follow');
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

    let speed = 0;

    if (state === 'seekApple' && apple) {
      const dx = apple.x - group.position.x;
      const dz = apple.z - group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.78) {
        const moveStep = Math.min(dist, dt * 5.2);
        speed = 5.2;
        group.position.x += (dx / dist) * moveStep;
        group.position.z += (dz / dist) * moveStep;
        const targetYaw = Math.atan2(dx, dz);
        group.rotation.y = lerpAngle(group.rotation.y, targetYaw, dt * 8);
        neckPivot.rotation.x += (0.18 - neckPivot.rotation.x) * Math.min(1, dt * 6);
      } else {
        neckPivot.rotation.x += (1.15 - neckPivot.rotation.x) * Math.min(1, dt * 8);
        headPivot.rotation.x += (-0.25 + Math.sin(elapsed * 16) * 0.12 - headPivot.rotation.x) * Math.min(1, dt * 10);
        if (stateTimer > 0.9 || (dist < 0.78 && neckPivot.rotation.x > 0.85)) {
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

      const dx = desiredPos.x - group.position.x;
      const dz = desiredPos.z - group.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.45 && (state === 'follow' || dist > 2.2)) {
        if (state === 'graze') setState('follow');
        const targetSpeed = Math.min(6.4, 2.2 + dist * 1.25) * tirednessFactor;
        speed = targetSpeed;
        const step = Math.min(dist, dt * targetSpeed);
        group.position.x += (dx / dist) * step;
        group.position.z += (dz / dist) * step;
        const targetYaw = Math.atan2(dx, dz);
        group.rotation.y = lerpAngle(group.rotation.y, targetYaw, dt * 7);
      } else if (state === 'follow') {
        const targetYaw = Math.atan2(playerPos.x - group.position.x, playerPos.z - group.position.z);
        group.rotation.y = lerpAngle(group.rotation.y, targetYaw, dt * 2.2);
      }
    }

    lastSpeed = speed;
    if (colliders && typeof resolveCollisions === 'function' && speed > 0) {
      const safeU = resolveCollisions(group.position.x, group.position.z, 0.58, colliders);
      group.position.x = safeU.x;
      group.position.z = safeU.z;
    }
    const terrainY = getTerrainHeight(group.position.x, group.position.z);
    group.position.y = terrainY;

    // Animate body, neck, legs & tail
    if (state === 'graze' && speed < 0.2) {
      neckPivot.rotation.x += (1.26 - neckPivot.rotation.x) * Math.min(1, dt * 4.5);
      headPivot.rotation.x += (-0.28 + Math.sin(elapsed * 9.5) * 0.08 - headPivot.rotation.x) * Math.min(1, dt * 8);
      bodyPivot.position.y += (BODY_BASE_Y - 0.02 - bodyPivot.position.y) * Math.min(1, dt * 6);
      bodyPivot.rotation.x += (0.06 - bodyPivot.rotation.x) * Math.min(1, dt * 6);
      legFL.rotation.x += (0.08 - legFL.rotation.x) * Math.min(1, dt * 6);
      legFR.rotation.x += (-0.08 - legFR.rotation.x) * Math.min(1, dt * 6);
      legBL.rotation.x *= 0.85;
      legBR.rotation.x *= 0.85;
      tailPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.35;
    } else if (state === 'groom') {
      group.rotation.y += dt * 4.2;
      bodyPivot.position.y = BODY_BASE_Y + Math.abs(Math.sin(elapsed * 10)) * 0.12;
      neckPivot.rotation.x += (-0.1 - neckPivot.rotation.x) * Math.min(1, dt * 8);
      legFL.rotation.x = Math.sin(elapsed * 14) * 0.4;
      legFR.rotation.x = -Math.sin(elapsed * 14) * 0.4;
      legBL.rotation.x = -Math.sin(elapsed * 14) * 0.35;
      legBR.rotation.x = Math.sin(elapsed * 14) * 0.35;
      tailPivot.rotation.y = Math.sin(elapsed * 10) * 0.5;
    } else if (state === 'pet') {
      bodyPivot.position.y = BODY_BASE_Y + Math.sin(elapsed * 4.5) * 0.025;
      neckPivot.rotation.x += (0.14 + Math.sin(elapsed * 6) * 0.14 - neckPivot.rotation.x) * Math.min(1, dt * 8);
      headPivot.rotation.z = Math.sin(elapsed * 5.2) * 0.14;
      legFL.rotation.x *= 0.85;
      legFR.rotation.x *= 0.85;
      legBL.rotation.x *= 0.85;
      legBR.rotation.x *= 0.85;
      tailPivot.rotation.y = Math.sin(elapsed * 8.5) * 0.42;
    } else if (state === 'rest') {
      const restLerp = Math.min(1, dt * 5.0);
      bodyPivot.position.y += (BODY_BASE_Y - 0.36 + Math.sin(elapsed * 2.0) * 0.018 - bodyPivot.position.y) * restLerp;
      bodyPivot.rotation.x += (0.05 - bodyPivot.rotation.x) * restLerp;
      legFL.rotation.x += (-1.08 - legFL.rotation.x) * restLerp;
      legFR.rotation.x += (-0.96 - legFR.rotation.x) * restLerp;
      legBL.rotation.x += (0.94 - legBL.rotation.x) * restLerp;
      legBR.rotation.x += (1.04 - legBR.rotation.x) * restLerp;
      neckPivot.rotation.x += (0.52 - neckPivot.rotation.x) * restLerp;
      headPivot.rotation.x += (-0.18 - headPivot.rotation.x) * restLerp;
      headPivot.rotation.z += (0.14 - headPivot.rotation.z) * restLerp;
      tailPivot.rotation.y = Math.sin(elapsed * 1.2) * 0.08;
    } else if (state === 'celebrate') {
      const rear = Math.max(0, Math.sin(elapsed * 7.5));
      bodyPivot.position.y = BODY_BASE_Y + rear * 0.24;
      bodyPivot.rotation.x = -rear * 0.34;
      neckPivot.rotation.x += (-0.22 - neckPivot.rotation.x) * Math.min(1, dt * 8);
      legFL.rotation.x = -rear * 0.78;
      legFR.rotation.x = -rear * 0.52;
      legBL.rotation.x = rear * 0.24;
      legBR.rotation.x = rear * 0.24;
      tailPivot.rotation.y = Math.sin(elapsed * 11) * 0.52;
    } else if (speed > 0.25) {
      gaitPhase += dt * (4.5 + speed * 1.4);
      const stride = Math.min(0.62, speed * 0.115);
      bodyPivot.position.y = BODY_BASE_Y + Math.abs(Math.sin(gaitPhase)) * 0.085;
      bodyPivot.rotation.x = Math.sin(gaitPhase) * 0.04;
      legFL.rotation.x = Math.sin(gaitPhase) * stride;
      legBR.rotation.x = Math.sin(gaitPhase) * stride;
      legFR.rotation.x = -Math.sin(gaitPhase) * stride;
      legBL.rotation.x = -Math.sin(gaitPhase) * stride;
      neckPivot.rotation.x += (0.08 - neckPivot.rotation.x) * Math.min(1, dt * 6);
      headPivot.rotation.x += (0 - headPivot.rotation.x) * Math.min(1, dt * 6);
      headPivot.rotation.z *= 0.85;
      tailPivot.rotation.y = Math.sin(elapsed * 7) * 0.28;
    } else {
      bodyPivot.position.y = BODY_BASE_Y + Math.sin(elapsed * 2.2) * 0.015;
      bodyPivot.rotation.x *= 0.88;
      const idleNeckTarget = isLowEnergyOrHungry ? 0.18 : 0.02;
      neckPivot.rotation.x += (idleNeckTarget - neckPivot.rotation.x) * Math.min(1, dt * 5);
      headPivot.rotation.x += (0 - headPivot.rotation.x) * Math.min(1, dt * 5);
      headPivot.rotation.z = Math.sin(elapsed * 1.5) * 0.04;
      legFL.rotation.x *= 0.86;
      legFR.rotation.x *= 0.86;
      legBL.rotation.x *= 0.86;
      legBR.rotation.x *= 0.86;
      tailPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.22;
    }
  }

  function dispose() {
    Object.values(needBubbleTexCache).forEach((t) => t?.dispose());
    needBubbleMat.dispose();
    if (zzzTex) zzzTex.dispose();
    for (const zSp of zzzSprites) zSp.material.dispose();
    if (activeTattooMat) {
      activeTattooMat.dispose();
      activeTattooMat = null;
    }
    tattooRightGeo.dispose();
    tattooLeftGeo.dispose();
    disposeGroup(group);
  }

  applyAppearance(currentAppearance, initialBondLevel);

  return {
    group,
    applyAppearance,
    setState,
    setTargetApple,
    update,
    getHeadWorldPos,
    dispose,
  };
}
