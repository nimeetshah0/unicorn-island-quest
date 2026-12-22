import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { BIOMES } from '../data/catalog.js';
import {
  createSkyDomeMaterial,
  createWaterNormalMap,
  createShoreFoamMaterial,
  createRainbowArchMaterial,
} from './shaders.js';

export const SUN_DIR = new THREE.Vector3(44, 28, 42).normalize();

export const SANCTUARY_POND = {
  x: -4.6,
  z: 4.5,
  rx: 3.1,
  rz: 1.95,
  rot: 0,
  waterY: 0.96,
};

// Shared water normal map & reflection recursion guard
let _sharedWaterNormals = null;
export function getSharedWaterNormals() {
  if (!_sharedWaterNormals) {
    _sharedWaterNormals = createWaterNormalMap();
  }
  return _sharedWaterNormals;
}

const _registeredWaters = [];
let _isRenderingReflection = false;

/**
 * Wraps a THREE.Water mesh's onBeforeRender to prevent nested reflection
 * recursion, hide sibling Water meshes during a reflection pass, and skip
 * off-range passes for smooth performance.
 */
export function guardWaterReflection(waterMesh, maxDist = Infinity) {
  if (!waterMesh || typeof waterMesh.onBeforeRender !== 'function') return waterMesh;
  _registeredWaters.push(waterMesh);
  const orig = waterMesh.onBeforeRender.bind(waterMesh);
  waterMesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    if (_isRenderingReflection) return;
    if (maxDist < Infinity && camera?.position) {
      const dist = camera.position.distanceTo(waterMesh.position);
      if (dist > maxDist) return;
    }
    _isRenderingReflection = true;
    const prevVis = _registeredWaters.map((w) => w.visible);
    for (let i = 0; i < _registeredWaters.length; i++) {
      if (_registeredWaters[i] !== waterMesh) {
        _registeredWaters[i].visible = false;
      }
    }
    try {
      orig(renderer, scene, camera, geometry, material, group);
    } finally {
      for (let i = 0; i < _registeredWaters.length; i++) {
        _registeredWaters[i].visible = prevVis[i];
      }
      _isRenderingReflection = false;
    }
  };
  return waterMesh;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const BIOME_CLEARINGS = [
  { id: 'sanctuary', x: 0, z: 0, targetH: 1.15, innerR: 9.8, outerR: 17.5 },
  { id: 'meadow', x: -26, z: 12, targetH: 1.45, innerR: 8.6, outerR: 15.5 },
  { id: 'woods', x: 28, z: 10, targetH: 1.6, innerR: 8.6, outerR: 15.5 },
  { id: 'glacier', x: -22, z: -28, targetH: 2.2, innerR: 8.6, outerR: 15.8 },
  { id: 'summit', x: 24, z: -30, targetH: 3.1, innerR: 8.6, outerR: 16.0 },
  { id: 'tinker', x: -36, z: -10, targetH: 1.85, innerR: 8.2, outerR: 14.5 },
  { id: 'glade', x: 34, z: -12, targetH: 1.9, innerR: 8.2, outerR: 14.5 },
  { id: 'mg_race', x: 0, z: 28, targetH: 1.4, innerR: 12.0, outerR: 20.5 },
  { id: 'mg_stars', x: 0, z: -21, targetH: 1.85, innerR: 9.0, outerR: 15.0 },
  { id: 'mg_melody', x: 16.5, z: -2.5, targetH: 1.35, innerR: 5.0, outerR: 9.5 },
];

// Distance from point (px, pz) to line segment AB
function distToSegment(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq)) : 0;
  const cx = ax + t * abx;
  const cz = az + t * abz;
  return { dist: Math.hypot(px - cx, pz - cz), t };
}

/**
 * Deterministic terrain height function for Unicorn Island 3D.
 * Island radius ~56, smoothly dipping into ocean inlet past r=52.
 * Flat cozy clearings at all 5 biome coordinates from BIOMES.
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);

  // Gentle rolling snow hills across the island
  const hill1 = Math.sin(x * 0.085 + 0.4) * Math.cos(z * 0.075 - 0.3) * 1.1;
  const hill2 = Math.sin((x + z) * 0.13) * 0.42;
  const hill3 = Math.cos((x - z) * 0.11 + 1.2) * 0.32;
  // Slightly elevate northern half toward Glacier & Summit peaks
  const northLift = smoothstep(8, -36, z) * 1.25;

  let h = 1.4 + hill1 + hill2 + hill3 + northLift;

  // Gentle outer ridge accent near r = 42..50 on northern coast
  const backRidge = smoothstep(32, 46, r) * smoothstep(10, -28, z) * 1.55;
  h += backRidge;

  // Smoothly carve radiating trails from Sanctuary to each biome
  for (let i = 1; i < BIOME_CLEARINGS.length; i++) {
    const b = BIOME_CLEARINGS[i];
    if (b.id.startsWith('mg_')) continue;
    const seg = distToSegment(x, z, 0, 0, b.x, b.z);
    if (seg.dist < 5.2) {
      const pathH = BIOME_CLEARINGS[0].targetH + (b.targetH - BIOME_CLEARINGS[0].targetH) * seg.t;
      const blend = 1 - smoothstep(1.8, 5.2, seg.dist);
      h = h * (1 - blend * 0.85) + pathH * (blend * 0.85);
    }
  }

  // Flat cozy clearings at all 5 biome landmarks
  for (let i = 0; i < BIOME_CLEARINGS.length; i++) {
    const c = BIOME_CLEARINGS[i];
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.outerR) {
      const blend = 1 - smoothstep(c.innerR, c.outerR, d);
      h = h * (1 - blend) + c.targetH * blend;
    }
  }

  // Carve recessed organic glacial pond basin in Sanctuary clearing
  {
    const dx = x - SANCTUARY_POND.x;
    const dz = z - SANCTUARY_POND.z;
    const cosR = Math.cos(-SANCTUARY_POND.rot);
    const sinR = Math.sin(-SANCTUARY_POND.rot);
    const lx = (dx * cosR - dz * sinR) / SANCTUARY_POND.rx;
    const lz = (dx * sinR + dz * cosR) / SANCTUARY_POND.rz;
    const pondDist = Math.hypot(lx, lz);
    const bankWave = Math.sin(Math.atan2(lz, lx) * 3.0 + 0.7) * 0.08
      + Math.cos(Math.atan2(lz, lx) * 5.0 - 0.4) * 0.04;
    const edgeD = pondDist - bankWave;
    if (edgeD < 1.38) {
      const bowl = 1 - smoothstep(0.28, 1.08, edgeD);
      const bankRim = smoothstep(0.92, 1.12, edgeD) * (1 - smoothstep(1.12, 1.38, edgeD)) * 0.05;
      h = h - bowl * 0.62 + bankRim;
    }
  }

  // Smooth coastal falloff into ocean inlet past r=52..62.5
  if (r > 52.0) {
    const edge = smoothstep(52.0, 62.5, r);
    const seaFloor = -3.8 - smoothstep(62.5, 76.0, r) * 1.5;
    h = h * (1 - edge) + seaFloor * edge;
  }

  return h;
}

/**
 * Procedural Canvas PBR snow textures (512x512 map, roughnessMap, bumpMap)
 * with wind-sculpted sastrugi snow ripples and glittering diamond-dust flecks.
 */
export function createSnowTextures() {
  const size = 256;

  // Albedo map: crisp sunlit alpine snow with soft cool-blue wind-ripple troughs
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  ctx.fillStyle = '#f2f7fc';
  ctx.fillRect(0, 0, size, size);

  // Separate bump canvas for deep wind-sculpted snow ripples
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  // Separate roughness canvas for matte drifts + sparkling diamond-dust flecks
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);

  // Seamless periodic wind-sculpted snow ripples (sastrugi)
  const rippleImg = bCtx.getImageData(0, 0, size, size);
  const colorImg = ctx.getImageData(0, 0, size, size);
  const roughImg = rCtx.getImageData(0, 0, size, size);
  const bd = rippleImg.data;
  const cd = colorImg.data;
  const rd = roughImg.data;

  const twoPi = Math.PI * 2;
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const ny = (y / size) * twoPi;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * twoPi;
      const w1 = Math.sin(nx * 2 + ny * 3 + Math.sin(nx * 1 - ny * 2) * 0.9);
      const w2 = Math.sin(nx * 5 - ny * 2 + Math.cos(ny * 4) * 0.6) * 0.45;
      const w3 = Math.cos(nx * 9 + ny * 7) * 0.2;
      const hVal = 0.5 + (w1 + w2 + w3) * 0.24;
      heights[y * size + x] = hVal;
      const grain = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const g = (grain < 0 ? grain + 1 : grain) - 0.5;

      const idx = (y * size + x) * 4;
      // Bump height
      const bv = Math.max(0, Math.min(255, Math.floor((hVal + g * 0.08) * 255)));
      bd[idx] = bv;
      bd[idx + 1] = bv;
      bd[idx + 2] = bv;
      bd[idx + 3] = 255;

      // Crisp sunlit alpine snow albedo with cool-blue wind-sculpted troughs
      const shade = (hVal - 0.5) * 32 + g * 8;
      cd[idx] = Math.max(206, Math.min(255, Math.floor(242 + shade)));
      cd[idx + 1] = Math.max(216, Math.min(255, Math.floor(247 + shade * 0.78)));
      cd[idx + 2] = Math.max(228, Math.min(255, Math.floor(253 + shade * 0.40)));
      cd[idx + 3] = 255;

      // Roughness variation: wind-packed crests smoother, troughs powdery
      const rv = Math.max(84, Math.min(235, Math.floor(172 - (hVal - 0.5) * 64 + g * 28)));
      rd[idx] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }
  bCtx.putImageData(rippleImg, 0, 0);
  ctx.putImageData(colorImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);

  // Tangent-space normalMap derived from periodic heightfield for crisp sunlit snow drifts
  const normData = new Uint8Array(size * size * 4);
  const nStrength = 4.2;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dX = (heights[y * size + xp] - heights[y * size + xm]) * nStrength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * nStrength;
      const len = Math.hypot(dX, dY, 1.0);
      const idx = (y * size + x) * 4;
      normData[idx] = Math.max(0, Math.min(255, Math.round(((-dX / len) * 0.5 + 0.5) * 255)));
      normData[idx + 1] = Math.max(0, Math.min(255, Math.round(((-dY / len) * 0.5 + 0.5) * 255)));
      normData[idx + 2] = Math.max(0, Math.min(255, Math.round(((1.0 / len) * 0.5 + 0.5) * 255)));
      normData[idx + 3] = 255;
    }
  }
  const normalMap = new THREE.DataTexture(normData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(18, 18);
  normalMap.generateMipmaps = true;
  normalMap.needsUpdate = true;

  // Soft powder drift mottling
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 4 + Math.random() * 14;
    const ry = 2 + Math.random() * 5;
    const bright = Math.random() > 0.45;
    ctx.fillStyle = bright ? 'rgba(255, 255, 255, 0.16)' : 'rgba(196, 218, 240, 0.14)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glittering diamond-dust crystalline flecks (low roughness + bright albedo pinpoints)
  for (let i = 0; i < 450; i++) {
    const sx = Math.random() * size;
    const sy = Math.random() * size;
    const sz = Math.random() > 0.85 ? 2.0 : 1.3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillRect(sx, sy, sz, sz);
    rCtx.fillStyle = '#181818';
    rCtx.fillRect(sx, sy, sz + 0.4, sz + 0.4);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18, 18);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(18, 18);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(18, 18);

  return { map, roughnessMap, bumpMap, normalMap };
}

/**
 * Procedural warm BC cedar wood texture.
 */
export function createWoodTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#8b5734';
  ctx.fillRect(0, 0, size, size);

  // Horizontal cedar plank lines & subtle wood grain
  const planks = 8;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    const toneShift = (Math.sin(p * 2.1) * 14) | 0;
    ctx.fillStyle = `rgb(${136 + toneShift}, ${85 + Math.floor(toneShift * 0.65)}, ${50 + Math.floor(toneShift * 0.4)})`;
    ctx.fillRect(0, y0, size, plankH - 2);

    ctx.strokeStyle = 'rgba(58, 32, 16, 0.25)';
    for (let g = 0; g < 6; g++) {
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gy = y0 + 3 + (g / 6) * (plankH - 6);
      ctx.moveTo(0, gy);
      for (let x = 0; x <= size; x += 32) {
        ctx.lineTo(x, gy + Math.sin(x * 0.04 + p + g) * 2.1);
      }
      ctx.stroke();
    }

    ctx.fillStyle = '#4a2915';
    ctx.fillRect(0, y0 + plankH - 2, size, 2);
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, size, size);
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, y0 + plankH - 2, size, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Procedural alpine granite cobblestone texture.
 */
export function createStoneTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5c6675';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 6;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offsetX = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 112 + Math.floor(Math.random() * 44);
      const blue = shade + 10;
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${Math.min(255, blue)})`;
      ctx.beginPath();
      ctx.roundRect(c * cw + offsetX + 2, r * rh + 2, cw - 4, rh - 4, 6);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(canvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Build subtle snow-dusted stone flagstone stepping paths radiating
 * from the Sanctuary toward each outer biome.
 */
function buildSteppingStonePaths() {
  const stoneTex = createStoneTexture();
  const stoneData = [];

  for (let b = 1; b < BIOMES.length; b++) {
    const biome = BIOMES[b];
    const dist = Math.hypot(biome.x, biome.z);
    const dirX = biome.x / dist;
    const dirZ = biome.z / dist;
    const perpX = -dirZ;
    const perpZ = dirX;
    const stepSpacing = 2.05;
    const steps = Math.floor((dist - 8.5) / stepSpacing);

    for (let s = 0; s < steps; s++) {
      const d = 5.4 + s * stepSpacing;
      const sway = Math.sin(s * 0.9 + b * 1.7) * 0.65;
      const x = dirX * d + perpX * sway;
      const z = dirZ * d + perpZ * sway;
      const y = getTerrainHeight(x, z);
      const scaleX = 0.72 + Math.abs(Math.sin(s * 2.3 + b)) * 0.42;
      const scaleZ = 0.56 + Math.abs(Math.cos(s * 1.7 + b * 2)) * 0.34;
      const rotY = Math.atan2(dirX, dirZ) + Math.sin(s * 3.1 + b) * 0.55;
      const tone = 0.85 + Math.abs(Math.sin(s * 4.2 + b)) * 0.25;
      stoneData.push({ x, y, z, scaleX, scaleZ, rotY, tone });

      // Occasional companion pebble flagstone for organic width
      if (s % 2 === 1) {
        const side = Math.sin(s * 1.3 + b) >= 0 ? 1 : -1;
        const px = x + perpX * side * (0.95 + Math.abs(Math.cos(s)) * 0.22);
        const pz = z + perpZ * side * (0.95 + Math.abs(Math.cos(s)) * 0.22);
        const py = getTerrainHeight(px, pz);
        stoneData.push({
          x: px,
          y: py,
          z: pz,
          scaleX: 0.42 + Math.abs(Math.cos(s * 2.9)) * 0.26,
          scaleZ: 0.36 + Math.abs(Math.sin(s * 2.1)) * 0.24,
          rotY: rotY + side * 0.4,
          tone: 0.8 + Math.abs(Math.cos(s * 3.3)) * 0.22,
        });
      }
    }
  }

  const geo = new THREE.CylinderGeometry(0.68, 0.76, 0.14, 7);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.86,
    metalness: 0.04,
  });

  const inst = new THREE.InstancedMesh(geo, mat, stoneData.length);
  inst.name = 'FlagstonePaths';
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  stoneData.forEach((st, i) => {
    const hAhead = getTerrainHeight(st.x + 0.35, st.z);
    const hRight = getTerrainHeight(st.x, st.z + 0.35);
    const pitch = Math.atan2(st.y - hRight, 0.35) * 0.55;
    const roll = Math.atan2(st.y - hAhead, 0.35) * 0.55;

    dummy.position.set(st.x, st.y + 0.025, st.z);
    dummy.rotation.set(pitch, st.rotY, roll);
    dummy.scale.set(st.scaleX, 1.0, st.scaleZ);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);

    // Subtle snow-dusted slate variation
    c.setRGB(0.68 * st.tone, 0.73 * st.tone, 0.80 * st.tone);
    inst.setColorAt(i, c);
  });
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

  return inst;
}

/**
 * Procedural stratified alpine granite rock texture for Coast Mountain massifs.
 */
function createAlpineRockTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c8ced6';
  ctx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    const strata = Math.sin(y * 0.11) * 18 + Math.cos(y * 0.27) * 10;
    const v = Math.max(130, Math.min(235, Math.floor(196 + strata)));
    ctx.fillStyle = `rgba(${v - 4}, ${v}, ${v + 8}, 0.55)`;
    ctx.fillRect(0, y, size, 3);
    const bv = Math.max(50, Math.min(210, Math.floor(128 + strata * 2.1)));
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 3);
  }

  for (let i = 0; i < 320; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 3 + Math.random() * 14;
    const h = 2 + Math.random() * 6;
    const shade = 140 + Math.floor(Math.random() * 85);
    ctx.fillStyle = `rgba(${shade - 6}, ${shade}, ${shade + 10}, 0.35)`;
    ctx.fillRect(x, y, w, h);
    bCtx.fillStyle = `rgba(${shade},${shade},${shade},0.4)`;
    bCtx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  return { map, bumpMap };
}

/**
 * Build photorealistic jagged BC Coast Mountain massifs with ridged-multifractal
 * sculpting, subsidiary shoulder buttresses, smooth normals, stratified granite
 * bump mapping, and slope/altitude snowpack shading.
 */
function buildCoastMountains() {
  const group = new THREE.Group();
  group.name = 'CoastMountains';

  const rockTex = createAlpineRockTexture();
  const mountainMat = new THREE.MeshStandardMaterial({
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 1.35,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.03,
    flatShading: false,
  });

  const cRockDark = new THREE.Color(0x2b3544);
  const cRockLight = new THREE.Color(0x4f5f73);
  const cSnow = new THREE.Color(0xeef5fc);
  const cSnowShade = new THREE.Color(0x9ebbd8);
  const cHaze = new THREE.Color(0xaecbe4);
  const cTmp = new THREE.Color();
  const cSnowTmp = new THREE.Color();
  const vNorm = new THREE.Vector3();

  function sculptPeak(baseR, height, seed, radialSegs, heightSegs) {
    const geo = new THREE.ConeGeometry(baseR, height, radialSegs, heightSegs);
    const pos = geo.attributes.position;

    for (let v = 0; v < pos.count; v++) {
      let vx = pos.getX(v);
      let vy = pos.getY(v);
      let vz = pos.getZ(v);
      const t = (vy + height * 0.5) / height; // 0 base -> 1 summit
      const ang = Math.atan2(vz, vx);
      const rLen = Math.hypot(vx, vz);

      if (rLen > 0.05) {
        // Ridged multifractal arêtes + rocky couloirs
        const r1 = (1.0 - Math.abs(Math.sin(ang * 2.5 + seed))) * 0.34;
        const r2 = (1.0 - Math.abs(Math.sin(ang * 5.0 - t * 2.6 + seed * 1.4))) * 0.19;
        const r3 = Math.cos(ang * 9.0 + t * 5.2 - seed * 0.8) * 0.09;
        const crag = Math.sin(vx * 0.16 + vz * 0.14 + t * 4.5 + seed) * 0.11;
        // Slightly concave glacial valley profile near base
        const flare = Math.pow(1.0 - t, 1.35) * 0.28;
        const disp = 0.88 + flare + (r1 + r2 + r3 + crag) * (1.0 - t * 0.28);

        const leanX = Math.sin(seed * 1.3) * t * baseR * 0.18;
        const leanZ = Math.cos(seed * 1.1) * t * baseR * 0.14;
        vx = vx * disp + leanX;
        vz = vz * disp + leanZ;
        // Serrated ridge height modulation
        vy += (r2 * 4.2 + Math.sin(ang * 4.0 + seed) * Math.cos(t * 5.5) * 2.2) * (1.0 - t * 0.45);
      } else {
        vx += Math.sin(seed * 1.3) * baseR * 0.18;
        vz += Math.cos(seed * 1.1) * baseR * 0.14;
        vy += Math.abs(Math.sin(seed)) * 1.4;
      }

      pos.setXYZ(v, vx, vy, vz);
    }

    geo.computeVertexNormals();
    const norm = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);

    for (let v = 0; v < pos.count; v++) {
      const vx = pos.getX(v);
      const vy = pos.getY(v);
      const vz = pos.getZ(v);
      const t = (vy + height * 0.5) / height;
      vNorm.set(norm.getX(v), norm.getY(v), norm.getZ(v));
      const slope = Math.max(0, vNorm.y);

      // Dark weathered slate/granite cliffs
      const rockMix = 0.5 + 0.5 * Math.sin(vx * 0.22 + vz * 0.22 + t * 6.0 + seed);
      cTmp.copy(cRockDark).lerp(cRockLight, rockMix * 0.65);

      // Realistic snow accumulation clinging to flatter ridges, cirques & gullies
      const gully = Math.max(0, Math.sin(Math.atan2(vz, vx) * 5.0 - t * 2.4 + seed * 1.4)) * 0.16;
      const snowBySlope = smoothstep(0.42, 0.72, slope + t * 0.22 + gully);
      const snowByAlt = smoothstep(0.46, 0.82, t + gully * 0.5);
      const snowMask = Math.max(snowByAlt * 0.88, snowBySlope * smoothstep(0.18, 0.36, t));

      cSnowTmp.copy(cSnowShade).lerp(cSnow, smoothstep(0.42, 0.92, slope + t * 0.22));
      cTmp.lerp(cSnowTmp, snowMask);

      // Subtle aerial perspective blue haze near distant mountain bases
      const baseHaze = (1.0 - smoothstep(0.0, 0.36, t)) * 0.32;
      cTmp.lerp(cHaze, baseHaze);

      colors[v * 3] = cTmp.r;
      colors[v * 3 + 1] = cTmp.g;
      colors[v * 3 + 2] = cTmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }

  const peakCount = 24;
  for (let i = 0; i < peakCount; i++) {
    const angle = (i / peakCount) * Math.PI * 2 + Math.sin(i * 3.1) * 0.06;
    const radius = 104 + Math.sin(i * 2.3) * 14 + Math.cos(i * 4.7) * 7;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const northBias = smoothstep(45, -90, z);
    const height = 24 + northBias * 30 + Math.abs(Math.sin(i * 1.9)) * 16;
    const baseR = 20 + Math.abs(Math.cos(i * 2.7)) * 12;
    const seed = i * 3.71;

    const peak = new THREE.Mesh(sculptPeak(baseR, height, seed, 32, 18), mountainMat);
    peak.position.set(x, height * 0.40 - 3.8, z);
    peak.rotation.y = angle + i * 0.7;
    peak.scale.set(1.24, 1.0, 0.88);
    group.add(peak);

    // Subsidiary shoulder buttress for layered massif depth
    if (i % 2 === 0) {
      const shH = height * 0.62;
      const shR = baseR * 0.78;
      const sh = new THREE.Mesh(sculptPeak(shR, shH, seed + 5.2, 22, 12), mountainMat);
      const sideAng = angle + (i % 4 === 0 ? 0.14 : -0.14);
      sh.position.set(Math.cos(sideAng) * (radius - 8), shH * 0.36 - 3.8, Math.sin(sideAng) * (radius - 8));
      sh.rotation.y = sideAng + 1.1;
      group.add(sh);
    }
  }

  return group;
}

/**
 * Create terrain, ocean inlet water, atmospheric sky dome, and rainbow arch.
 */
export function createTerrainAndSky(scene) {
  // 1. Sky Dome
  const skyGeo = new THREE.SphereGeometry(260, 32, 20);
  const skyMat = createSkyDomeMaterial('day');
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'SkyDome';
  scene.add(skyDome);

  // 2. Sculpted Island Terrain with PBR Snow + Vertex Colors
  const size = 148;
  const segs = 88;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cSnow = new THREE.Color(0xd5e3f2);
  const cGlacier = new THREE.Color(0xb0d7f5);
  const cMeadow = new THREE.Color(0xefe6cc);
  const cWoods = new THREE.Color(0xbfe2d2);
  const cSummit = new THREE.Color(0xe6d0f2);
  const cTinker = new THREE.Color(0xeddcc8);
  const cGlade = new THREE.Color(0xccebe4);
  const cPath = new THREE.Color(0xb7c6d9);
  const cShore = new THREE.Color(0xc4b39c);
  const cTemp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    cTemp.copy(cSnow);

    // Subtle biome tinting on each clearing
    for (let b = 0; b < BIOMES.length; b++) {
      const biome = BIOMES[b];
      const d = Math.hypot(x - biome.x, z - biome.z);
      if (d < 15) {
        const w = (1 - smoothstep(4, 15, d)) * 0.55;
        if (biome.id === 'meadow') cTemp.lerp(cMeadow, w);
        else if (biome.id === 'woods') cTemp.lerp(cWoods, w);
        else if (biome.id === 'glacier') cTemp.lerp(cGlacier, w * 1.15);
        else if (biome.id === 'summit') cTemp.lerp(cSummit, w);
        else if (biome.id === 'tinker') cTemp.lerp(cTinker, w);
        else if (biome.id === 'glade') cTemp.lerp(cGlade, w);
      }
    }

    // Soft cobblestone-lavender trail tint along paths
    for (let b = 1; b < BIOMES.length; b++) {
      const biome = BIOMES[b];
      const seg = distToSegment(x, z, 0, 0, biome.x, biome.z);
      if (seg.dist < 3.4) {
        const w = (1 - smoothstep(1.2, 3.4, seg.dist)) * 0.58;
        cTemp.lerp(cPath, w);
      }
    }

    // Sandy pebble coastline near water level
    if (y < 0.45) {
      const w = smoothstep(0.45, -1.1, y);
      cTemp.lerp(cShore, w * 0.9);
    }

    colors[i * 3] = cTemp.r;
    colors[i * 3 + 1] = cTemp.g;
    colors[i * 3 + 2] = cTemp.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const snowTex = createSnowTextures();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: snowTex.map,
    roughnessMap: snowTex.roughnessMap,
    normalMap: snowTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.03,
  });

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.name = 'IslandTerrain';
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Subtle snow-dusted flagstone stepping paths radiating from Sanctuary
  const flagstonePaths = buildSteppingStonePaths();
  scene.add(flagstonePaths);

  // 3. Coastal Inlet Water — Real-Time Planar Reflection THREE.Water + Shore Surf Foam
  const waterGeo = new THREE.PlaneGeometry(420, 420);
  const waterMesh = new Water(waterGeo, {
    textureWidth: 384,
    textureHeight: 384,
    waterNormals: getSharedWaterNormals(),
    sunDirection: SUN_DIR,
    sunColor: 0xfff0cc,
    waterColor: 0x073850,
    distortionScale: 3.0,
    alpha: 0.94,
    fog: true,
  });
  waterMesh.name = 'CoastalWater';
  waterMesh.material.uniforms.size.value = 3.4;
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.35;
  guardWaterReflection(waterMesh);
  scene.add(waterMesh);

  const shoreFoamGeo = new THREE.RingGeometry(50.5, 62.0, 96, 3);
  const shoreFoamMat = createShoreFoamMaterial();
  const shoreFoamMesh = new THREE.Mesh(shoreFoamGeo, shoreFoamMat);
  shoreFoamMesh.name = 'CoastalShoreFoam';
  shoreFoamMesh.rotation.x = -Math.PI / 2;
  shoreFoamMesh.position.y = -0.31;
  scene.add(shoreFoamMesh);

  const waterDayCol = new THREE.Color(0x073850);
  const waterTwCol = new THREE.Color(0x071a34);
  const sunDayCol = new THREE.Color(0xfff0cc);
  const sunTwCol = new THREE.Color(0xa6cbff);

  // 4. Distant BC Coast Mountain Ridge Backdrop
  const mountains = buildCoastMountains();
  scene.add(mountains);

  // 5. Luminous Rainbow Arch spanning the island sky
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-48, -2, -26),
    new THREE.Vector3(-28, 25, -34),
    new THREE.Vector3(0, 36, -38),
    new THREE.Vector3(28, 25, -34),
    new THREE.Vector3(48, -2, -26),
  ]);
  const archSegs = 64;
  const ribbonWidth = 5.2;
  const archPositions = [];
  const archUvs = [];
  const archIndices = [];

  for (let i = 0; i <= archSegs; i++) {
    const t = i / archSegs;
    const pt = archCurve.getPoint(t);
    const radial = new THREE.Vector3(pt.x, pt.y + 4, 0).normalize();
    const inner = pt.clone().addScaledVector(radial, -ribbonWidth * 0.5);
    const outer = pt.clone().addScaledVector(radial, ribbonWidth * 0.5);

    archPositions.push(inner.x, inner.y, inner.z, outer.x, outer.y, outer.z);
    archUvs.push(t, 0, t, 1);

    if (i < archSegs) {
      const a = i * 2;
      archIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const rainbowGeo = new THREE.BufferGeometry();
  rainbowGeo.setAttribute('position', new THREE.Float32BufferAttribute(archPositions, 3));
  rainbowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(archUvs, 2));
  rainbowGeo.setIndex(archIndices);
  const rainbowMat = createRainbowArchMaterial();
  const rainbowMesh = new THREE.Mesh(rainbowGeo, rainbowMat);
  rainbowMesh.name = 'SkyRainbowArch';
  scene.add(rainbowMesh);

  function update(elapsed, skyFactor = 0) {
    skyMat.uniforms.uTime.value = elapsed;
    skyMat.uniforms.uSkyFactor.value = skyFactor;

    waterMesh.material.uniforms.time.value = elapsed * 0.45;
    waterMesh.material.uniforms.waterColor.value.lerpColors(waterDayCol, waterTwCol, skyFactor);
    waterMesh.material.uniforms.sunColor.value.lerpColors(sunDayCol, sunTwCol, skyFactor);

    shoreFoamMat.uniforms.uTime.value = elapsed;
    shoreFoamMat.uniforms.uSkyFactor.value = skyFactor;

    rainbowMat.uniforms.uTime.value = elapsed;
    rainbowMat.uniforms.uSkyFactor.value = skyFactor;
    rainbowMat.uniforms.uOpacity.value = 0.28 + 0.06 * Math.sin(elapsed * 0.4);
  }

  return { terrainMesh, waterMesh, skyDome, rainbowMesh, update };
}
