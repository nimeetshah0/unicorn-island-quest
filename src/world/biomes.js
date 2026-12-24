import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { BIOMES } from '../data/catalog.js';
import {
  getTerrainHeight,
  getTrailInfo,
  getCoastRadius,
  WORLD_TRAILS,
  createWoodTexture,
  createStoneTexture,
  SANCTUARY_POND,
  SUN_DIR,
  getSharedWaterNormals,
  guardWaterReflection,
} from './terrainAndSky.js';
import {
  createRiverbedCausticsMaterial,
  createClearPoolWaterMaterial,
  createRealisticWaterfallMaterial,
  createFastAlpineWaterMaterial,
} from './shaders.js';
import { getDeviceProfile, drawRoundedRect } from '../utils/device.js';
import {
  loadGLB,
  createBoundGroup,
  createBoundPart,
  getPartGeometry,
  stripBlenderSuffix,
} from '../assets/modelLoader.js';

/**
 * Procedural feathered snow-dusted BC spruce bough texture with jagged needle alpha edges.
 */
function createSpruceBoughTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const greens = ['#0f291c', '#163726', '#1e4630', '#27573c', '#2d5d40'];
  const count = 46;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const baseX = t * size;
    const tipY = 20 + Math.abs(Math.sin(i * 1.9)) * 70 + (i % 2) * 14;
    const len = size - tipY;
    const col = greens[i % greens.length];
    ctx.strokeStyle = col;
    ctx.lineWidth = 4.5 + (i % 3) * 1.5;
    ctx.beginPath();
    ctx.moveTo(baseX, 0);
    ctx.lineTo(baseX + Math.sin(i * 2.1) * 10, len);
    ctx.stroke();

    // Side needles radiating off each frond
    const needles = 14;
    for (let n = 0; n < needles; n++) {
      const ny = (n / needles) * len;
      const spread = (1 - n / needles * 0.55) * 14 + 4;
      ctx.strokeStyle = n < 4 && (i + n) % 3 === 0 ? '#dce8f2' : greens[(i + n) % greens.length];
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(baseX, ny);
      ctx.lineTo(baseX - spread, ny + 12);
      ctx.moveTo(baseX, ny);
      ctx.lineTo(baseX + spread, ny + 12);
      ctx.stroke();
    }
  }

  // Soft snow frosting near upper portion of bough
  const grad = ctx.createLinearGradient(0, 0, 0, size * 0.65);
  grad.addColorStop(0, 'rgba(235, 244, 252, 0.52)');
  grad.addColorStop(0.55, 'rgba(220, 236, 248, 0.14)');
  grad.addColorStop(1, 'rgba(220, 236, 248, 0)');
  ctx.fillStyle = grad;
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillRect(0, 0, size, size * 0.65);
  ctx.globalCompositeOperation = 'source-over';

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(3, 1);
  return { map };
}

/**
 * Procedural salt-and-pepper Coast Mountain granite texture & bump map.
 */
function createGraniteTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#5c6674';
  ctx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const specks = ['#334155', '#475569', '#64748b', '#94a3b8', '#cbd5e1', '#1e293b'];
  for (let i = 0; i < 950; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const s = 1 + Math.random() * 2.8;
    ctx.fillStyle = specks[i % specks.length];
    ctx.fillRect(x, y, s, s);
    const bv = 70 + Math.floor(Math.random() * 120);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, s, s);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * Procedural cozy Whistler cabin window texture with warm hearth glow,
 * timber rafters, curtains, and frosty corner crystals.
 */
function createCabinWindowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const glow = ctx.createRadialGradient(size * 0.5, size * 0.62, 6, size * 0.5, size * 0.5, size * 0.72);
  glow.addColorStop(0, '#fff3c4');
  glow.addColorStop(0.45, '#f59e0b');
  glow.addColorStop(0.85, '#9a3412');
  glow.addColorStop(1, '#451a03');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Subtle dark interior ceiling rafters
  ctx.fillStyle = 'rgba(42, 18, 8, 0.45)';
  ctx.fillRect(0, 0, size, 18);
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(16 + i * 32, 0, 5, 28);
  }

  // Soft side drapes
  ctx.fillStyle = 'rgba(120, 42, 34, 0.58)';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(24, 0); ctx.quadraticCurveTo(10, size * 0.5, 22, size); ctx.lineTo(0, size); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(size, 0); ctx.lineTo(size - 24, 0); ctx.quadraticCurveTo(size - 10, size * 0.5, size - 22, size); ctx.lineTo(size, size); ctx.closePath();
  ctx.fill();

  // Frosted icy corner glint
  const frost = ctx.createRadialGradient(0, size, 2, 0, size, 32);
  frost.addColorStop(0, 'rgba(224, 242, 254, 0.65)');
  frost.addColorStop(1, 'rgba(224, 242, 254, 0)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, size - 36, 36, 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural weathered cedar shake roof shingle texture & bump map.
 */
function createRoofShingleTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#382419';
  ctx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 10;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const shade = 48 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${shade + 18}, ${shade}, ${Math.floor(shade * 0.72)})`;
      ctx.fillRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
      const bv = 95 + Math.floor(Math.random() * 90);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 3);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  return { map, bumpMap };
}

/**
 * Procedural golden woven hay bale texture with baling twine straps.
 */
function createHayTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ca9a2e';
  ctx.fillRect(0, 0, size, size);

  const tones = ['#eab308', '#d9a426', '#b8841e', '#fde047', '#9c6e18'];
  for (let i = 0; i < 240; i++) {
    ctx.strokeStyle = tones[i % tones.length];
    ctx.lineWidth = 1.4;
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12 + Math.random() * 18, y + (Math.random() - 0.5) * 6);
    ctx.stroke();
  }
  // Twine straps
  ctx.fillStyle = '#5c4020';
  ctx.fillRect(size * 0.24, 0, 5, size);
  ctx.fillRect(size * 0.72, 0, 5, size);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

/**
 * Soft radial sprite texture for realistic curling chimney smoke.
 */
function createSmokePuffTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(236, 243, 250, 0.85)');
  g.addColorStop(0.5, 'rgba(220, 232, 244, 0.35)');
  g.addColorStop(1, 'rgba(220, 232, 244, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Build an organic 5-prism natural hexagonal quartz crystal cluster.
 */
function createQuartzCluster(colorHex, scale = 1.0, emissiveIntensity = 0.48) {
  const cluster = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity,
    roughness: 0.08,
    metalness: 0.22,
    envMapIntensity: 1.5,
    transparent: true,
    opacity: 0.88,
  });

  const prisms = [
    { x: 0, z: 0, h: 1.15, r: 0.20, rx: 0.04, rz: 0.03 },
    { x: 0.18, z: 0.08, h: 0.82, r: 0.14, rx: 0.18, rz: -0.28 },
    { x: -0.17, z: 0.11, h: 0.72, r: 0.13, rx: 0.22, rz: 0.26 },
    { x: 0.06, z: -0.19, h: 0.68, r: 0.12, rx: -0.28, rz: -0.12 },
    { x: -0.14, z: -0.14, h: 0.56, r: 0.11, rx: -0.22, rz: 0.24 },
  ];

  prisms.forEach((p, idx) => {
    const pg = new THREE.Group();
    pg.position.set(p.x * scale, 0, p.z * scale);
    pg.rotation.set(p.rx, idx * 0.7, p.rz);

    const bodyH = p.h * 0.74 * scale;
    const tipH = p.h * 0.34 * scale;
    const r = p.r * scale;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r, bodyH, 6), mat);
    shaft.position.y = bodyH * 0.5;
    shaft.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.88, tipH, 6), mat);
    tip.position.y = bodyH + tipH * 0.5;
    tip.castShadow = true;
    pg.add(shaft, tip);
    cluster.add(pg);
  });

  return cluster;
}

/**
 * Helper: Build the flagship Sanctuary Glacial Reflection Pond with
 * Voronoi-caustic riverbed, submerged wet cobbles, real-time planar
 * reflective THREE.Water, mossy boulders, frost shelves, cedar log & reeds.
 */
function buildSanctuaryPond(stoneMat, boulderRockMat, snowMat) {
  const pondGroup = new THREE.Group();
  pondGroup.name = 'SanctuaryGlacialPond';
  pondGroup.position.set(SANCTUARY_POND.x, 0, SANCTUARY_POND.z);
  pondGroup.rotation.y = -SANCTUARY_POND.rot;

  const segs = 40;
  const pondShape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const wave = 1 + Math.sin(a * 3.0 + 0.7) * 0.08 + Math.cos(a * 5.0 - 0.4) * 0.04;
    const px = Math.cos(a) * SANCTUARY_POND.rx * wave;
    const pz = Math.sin(a) * SANCTUARY_POND.rz * wave;
    if (i === 0) pondShape.moveTo(px, pz);
    else pondShape.lineTo(px, pz);
  }

  const pondGeo = new THREE.ShapeGeometry(pondShape, 24);
  pondGeo.rotateX(-Math.PI / 2);

  // Submerged riverbed with animated Voronoi sunlight caustics
  const riverbedMat = createRiverbedCausticsMaterial();
  const riverbed = new THREE.Mesh(pondGeo, riverbedMat);
  riverbed.position.y = SANCTUARY_POND.waterY - 0.24;
  riverbed.receiveShadow = true;
  pondGroup.add(riverbed);

  // Smooth rounded wet river cobbles resting on the shallow bottom
  const cobbleGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const wetCobbleMat = new THREE.MeshStandardMaterial({
    color: 0x263547,
    roughness: 0.22,
    metalness: 0.14,
  });
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996;
    const rad = 0.22 + (i / 12) * 0.62;
    const cob = new THREE.Mesh(cobbleGeo, wetCobbleMat);
    cob.position.set(
      Math.cos(a) * SANCTUARY_POND.rx * rad,
      SANCTUARY_POND.waterY - 0.21 + (i % 3) * 0.025,
      Math.sin(a) * SANCTUARY_POND.rz * rad
    );
    cob.scale.set(0.82 + (i % 3) * 0.3, 0.36, 0.72 + ((i + 1) % 3) * 0.22);
    cob.rotation.y = a;
    pondGroup.add(cob);
  }

  // Real-time planar reflective THREE.Water on desktop, fast single-pass shader on iOS/iPadOS
  const waterGeo = new THREE.ShapeGeometry(pondShape, 24);
  let pondWater;
  if (getDeviceProfile().usePlanarWater) {
    pondWater = new Water(waterGeo, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: getSharedWaterNormals(),
      sunDirection: SUN_DIR,
      sunColor: 0xfff2d2,
      waterColor: 0x0c6f8a,
      distortionScale: 1.65,
      alpha: 0.84,
      fog: true,
    });
    pondWater.material.uniforms.size.value = 9.0;
    guardWaterReflection(pondWater, 42);
  } else {
    const fastPondMat = createFastAlpineWaterMaterial({
      waterNormals: getSharedWaterNormals(),
      sunDirection: SUN_DIR,
      waterColor: 0x0c6f8a,
      sunColor: 0xfff2d2,
      alpha: 0.84,
      rippleScale: 0.36,
      sunSpec: 1.0,
    });
    pondWater = new THREE.Mesh(waterGeo, fastPondMat);
  }
  pondWater.name = 'SanctuaryPondWater';
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.y = SANCTUARY_POND.waterY;
  pondGroup.add(pondWater);

  // Mossy snowy bank boulders encircling the back/sides
  const rimAngles = [-2.6, -2.05, -1.45, -0.75, 0.15, 0.95, 2.35, 2.95];
  rimAngles.forEach((a, idx) => {
    const wave = 1 + Math.sin(a * 3.0 + 0.7) * 0.08 + Math.cos(a * 5.0 - 0.4) * 0.04;
    const rx = Math.cos(a) * (SANCTUARY_POND.rx * wave + 0.18);
    const rz = Math.sin(a) * (SANCTUARY_POND.rz * wave + 0.18);
    const br = 0.28 + (idx % 3) * 0.13;
    const bGeo = new THREE.IcosahedronGeometry(br, 2);
    const rock = new THREE.Mesh(bGeo, boulderRockMat);
    rock.position.set(rx, SANCTUARY_POND.waterY - 0.02 + br * 0.18, rz);
    rock.scale.set(1.25, 0.65, 1.0);
    rock.rotation.set(idx * 0.5, a, 0.2);
    rock.castShadow = true;
    rock.receiveShadow = true;
    pondGroup.add(rock);

    const snowCap = new THREE.Mesh(
      new THREE.SphereGeometry(br * 0.85, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5),
      snowMat
    );
    snowCap.position.set(rx, SANCTUARY_POND.waterY + br * 0.22, rz);
    snowCap.scale.set(1.18, 0.42, 0.95);
    snowCap.userData.isWinterSnow = true;
    pondGroup.add(snowCap);
  });

  // Thin translucent frost-ice shelf along sheltered north-west edge
  const iceShelfMat = new THREE.MeshStandardMaterial({
    color: 0xdff2ff,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.52,
    envMapIntensity: 1.4,
  });
  for (let i = 0; i < 4; i++) {
    const a = -2.35 + i * 0.38;
    const shelf = new THREE.Mesh(new THREE.CircleGeometry(0.45 + (i % 2) * 0.2, 8), iceShelfMat);
    shelf.rotation.x = -Math.PI / 2;
    shelf.position.set(
      Math.cos(a) * (SANCTUARY_POND.rx * 0.78),
      SANCTUARY_POND.waterY + 0.015,
      Math.sin(a) * (SANCTUARY_POND.rz * 0.78)
    );
    shelf.userData.isWinterSnow = true;
    pondGroup.add(shelf);
  }

  // Snow-dusted driftwood cedar log nestled naturally on the north shore
  const logMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.88 });
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.55, 10), logMat);
  log.rotation.z = Math.PI / 2 - 0.08;
  log.rotation.y = 0.22;
  log.position.set(-1.1, SANCTUARY_POND.waterY - 0.02, -1.72);
  log.castShadow = true;
  pondGroup.add(log);

  // 18 slender swaying frost-tipped winter shoreline reeds
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x6b7042, roughness: 0.88 });
  const reedTipMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.92 });
  const reeds = [];
  for (let i = 0; i < 18; i++) {
    const a = -2.9 + (i / 17) * 2.5 + (i > 12 ? 1.8 : 0);
    const wave = 1 + Math.sin(a * 3.0 + 0.7) * 0.08;
    const rx = Math.cos(a) * (SANCTUARY_POND.rx * wave - 0.08);
    const rz = Math.sin(a) * (SANCTUARY_POND.rz * wave - 0.08);
    const pivot = new THREE.Group();
    pivot.position.set(rx, SANCTUARY_POND.waterY - 0.08, rz);
    const h = 0.48 + (i % 4) * 0.16;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, h, 5), reedMat);
    stalk.position.y = h * 0.5;
    stalk.rotation.z = (Math.sin(i * 2.3) * 0.18);
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.07, 4, 6), reedTipMat);
    tip.position.set(Math.sin(stalk.rotation.z) * h * 0.5, h, 0);
    pivot.add(stalk, tip);
    pondGroup.add(pivot);
    reeds.push({ pivot, phase: i * 0.7 });
  }

  return { group: pondGroup, water: pondWater, riverbedMat, reeds };
}

function createNumberTexture(label) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  ctx.fillStyle = '#92400e';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, size / 2, size / 2 + 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStripedAwningTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const stripes = 8;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
    ctx.fillRect(i * sw, 0, sw, canvas.height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWaterfallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#7dd3fc');
  grad.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(224,242,254,0.45)';
    const x = Math.random() * 120;
    const y = Math.random() * 256;
    const h = 24 + Math.random() * 58;
    ctx.fillRect(x, y, 4 + Math.random() * 4, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createPadlockIconTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(255,255,255,0.0)';
  ctx.clearRect(0, 0, size, size);
  // Shackle
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(64, 48, 22, Math.PI, 0, false);
  ctx.stroke();
  // Lock body
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  drawRoundedRect(ctx, 34, 48, 60, 52, 12);
  ctx.fill();
  // Keyhole
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.arc(64, 70, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(61, 74, 6, 14);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Helper: Build a glowing interactive Quest Shrine pedestal.
 */
function buildQuestShrine(biome, stoneMat) {
  const group = new THREE.Group();
  const baseY = getTerrainHeight(biome.x, biome.z);
  group.position.set(biome.x, baseY, biome.z);

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.35, 0.55, 8),
    stoneMat
  );
  plinth.position.y = 0.275;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  plinth.userData.isProceduralShrinePart = true;
  group.add(plinth);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.85, 0.72, 8),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.35,
      metalness: 0.25,
    })
  );
  collar.position.y = 0.9;
  collar.castShadow = true;
  collar.userData.isProceduralShrinePart = true;
  group.add(collar);

  const crystal = createQuartzCluster(biome.hex, 0.95, 0.52);
  crystal.position.y = 1.48;
  group.add(crystal);

  const ringMat = new THREE.MeshBasicMaterial({
    color: biome.hex,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.85, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  // Tall translucent sky-beam so BC Quest shrines are visible across the island
  const beam = createSkyBeam(biome.hex);
  group.add(beam);

  // Floating pill sign showing the BC subject name
  const signLabelMap = {
    math: '🌻 Math Quest',
    word: '🌲 Reading Quest',
    science: '🧊 Science Quest',
    world: '🌌 Social Studies',
    adst: '⚙️ ADST & Coding',
    artsPhe: '🎨 Arts & Wellness',
  };
  const signSprite = createFloatingSignSprite(signLabelMap[biome.subject] || `${biome.emoji} Quest`, biome.color || '#7c3aed');
  signSprite.position.y = 3.75;
  group.add(signSprite);

  return {
    id: `shrine-${biome.id}`,
    biomeId: biome.id,
    subject: biome.subject,
    name: `${biome.name} Shrine`,
    position: new THREE.Vector3(biome.x, baseY, biome.z),
    group,
    crystal,
    ringMesh: ring,
  };
}

function createFloatingSignSprite(text, accentHex = '#7c3aed') {
  const w = 320;
  const h = 76;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);
  // Soft frosted pill
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  drawRoundedRect(ctx, 10, 10, w - 20, h - 20, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e1b4b';
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.8, 0.66, 1);
  return sprite;
}

function createSkyBeam(colorHex) {
  const beamGeo = new THREE.CylinderGeometry(0.14, 0.48, 16, 10, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 8.4;
  return beam;
}

function buildAcademyQuestCrystal(stoneMat) {
  const g = new THREE.Group();
  const ax = 3.8;
  const az = 1.4;
  const ay = getTerrainHeight(ax, az);
  g.position.set(ax, ay, az);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 1.02, 0.5, 8), stoneMat);
  base.position.y = 0.25;
  base.castShadow = true;
  base.receiveShadow = true;
  base.userData.isProceduralShrinePart = true;
  g.add(base);

  const crystal = createQuartzCluster(0xfbbf24, 0.92, 0.62);
  crystal.position.y = 0.72;
  g.add(crystal);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.48, 32),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);

  g.add(createSkyBeam(0xfbbf24));

  const sign = createFloatingSignSprite('✨ BC Quest!', '#f59e0b');
  sign.position.y = 3.45;
  g.add(sign);

  return {
    id: 'academy-quest-crystal',
    kind: 'shrine',
    biomeId: 'sanctuary',
    subject: 'next',
    name: 'Academy Quest Crystal',
    position: new THREE.Vector3(ax, ay, az),
    group: g,
    crystal,
    ringMesh: ring,
  };
}

function createCedarBarkTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4e3524';
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * size;
    const w = 2 + Math.random() * 4;
    const shade = 52 + Math.floor(Math.random() * 38);
    ctx.fillStyle = `rgb(${shade + 18}, ${shade}, ${Math.floor(shade * 0.72)})`;
    ctx.fillRect(x, 0, w, size);

    const bShade = 40 + Math.floor(Math.random() * 140);
    bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bCtx.fillRect(x, 0, w, size);
  }
  // Vertical bark fissures
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const h = 18 + Math.random() * 54;
    ctx.fillStyle = 'rgba(28, 16, 10, 0.52)';
    ctx.fillRect(x, y, 1.8, h);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(x, y, 2, h);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createLodgeLogTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  ctx.fillStyle = '#8b522c';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#8c8c8c';
  bCtx.fillRect(0, 0, size, size);

  // Fine organic Western red cedar grain lines
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.085) * 14 + Math.cos(y * 0.21) * 7;
    const r = Math.max(84, Math.min(176, Math.floor(136 + wave)));
    const g = Math.max(46, Math.min(118, Math.floor(82 + wave * 0.62)));
    const b = Math.max(24, Math.min(72, Math.floor(44 + wave * 0.35)));
    ctx.strokeStyle = `rgba(${r},${g},${b},0.65)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.025 + y * 0.05) * 2.4);
    }
    ctx.stroke();

    const bv = Math.max(55, Math.min(205, Math.floor(132 + wave * 2.2)));
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();
  }

  // Subtle cedar knots
  for (let k = 0; k < 6; k++) {
    const kx = 48 + Math.random() * (size - 96);
    const ky = 32 + Math.random() * (size - 64);
    const kr = 6 + Math.random() * 8;
    const grad = ctx.createRadialGradient(kx, ky, 1, kx, ky, kr * 2);
    grad.addColorStop(0, 'rgba(54, 26, 12, 0.85)');
    grad.addColorStop(0.55, 'rgba(84, 44, 20, 0.45)');
    grad.addColorStop(1, 'rgba(136, 82, 44, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(kx, ky, kr * 1.9, kr, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createSoftShadowDiscTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(26, 48, 78, 0.46)');
  grad.addColorStop(0.55, 'rgba(34, 60, 96, 0.22)');
  grad.addColorStop(1, 'rgba(34, 60, 96, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Create an organic drooping spruce bough tier with scalloped irregular branch tips.
 */
function createDroopingBoughGeometry(radius, height, radialSegs = 14, seed = 0) {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const t = 1 - (y + height * 0.5) / height; // 0 = apex, 1 = bottom skirt
    if (t > 0.15) {
      const ang = Math.atan2(z, x);
      const lobe = Math.sin(ang * 5.0 + seed) * 0.18 + Math.cos(ang * 8.0 - seed * 1.4) * 0.10;
      const radialScale = 1 + lobe * t;
      x *= radialScale;
      z *= radialScale;
      // Droop outer branch tips gently downward
      y -= (0.14 + Math.max(0, lobe) * 0.55) * t * height;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create a soft rounded snow pillow geometry resting naturally on top of a spruce tier.
 */
function createSnowPillowGeometry(radius, height, radialSegs = 12, seed = 0) {
  const geo = new THREE.SphereGeometry(radius, radialSegs, 5, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const puff = 1 + Math.sin(ang * 5.0 + seed) * 0.14 + Math.cos(ang * 3.0 - seed) * 0.08;
    x *= puff;
    z *= puff;
    y *= height / radius;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create a sculpted mossy snow-capped granite boulder.
 */
function buildGraniteBoulder(radius, seed, rockMat, snowMat, mossMat) {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n = 1.0
      + Math.sin(x * 2.4 + seed) * 0.16
      + Math.cos(z * 2.9 - seed * 1.3) * 0.14
      + Math.sin(y * 3.1 + seed * 0.7) * 0.10;
    pos.setXYZ(i, x * n * 1.15, y * n * 0.72, z * n);
  }
  geo.computeVertexNormals();
  const rock = new THREE.Mesh(geo, rockMat);
  rock.castShadow = true;
  rock.receiveShadow = true;
  g.add(rock);

  // Rounded snow cap hugging the top face
  const capGeo = createSnowPillowGeometry(radius * 0.92, radius * 0.36, 10, seed);
  const cap = new THREE.Mesh(capGeo, snowMat);
  cap.position.y = radius * 0.36;
  cap.scale.set(1.06, 1.0, 0.92);
  cap.userData.isWinterSnow = true;
  cap.receiveShadow = true;
  g.add(cap);

  // Subtle olive moss patch on sheltered lower flank
  const moss = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.42, 8, 6),
    mossMat
  );
  moss.position.set(radius * 0.52, -radius * 0.08, radius * 0.28);
  moss.scale.set(0.95, 0.52, 0.85);
  g.add(moss);

  return g;
}

/**
 * Helper: Build a handcrafted Whistler-style Cedar Lodge Cabin with
 * stacked rounded cedar logs & notched corners, high-res wood grain,
 * river-stone foundation & chimney, recessed multi-pane glowing windows,
 * thick snow-drifted roof eaves with crystal icicles, porch posts/railings,
 * brass hanging lantern, fairy lights, and curling chimney smoke.
 */
function buildCedarCabin(woodMat, stoneMat) {
  const cabin = new THREE.Group();
  cabin.name = 'SanctuaryCabin';
  const cx = -5.4;
  const cz = -6.0;
  const cy = getTerrainHeight(cx, cz);
  cabin.position.set(cx, cy, cz);
  cabin.rotation.y = 0.52;

  const lodgeTex = createLodgeLogTexture();
  const logMat = new THREE.MeshStandardMaterial({
    color: 0xa86438,
    map: lodgeTex.map,
    bumpMap: lodgeTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.72,
    metalness: 0.03,
  });
  const logEndMat = new THREE.MeshStandardMaterial({
    color: 0xc89566,
    roughness: 0.86,
  });
  const timberDarkMat = new THREE.MeshStandardMaterial({
    color: 0x432616,
    map: lodgeTex.map,
    bumpMap: lodgeTex.bumpMap,
    bumpScale: 0.05,
    roughness: 0.78,
  });
  const shingleTex = createRoofShingleTexture();
  const roofMat = new THREE.MeshStandardMaterial({
    map: shingleTex.map,
    bumpMap: shingleTex.bumpMap,
    bumpScale: 0.09,
    roughness: 0.84,
  });
  const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.64 });
  const icicleMat = new THREE.MeshStandardMaterial({
    color: 0xe6f6ff,
    roughness: 0.08,
    metalness: 0.18,
    envMapIntensity: 1.5,
    transparent: true,
    opacity: 0.84,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    roughness: 0.28,
    metalness: 0.85,
  });

  // River-stone foundation with stepped plinth lip
  const found = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.56, 4.7), stoneMat);
  found.position.y = 0.28;
  found.castShadow = true;
  found.receiveShadow = true;
  cabin.add(found);

  const plinthLip = new THREE.Mesh(new THREE.BoxGeometry(5.96, 0.14, 4.86), stoneMat);
  plinthLip.position.y = 0.54;
  plinthLip.receiveShadow = true;
  cabin.add(plinthLip);

  // Dark interior wall backing so seams between rounded logs look richly chinked
  const chinkCore = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 2.86, 4.0),
    new THREE.MeshStandardMaterial({ color: 0x2d1a0f, roughness: 0.95 })
  );
  chinkCore.position.y = 2.02;
  cabin.add(chinkCore);

  // Stacked horizontal rounded cedar logs with notched protruding corners
  const logR = 0.155;
  const logRows = 10;
  const frontBackGeo = new THREE.CylinderGeometry(logR, logR, 6.08, 12);
  frontBackGeo.rotateZ(Math.PI / 2);
  const sideGeo = new THREE.CylinderGeometry(logR, logR, 4.98, 12);
  sideGeo.rotateX(Math.PI / 2);
  const capGeo = new THREE.CircleGeometry(logR * 0.96, 12);

  for (let r = 0; r < logRows; r++) {
    const ly = 0.72 + r * 0.275;
    // Front & back logs
    for (const lz of [-2.02, 2.02]) {
      const log = new THREE.Mesh(frontBackGeo, logMat);
      log.position.set(0, ly, lz);
      log.castShadow = true;
      log.receiveShadow = true;
      cabin.add(log);
      for (const side of [-1, 1]) {
        const cap = new THREE.Mesh(capGeo, logEndMat);
        cap.position.set(side * 3.042, ly, lz);
        cap.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        cabin.add(cap);
      }
    }
    // Side logs offset by half-course for authentic notched saddle corners
    const sy = ly + 0.135;
    if (sy < 3.4) {
      for (const lx of [-2.56, 2.56]) {
        const sLog = new THREE.Mesh(sideGeo, logMat);
        sLog.position.set(lx, sy, 0);
        sLog.castShadow = true;
        sLog.receiveShadow = true;
        cabin.add(sLog);
        for (const end of [-1, 1]) {
          const cap = new THREE.Mesh(capGeo, logEndMat);
          cap.position.set(lx, sy, end * 2.492);
          cap.rotation.y = end > 0 ? 0 : Math.PI;
          cabin.add(cap);
        }
      }
    }
  }

  // Pitched timber roof with generous Whistler overhang
  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.24, 3.25), roofMat);
  leftSlope.position.set(0, 4.18, -1.12);
  leftSlope.rotation.x = 0.56;
  leftSlope.castShadow = true;
  leftSlope.receiveShadow = true;
  cabin.add(leftSlope);

  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.24, 3.25), roofMat);
  rightSlope.position.set(0, 4.18, 1.12);
  rightSlope.rotation.x = -0.56;
  rightSlope.castShadow = true;
  rightSlope.receiveShadow = true;
  cabin.add(rightSlope);

  // Ridge beam
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(6.75, 0.26, 0.28), timberDarkMat);
  ridgeBeam.position.set(0, 5.06, 0);
  ridgeBeam.castShadow = true;
  cabin.add(ridgeBeam);

  // Sculpted snow-drifted roof pillows overhanging softly at the eaves
  const leftSnow = new THREE.Mesh(new THREE.BoxGeometry(6.68, 0.34, 3.34), snowRoofMat);
  leftSnow.position.set(0, 4.40, -1.16);
  leftSnow.rotation.x = 0.56;
  leftSnow.receiveShadow = true;
  leftSnow.userData.isWinterSnow = true;
  cabin.add(leftSnow);

  const rightSnow = new THREE.Mesh(new THREE.BoxGeometry(6.68, 0.34, 3.34), snowRoofMat);
  rightSnow.position.set(0, 4.40, 1.16);
  rightSnow.rotation.x = -0.56;
  rightSnow.receiveShadow = true;
  rightSnow.userData.isWinterSnow = true;
  cabin.add(rightSnow);

  // Stacked split-firewood rack tucked neatly beside the porch
  const rackGroup = new THREE.Group();
  rackGroup.position.set(-2.35, 0.62, 2.38);
  const fwMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.9 });
  const fwEndMat = new THREE.MeshStandardMaterial({ color: 0xd4a574, roughness: 0.88 });
  const fwGeo = new THREE.CylinderGeometry(0.085, 0.09, 0.58, 7);
  fwGeo.rotateX(Math.PI / 2);
  for (let row = 0; row < 3; row++) {
    const cols = 4 - (row === 2 ? 1 : 0);
    for (let col = 0; col < cols; col++) {
      const fLog = new THREE.Mesh(fwGeo, (row + col) % 2 === 0 ? fwMat : fwEndMat);
      fLog.position.set(col * 0.175 + row * 0.08, row * 0.145, 0);
      fLog.castShadow = true;
      rackGroup.add(fLog);
    }
  }
  cabin.add(rackGroup);

  // Sculpted rounded snow drift rolls along front and back eaves
  const eaveRollGeo = new THREE.CapsuleGeometry(0.18, 6.28, 6, 12);
  eaveRollGeo.rotateZ(Math.PI / 2);
  const frontRoll = new THREE.Mesh(eaveRollGeo, snowRoofMat);
  frontRoll.position.set(0, 3.45, 2.66);
  cabin.add(frontRoll);
  const backRoll = new THREE.Mesh(eaveRollGeo, snowRoofMat);
  backRoll.position.set(0, 3.45, -2.66);
  cabin.add(backRoll);

  // Gleaming translucent crystal icicles hanging from front & back snow eaves
  const icicleGeo = new THREE.ConeGeometry(0.048, 0.42, 7);
  icicleGeo.rotateX(Math.PI);
  for (let i = 0; i < 19; i++) {
    const t = i / 18;
    const ix = -3.0 + t * 6.0;
    const lenScale = 0.55 + Math.abs(Math.sin(i * 2.17)) * 1.15;
    const icFront = new THREE.Mesh(icicleGeo, icicleMat);
    icFront.position.set(ix, 3.30 - (lenScale - 1) * 0.21, 2.74);
    icFront.scale.set(0.85 + Math.abs(Math.cos(i * 1.7)) * 0.3, lenScale, 0.85);
    cabin.add(icFront);

    if (i % 2 === 0) {
      const icBack = new THREE.Mesh(icicleGeo, icicleMat);
      icBack.position.set(ix, 3.30 - (lenScale - 1) * 0.18, -2.74);
      icBack.scale.set(0.8, lenScale * 0.85, 0.8);
      cabin.add(icBack);
    }
  }

  // Timber gable fills
  const gableGeo = new THREE.ConeGeometry(2.05, 1.55, 4);
  const gable = new THREE.Mesh(gableGeo, logMat);
  gable.rotation.y = Math.PI / 4;
  gable.scale.set(2.55, 1.0, 1.44);
  gable.position.y = 4.24;
  cabin.add(gable);

  // Extended Whistler Porch deck + steps + sturdy timber posts + knee braces + railings
  const porch = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.26, 1.75), timberDarkMat);
  porch.position.set(0, 0.46, 2.86);
  porch.castShadow = true;
  porch.receiveShadow = true;
  cabin.add(porch);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.56), timberDarkMat);
  step1.position.set(0, 0.24, 3.92);
  step1.receiveShadow = true;
  cabin.add(step1);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.56), stoneMat);
  step2.position.set(0, 0.08, 4.38);
  step2.receiveShadow = true;
  cabin.add(step2);

  // Front porch eave header beam
  const porchHeader = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 0.22), timberDarkMat);
  porchHeader.position.set(0, 3.04, 3.55);
  porchHeader.castShadow = true;
  cabin.add(porchHeader);

  // Porch posts & diagonal knee braces
  for (const px of [-2.55, -1.08, 1.08, 2.55]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.58, 10), timberDarkMat);
    post.position.set(px, 1.76, 3.55);
    post.castShadow = true;
    cabin.add(post);

    // Decorative diagonal brace on outer posts
    if (Math.abs(px) > 2.0) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.09), timberDarkMat);
      brace.position.set(px - Math.sign(px) * 0.24, 2.74, 3.55);
      brace.rotation.z = Math.sign(px) * 0.72;
      cabin.add(brace);
    }
  }

  // Porch log railings (left & right wings)
  for (const side of [-1, 1]) {
    const rx = side * 1.82;
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.48, 8), logMat);
    topRail.rotation.z = Math.PI / 2;
    topRail.position.set(rx, 1.24, 3.55);
    cabin.add(topRail);
    const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.48, 8), logMat);
    midRail.rotation.z = Math.PI / 2;
    midRail.position.set(rx, 0.88, 3.55);
    cabin.add(midRail);
    for (const bx of [-0.42, 0, 0.42]) {
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 6), timberDarkMat);
      baluster.position.set(rx + bx, 0.9, 3.55);
      cabin.add(baluster);
    }
  }

  // Handcrafted arched-panel timber door with brass handle
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.18, 0.22), timberDarkMat);
  doorFrame.position.set(0, 1.62, 2.14);
  cabin.add(doorFrame);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 2.02, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x6f2812, roughness: 0.58 })
  );
  door.position.set(0, 1.56, 2.21);
  cabin.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), brassMat);
  knob.position.set(0.36, 1.48, 2.31);
  cabin.add(knob);

  // Recessed multi-pane timber window frames with cozy hearth interior texture
  const winTex = createCabinWindowTexture();
  const glowWinMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: 0xffa62b,
    emissiveMap: winTex,
    emissiveIntensity: 1.15,
    roughness: 0.14,
  });
  function addWindow(wx, wy, wz, rotY = 0) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    // Outer deep timber casing
    const casing = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.16, 0.16), timberDarkMat);
    wg.add(casing);
    // Warm recessed glass pane
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.94, 0.08), glowWinMat);
    glass.position.z = 0.05;
    wg.add(glass);
    // Multi-pane mullions
    const mH = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.065, 0.14), timberDarkMat);
    mH.position.z = 0.08;
    wg.add(mH);
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.98, 0.14), timberDarkMat);
    mV.position.z = 0.08;
    wg.add(mV);
    // Projecting timber sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.09, 0.28), timberDarkMat);
    sill.position.set(0, -0.58, 0.06);
    wg.add(sill);
    cabin.add(wg);
  }
  addWindow(-1.68, 2.1, 2.17, 0);
  addWindow(1.68, 2.1, 2.17, 0);
  addWindow(2.68, 2.1, 0, Math.PI / 2);
  addWindow(-2.68, 2.1, 0.4, -Math.PI / 2);

  // Glowing brass hanging porch lantern suspended from front header beam
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0.76, 2.74, 3.55);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 6), brassMat);
  chain.position.y = 0.14;
  lanternGroup.add(chain);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 6), brassMat);
  cap.position.y = 0.0;
  lanternGroup.add(cap);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.09, 0.24, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffb347,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    })
  );
  core.position.y = -0.18;
  lanternGroup.add(core);
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.06, 6), brassMat);
  basePlate.position.y = -0.32;
  lanternGroup.add(basePlate);
  cabin.add(lanternGroup);

  // Twinkling fairy lights along front eave
  const fairyLights = [];
  const lightColors = [0xfef08a, 0xf9a8d4, 0x7dd3fc, 0x6ee7b7];
  const bulbGeo = new THREE.SphereGeometry(0.08, 8, 8);
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const lx = -2.6 + t * 5.2;
    const sag = Math.sin(t * Math.PI) * 0.18;
    const bulbMat = new THREE.MeshBasicMaterial({ color: lightColors[i % lightColors.length] });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(lx, 2.98 - sag, 3.68);
    bulb.userData.keepOnGLB = true;
    cabin.add(bulb);
    fairyLights.push({ mesh: bulb, phase: i * 0.9 });
  }

  // Cobblestone chimney with stone cap + curling soft translucent smoke puffs
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.92, 3.1, 0.92), stoneMat);
  chimney.position.set(-1.7, 4.7, -1.2);
  chimney.castShadow = true;
  cabin.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 1.12), stoneMat);
  chimneyCap.position.set(-1.7, 6.28, -1.2);
  cabin.add(chimneyCap);

  const smokePuffs = [];
  const smokeTex = createSmokePuffTexture();
  for (let i = 0; i < 7; i++) {
    const puffMat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: 0xedf4fb,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const puff = new THREE.Sprite(puffMat);
    puff.position.set(-1.7, 6.5 + i * 0.52, -1.2);
    puff.scale.setScalar(0.95);
    puff.userData.keepOnGLB = true;
    cabin.add(puff);
    smokePuffs.push({ mesh: puff, offset: i / 7 });
  }

  return { group: cabin, fairyLights, smokePuffs, worldPos: new THREE.Vector3(cx, cy + 2.5, cz) };
}

/**
 * Procedural painted unicorn-magic mural texture lining the curved inside walls
 * of the circular stable (prancing unicorns, rainbows, stars, moons & hearts).
 */
function createUnicornMagicWallTexture() {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Soft magical twilight-lavender upper wall gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  bg.addColorStop(0, '#312e81');
  bg.addColorStop(0.55, '#6d28d9');
  bg.addColorStop(1, '#c084fc');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H * 0.72);

  // Warm honey cedar wainscoting along lower third
  const woodGrad = ctx.createLinearGradient(0, H * 0.72, 0, H);
  woodGrad.addColorStop(0, '#854d27');
  woodGrad.addColorStop(1, '#5c341e');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, H * 0.72, W, H * 0.28);
  ctx.strokeStyle = '#3b2112';
  ctx.lineWidth = 4;
  for (let x = 0; x < W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, H * 0.72);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  // Golden trim rail separating mural and wood
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, H * 0.705, W, 10);

  // Flowing pastel aurora ribbons
  const ribbonCols = ['rgba(45,212,191,0.34)', 'rgba(244,114,182,0.34)', 'rgba(253,224,71,0.28)'];
  ribbonCols.forEach((col, ri) => {
    ctx.beginPath();
    ctx.moveTo(0, 90 + ri * 28);
    ctx.bezierCurveTo(W * 0.28, 30 + ri * 24, W * 0.65, 165 + ri * 22, W, 90 + ri * 28);
    ctx.strokeStyle = col;
    ctx.lineWidth = 22;
    ctx.stroke();
  });

  // Sweeping pastel rainbow arcs
  const rbCols = ['#f43f5e', '#fb923c', '#facc15', '#34d399', '#38bdf8', '#a855f7'];
  function drawRainbow(cx, cy, rBase) {
    rbCols.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(cx, cy, rBase - i * 11, Math.PI, 0, false);
      ctx.strokeStyle = col;
      ctx.lineWidth = 10;
      ctx.stroke();
    });
  }
  drawRainbow(256, 355, 175);
  drawRainbow(768, 355, 175);

  // Glowing 4-point sparkle stars
  function drawSparkle(x, y, r, col = '#fef08a') {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
    ctx.closePath();
    ctx.fill();
  }
  const starPts = [
    [68, 66, 22], [160, 118, 15], [340, 62, 20], [450, 130, 16],
    [512, 72, 28], [600, 128, 16], [700, 60, 22], [860, 108, 18],
    [955, 68, 22], [118, 210, 14], [412, 215, 14], [642, 212, 15], [910, 218, 14],
  ];
  starPts.forEach(([sx, sy, sr], idx) => drawSparkle(sx, sy, sr, idx % 3 === 0 ? '#fde047' : '#f8fafc'));

  // Crescent moons
  function drawMoon(mx, my, r) {
    ctx.save();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath();
    ctx.arc(mx + r * 0.36, my - r * 0.12, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  drawMoon(512, 178, 34);

  // Cute magical painted unicorn silhouettes with rainbow manes & glowing horns
  function drawUnicornMural(ux, uy, flip = 1) {
    ctx.save();
    ctx.translate(ux, uy);
    ctx.scale(flip, 1);

    // Rainbow mane swirls
    ['#f472b6', '#facc15', '#38bdf8', '#a855f7'].forEach((mc, i) => {
      ctx.beginPath();
      ctx.moveTo(22, -62 + i * 13);
      ctx.quadraticCurveTo(-18, -56 + i * 12, -30, -32 + i * 14);
      ctx.strokeStyle = mc;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.stroke();
    });

    // Flowing rainbow tail
    ['#ec4899', '#fde047', '#2dd4bf'].forEach((tc, i) => {
      ctx.beginPath();
      ctx.moveTo(-58, -10 + i * 8);
      ctx.quadraticCurveTo(-102, -4 + i * 14, -92, 48 + i * 8);
      ctx.strokeStyle = tc;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.stroke();
    });

    // White prancing unicorn body + neck + head + legs
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 8, 56, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(32, 24); ctx.lineTo(48, 72);
    ctx.moveTo(14, 28); ctx.lineTo(20, 74);
    ctx.moveTo(-26, 26); ctx.lineTo(-42, 74);
    ctx.moveTo(-40, 24); ctx.lineTo(-22, 72);
    ctx.stroke();
    // Golden hooves
    ctx.fillStyle = '#facc15';
    [[48, 74], [20, 76], [-42, 76], [-22, 74]].forEach(([hx, hy]) => {
      ctx.beginPath();
      ctx.arc(hx, hy, 8, 0, Math.PI * 2);
      ctx.fill();
    });
    // Neck & head
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(22, -4);
    ctx.quadraticCurveTo(32, -58, 56, -72);
    ctx.lineTo(74, -52);
    ctx.quadraticCurveTo(54, -28, 46, 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(68, -62, 24, 15, 0.35, 0, Math.PI * 2);
    ctx.fill();
    // Cute eye
    ctx.fillStyle = '#312e81';
    ctx.beginPath();
    ctx.arc(70, -65, 3.6, 0, Math.PI * 2);
    ctx.fill();
    // Glowing golden spiral horn
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(64, -76);
    ctx.lineTo(94, -124);
    ctx.lineTo(76, -72);
    ctx.closePath();
    ctx.fill();
    // Magic heart mark on flank
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(-18, 6, 7, 0, Math.PI * 2);
    ctx.arc(-8, 6, 7, 0, Math.PI * 2);
    ctx.moveTo(-24, 9);
    ctx.lineTo(-13, 22);
    ctx.lineTo(-2, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  drawUnicornMural(256, 275, 1);
  drawUnicornMural(768, 275, -1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/**
 * Procedural circular woven star-and-rainbow rug for inside the Magic Stable.
 */
function createStableRugTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;

  const rings = [
    [252, '#7c3aed'],
    [228, '#ec4899'],
    [200, '#f472b6'],
    [172, '#fde047'],
    [142, '#5eead4'],
    [110, '#c084fc'],
    [72, '#fdf4ff'],
  ];
  rings.forEach(([r, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Golden centerpiece star
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 54 : 24;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Helper: Build a walkable Circular Magic Unicorn Stable right where the old stable stood.
 * Features an arched auto-opening double door, cut-away conical roof, glowing unicorn magic
 * wall murals, woven star rug, 5 radial numbered stalls, and indoor Feed/Brush stations.
 */
function buildUnicornStable(woodMat) {
  const stable = new THREE.Group();
  stable.name = 'UnicornStable';
  const sx = 8.0;
  const sz = -7.2;
  const rotY = -0.38;
  const radius = 5.2;
  const wallH = 3.15;
  const doorHalfAngle = 0.39; // ~44° opening -> ~3.9m wide arched doorway at +Z
  const sy = getTerrainHeight(sx, sz);
  stable.position.set(sx, sy, sz);
  stable.rotation.y = rotY;

  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x4a2a18, roughness: 0.88 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.24 });
  const hayTex = createHayTexture();
  const hayMat = new THREE.MeshStandardMaterial({ map: hayTex, roughness: 0.92 });
  const strawBedMat = new THREE.MeshStandardMaterial({ color: 0xe6be5c, map: hayTex, roughness: 0.95 });
  const muralTex = createUnicornMagicWallTexture();
  const rugTex = createStableRugTexture();

  // Circular cedar floor + woven magic star carpet
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.35, 5.45, 0.16, 36), woodMat);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  stable.add(floor);

  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 32),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.9 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.175;
  rug.receiveShadow = true;
  rug.userData.keepOnGLB = true;
  stable.add(rug);

  // Outer cedar wall shell + inner glowing unicorn-magic mural wall
  const thetaLen = Math.PI * 2 - doorHalfAngle * 2;
  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.06, radius + 0.06, wallH, 28, 1, true, doorHalfAngle, thetaLen),
    woodMat
  );
  outerWall.position.y = wallH * 0.5 + 0.12;
  outerWall.castShadow = true;
  outerWall.receiveShadow = true;
  stable.add(outerWall);

  const innerMuralMat = new THREE.MeshStandardMaterial({
    map: muralTex,
    emissive: 0xffffff,
    emissiveMap: muralTex,
    emissiveIntensity: 0.26,
    roughness: 0.72,
    side: THREE.BackSide,
  });
  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 0.14, radius - 0.14, wallH - 0.04, 28, 1, true, doorHalfAngle, thetaLen),
    innerMuralMat
  );
  innerWall.position.y = wallH * 0.5 + 0.12;
  innerWall.userData.keepOnGLB = true;
  stable.add(innerWall);

  // Top timber rim cap so cut-away wall top looks finished when roof hides
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.16, radius + 0.08, 28, 1, doorHalfAngle, thetaLen),
    darkTrimMat
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = wallH + 0.12;
  stable.add(rim);

  // Exterior pilasters + glowing star medallions around the circular wall
  for (let i = 0; i < 6; i++) {
    const a = doorHalfAngle + 0.35 + (i / 5) * (thetaLen - 0.7);
    const px = Math.sin(a) * (radius + 0.12);
    const pz = Math.cos(a) * (radius + 0.12);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, 0.22), darkTrimMat);
    pil.position.set(px, wallH * 0.5 + 0.12, pz);
    pil.rotation.y = a;
    pil.castShadow = true;
    stable.add(pil);

    if (i === 1 || i === 3 || i === 4) {
      const med = new THREE.Mesh(
        new THREE.CircleGeometry(0.56, 16),
        new THREE.MeshBasicMaterial({ color: i === 3 ? 0xfde047 : 0xf472b6, side: THREE.DoubleSide })
      );
      med.position.set(Math.sin(a) * (radius + 0.16), 2.15, Math.cos(a) * (radius + 0.16));
      med.rotation.y = a;
      stable.add(med);
    }
  }

  // Grand arched doorway frame at local +Z (angle 0)
  const doorZ = radius * Math.cos(doorHalfAngle); // ~4.81
  const doorHalfW = radius * Math.sin(doorHalfAngle); // ~1.98
  for (const sxOff of [-doorHalfW, doorHalfW]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH + 0.2, 0.36), darkTrimMat);
    post.position.set(sxOff, wallH * 0.5 + 0.12, doorZ);
    post.castShadow = true;
    stable.add(post);
  }
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(doorHalfW, 0.2, 8, 22, Math.PI),
    darkTrimMat
  );
  arch.position.set(0, 2.25, doorZ);
  stable.add(arch);

  const apexStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldMat);
  apexStar.position.set(0, 4.35, doorZ + 0.15);
  stable.add(apexStar);

  // Two hinged auto-opening arched double doors
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.55 });
  const doorLPivot = new THREE.Group();
  doorLPivot.position.set(-doorHalfW + 0.14, 0.16, doorZ + 0.04);
  const doorL = new THREE.Mesh(new THREE.BoxGeometry(doorHalfW - 0.18, 2.08, 0.14), doorMat);
  doorL.position.set((doorHalfW - 0.18) * 0.5, 1.04, 0);
  doorL.castShadow = true;
  const handleL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), goldMat);
  handleL.position.set(doorHalfW - 0.36, 1.02, 0.1);
  doorLPivot.add(doorL, handleL);
  doorLPivot.userData.keepOnGLB = true;
  stable.add(doorLPivot);

  const doorRPivot = new THREE.Group();
  doorRPivot.position.set(doorHalfW - 0.14, 0.16, doorZ + 0.04);
  const doorR = new THREE.Mesh(new THREE.BoxGeometry(doorHalfW - 0.18, 2.08, 0.14), doorMat);
  doorR.position.set(-(doorHalfW - 0.18) * 0.5, 1.04, 0);
  doorR.castShadow = true;
  const handleR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), goldMat);
  handleR.position.set(-(doorHalfW - 0.36), 1.02, 0.1);
  doorRPivot.add(doorR, handleR);
  doorRPivot.userData.keepOnGLB = true;
  stable.add(doorRPivot);

  // Cut-away Conical Barn Roof (hides automatically when player walks inside!)
  const roofGroup = new THREE.Group();
  roofGroup.name = 'StableCutawayRoof';
  const roofCone = new THREE.Mesh(
    new THREE.ConeGeometry(6.0, 2.85, 28),
    new THREE.MeshStandardMaterial({ color: 0x5c341e, roughness: 0.85 })
  );
  roofCone.position.y = wallH + 1.48;
  roofCone.castShadow = true;
  roofGroup.add(roofCone);

  const roofSnow = new THREE.Mesh(
    new THREE.ConeGeometry(5.6, 2.35, 28),
    new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.72 })
  );
  roofSnow.position.y = wallH + 1.85;
  roofSnow.userData.isWinterSnow = true;
  roofGroup.add(roofSnow);

  const cupola = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.72, 0.9, 12),
    darkTrimMat
  );
  cupola.position.y = wallH + 2.85;
  roofGroup.add(cupola);
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), goldMat);
  finial.position.y = wallH + 3.6;
  roofGroup.add(finial);
  roofGroup.userData.keepOnGLB = true;
  stable.add(roofGroup);

  // 5 Radial Numbered Unicorn Stalls arranged inside along the curved back wall
  const stallAnglesDeg = [-106, -53, 0, 53, 106];
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);
  const stalls = [];
  const dividerLocalBoxes = [];

  stallAnglesDeg.forEach((deg, idx) => {
    const rad = (deg * Math.PI) / 180;
    // Angle 0 points straight to -Z (back of barn)
    const lx = Math.sin(rad) * 3.55;
    const lz = -Math.cos(rad) * 3.55;
    const stallGroup = new THREE.Group();
    stallGroup.position.set(lx, 0.16, lz);
    // Face inward toward the center star rug
    stallGroup.rotation.y = -rad;

    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 2.05), strawBedMat);
    bed.position.y = 0.04;
    bed.receiveShadow = true;
    stallGroup.add(bed);

    const bale = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.4, 0.52), hayMat);
    bale.position.set(idx % 2 === 0 ? -0.45 : 0.45, 0.24, -0.78);
    bale.castShadow = true;
    stallGroup.add(bale);

    const plaqueTex = createNumberTexture(String(idx + 1));
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.52),
      new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide })
    );
    plaque.position.set(0, 2.15, -1.25);
    plaque.userData.keepOnGLB = true;
    stallGroup.add(plaque);
    stallGroup.userData.keepOnGLB = true;
    stable.add(stallGroup);

    const wx = sx + lx * cosR + lz * sinR;
    const wz = sz - lx * sinR + lz * cosR;
    const inwardYaw = rotY - rad;
    stalls.push({
      index: idx,
      num: idx + 1,
      x: wx,
      y: getTerrainHeight(wx, wz),
      z: wz,
      yaw: inwardYaw,
    });
  });

  // 4 thin radial wooden divider rails between the 5 stalls
  [-79.5, -26.5, 26.5, 79.5].forEach((deg) => {
    const rad = (deg * Math.PI) / 180;
    const dx = Math.sin(rad) * 3.65;
    const dz = -Math.cos(rad) * 3.65;
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 2.05), woodMat);
    div.position.set(dx, 0.72, dz);
    div.rotation.y = -rad;
    div.castShadow = true;
    stable.add(div);
    dividerLocalBoxes.push({ x: dx, z: dz, rot: -rad });
  });

  // Indoor Care Stations: 🍎 Feed Station (left) & 🪮 Brush Station (right)
  const feedStationGroup = new THREE.Group();
  feedStationGroup.name = 'StableFeedStation';
  feedStationGroup.position.set(-3.15, 0.16, 2.45);
  const fTable = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 0.72), woodMat);
  fTable.position.y = 0.275;
  fTable.castShadow = true;
  feedStationGroup.add(fTable);
  const appleMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 });
  const appleGeo = new THREE.SphereGeometry(0.13, 10, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ap = new THREE.Mesh(appleGeo, appleMat);
    ap.position.set(Math.cos(a) * 0.24, 0.64 + (i % 2) * 0.06, Math.sin(a) * 0.18);
    feedStationGroup.add(ap);
  }
  const feedSign = createFloatingSignSprite('🍎 Feed Here', '#dc2626');
  feedSign.scale.set(2.1, 0.5, 1);
  feedSign.position.set(0, 1.55, 0);
  feedSign.userData.keepOnGLB = true;
  feedStationGroup.add(feedSign);
  feedStationGroup.traverse((c) => {
    c.userData.kind = 'stableFeed';
    c.userData.biomeId = 'sanctuary';
  });
  feedStationGroup.userData.keepOnGLB = true;
  stable.add(feedStationGroup);

  const brushStationGroup = new THREE.Group();
  brushStationGroup.name = 'StableBrushStation';
  brushStationGroup.position.set(3.15, 0.16, 2.45);
  const bTable = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 0.72), woodMat);
  bTable.position.y = 0.275;
  bTable.castShadow = true;
  brushStationGroup.add(bTable);
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.1), goldMat);
  mirrorFrame.position.set(0, 1.0, -0.18);
  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.78),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide })
  );
  mirrorGlass.position.set(0, 1.0, -0.12);
  brushStationGroup.add(mirrorFrame, mirrorGlass);
  const brushSign = createFloatingSignSprite('🪮 Brush Here', '#7c3aed');
  brushSign.scale.set(2.1, 0.5, 1);
  brushSign.position.set(0, 1.95, 0);
  brushSign.userData.keepOnGLB = true;
  brushStationGroup.add(brushSign);
  brushStationGroup.traverse((c) => {
    c.userData.kind = 'stableBrush';
    c.userData.biomeId = 'sanctuary';
  });
  brushStationGroup.userData.keepOnGLB = true;
  stable.add(brushStationGroup);

  // Crystal Drinking Trough tucked cleanly inside left wall
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.44, 0.58), woodMat);
  trough.position.set(-3.9, 0.36, 0.85);
  trough.rotation.y = Math.PI / 2 - 0.25;
  trough.castShadow = true;
  stable.add(trough);

  const troughWaterMat = createClearPoolWaterMaterial({
    shallowColor: 0x38bdf8,
    deepColor: 0x0e4f6e,
    opacity: 0.88,
    causticStrength: 0.35,
    rippleScale: 4.5,
  });
  const troughWater = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.42), troughWaterMat);
  troughWater.rotation.x = -Math.PI / 2;
  troughWater.rotation.z = -(Math.PI / 2 - 0.25);
  troughWater.position.set(-3.9, 0.59, 0.85);
  troughWater.userData.keepOnGLB = true;
  stable.add(troughWater);

  // Main floating sign above entrance (always visible outside roofGroup)
  const stableSign = createFloatingSignSprite('🦄 Magic Unicorn Stable', '#9333ea');
  stableSign.position.set(0, 4.95, doorZ + 0.15);
  stableSign.userData.keepOnGLB = true;
  stable.add(stableSign);

  const toWorld = (lx, lz) => new THREE.Vector3(
    sx + lx * cosR + lz * sinR,
    getTerrainHeight(sx + lx * cosR + lz * sinR, sz - lx * sinR + lz * cosR),
    sz - lx * sinR + lz * cosR
  );

  return {
    group: stable,
    roofGroup,
    doorLPivot,
    doorRPivot,
    waterMat: troughWaterMat,
    center: new THREE.Vector3(sx, sy, sz),
    doorway: toWorld(0, doorZ + 0.55),
    doorInner: toWorld(0, doorZ - 1.25),
    feedPos: toWorld(-3.15, 2.45),
    brushPos: toWorld(3.15, 2.45),
    feedStationGroup,
    brushStationGroup,
    dividerLocalBoxes,
    doorHalfAngle,
    radius,
    rotY,
    stalls,
  };
}

/**
 * Helper: Build cozy Rider Campsite right next to the 5-Stall Stable
 * with 2 A-frame tents, 2 plush sleeping bags, stone campfire ring & benches.
 */
function buildRiderCampsite(woodMat, boulderRockMat) {
  const camp = new THREE.Group();
  camp.name = 'RiderCampsite';
  const cx = 16.4;
  const cz = -9.6;
  const rotY = -0.82;
  const cy = getTerrainHeight(cx, cz);
  camp.position.set(cx, cy, cz);
  camp.rotation.y = rotY;

  function makeTent(tx, tz, tintHex) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const body = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 1.95, 4),
      new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.78 })
    );
    body.scale.set(1.05, 1.0, 1.35);
    body.rotation.y = Math.PI / 4;
    body.position.y = 0.96;
    body.castShadow = true;
    body.receiveShadow = true;
    tg.add(body);

    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 1.08),
      new THREE.MeshBasicMaterial({ color: 0x1e1b4b, side: THREE.DoubleSide })
    );
    door.position.set(0, 0.56, 0.95);
    tg.add(door);

    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 0.78, 4),
      new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.72 })
    );
    cap.scale.set(1.05, 1.0, 1.35);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 1.66;
    cap.userData.isWinterSnow = true;
    tg.add(cap);
    return tg;
  }

  camp.add(makeTent(-1.6, -1.4, 0x0d9488));
  camp.add(makeTent(1.7, -1.3, 0xdb2777));

  // 2 plush Rider Sleeping Bags with fluffy pillows right beside the campfire
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const bagDefs = [
    { x: -0.95, z: 0.45, color: 0xec4899 },
    { x: 1.05, z: 0.55, color: 0x38bdf8 },
  ];
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);
  const sleepSpots = [];
  bagDefs.forEach((bd) => {
    const bg = new THREE.Group();
    bg.position.set(bd.x, 0.06, bd.z);
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.12, 1.82),
      new THREE.MeshStandardMaterial({ color: bd.color, roughness: 0.86 })
    );
    mat.receiveShadow = true;
    mat.castShadow = true;
    bg.add(mat);

    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.42), pillowMat);
    pillow.position.set(0, 0.1, -0.68);
    pillow.castShadow = true;
    bg.add(pillow);
    camp.add(bg);

    const wx = cx + bd.x * cosR + bd.z * sinR;
    const wz = cz - bd.x * sinR + bd.z * cosR;
    sleepSpots.push({
      x: wx,
      y: getTerrainHeight(wx, wz),
      z: wz,
      yaw: rotY,
    });
  });

  // Crackling Campfire Stone Ring
  const fireGroup = new THREE.Group();
  fireGroup.position.set(0.05, 0, 1.55);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), boulderRockMat);
    st.position.set(Math.cos(a) * 0.65, 0.12, Math.sin(a) * 0.65);
    st.scale.set(1.15, 0.72, 1.0);
    st.castShadow = true;
    fireGroup.add(st);
  }
  const ember = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 12),
    new THREE.MeshBasicMaterial({ color: 0x7c2d12 })
  );
  ember.rotation.x = -Math.PI / 2;
  ember.position.y = 0.04;
  fireGroup.add(ember);

  for (const ang of [0.3, -0.8, 1.3]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.78, 7), woodMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = ang;
    log.position.y = 0.14;
    fireGroup.add(log);
  }

  const flames = [];
  const flameSpecs = [
    { x: 0, z: 0, r: 0.24, h: 0.72, color: 0xf97316, phase: 0.0 },
    { x: -0.14, z: 0.08, r: 0.16, h: 0.52, color: 0xfacc15, phase: 2.1 },
    { x: 0.14, z: -0.06, r: 0.15, h: 0.48, color: 0xfde047, phase: 4.0 },
  ];
  flameSpecs.forEach((fs) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(fs.r, fs.h, 7),
      new THREE.MeshBasicMaterial({ color: fs.color, transparent: true, opacity: 0.92 })
    );
    cone.position.set(fs.x, 0.18 + fs.h * 0.45, fs.z);
    fireGroup.add(cone);
    flames.push({ mesh: cone, baseY: cone.position.y, phase: fs.phase });
  });
  camp.add(fireGroup);

  // 2 cozy cedar log benches framing the campfire
  for (const bx of [-1.45, 1.55]) {
    const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.45, 8), woodMat);
    bench.rotation.z = Math.PI / 2;
    bench.rotation.y = bx < 0 ? 0.55 : -0.55;
    bench.position.set(bx, 0.22, 2.05);
    bench.castShadow = true;
    camp.add(bench);
  }

  // Camp lantern post
  const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.1, 7), woodMat);
  lPost.position.set(-2.2, 1.05, 1.15);
  camp.add(lPost);
  const lGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe49e })
  );
  lGlow.position.set(-2.2, 2.18, 1.15);
  camp.add(lGlow);

  const campSign = createFloatingSignSprite('⛺ Rider Campsite', '#d97706');
  campSign.position.set(0, 3.25, -0.4);
  camp.add(campSign);

  return {
    group: camp,
    center: new THREE.Vector3(cx, cy, cz),
    rotY,
    sleepSpots,
    flames,
  };
}

/**
 * Helper: Build Sanctuary Magic Crystal Fountain with animated water jets & spire.
 */
function buildCrystalFountain(stoneMat) {
  const f = new THREE.Group();
  f.name = 'CrystalFountain';
  const fx = 0;
  const fz = -2.2;
  const fy = getTerrainHeight(fx, fz);
  f.position.set(fx, fy, fz);

  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 0.55, 16), stoneMat);
  basin.position.y = 0.275;
  basin.castShadow = true;
  basin.receiveShadow = true;
  f.add(basin);

  const poolMat = createClearPoolWaterMaterial({
    shallowColor: 0x22d3ee,
    deepColor: 0x0a536c,
    opacity: 0.84,
    causticStrength: 0.55,
    rippleScale: 3.2,
  });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.92, 28), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.56;
  f.add(pool);

  const spire = createQuartzCluster(0xc084fc, 0.92, 0.52);
  spire.position.y = 0.62;
  f.add(spire);

  // Animated water jet droplets orbiting outward in arcs
  const jetDrops = [];
  const dropGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.62 });
  for (let i = 0; i < 16; i++) {
    const drop = new THREE.Mesh(dropGeo, dropMat);
    drop.scale.set(0.85, 1.35, 0.85);
    f.add(drop);
    jetDrops.push({ mesh: drop, angle: (i / 16) * Math.PI * 2, phase: (i % 4) * 0.25 });
  }

  return { group: f, spire, jetDrops, waterMat: poolMat };
}

/**
 * Helper: Build a Wardrobe Crystal pedestal in the Sanctuary plaza.
 */
function buildWardrobeCrystal(stoneMat) {
  const g = new THREE.Group();
  const wx = 6.6;
  const wz = 2.4;
  const wy = getTerrainHeight(wx, wz);
  g.position.set(wx, wy, wz);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.45, 8), stoneMat);
  base.position.y = 0.225;
  base.castShadow = true;
  base.receiveShadow = true;
  base.userData.isProceduralShrinePart = true;
  g.add(base);

  const mirror = createQuartzCluster(0xf472b6, 0.82, 0.48);
  mirror.position.y = 0.72;
  g.add(mirror);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.3, 28),
    new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);

  const sign = createFloatingSignSprite('🎨 Style Mirror', '#db2777');
  sign.position.y = 3.0;
  g.add(sign);

  return {
    id: 'wardrobe-crystal',
    kind: 'customizer',
    biomeId: 'sanctuary',
    name: 'Wardrobe Crystal',
    position: new THREE.Vector3(wx, wy, wz),
    group: g,
    crystal: mirror,
    ringMesh: ring,
  };
}

/**
 * Create all biomes, landmarks, instanced pines, gates, collectables, and helpers.
 */
export function createBiomes(scene) {
  const group = new THREE.Group();
  group.name = 'UnicornIslandBiomes';
  scene.add(group);

  const woodTex = createWoodTexture();
  const stoneTex = createStoneTexture();

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.82,
    metalness: 0.04,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.05,
    roughness: 0.88,
    metalness: 0.05,
  });

  const interactables = [];
  const interactableMeshes = [];
  const colliders = [];
  const shrines = [];
  const gates = {};
  const collectables = [];
  const droppedApples = new Map();
  let appleSeq = 1;

  function addCircleCollider(x, z, r) {
    colliders.push({ type: 'circle', x, z, r });
  }
  function addBoxCollider(x, z, hx, hz, rotY = 0) {
    colliders.push({ type: 'box', x, z, hx, hz, rotY });
  }
  function addArcWallCollider(x, z, radius, thickness, rotY, doorHalfAngle) {
    colliders.push({ type: 'arcWall', x, z, radius, thickness, rotY, doorHalfAngle });
  }
  function addLocalBox(baseX, baseZ, rotY, localX, localZ, hx, hz) {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const wx = baseX + localX * cos + localZ * sin;
    const wz = baseZ - localX * sin + localZ * cos;
    addBoxCollider(wx, wz, hx, hz, rotY);
  }
  function addLocalCircle(baseX, baseZ, rotY, localX, localZ, r) {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const wx = baseX + localX * cos + localZ * sin;
    const wz = baseZ - localX * sin + localZ * cos;
    addCircleCollider(wx, wz, r);
  }

  // --- 1. SANCTUARY (0,0) ---
  const cabin = buildCedarCabin(woodMat, stoneMat);
  group.add(cabin.group);
  // Cabin solid walls + porch zone
  addBoxCollider(-5.4, -6.0, 3.05, 2.55, 0.52);
  addLocalBox(-5.4, -6.0, 0.52, 0, 2.86, 2.85, 0.92);

  const stable = buildUnicornStable(woodMat);
  stable.group.traverse((c) => {
    if (!c.userData?.kind) {
      c.userData.kind = 'stableRest';
      c.userData.biomeId = 'sanctuary';
    }
  });
  group.add(stable.group);
  interactableMeshes.push(stable.group);
  interactables.push({
    id: 'stable-rest',
    kind: 'stableRest',
    biomeId: 'sanctuary',
    name: 'Magic Unicorn Stable',
    position: stable.doorway.clone(),
    radius: 4.0,
  });
  interactables.push({
    id: 'stable-feed',
    kind: 'stableFeed',
    biomeId: 'sanctuary',
    name: 'Stable Feed Station',
    position: stable.feedPos.clone(),
    radius: 2.3,
  });
  interactables.push({
    id: 'stable-brush',
    kind: 'stableBrush',
    biomeId: 'sanctuary',
    name: 'Stable Brush Station',
    position: stable.brushPos.clone(),
    radius: 2.3,
  });
  // Circular Stable gapless perimeter arcWall + solid doorway jamb posts
  addArcWallCollider(stable.center.x, stable.center.z, stable.radius - 0.04, 0.28, stable.rotY, stable.doorHalfAngle);
  const stableDoorZ = stable.radius * Math.cos(stable.doorHalfAngle);
  const stableDoorHalfW = stable.radius * Math.sin(stable.doorHalfAngle);
  addLocalCircle(stable.center.x, stable.center.z, stable.rotY, -stableDoorHalfW, stableDoorZ, 0.24);
  addLocalCircle(stable.center.x, stable.center.z, stable.rotY, stableDoorHalfW, stableDoorZ, 0.24);
  // Thin radial stall dividers between stalls 1–5
  const stCos = Math.cos(stable.rotY);
  const stSin = Math.sin(stable.rotY);
  stable.dividerLocalBoxes.forEach((d) => {
    const wx = stable.center.x + d.x * stCos + d.z * stSin;
    const wz = stable.center.z - d.x * stSin + d.z * stCos;
    addBoxCollider(wx, wz, 0.09, 1.02, stable.rotY + d.rot);
  });
  // Indoor Care Stations & Crystal Drinking Trough colliders
  addLocalBox(stable.center.x, stable.center.z, stable.rotY, -3.15, 2.45, 0.68, 0.38);
  addLocalBox(stable.center.x, stable.center.z, stable.rotY, 3.15, 2.45, 0.68, 0.38);
  const trWx = stable.center.x + (-3.9) * stCos + 0.85 * stSin;
  const trWz = stable.center.z - (-3.9) * stSin + 0.85 * stCos;
  addBoxCollider(trWx, trWz, 0.68, 0.30, stable.rotY + Math.PI / 2 - 0.25);

  const fountain = buildCrystalFountain(stoneMat);
  const bondSign = createFloatingSignSprite('🌈 Bond Mission', '#9333ea');
  bondSign.position.y = 3.2;
  fountain.group.add(bondSign);
  fountain.group.traverse((c) => {
    c.userData.kind = 'bondMission';
    c.userData.biomeId = 'sanctuary';
  });
  group.add(fountain.group);
  interactableMeshes.push(fountain.group);
  interactables.push({
    id: 'bond-fountain',
    kind: 'bondMission',
    biomeId: 'sanctuary',
    name: 'Rainbow Bond Fountain',
    position: new THREE.Vector3(0, getTerrainHeight(0, -2.2), -2.2),
    radius: 3.9,
  });
  addCircleCollider(0, -2.2, 2.38);

  // Shared granite boulder materials (used by Campsite, Sanctuary Pond & island boulders)
  const graniteTex = createGraniteTexture();
  const boulderRockMat = new THREE.MeshStandardMaterial({
    map: graniteTex.map,
    bumpMap: graniteTex.bumpMap,
    bumpScale: 0.12,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: false,
  });

  // Adjacent Rider Campsite right next to Stall 5
  const campsite = buildRiderCampsite(woodMat, boulderRockMat);
  campsite.group.traverse((c) => {
    c.userData.kind = 'campsiteRest';
    c.userData.biomeId = 'sanctuary';
  });
  group.add(campsite.group);
  interactableMeshes.push(campsite.group);
  interactables.push({
    id: 'campsite-rest',
    kind: 'campsiteRest',
    biomeId: 'sanctuary',
    name: 'Rider Campsite',
    position: campsite.center.clone(),
    radius: 4.6,
  });
  addLocalCircle(campsite.center.x, campsite.center.z, campsite.rotY, -1.6, -1.4, 1.05);
  addLocalCircle(campsite.center.x, campsite.center.z, campsite.rotY, 1.7, -1.3, 1.05);
  addLocalCircle(campsite.center.x, campsite.center.z, campsite.rotY, 0.05, 1.55, 0.72);
  const boulderSnowMat = new THREE.MeshStandardMaterial({
    color: 0xf0f6fc,
    roughness: 0.64,
    metalness: 0.02,
  });
  const sanctuaryPond = buildSanctuaryPond(stoneMat, boulderRockMat, boulderSnowMat);
  group.add(sanctuaryPond.group);
  // Keep players out of deep pond basin so they walk along the snowy shore
  addCircleCollider(SANCTUARY_POND.x - 0.9, SANCTUARY_POND.z, 1.72);
  addCircleCollider(SANCTUARY_POND.x + 0.9, SANCTUARY_POND.z, 1.72);

  // Sanctuary Academy Quest Crystal — front-and-center BC Curriculum starter beacon!
  const academyCrystal = buildAcademyQuestCrystal(stoneMat);
  academyCrystal.group.traverse((c) => {
    c.userData.kind = 'shrine';
    c.userData.biomeId = 'sanctuary';
    c.userData.subject = 'next';
  });
  group.add(academyCrystal.group);
  shrines.push(academyCrystal);
  interactableMeshes.push(academyCrystal.group);
  interactables.push({
    id: academyCrystal.id,
    kind: 'shrine',
    biomeId: 'sanctuary',
    subject: 'next',
    name: academyCrystal.name,
    position: academyCrystal.position,
    radius: 3.6,
  });
  addCircleCollider(academyCrystal.position.x, academyCrystal.position.z, 1.12);

  const wardrobe = buildWardrobeCrystal(stoneMat);
  wardrobe.group.traverse((c) => {
    c.userData.kind = 'customizer';
    c.userData.biomeId = 'sanctuary';
  });
  group.add(wardrobe.group);
  interactableMeshes.push(wardrobe.group);
  interactables.push({
    id: wardrobe.id,
    kind: 'customizer',
    biomeId: 'sanctuary',
    name: wardrobe.name,
    position: wardrobe.position,
    radius: 2.8,
  });
  addCircleCollider(wardrobe.position.x, wardrobe.position.z, 1.05);

  // --- 2. MATH MEADOW (-26, 12) ---
  const meadowBiome = BIOMES.find((b) => b.id === 'meadow');
  const mathShrine = buildQuestShrine(meadowBiome, stoneMat);
  mathShrine.group.traverse((c) => {
    c.userData.kind = 'shrine';
    c.userData.biomeId = meadowBiome.id;
    c.userData.subject = meadowBiome.subject;
  });
  group.add(mathShrine.group);
  shrines.push(mathShrine);
  interactableMeshes.push(mathShrine.group);
  interactables.push({
    id: mathShrine.id,
    kind: 'shrine',
    biomeId: meadowBiome.id,
    subject: meadowBiome.subject,
    name: mathShrine.name,
    position: mathShrine.position,
    radius: 3.1,
  });
  addCircleCollider(meadowBiome.x, meadowBiome.z, 1.42);

  // Glowing golden number monoliths
  const monolithLabels = ['1', '2', '3', '5', '10'];
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.65,
  });
  monolithLabels.forEach((lbl, i) => {
    const angle = Math.PI * 0.72 + (i / (monolithLabels.length - 1)) * Math.PI * 0.9;
    const mx = meadowBiome.x + Math.cos(angle) * 5.8;
    const mz = meadowBiome.z + Math.sin(angle) * 5.8;
    const my = getTerrainHeight(mx, mz);

    const mono = new THREE.Group();
    mono.position.set(mx, my, mz);
    mono.lookAt(meadowBiome.x, my, meadowBiome.z);

    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.35 + (i % 2) * 0.4, 0.42),
      goldTrimMat
    );
    pillar.position.y = 1.25;
    pillar.castShadow = true;
    mono.add(pillar);

    const faceTex = createNumberTexture(lbl);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.86),
      new THREE.MeshBasicMaterial({ map: faceTex })
    );
    face.position.set(0, 1.55, 0.22);
    mono.add(face);
    group.add(mono);
    addBoxCollider(mx, mz, 0.65, 0.35, Math.atan2(meadowBiome.x - mx, meadowBiome.z - mz));
  });

  // Cozy Canadian Cocoa Stand with red/white striped awning
  const cocoaStand = new THREE.Group();
  const csx = meadowBiome.x + 4.8;
  const csz = meadowBiome.z + 3.6;
  cocoaStand.position.set(csx, getTerrainHeight(csx, csz), csz);
  cocoaStand.rotation.y = -0.6;
  addBoxCollider(csx, csz, 1.45, 0.65, -0.6);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 1.15), woodMat);
  counter.position.y = 0.525;
  counter.castShadow = true;
  cocoaStand.add(counter);
  for (const px of [-1.25, 1.25]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 0.14), woodMat);
    p.position.set(px, 1.2, -0.45);
    p.castShadow = true;
    cocoaStand.add(p);
  }
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(3.15, 0.14, 1.85),
    new THREE.MeshStandardMaterial({ map: createStripedAwningTexture(), roughness: 0.7 })
  );
  awning.position.set(0, 2.35, 0.15);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  cocoaStand.add(awning);
  group.add(cocoaStand);

  // --- 3. STARLIGHT STORY WOODS (28, 10) ---
  const woodsBiome = BIOMES.find((b) => b.id === 'woods');
  const storyShrine = buildQuestShrine(woodsBiome, stoneMat);
  storyShrine.group.traverse((c) => {
    c.userData.kind = 'shrine';
    c.userData.biomeId = woodsBiome.id;
    c.userData.subject = woodsBiome.subject;
  });
  group.add(storyShrine.group);
  shrines.push(storyShrine);
  interactableMeshes.push(storyShrine.group);
  interactables.push({
    id: storyShrine.id,
    kind: 'shrine',
    biomeId: woodsBiome.id,
    subject: woodsBiome.subject,
    name: storyShrine.name,
    position: storyShrine.position,
    radius: 3.1,
  });
  addCircleCollider(woodsBiome.x, woodsBiome.z, 1.42);

  // Giant luminous Storybook Cedar Tree with hanging lanterns
  const treeGroup = new THREE.Group();
  const tx = woodsBiome.x + 3.4;
  const tz = woodsBiome.z - 4.2;
  treeGroup.position.set(tx, getTerrainHeight(tx, tz), tz);
  addCircleCollider(tx, tz, 1.55);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.45, 5.2, 10), woodMat);
  trunk.position.y = 2.6;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  const foliageColors = [0x047857, 0x059669, 0x10b981];
  foliageColors.forEach((col, i) => {
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(4.2 - i * 0.85, 3.2 - i * 0.3, 10),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: 0x064e3b,
        emissiveIntensity: 0.28,
        roughness: 0.72,
      })
    );
    canopy.position.y = 5.0 + i * 2.05;
    canopy.castShadow = true;
    treeGroup.add(canopy);
  });

  // Hanging glowing lanterns
  const lanterns = [];
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.5,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * 3.1, 4.15, Math.sin(a) * 3.1);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6), woodMat);
    cord.position.y = -0.32;
    pivot.add(cord);
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lanternMat);
    bulb.position.y = -0.7;
    pivot.add(bulb);
    treeGroup.add(pivot);
    lanterns.push({ pivot, phase: i * 1.1 });
  }
  group.add(treeGroup);

  // Cozy log benches facing Story Shrine
  for (const offset of [-3.4, 3.4]) {
    const bx = woodsBiome.x + offset;
    const bz = woodsBiome.z + 3.2;
    const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.4, 8), woodMat);
    bench.rotation.z = Math.PI / 2;
    bench.rotation.y = offset < 0 ? 0.55 : -0.55;
    bench.position.set(bx, getTerrainHeight(bx, bz) + 0.32, bz);
    bench.castShadow = true;
    bench.receiveShadow = true;
    group.add(bench);
  }

  // --- 4. GLACIER SCIENCE PEAKS (-22, -28) ---
  const glacierBiome = BIOMES.find((b) => b.id === 'glacier');
  const scienceShrine = buildQuestShrine(glacierBiome, stoneMat);
  scienceShrine.group.traverse((c) => {
    c.userData.kind = 'shrine';
    c.userData.biomeId = glacierBiome.id;
    c.userData.subject = glacierBiome.subject;
  });
  group.add(scienceShrine.group);
  shrines.push(scienceShrine);
  interactableMeshes.push(scienceShrine.group);
  interactables.push({
    id: scienceShrine.id,
    kind: 'shrine',
    biomeId: glacierBiome.id,
    subject: glacierBiome.subject,
    name: scienceShrine.name,
    position: scienceShrine.position,
    radius: 3.1,
  });
  addCircleCollider(glacierBiome.x, glacierBiome.z, 1.42);

  // Translucent glacial blue ice crystal clusters
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    roughness: 0.1,
    metalness: 0.18,
    envMapIntensity: 1.4,
    transparent: true,
    opacity: 0.78,
  });
  const crystalOffsets = [
    [-4.8, -3.5, 1.3], [-6.0, -2.2, 0.9], [5.2, -3.0, 1.2],
    [6.1, -1.5, 0.85], [-4.5, 4.2, 1.0],
  ];
  crystalOffsets.forEach(([ox, oz, s], idx) => {
    const px = glacierBiome.x + ox;
    const pz = glacierBiome.z + oz;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.62 * s, 3.2 * s, 6), iceMat);
    shard.position.set(px, getTerrainHeight(px, pz) + 1.3 * s, pz);
    shard.rotation.set(Math.sin(idx) * 0.18, idx * 0.9, Math.cos(idx) * 0.16);
    shard.castShadow = true;
    group.add(shard);
  });

  // Animated Realistic Waterfall Ribbon splashing into crystal-clear plunge pool
  const waterfallMat = createRealisticWaterfallMaterial();
  const wfX = glacierBiome.x - 1.2;
  const wfZ = glacierBiome.z - 6.8;
  const wfY = getTerrainHeight(wfX, wfZ);

  const cliff = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 2.8), stoneMat);
  cliff.position.set(wfX, wfY + 2.2, wfZ - 1.1);
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  group.add(cliff);
  addBoxCollider(wfX, wfZ - 1.1, 2.85, 1.45, 0);

  const wfRibbon = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.8), waterfallMat);
  wfRibbon.position.set(wfX, wfY + 2.35, wfZ + 0.36);
  group.add(wfRibbon);

  const wfPoolMat = createClearPoolWaterMaterial({
    shallowColor: 0x22d3ee,
    deepColor: 0x0a4962,
    opacity: 0.86,
    causticStrength: 0.55,
    rippleScale: 2.6,
  });
  const wfPool = new THREE.Mesh(new THREE.CircleGeometry(2.65, 28), wfPoolMat);
  wfPool.rotation.x = -Math.PI / 2;
  wfPool.position.set(wfX, wfY + 0.08, wfZ + 2.1);
  group.add(wfPool);

  // Bubbling thermal spring with realistic clear water & steam puffs
  const spX = glacierBiome.x + 4.8;
  const spZ = glacierBiome.z + 2.8;
  const spY = getTerrainHeight(spX, spZ);
  const springRim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.28, 8, 18), stoneMat);
  springRim.rotation.x = Math.PI / 2;
  springRim.position.set(spX, spY + 0.12, spZ);
  group.add(springRim);
  addCircleCollider(spX, spZ, 1.75);
  const springWaterMat = createClearPoolWaterMaterial({
    shallowColor: 0x2dd4bf,
    deepColor: 0x0d5c63,
    opacity: 0.88,
    causticStrength: 0.42,
    rippleScale: 3.4,
  });
  const springWater = new THREE.Mesh(new THREE.CircleGeometry(1.38, 24), springWaterMat);
  springWater.rotation.x = -Math.PI / 2;
  springWater.position.set(spX, spY + 0.16, spZ);
  group.add(springWater);

  const steamPuffs = [];
  for (let i = 0; i < 4; i++) {
    const sm = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.42 })
    );
    sm.position.set(spX + Math.sin(i * 2) * 0.4, spY + 0.4 + i * 0.4, spZ);
    group.add(sm);
    steamPuffs.push({ mesh: sm, baseX: spX + Math.sin(i * 2) * 0.4, baseY: spY + 0.35, baseZ: spZ, offset: i / 4 });
  }

  // --- 5. CRYSTAL SUMMIT (24, -30) ---
  const summitBiome = BIOMES.find((b) => b.id === 'summit');
  const worldShrine = buildQuestShrine(summitBiome, stoneMat);
  worldShrine.group.traverse((c) => {
    c.userData.kind = 'shrine';
    c.userData.biomeId = summitBiome.id;
    c.userData.subject = summitBiome.subject;
  });
  group.add(worldShrine.group);
  shrines.push(worldShrine);
  interactableMeshes.push(worldShrine.group);
  interactables.push({
    id: worldShrine.id,
    kind: 'shrine',
    biomeId: summitBiome.id,
    subject: summitBiome.subject,
    name: worldShrine.name,
    position: worldShrine.position,
    radius: 3.1,
  });
  addCircleCollider(summitBiome.x, summitBiome.z, 1.42);

  // Crystal Pavilion
  const pavGroup = new THREE.Group();
  const pvX = summitBiome.x;
  const pvZ = summitBiome.z;
  const pvY = getTerrainHeight(pvX, pvZ);
  pavGroup.position.set(pvX, pvY, pvZ);

  const pavColMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    roughness: 0.16,
    metalness: 0.2,
    envMapIntensity: 1.35,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.2, 8), pavColMat);
    col.position.set(Math.cos(a) * 4.4, 2.1, Math.sin(a) * 4.4);
    col.castShadow = true;
    pavGroup.add(col);
    addCircleCollider(pvX + Math.cos(a) * 4.4, pvZ + Math.sin(a) * 4.4, 0.34);
  }
  const pavRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.4, 0.24, 10, 32),
    new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xc026d3,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.4,
    })
  );
  pavRing.rotation.x = Math.PI / 2;
  pavRing.position.y = 4.2;
  pavGroup.add(pavRing);
  group.add(pavGroup);

  // Elevated Rainbow Sky-Bridge arch
  const bridgeColors = [0xf43f5e, 0xfbbf24, 0x34d399, 0x38bdf8, 0xa855f7];
  bridgeColors.forEach((col, i) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(5.6, 0.14, 8, 36, Math.PI),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.82 })
    );
    arc.position.set(pvX + 3.2, pvY + 0.1, pvZ - 5.2 + i * 0.24);
    arc.rotation.y = -0.35;
    group.add(arc);
  });

  // Respectful Inukshuk stone landmark
  const ikX = summitBiome.x - 5.6;
  const ikZ = summitBiome.z + 2.8;
  const ikY = getTerrainHeight(ikX, ikZ);
  const inukshuk = new THREE.Group();
  inukshuk.position.set(ikX, ikY, ikZ);
  inukshuk.rotation.y = 0.5;
  addCircleCollider(ikX, ikZ, 1.05);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.38), stoneMat);
  legL.position.set(-0.34, 0.42, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.38), stoneMat);
  legR.position.set(0.34, 0.42, 0);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.58, 0.42), stoneMat);
  torso.position.set(0, 1.12, 0);
  const arms = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.34, 0.34), stoneMat);
  arms.position.set(0, 1.56, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.36), stoneMat);
  head.position.set(0, 1.98, 0);
  inukshuk.add(legL, legR, torso, arms, head);
  inukshuk.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  group.add(inukshuk);

  // Cedar Canoe Dock extending toward the northern cove
  const dock = new THREE.Group();
  const dkX = summitBiome.x + 8.5;
  const dkZ = summitBiome.z - 8.5;
  const dkY = getTerrainHeight(dkX, dkZ);
  dock.position.set(dkX, Math.max(dkY, 0.12), dkZ);
  dock.rotation.y = -0.78;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 6.2), woodMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  dock.add(deck);
  for (const px of [-1.05, 1.05]) {
    for (const pz of [-2.2, 0.0, 2.2]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.4, 8), woodMat);
      piling.position.set(px, -0.5, pz);
      dock.add(piling);
    }
  }
  // Stylized cedar canoe resting alongside dock
  const canoe = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 2.6, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.55 })
  );
  canoe.rotation.z = Math.PI / 2;
  canoe.rotation.y = Math.PI / 2;
  canoe.scale.set(1.0, 0.58, 1.0);
  canoe.position.set(2.0, -0.3, 1.2);
  dock.add(canoe);
  group.add(dock);

  // --- 5b. TINKER TIMBER WORKSHOP (-36, -10) — ADST & Coding ---
  const tinkerBiome = BIOMES.find((b) => b.id === 'tinker');
  const adstShrine = buildQuestShrine(tinkerBiome, stoneMat);
  adstShrine.group.traverse((c) => {
    c.userData.kind = 'shrine';
    c.userData.biomeId = tinkerBiome.id;
    c.userData.subject = tinkerBiome.subject;
  });
  group.add(adstShrine.group);
  shrines.push(adstShrine);
  interactableMeshes.push(adstShrine.group);
  interactables.push({
    id: adstShrine.id,
    kind: 'shrine',
    biomeId: tinkerBiome.id,
    subject: tinkerBiome.subject,
    name: adstShrine.name,
    position: adstShrine.position,
    radius: 3.1,
  });
  addCircleCollider(tinkerBiome.x, tinkerBiome.z, 1.42);

  // Cedar inventor's workbench + spinning wooden windmill tower
  const wkBench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 1.2), woodMat);
  const wkBx = tinkerBiome.x - 4.2;
  const wkBz = tinkerBiome.z - 2.2;
  wkBench.position.set(wkBx, getTerrainHeight(wkBx, wkBz) + 0.5, wkBz);
  wkBench.rotation.y = 0.4;
  wkBench.castShadow = true;
  group.add(wkBench);
  addBoxCollider(wkBx, wkBz, 1.45, 0.65, 0.4);

  const millX = tinkerBiome.x + 4.4;
  const millZ = tinkerBiome.z - 3.6;
  const millY = getTerrainHeight(millX, millZ);
  const millTower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 4.2, 6), woodMat);
  millTower.position.set(millX, millY + 2.1, millZ);
  millTower.castShadow = true;
  group.add(millTower);
  addCircleCollider(millX, millZ, 0.95);
  const gearRotor = new THREE.Group();
  gearRotor.position.set(millX, millY + 3.6, millZ + 0.58);
  const millBladeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.75, 0.1), millBladeMat);
    blade.rotation.z = (i / 4) * Math.PI * 2;
    blade.position.set(Math.sin(blade.rotation.z) * -0.85, Math.cos(blade.rotation.z) * 0.85, 0);
    gearRotor.add(blade);
  }
  group.add(gearRotor);

  // --- 5c. RAINBOW WELLNESS GLADE (34, -12) — Arts, Music & PHE ---
  const gladeBiome = BIOMES.find((b) => b.id === 'glade');
  const artsShrine = buildQuestShrine(gladeBiome, stoneMat);
  artsShrine.group.traverse((c) => {
    c.userData.kind = 'shrine';
    c.userData.biomeId = gladeBiome.id;
    c.userData.subject = gladeBiome.subject;
  });
  group.add(artsShrine.group);
  shrines.push(artsShrine);
  interactableMeshes.push(artsShrine.group);
  interactables.push({
    id: artsShrine.id,
    kind: 'shrine',
    biomeId: gladeBiome.id,
    subject: gladeBiome.subject,
    name: artsShrine.name,
    position: artsShrine.position,
    radius: 3.1,
  });
  addCircleCollider(gladeBiome.x, gladeBiome.z, 1.42);

  // Musical Rainbow Chime Arch
  const chimeColors = [0xf43f5e, 0xf97316, 0xfacc15, 0x34d399, 0x38bdf8, 0xa855f7];
  const chX = gladeBiome.x - 3.6;
  const chZ = gladeBiome.z - 2.8;
  const chY = getTerrainHeight(chX, chZ);
  const chimeGroup = new THREE.Group();
  chimeGroup.position.set(chX, chY, chZ);
  chimeGroup.rotation.y = -0.35;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 0.2), woodMat);
  bar.position.y = 3.2;
  chimeGroup.add(bar);
  for (const px of [-1.75, 1.75]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 3.2, 8), woodMat);
    p.position.set(px, 1.6, 0);
    p.castShadow = true;
    chimeGroup.add(p);
  }
  chimeColors.forEach((col, i) => {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 1.2 + i * 0.22, 8),
      new THREE.MeshStandardMaterial({ color: col, metalness: 0.72, roughness: 0.22 })
    );
    pipe.position.set(-1.15 + i * 0.46, 2.35 - i * 0.1, 0);
    chimeGroup.add(pipe);
  });
  group.add(chimeGroup);
  addLocalCircle(chX, chZ, -0.35, -1.75, 0, 0.25);
  addLocalCircle(chX, chZ, -0.35, 1.75, 0, 0.25);

  // --- 6. DENSE INSTANCED BC SPRUCE/FIR FORESTS + TRAILHEAD SIGNPOSTS ---
  const MINI_GAME_CLEAR_SPOTS = [
    // South Valley Race course checkpoints
    { x: 0, z: 30, r: 6.2 },
    { x: 14, z: 32, r: 6.2 },
    { x: 21, z: 44, r: 6.2 },
    { x: 13, z: 56, r: 6.2 },
    { x: 0, z: 59, r: 6.2 },
    { x: -13, z: 56, r: 6.2 },
    { x: -21, z: 44, r: 6.2 },
    { x: -14, z: 32, r: 6.2 },
    // Rainbow Sky-Hoops course around Sunbeam Meadow Valley
    { x: -36, z: 29, r: 5.5 },
    { x: -42, z: 36, r: 5.5 },
    { x: -50, z: 47, r: 5.5 },
    { x: -62, z: 46, r: 5.5 },
    { x: -68, z: 36, r: 5.5 },
    { x: -65, z: 24, r: 5.5 },
    { x: -52, z: 20, r: 5.5 },
    { x: -41, z: 22, r: 5.5 },
    // Falling Starlight Catch Canyon Bowl
    { x: 0, z: -38, r: 11.2 },
    { x: 0, z: -28, r: 5.2 },
    // Rainbow Melody Steps Clearing
    { x: 22, z: -3, r: 6.5 },
    { x: 17, z: -2, r: 4.2 },
    // Blossom Rush Flower Garden
    { x: 18, z: 19, r: 11.2 },
    { x: 12, z: 16, r: 4.5 },
    // 5-Stall Circular Magic Stable & Adjacent Rider Campsite
    { x: 8.0, z: -7.2, r: 6.8 },
    { x: 16.4, z: -9.6, r: 5.0 },
    // Dress-to-Impress Runway Stage, Rainbow Sky-Tower Obby & Door-Run Sky-Bridge
    { x: -5, z: 44, r: 9.5 },
    { x: 9.5, z: 45, r: 8.5 },
    { x: -10, z: 72, r: 8.0 },
    { x: 0, z: 72, r: 8.0 },
    { x: 10, z: 72, r: 8.0 },
  ];

  function isInsideMiniGameZone(x, z, pad = 0) {
    for (let i = 0; i < MINI_GAME_CLEAR_SPOTS.length; i++) {
      const s = MINI_GAME_CLEAR_SPOTS[i];
      if (Math.hypot(x - s.x, z - s.z) < s.r + pad) return true;
    }
    return false;
  }

  // Rustic Wooden Trailhead Signposts at major crossroads
  const signposts = [
    { x: -8.2, z: 7.8, rotY: 0.72, label: '↙ Sunbeam · ← Timber' },
    { x: 4.0, z: -11.5, rotY: -0.05, label: '↑ Glacier & Summit' },
    { x: 11.2, z: 3.8, rotY: -1.12, label: '→ Woods · ↗ Glade' },
    { x: 3.6, z: -33.2, rotY: 0.0, label: '↖ Glacier · ↗ Summit' },
  ];
  signposts.forEach((sp) => {
    const sy = getTerrainHeight(sp.x, sp.z);
    const postGroup = new THREE.Group();
    postGroup.position.set(sp.x, sy, sp.z);
    postGroup.rotation.y = sp.rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.5, 7), woodMat);
    pole.position.y = 1.25;
    pole.castShadow = true;
    postGroup.add(pole);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.12), woodMat);
    board.position.set(0.22, 2.1, 0);
    board.rotation.z = 0.04;
    board.castShadow = true;
    postGroup.add(board);
    const tag = createFloatingSignSprite(sp.label, '#7c3aed');
    tag.scale.set(3.2, 0.68, 1);
    tag.position.set(0, 2.95, 0);
    postGroup.add(tag);
    group.add(postGroup);
    addCircleCollider(sp.x, sp.z, 0.28);
  });

  const pinePositions = [];
  const goldenAngle = 2.3999632;

  function tryAddPine(px, pz, scale, phase) {
    const r = Math.hypot(px, pz);
    const coastR = getCoastRadius(Math.atan2(pz, px));
    if (r < 12.2 || r > coastR - 9.5) return;
    if (isInsideMiniGameZone(px, pz, 0.5)) return;
    for (const b of BIOMES) {
      if (Math.hypot(px - b.x, pz - b.z) < 11.2) return;
    }
    const trail = getTrailInfo(px, pz);
    if (trail.dist < 4.1) return;
    const py = getTerrainHeight(px, pz);
    if (py < 0.45 || py > 13.5) return;
    const slope = Math.hypot(
      getTerrainHeight(px + 1.0, pz) - py,
      getTerrainHeight(px, pz + 1.0) - py
    );
    if (slope > 0.62) return;
    pinePositions.push({ x: px, y: py, z: pz, scale, phase });
  }

  for (let i = 0; i < 460; i++) {
    const rad = 12.5 + Math.sqrt(i / 460) * 92.0;
    const ang = i * goldenAngle;
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad;
    tryAddPine(px, pz, 0.85 + (i % 5) * 0.2, i * 0.7);
  }

  // Extra dense spruce framing directly flanking the mountain/forest trails
  WORLD_TRAILS.forEach((tr, ti) => {
    for (let s = 0; s < tr.points.length - 1; s++) {
      const a = tr.points[s];
      const b = tr.points[s + 1];
      const segLen = Math.hypot(b.x - a.x, b.z - a.z);
      const dx = (b.x - a.x) / (segLen || 1);
      const dz = (b.z - a.z) / (segLen || 1);
      const px = -dz;
      const pz = dx;
      const count = Math.max(1, Math.floor(segLen / 9.5));
      for (let k = 0; k < count; k++) {
        const frac = (k + 0.5) / count;
        const bx = a.x + (b.x - a.x) * frac;
        const bz = a.z + (b.z - a.z) * frac;
        for (const side of [-1, 1]) {
          const offset = 5.6 + ((k * 7 + ti * 3 + (side > 0 ? 1 : 0)) % 4) * 1.1;
          tryAddPine(bx + px * side * offset, bz + pz * side * offset, 0.9 + ((k + ti) % 4) * 0.18, (k + ti) * 1.3);
        }
      }
    }
  });

  const barkTex = createCedarBarkTexture();
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x6e4f3a,
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.12,
    roughness: 0.92,
  });
  const boughTex = createSpruceBoughTexture();
  const spruceDarkMat = new THREE.MeshStandardMaterial({
    map: boughTex.map,
    color: 0xbdd8c6,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.86,
  });
  const spruceMidMat = new THREE.MeshStandardMaterial({
    map: boughTex.map,
    color: 0xd6eada,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.84,
  });
  const snowPillowMat = boulderSnowMat;
  const shadowDiscTex = createSoftShadowDiscTexture();
  const shadowDiscMat = new THREE.MeshBasicMaterial({
    map: shadowDiscTex,
    transparent: true,
    depthWrite: false,
  });

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.30, 2.2, 8);
  const shadowDiscGeo = new THREE.CircleGeometry(2.15, 16);
  shadowDiscGeo.rotateX(-Math.PI / 2);

  // 6 irregular organic drooping bough tiers + matching snow pillows
  const tierDefs = [
    { y: 1.75, r: 1.85, h: 1.45, mat: spruceDarkMat, pillowR: 1.15, pillowH: 0.34, seed: 0.4 },
    { y: 2.55, r: 1.58, h: 1.38, mat: spruceDarkMat, pillowR: 0.98, pillowH: 0.30, seed: 1.7 },
    { y: 3.30, r: 1.32, h: 1.30, mat: spruceMidMat, pillowR: 0.82, pillowH: 0.28, seed: 2.9 },
    { y: 4.00, r: 1.06, h: 1.22, mat: spruceMidMat, pillowR: 0.66, pillowH: 0.25, seed: 4.2 },
    { y: 4.65, r: 0.78, h: 1.12, mat: spruceMidMat, pillowR: 0.48, pillowH: 0.22, seed: 5.5 },
    { y: 5.28, r: 0.48, h: 1.02, mat: spruceMidMat, pillowR: 0.30, pillowH: 0.20, seed: 6.8 },
  ];

  const pineCount = pinePositions.length;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, pineCount);
  const shadowInst = new THREE.InstancedMesh(shadowDiscGeo, shadowDiscMat, pineCount);
  const castForestShadow = !getDeviceProfile().lowPowerTier;
  trunkInst.castShadow = castForestShadow;
  trunkInst.receiveShadow = true;

  const tierInsts = tierDefs.map((t) => {
    const geo = createDroopingBoughGeometry(t.r, t.h, 14, t.seed);
    const mesh = new THREE.InstancedMesh(geo, t.mat, pineCount);
    mesh.castShadow = castForestShadow;
    mesh.receiveShadow = true;
    return mesh;
  });

  const pillowInsts = tierDefs.map((t) => {
    const geo = createSnowPillowGeometry(t.pillowR, t.pillowH, 12, t.seed);
    const mesh = new THREE.InstancedMesh(geo, snowPillowMat, pineCount);
    mesh.receiveShadow = true;
    mesh.userData.isWinterSnow = true;
    return mesh;
  });

  const dummy = new THREE.Object3D();
  pinePositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 0.04, p.z);
    dummy.rotation.set(0, p.phase, 0);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    shadowInst.setMatrixAt(idx, dummy.matrix);
    addCircleCollider(p.x, p.z, 0.44 * p.scale);

    dummy.position.set(p.x, p.y + 1.05 * p.scale, p.z);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    tierDefs.forEach((t, ti) => {
      const twist = p.phase + ti * 0.85;
      dummy.position.set(p.x, p.y + t.y * p.scale, p.z);
      dummy.rotation.set(0, twist, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      tierInsts[ti].setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, p.y + (t.y + t.h * 0.24) * p.scale, p.z);
      dummy.rotation.set(0, twist + 0.4, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      pillowInsts[ti].setMatrixAt(idx, dummy.matrix);
    });
  });

  group.add(shadowInst, trunkInst, ...tierInsts, ...pillowInsts);

  // --- 6b. MOSSY SNOW-CAPPED GRANITE BOULDERS ---
  const boulderMossMat = new THREE.MeshStandardMaterial({
    color: 0x3b593c,
    roughness: 0.94,
  });
  const boulderPlacements = [
    [-8.6, -3.8, 0.92, 0.3],
    [-8.2, -8.4, 1.15, 1.4],
    [8.8, -6.2, 0.84, 2.5],
    [-12.2, 4.2, 1.05, 3.6],
    [11.8, 3.4, 0.78, 4.7],
    [meadowBiome.x + 8.5, meadowBiome.z + 6.5, 1.25, 5.1],
    [meadowBiome.x - 8.2, meadowBiome.z + 5.2, 1.05, 6.2],
    [woodsBiome.x - 7.4, woodsBiome.z + 6.8, 1.1, 7.3],
    [woodsBiome.x + 8.2, woodsBiome.z - 5.2, 1.32, 8.4],
    [glacierBiome.x + 7.2, glacierBiome.z + 5.5, 1.22, 9.5],
    [glacierBiome.x - 8.0, glacierBiome.z - 4.4, 1.45, 10.6],
    [summitBiome.x - 7.2, summitBiome.z + 5.2, 1.08, 11.7],
    [summitBiome.x + 8.0, summitBiome.z + 4.8, 1.28, 12.8],
    [tinkerBiome.x + 7.6, tinkerBiome.z + 5.4, 1.16, 13.5],
    [gladeBiome.x - 7.8, gladeBiome.z + 5.6, 1.12, 14.2],
  ];
  const boulderRefs = [];
  boulderPlacements.forEach(([bx, bz, br, seed]) => {
    if (isInsideMiniGameZone(bx, bz, br * 0.6)) return;
    if (getTrailInfo(bx, bz).dist < 4.2) return;
    const by = getTerrainHeight(bx, bz);
    if (by < 0.35) return;
    const boulder = buildGraniteBoulder(br, seed, boulderRockMat, snowPillowMat, boulderMossMat);
    boulder.position.set(bx, by + br * 0.28, bz);
    boulder.rotation.y = seed * 0.9;
    group.add(boulder);
    boulderRefs.push({ group: boulder, radius: br, seed });
    addCircleCollider(bx, bz, br * 1.08);
  });

  // --- 7b. SUNNY WORLD WILDFLOWER MEADOWS (2 InstancedMesh draws, hidden in winter) ---
  const sunnyWildflowersGroup = new THREE.Group();
  sunnyWildflowersGroup.name = 'SunnyWildflowers';
  sunnyWildflowersGroup.visible = false;
  const flowerCenters = [
    { x: 0, z: 2.5, r: 16, count: 48 },
    { x: meadowBiome.x, z: meadowBiome.z, r: 17, count: 42 },
    { x: woodsBiome.x, z: woodsBiome.z, r: 14, count: 24 },
    { x: gladeBiome.x, z: gladeBiome.z, r: 15, count: 32 },
    { x: tinkerBiome.x, z: tinkerBiome.z, r: 13, count: 18 },
    { x: summitBiome.x, z: summitBiome.z, r: 13, count: 18 },
  ];
  const flowerCoords = [];
  for (let ci = 0; ci < flowerCenters.length; ci++) {
    const fc = flowerCenters[ci];
    for (let k = 0; k < fc.count; k++) {
      const ang = (k / fc.count) * Math.PI * 2 + ci * 1.13 + Math.sin(k * 3.7) * 0.4;
      const dist = 3.6 + Math.abs(Math.sin(k * 2.3 + ci)) * (fc.r - 3.6);
      const fx = fc.x + Math.cos(ang) * dist;
      const fz = fc.z + Math.sin(ang) * dist;
      // Skip pond, trails, and mini-game zones
      const pDx = (fx - SANCTUARY_POND.x) / (SANCTUARY_POND.rx + 0.6);
      const pDz = (fz - SANCTUARY_POND.z) / (SANCTUARY_POND.rz + 0.6);
      if (Math.hypot(pDx, pDz) < 1.15) continue;
      if (getTrailInfo(fx, fz).dist < 3.8) continue;
      if (Math.hypot(fx - (-4.2), fz - (-5.2)) < 4.4) continue;
      const fy = getTerrainHeight(fx, fz);
      if (fy < 0.4) continue;
      flowerCoords.push({ x: fx, y: fy, z: fz, s: 0.78 + Math.abs(Math.cos(k * 4.1)) * 0.55, ci, k });
    }
  }
  if (flowerCoords.length > 0) {
    const stemGeo = new THREE.CylinderGeometry(0.018, 0.025, 0.34, 5);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f9142, roughness: 0.8 });
    const blossomGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const blossomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const stemInst = new THREE.InstancedMesh(stemGeo, stemMat, flowerCoords.length);
    const blossomInst = new THREE.InstancedMesh(blossomGeo, blossomMat, flowerCoords.length);
    const fPalette = [0xfacc15, 0xf472b6, 0xa855f7, 0xfffbeb, 0x38bdf8, 0xfb923c];
    const fDummy = new THREE.Object3D();
    const fCol = new THREE.Color();
    flowerCoords.forEach((fl, i) => {
      fDummy.position.set(fl.x, fl.y + 0.16 * fl.s, fl.z);
      fDummy.rotation.set(Math.sin(fl.k) * 0.14, fl.k * 0.7, Math.cos(fl.k) * 0.14);
      fDummy.scale.set(fl.s, fl.s, fl.s);
      fDummy.updateMatrix();
      stemInst.setMatrixAt(i, fDummy.matrix);

      fDummy.position.set(fl.x, fl.y + 0.34 * fl.s, fl.z);
      fDummy.scale.set(fl.s * 1.15, fl.s * 0.58, fl.s * 1.15);
      fDummy.updateMatrix();
      blossomInst.setMatrixAt(i, fDummy.matrix);

      fCol.setHex(fPalette[(fl.ci + fl.k) % fPalette.length]);
      blossomInst.setColorAt(i, fCol);
    });
    if (blossomInst.instanceColor) blossomInst.instanceColor.needsUpdate = true;
    sunnyWildflowersGroup.add(stemInst, blossomInst);
    group.add(sunnyWildflowersGroup);
  }

  // --- 7c. LUSH FLOWERING BUSHES ACROSS UNICORN ISLAND (4 InstancedMesh draws, visible in both seasons) ---
  const bushPositions = [];
  function tryAddBush(bx, bz, scale = 1.0, seed = 0, force = false) {
    if (!force) {
      const pDx = (bx - SANCTUARY_POND.x) / (SANCTUARY_POND.rx + 0.8);
      const pDz = (bz - SANCTUARY_POND.z) / (SANCTUARY_POND.rz + 0.8);
      if (Math.hypot(pDx, pDz) < 1.15) return;
      if (getTrailInfo(bx, bz).dist < 3.6) return;
      if (isInsideMiniGameZone(bx, bz, 0.2)) return;
      if (Math.hypot(bx - (-4.2), bz - (-5.2)) < 4.5) return;
    }
    const by = getTerrainHeight(bx, bz);
    if (by < 0.45) return;
    if (!force) {
      const slope = Math.hypot(
        getTerrainHeight(bx + 0.8, bz) - by,
        getTerrainHeight(bx, bz + 0.8) - by
      );
      if (slope > 0.65) return;
    }
    bushPositions.push({ x: bx, y: by, z: bz, s: scale, seed });
  }

  // Sanctuary village flowering bushes (clearly visible on spawn, framing cabin/pond/stable/mirror)
  [
    [-8.0, -1.8, 1.08], [-7.4, 2.2, 0.96], [-8.2, 6.2, 1.05],
    [-1.4, -7.8, 1.0], [1.6, -7.6, 0.92], [1.2, -5.6, 1.02],
    [11.8, -0.4, 0.95], [8.6, 0.8, 1.02], [7.8, 4.6, 0.94],
    [5.6, 7.6, 1.06], [-2.2, 8.2, 0.98], [-5.2, 8.0, 0.92],
    [2.6, 6.6, 0.88], [-6.8, -6.4, 1.04],
  ].forEach(([bx, bz, bs], idx) => tryAddBush(bx, bz, bs, idx * 1.17 + 0.3, true));

  // Blossom Rush Garden encircling rim bushes (14 bushes around (18, 19))
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + 0.15;
    const rad = 11.4 + (i % 2) * 1.25;
    const bx = 18 + Math.cos(ang) * rad;
    const bz = 19 + Math.sin(ang) * rad;
    // Leave entrance gap near the start post at (12, 16)
    if (Math.hypot(bx - 12, bz - 16) < 4.2) continue;
    tryAddBush(bx, bz, 0.95 + (i % 3) * 0.16, i * 0.91 + 2.1, true);
  }

  // Biome & scenic island flowering bushes (~32 bushes)
  const bushBiomes = [meadowBiome, woodsBiome, gladeBiome, tinkerBiome, summitBiome];
  bushBiomes.forEach((bm, bi) => {
    const count = bi < 3 ? 7 : 6;
    for (let k = 0; k < count; k++) {
      const ang = (k / count) * Math.PI * 2 + bi * 0.72;
      const rad = 6.2 + (k % 3) * 2.8;
      tryAddBush(bm.x + Math.cos(ang) * rad, bm.z + Math.sin(ang) * rad, 0.9 + ((k + bi) % 3) * 0.18, bi * 5.3 + k * 1.4);
    }
  });

  const bushLeafMat = new THREE.MeshStandardMaterial({
    color: 0x95c8a2,
    roughness: 0.86,
  });
  const bushFlowerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48,
  });
  const bushCenterMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.14,
    roughness: 0.42,
  });

  let bushLeafInstRef = null;
  let bushFlowerInstRef = null;
  let bushCenterInstRef = null;
  let bushSnowInstRef = null;
  const bushLeafPalette = [0x1f6f43, 0x2a8450, 0x35965a, 0x1e5c39];
  const bushBloomPalette = [0xf43f5e, 0xfacc15, 0xa855f7, 0x38bdf8, 0xfb7185, 0xfef3c7];

  if (bushPositions.length > 0) {
    const bushLeafGeo = new THREE.IcosahedronGeometry(0.56, 1);
    const bushFlowerGeo = new THREE.DodecahedronGeometry(0.13, 0);
    const bushCenterGeo = new THREE.SphereGeometry(0.055, 6, 5);
    const bushSnowGeo = new THREE.SphereGeometry(0.38, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.45);

    const puffsPerBush = 3;
    const flowersPerBush = 6;
    const bushLeafInst = new THREE.InstancedMesh(bushLeafGeo, bushLeafMat, bushPositions.length * puffsPerBush);
    const bushFlowerInst = new THREE.InstancedMesh(bushFlowerGeo, bushFlowerMat, bushPositions.length * flowersPerBush);
    const bushCenterInst = new THREE.InstancedMesh(bushCenterGeo, bushCenterMat, bushPositions.length * flowersPerBush);
    const bushSnowInst = new THREE.InstancedMesh(bushSnowGeo, snowPillowMat, bushPositions.length);
    bushLeafInstRef = bushLeafInst;
    bushFlowerInstRef = bushFlowerInst;
    bushCenterInstRef = bushCenterInst;
    bushSnowInstRef = bushSnowInst;
    bushLeafInst.castShadow = !getDeviceProfile().lowPowerTier;
    bushLeafInst.receiveShadow = true;
    bushSnowInst.receiveShadow = true;
    bushSnowInst.userData.isWinterSnow = true;

    const leafPalette = [0x1f6f43, 0x2a8450, 0x35965a, 0x1e5c39];
    const bloomPalette = [0xf43f5e, 0xfacc15, 0xa855f7, 0x38bdf8, 0xfb7185, 0xfef3c7];
    const puffOffsets = [
      { x: 0, y: 0.34, z: 0, sx: 1.15, sy: 0.78, sz: 1.05 },
      { x: -0.36, y: 0.25, z: 0.14, sx: 0.85, sy: 0.68, sz: 0.82 },
      { x: 0.34, y: 0.26, z: -0.12, sx: 0.82, sy: 0.66, sz: 0.86 },
    ];
    const bloomOffsets = [
      { x: 0.02, y: 0.72, z: 0.04 },
      { x: -0.36, y: 0.56, z: 0.22 },
      { x: 0.38, y: 0.58, z: 0.12 },
      { x: -0.18, y: 0.60, z: -0.32 },
      { x: 0.28, y: 0.55, z: -0.26 },
      { x: 0.0, y: 0.46, z: 0.48 },
    ];

    const bDummy = new THREE.Object3D();
    const bCol = new THREE.Color();
    let leafIdx = 0;
    let bloomIdx = 0;

    bushPositions.forEach((bp, i) => {
      const cosR = Math.cos(bp.seed);
      const sinR = Math.sin(bp.seed);

      // 3 overlapping organic foliage puffs
      puffOffsets.forEach((po, pi) => {
        const lx = (po.x * cosR - po.z * sinR) * bp.s;
        const lz = (po.x * sinR + po.z * cosR) * bp.s;
        bDummy.position.set(bp.x + lx, bp.y + po.y * bp.s, bp.z + lz);
        bDummy.rotation.set(0, bp.seed + pi * 1.1, 0);
        bDummy.scale.set(po.sx * bp.s, po.sy * bp.s, po.sz * bp.s);
        bDummy.updateMatrix();
        bushLeafInst.setMatrixAt(leafIdx, bDummy.matrix);
        bCol.setHex(leafPalette[(i + pi) % leafPalette.length]);
        bushLeafInst.setColorAt(leafIdx, bCol);
        leafIdx += 1;
      });

      // 6 vibrant sculpted 3D blossoms + golden centers
      const baseBloomColorIdx = i % bloomPalette.length;
      bloomOffsets.forEach((fo, fi) => {
        const fx = (fo.x * cosR - fo.z * sinR) * bp.s;
        const fz = (fo.x * sinR + fo.z * cosR) * bp.s;
        const fy = bp.y + fo.y * bp.s;
        const fScale = bp.s * (0.9 + (fi % 3) * 0.14);
        bDummy.position.set(bp.x + fx, fy, bp.z + fz);
        bDummy.rotation.set(fi * 0.4, bp.seed + fi * 0.9, 0);
        bDummy.scale.set(fScale * 1.18, fScale * 0.62, fScale * 1.18);
        bDummy.updateMatrix();
        bushFlowerInst.setMatrixAt(bloomIdx, bDummy.matrix);
        bCol.setHex(bloomPalette[(baseBloomColorIdx + (fi % 2 === 0 ? 0 : 2)) % bloomPalette.length]);
        bushFlowerInst.setColorAt(bloomIdx, bCol);

        bDummy.position.set(bp.x + fx, fy + 0.055 * fScale, bp.z + fz);
        bDummy.scale.setScalar(fScale);
        bDummy.updateMatrix();
        bushCenterInst.setMatrixAt(bloomIdx, bDummy.matrix);
        bloomIdx += 1;
      });

      // Subtle winter snow dusting cap (automatically hidden in Sunny World)
      bDummy.position.set(bp.x, bp.y + 0.46 * bp.s, bp.z);
      bDummy.rotation.set(0, bp.seed, 0);
      bDummy.scale.set(bp.s * 1.12, bp.s * 0.56, bp.s * 1.05);
      bDummy.updateMatrix();
      bushSnowInst.setMatrixAt(i, bDummy.matrix);
    });

    if (bushLeafInst.instanceColor) bushLeafInst.instanceColor.needsUpdate = true;
    if (bushFlowerInst.instanceColor) bushFlowerInst.instanceColor.needsUpdate = true;
    group.add(bushLeafInst, bushFlowerInst, bushCenterInst, bushSnowInst);
  }

  // --- 7. REALISTIC 3D ALPINE CLOVER & WINTER-HERB TUFTS ---
  const cloverPositions = [
    new THREE.Vector3(-1.2, getTerrainHeight(-1.2, 3.3), 3.3),
    new THREE.Vector3(3.4, getTerrainHeight(3.4, 5.2), 5.2),
    new THREE.Vector3(-8.2, getTerrainHeight(-8.2, 2.2), 2.2),
    new THREE.Vector3(meadowBiome.x + 3.5, getTerrainHeight(meadowBiome.x + 3.5, meadowBiome.z + 4.0), meadowBiome.z + 4.0),
    new THREE.Vector3(meadowBiome.x - 3.2, getTerrainHeight(meadowBiome.x - 3.2, meadowBiome.z - 2.8), meadowBiome.z - 2.8),
  ];
  const mossBaseMat = new THREE.MeshStandardMaterial({ color: 0x3b4f33, roughness: 0.94 });
  const cloverLeafMat = new THREE.MeshStandardMaterial({ color: 0x2f6a3c, roughness: 0.72, side: THREE.DoubleSide });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x4b7742, roughness: 0.78 });
  const snowdropMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f5, roughness: 0.55 });
  cloverPositions.forEach((pos, pIdx) => {
    const patch = new THREE.Group();
    patch.position.copy(pos);

    const baseMound = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 6), mossBaseMat);
    baseMound.scale.set(1.2, 0.14, 1.0);
    baseMound.position.y = 0.01;
    baseMound.receiveShadow = true;
    patch.add(baseMound);

    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + pIdx * 0.4;
      const rad = 0.12 + (i % 3) * 0.14;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.11, 7), cloverLeafMat);
      leaf.position.set(Math.cos(a) * rad, 0.07 + (i % 2) * 0.03, Math.sin(a) * rad);
      leaf.rotation.set(-Math.PI / 2 + Math.sin(i * 1.7) * 0.42, a, Math.cos(i) * 0.35);
      leaf.castShadow = true;
      patch.add(leaf);
    }

    for (let b = 0; b < 7; b++) {
      const a = b * 0.95 + pIdx;
      const rad = 0.08 + (b % 3) * 0.12;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.24 + (b % 2) * 0.08, 4), bladeMat);
      blade.position.set(Math.cos(a) * rad, 0.12, Math.sin(a) * rad);
      blade.rotation.set(Math.sin(b) * 0.35, a, Math.cos(b) * 0.35);
      patch.add(blade);
    }

    for (let f = 0; f < 3; f++) {
      const a = f * 2.1 + pIdx;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), snowdropMat);
      bud.position.set(Math.cos(a) * 0.22, 0.14, Math.sin(a) * 0.20);
      patch.add(bud);
    }

    group.add(patch);
  });

  // --- 8. INTERACTIVE LOCKED RAINBOW GATES (positioned right across incoming mountain trails) ---
  const padlockTex = createPadlockIconTexture();
  ['woods', 'tinker', 'glacier', 'glade', 'summit'].forEach((biomeId) => {
    const biome = BIOMES.find((b) => b.id === biomeId);
    const incoming = WORLD_TRAILS.find((tr) => tr.to === biomeId);
    let prevPt = { x: 0, z: 0 };
    if (incoming && incoming.points.length >= 2) {
      prevPt = incoming.points[incoming.points.length - 2];
    }
    const dir = new THREE.Vector3(biome.x - prevPt.x, 0, biome.z - prevPt.z).normalize();
    const gatePos = new THREE.Vector3(biome.x, 0, biome.z).addScaledVector(dir, -12.0);
    const gy = getTerrainHeight(gatePos.x, gatePos.z);

    const g = new THREE.Group();
    g.name = `RainbowGate-${biomeId}`;
    g.position.set(gatePos.x, gy, gatePos.z);
    g.rotation.y = Math.atan2(dir.x, dir.z);

    // Gate pillars
    const pilMat = new THREE.MeshStandardMaterial({
      color: biome.hex,
      roughness: 0.18,
      metalness: 0.18,
      envMapIntensity: 1.35,
    });
    for (const px of [-2.8, 2.8]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 4.4, 8), pilMat);
      pil.position.set(px, 2.2, 0);
      pil.castShadow = true;
      g.add(pil);
      addLocalCircle(gatePos.x, gatePos.z, g.rotation.y, px, 0, 0.52);
    }

    // Translucent barrier wall
    const barrierMat = new THREE.MeshBasicMaterial({
      color: biome.hex,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    });
    const barrier = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.8), barrierMat);
    barrier.position.set(0, 2.0, 0);
    g.add(barrier);

    // Rotating Padlock Crystal
    const padlock = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: padlockTex, transparent: true, side: THREE.DoubleSide })
    );
    padlock.position.set(0, 2.25, 0.12);
    g.add(padlock);

    g.traverse((c) => {
      c.userData.kind = 'gate';
      c.userData.biomeId = biomeId;
    });
    group.add(g);
    interactableMeshes.push(g);
    gates[biomeId] = {
      biomeId,
      group: g,
      barrier,
      padlock,
      position: new THREE.Vector3(gatePos.x, gy, gatePos.z),
      unlocked: false,
      shatterPieces: [],
    };
  });

  function setGateUnlocked(biomeId, instant = false) {
    const gate = gates[biomeId];
    if (!gate) return;
    gate.unlocked = true;
    gate.padlock.visible = false;
    if (instant) {
      gate.barrier.visible = false;
    } else {
      gate.barrier.material.opacity = Math.min(gate.barrier.material.opacity, 0.15);
      setTimeout(() => {
        if (gate.unlocked) gate.barrier.visible = false;
      }, 260);
    }
  }

  function shatterGate(biomeId) {
    const gate = gates[biomeId];
    if (!gate || gate.unlocked) return;
    gate.unlocked = true;
    gate.barrier.visible = false;
    gate.padlock.visible = false;

    const biome = BIOMES.find((b) => b.id === biomeId);
    const shardGeo = new THREE.OctahedronGeometry(0.24, 0);
    const shardMat = new THREE.MeshBasicMaterial({ color: biome?.hex || 0xf472b6, transparent: true, opacity: 1 });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(shardGeo, shardMat.clone());
      m.position.set((Math.random() - 0.5) * 4.2, 1.2 + Math.random() * 2.2, 0);
      gate.group.add(m);
      gate.shatterPieces.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 6),
        life: 1.1,
      });
    }
  }

  // --- 9. FLOATING STARDUST CRYSTALS (placed along winding mountain & forest trails) ---
  const gemGeo = new THREE.OctahedronGeometry(0.36, 0);
  const gemColors = [0xf472b6, 0x38bdf8, 0xfbbf24, 0xa855f7, 0x34d399];
  const gemLocations = [];
  WORLD_TRAILS.forEach((tr, ti) => {
    const pts = tr.points;
    for (let s = 1; s < pts.length - 1; s++) {
      const p = pts[s];
      gemLocations.push({
        x: p.x + Math.sin(s * 2.1 + ti) * 0.85,
        z: p.z + Math.cos(s * 1.7 + ti) * 0.85,
        biomeId: tr.to,
      });
    }
  });
  const gemMats = gemColors.map((hex) => new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: 0.58,
    roughness: 0.1,
    metalness: 0.22,
    envMapIntensity: 1.4,
  }));
  gemLocations.forEach((loc, idx) => {
    const baseY = getTerrainHeight(loc.x, loc.z) + 0.65;
    const mesh = createQuartzCluster(gemColors[idx % gemColors.length], 0.46, 0.56);
    mesh.position.set(loc.x, baseY, loc.z);
    group.add(mesh);
    const entry = {
      id: `gem-${idx}`,
      mesh,
      position: mesh.position,
      basePos: new THREE.Vector3(loc.x, baseY, loc.z),
      collected: false,
      biomeId: loc.biomeId,
      value: 2,
    };
    mesh.userData.kind = 'collectable';
    mesh.userData.item = entry;
    interactableMeshes.push(mesh);
    collectables.push(entry);
  });

  // --- 10. DROPPED APPLES ---
  function spawnDroppedApple(x, z) {
    const id = `apple-${appleSeq++}`;
    const y = getTerrainHeight(x, z) + 0.24;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 })
    );
    body.castShadow = true;
    g.add(body);
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.22, 5),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 })
    );
    leaf.position.set(0.08, 0.26, 0);
    leaf.rotation.z = -0.6;
    g.add(leaf);
    group.add(g);
    const entry = { id, mesh: g, position: g.position };
    droppedApples.set(id, entry);
    return entry;
  }

  function removeApple(id) {
    const entry = droppedApples.get(id);
    if (!entry) return false;
    group.remove(entry.mesh);
    droppedApples.delete(id);
    return true;
  }

  function getCloverPositions() {
    return cloverPositions;
  }

  const animatedWaterMats = [stable.waterMat, fountain.waterMat, wfPoolMat, springWaterMat];
  const pondWaterDayCol = new THREE.Color(0x0c6f8a);
  const pondWaterTwCol = new THREE.Color(0x08233a);
  const pondSunDayCol = new THREE.Color(0xfff2d2);
  const pondSunTwCol = new THREE.Color(0xa6cbff);

  let currentSeason = 'winter';
  const winterSnowMeshes = [];
  function registerWinterSnow(obj) {
    if (!obj) return;
    obj.userData.isWinterSnow = true;
    if (!winterSnowMeshes.includes(obj)) winterSnowMeshes.push(obj);
    obj.visible = currentSeason !== 'sunny';
  }
  group.traverse((obj) => {
    if (obj.userData?.isWinterSnow) registerWinterSnow(obj);
  });

  const glbSpruceDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1f5637,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const glbSpruceMidMat = new THREE.MeshStandardMaterial({
    color: 0x2b6e44,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });

  function setSeason(season) {
    currentSeason = season === 'sunny' ? 'sunny' : 'winter';
    const isSunny = currentSeason === 'sunny';
    for (let i = 0; i < winterSnowMeshes.length; i++) {
      winterSnowMeshes[i].visible = !isSunny;
    }
    sunnyWildflowersGroup.visible = isSunny;
    bushLeafMat.color.setHex(isSunny ? 0xc6f6c6 : 0x95c8a2);
    spruceDarkMat.color.setHex(isSunny ? 0x8ad68a : 0xbdd8c6);
    spruceMidMat.color.setHex(isSunny ? 0xb4eca4 : 0xd6eada);
    glbSpruceDarkMat.color.setHex(isSunny ? 0x2d7a42 : 0x1f5637);
    glbSpruceMidMat.color.setHex(isSunny ? 0x3b9652 : 0x2b6e44);
    pondWaterDayCol.setHex(isSunny ? 0x1199b8 : 0x0c6f8a);
  }

  // --- PROGRESSIVE BLENDER GLB HYDRATION ---
  // 1. Cedar Cabin (preserves fairyLights & smokePuffs)
  loadGLB('./models/cedar_cabin.glb').then((gltf) => {
    if (!gltf) return;
    const toHide = [];
    cabin.group.children.forEach((child) => {
      if (!child.userData?.keepOnGLB) toHide.push(child);
    });
    const glbCabin = createBoundGroup(gltf, (obj) => obj.isMesh, null, {
      castShadow: !getDeviceProfile().lowPowerTier,
      receiveShadow: true,
    });
    if (glbCabin.children.length === 0) return;
    glbCabin.name = 'Cabin_GLB';
    glbCabin.traverse((obj) => {
      if (!obj.isMesh) return;
      const clean = stripBlenderSuffix(obj.name);
      if (clean.startsWith('WinterSnow_') || clean.endsWith('_WinterSnow')) {
        registerWinterSnow(obj);
      }
    });
    toHide.forEach((child) => {
      child.visible = false;
    });
    cabin.group.add(glbCabin);
  });

  // 2. Circular Magic Unicorn Stable (preserves innerWall murals, rug, plaques, troughWater, signs, pivots & roof cutaway)
  loadGLB('./models/unicorn_stable.glb').then((gltf) => {
    if (!gltf) return;
    const bodyGroup = createBoundGroup(
      gltf,
      (obj) => stripBlenderSuffix(obj.name).startsWith('Stable_Body_'),
      null,
      { castShadow: !getDeviceProfile().lowPowerTier, receiveShadow: true }
    );
    const doorLPart = createBoundPart(gltf, 'Stable_Door_L', null, { castShadow: true, receiveShadow: true });
    const doorRPart = createBoundPart(gltf, 'Stable_Door_R', null, { castShadow: true, receiveShadow: true });
    const roofGlb = createBoundGroup(
      gltf,
      (obj) => stripBlenderSuffix(obj.name).startsWith('Stable_Roof_'),
      null,
      { castShadow: !getDeviceProfile().lowPowerTier, receiveShadow: true }
    );
    if (bodyGroup.children.length === 0) return;

    // Remove/hide procedural static parts while preserving murals, rug, plaques, signs & troughWater
    stable.group.children.forEach((child) => {
      if (!child.userData?.keepOnGLB) {
        child.visible = false;
      }
    });
    // Hide procedural straw beds & hay bales inside stallGroups while keeping number plaques visible
    stable.group.children.forEach((child) => {
      if (child.userData?.keepOnGLB && child.isGroup && child !== stable.roofGroup
        && child !== stable.doorLPivot && child !== stable.doorRPivot
        && child !== stable.feedStationGroup && child !== stable.brushStationGroup) {
        child.children.forEach((sc) => {
          if (!sc.userData?.keepOnGLB) sc.visible = false;
        });
      }
    });
    // Hide procedural table/mirror/apple meshes inside care stations while keeping floating signs
    [stable.feedStationGroup, stable.brushStationGroup].forEach((stGrp) => {
      stGrp.children.forEach((sc) => {
        if (!sc.userData?.keepOnGLB) sc.visible = false;
      });
    });

    bodyGroup.traverse((c) => {
      c.userData.kind = 'stableRest';
      c.userData.biomeId = 'sanctuary';
    });
    stable.group.add(bodyGroup);

    if (doorLPart) {
      stable.doorLPivot.children.forEach((c) => { c.visible = false; });
      doorLPart.position.set(0, 0, 0);
      doorLPart.traverse((c) => {
        c.userData.kind = 'stableRest';
        c.userData.biomeId = 'sanctuary';
      });
      stable.doorLPivot.add(doorLPart);
    }
    if (doorRPart) {
      stable.doorRPivot.children.forEach((c) => { c.visible = false; });
      doorRPart.position.set(0, 0, 0);
      doorRPart.traverse((c) => {
        c.userData.kind = 'stableRest';
        c.userData.biomeId = 'sanctuary';
      });
      stable.doorRPivot.add(doorRPart);
    }
    if (roofGlb.children.length > 0) {
      stable.roofGroup.children.forEach((c) => { c.visible = false; });
      roofGlb.traverse((c) => {
        c.userData.kind = 'stableRest';
        c.userData.biomeId = 'sanctuary';
        const clean = stripBlenderSuffix(c.name);
        if (clean.startsWith('Stable_Roof_WinterSnow') || clean.startsWith('WinterSnow_') || clean.endsWith('_WinterSnow')) {
          registerWinterSnow(c);
        }
      });
      stable.roofGroup.add(roofGlb);
    }
  });

  // 3. World Props (Spruce trees, Flowering bushes, Quest shrines & Academy Crystal, Granite boulders)
  loadGLB('./models/world_props.glb').then((gltf) => {
    if (!gltf) return;

    // 3a. Instanced Spruce Forest (4 InstancedMesh layers)
    const spTrunkGeo = getPartGeometry(gltf, 'Prop_Spruce_Trunk');
    const spDarkGeo = getPartGeometry(gltf, 'Prop_Spruce_Needles_Dark');
    const spMidGeo = getPartGeometry(gltf, 'Prop_Spruce_Needles_Mid');
    const spSnowGeo = getPartGeometry(gltf, 'Prop_Spruce_WinterSnow');
    if (spTrunkGeo && spDarkGeo && spMidGeo && spSnowGeo && pinePositions.length > 0) {
      trunkInst.visible = false;
      tierInsts.forEach((m) => { m.visible = false; });
      pillowInsts.forEach((m) => { m.visible = false; });

      const count = pinePositions.length;
      const gTrunk = new THREE.InstancedMesh(spTrunkGeo, barkMat, count);
      const gDark = new THREE.InstancedMesh(spDarkGeo, glbSpruceDarkMat, count);
      const gMid = new THREE.InstancedMesh(spMidGeo, glbSpruceMidMat, count);
      const gSnow = new THREE.InstancedMesh(spSnowGeo, snowPillowMat, count);
      gTrunk.castShadow = castForestShadow;
      gTrunk.receiveShadow = true;
      gDark.castShadow = castForestShadow;
      gDark.receiveShadow = true;
      gMid.castShadow = castForestShadow;
      gMid.receiveShadow = true;
      gSnow.receiveShadow = true;
      registerWinterSnow(gSnow);

      const pDummy = new THREE.Object3D();
      pinePositions.forEach((p, idx) => {
        pDummy.position.set(p.x, p.y, p.z);
        pDummy.rotation.set(0, p.phase, 0);
        pDummy.scale.setScalar(p.scale);
        pDummy.updateMatrix();
        gTrunk.setMatrixAt(idx, pDummy.matrix);
        gDark.setMatrixAt(idx, pDummy.matrix);
        gMid.setMatrixAt(idx, pDummy.matrix);
        gSnow.setMatrixAt(idx, pDummy.matrix);
      });
      group.add(gTrunk, gDark, gMid, gSnow);
    }

    // 3b. Instanced Flowering Bushes (preserves vibrant per-instance bloom palette!)
    const bLeafGeo = getPartGeometry(gltf, 'Prop_Bush_Leaves');
    const bPetalGeo = getPartGeometry(gltf, 'Prop_Bush_Petals');
    const bCenterGeo = getPartGeometry(gltf, 'Prop_Bush_Centers');
    const bSnowGeo = getPartGeometry(gltf, 'Prop_Bush_WinterSnow');
    if (bLeafGeo && bPetalGeo && bCenterGeo && bSnowGeo && bushPositions.length > 0) {
      if (bushLeafInstRef) bushLeafInstRef.visible = false;
      if (bushFlowerInstRef) bushFlowerInstRef.visible = false;
      if (bushCenterInstRef) bushCenterInstRef.visible = false;
      if (bushSnowInstRef) bushSnowInstRef.visible = false;

      const count = bushPositions.length;
      const gBLeaf = new THREE.InstancedMesh(bLeafGeo, bushLeafMat, count);
      const gBPetal = new THREE.InstancedMesh(bPetalGeo, bushFlowerMat, count);
      const gBCenter = new THREE.InstancedMesh(bCenterGeo, bushCenterMat, count);
      const gBSnow = new THREE.InstancedMesh(bSnowGeo, snowPillowMat, count);
      gBLeaf.castShadow = !getDeviceProfile().lowPowerTier;
      gBLeaf.receiveShadow = true;
      gBSnow.receiveShadow = true;
      registerWinterSnow(gBSnow);

      const bd = new THREE.Object3D();
      const bc = new THREE.Color();
      bushPositions.forEach((bp, i) => {
        bd.position.set(bp.x, bp.y, bp.z);
        bd.rotation.set(0, bp.seed, 0);
        bd.scale.setScalar(bp.s);
        bd.updateMatrix();
        gBLeaf.setMatrixAt(i, bd.matrix);
        gBPetal.setMatrixAt(i, bd.matrix);
        gBCenter.setMatrixAt(i, bd.matrix);
        gBSnow.setMatrixAt(i, bd.matrix);
        bc.setHex(bushLeafPalette[i % bushLeafPalette.length]);
        gBLeaf.setColorAt(i, bc);
        bc.setHex(bushBloomPalette[i % bushBloomPalette.length]);
        gBPetal.setColorAt(i, bc);
      });
      if (gBLeaf.instanceColor) gBLeaf.instanceColor.needsUpdate = true;
      if (gBPetal.instanceColor) gBPetal.instanceColor.needsUpdate = true;
      group.add(gBLeaf, gBPetal, gBCenter, gBSnow);
    }

    // 3c. All 6 Biome Quest Shrines + Academy Quest Crystal
    const shBaseGeo = getPartGeometry(gltf, 'Prop_Shrine_Base');
    const shCrystalGeo = getPartGeometry(gltf, 'Prop_Shrine_Crystal');
    if (shBaseGeo && shCrystalGeo) {
      shrines.forEach((s) => {
        const biomeMatch = BIOMES.find((b) => b.id === s.biomeId);
        const hex = s.id === 'academy-quest-crystal' ? 0xfbbf24 : (biomeMatch?.hex || 0x38bdf8);
        const emInt = s.id === 'academy-quest-crystal' ? 0.62 : 0.52;

        // Hide procedural plinth/collar
        s.group.children.forEach((c) => {
          if (c.userData?.isProceduralShrinePart) c.visible = false;
        });

        const baseMesh = new THREE.Mesh(shBaseGeo, stoneMat);
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        baseMesh.userData.kind = 'shrine';
        baseMesh.userData.biomeId = s.biomeId;
        baseMesh.userData.subject = s.subject;
        s.group.add(baseMesh);

        // Replace procedural crystal cluster children while preserving spin/bob animation & tags
        const crystalMat = new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: emInt,
          roughness: 0.08,
          metalness: 0.22,
          envMapIntensity: 1.5,
          transparent: true,
          opacity: 0.88,
        });
        s.crystal.children.forEach((c) => { c.visible = false; });
        const glbCrystal = new THREE.Mesh(shCrystalGeo, crystalMat);
        glbCrystal.castShadow = true;
        glbCrystal.userData.kind = 'shrine';
        glbCrystal.userData.biomeId = s.biomeId;
        glbCrystal.userData.subject = s.subject;
        if (s.id === 'academy-quest-crystal') {
          glbCrystal.scale.setScalar(0.92);
        }
        s.crystal.add(glbCrystal);
      });
    }

    // 3d. Island Granite Boulders
    const rockGeo = getPartGeometry(gltf, 'Prop_Boulder_Rock');
    const mossGeo = getPartGeometry(gltf, 'Prop_Boulder_Moss');
    const bSnowGeo2 = getPartGeometry(gltf, 'Prop_Boulder_WinterSnow');
    if (rockGeo && mossGeo && bSnowGeo2 && boulderRefs.length > 0) {
      boulderRefs.forEach(({ group: bg, radius: br }) => {
        bg.children.forEach((c) => { c.visible = false; });
        const rMesh = new THREE.Mesh(rockGeo, boulderRockMat);
        rMesh.scale.setScalar(br);
        rMesh.castShadow = true;
        rMesh.receiveShadow = true;
        const mMesh = new THREE.Mesh(mossGeo, boulderMossMat);
        mMesh.scale.setScalar(br);
        const sMesh = new THREE.Mesh(bSnowGeo2, snowPillowMat);
        sMesh.scale.setScalar(br);
        sMesh.receiveShadow = true;
        registerWinterSnow(sMesh);
        bg.add(rMesh, mMesh, sMesh);
      });
    }
  });

  function update(elapsed, dt, unlockedBiomes = [], skyFactor = 0, playerPos = null, cameraPos = null) {
    // Auto-open circular stable double doors & cut away roof when player or camera is inside
    if (playerPos) {
      const distC = Math.hypot(playerPos.x - stable.center.x, playerPos.z - stable.center.z);
      const distD = Math.hypot(playerPos.x - stable.doorway.x, playerPos.z - stable.doorway.z);
      const isInside = distC < stable.radius + 0.15;
      const camInside = Boolean(
        cameraPos && Math.hypot(cameraPos.x - stable.center.x, cameraPos.z - stable.center.z) < stable.radius + 0.4
      );
      stable.roofGroup.visible = !(isInside || camInside);
      const doorTarget = (isInside || distD < 5.6) ? 1.85 : 0;
      const dLerp = Math.min(1, Math.max(0.01, dt) * 6.5);
      stable.doorLPivot.rotation.y += (-doorTarget - stable.doorLPivot.rotation.y) * dLerp;
      stable.doorRPivot.rotation.y += (doorTarget - stable.doorRPivot.rotation.y) * dLerp;
    }
    // Sync gate lock state smoothly
    Object.values(gates).forEach((gate) => {
      if (unlockedBiomes && unlockedBiomes.includes(gate.biomeId) && !gate.unlocked) {
        setGateUnlocked(gate.biomeId, false);
      }
      if (!gate.unlocked) {
        gate.padlock.rotation.y = Math.sin(elapsed * 1.6) * 0.35;
        gate.padlock.position.y = 2.25 + Math.sin(elapsed * 2.2) * 0.14;
        gate.barrier.material.opacity = 0.28 + 0.12 * Math.sin(elapsed * 2.6);
      }
      // Animate shatter shard particles
      for (let i = gate.shatterPieces.length - 1; i >= 0; i--) {
        const sp = gate.shatterPieces[i];
        sp.life -= dt;
        sp.vel.y -= 9.8 * dt;
        sp.mesh.position.addScaledVector(sp.vel, dt);
        sp.mesh.rotation.x += 5 * dt;
        sp.mesh.rotation.y += 4 * dt;
        sp.mesh.material.opacity = Math.max(0, sp.life);
        if (sp.life <= 0) {
          gate.group.remove(sp.mesh);
          gate.shatterPieces.splice(i, 1);
        }
      }
    });

    // Spin quest shrine crystals & pulse rings
    shrines.forEach((s, idx) => {
      s.crystal.rotation.y = elapsed * 1.1 + idx;
      s.crystal.position.y = 1.48 + Math.sin(elapsed * 2.1 + idx) * 0.14;
      const pulse = 1 + Math.sin(elapsed * 2.4 + idx) * 0.08;
      s.ringMesh.scale.set(pulse, pulse, 1);
    });

    // Spin wardrobe crystal
    wardrobe.crystal.rotation.y = elapsed * 0.9;
    wardrobe.crystal.position.y = 0.72 + Math.sin(elapsed * 2.0) * 0.10;

    // Spin Magic Fountain spire & animate water jets
    fountain.spire.rotation.y = -elapsed * 0.85;
    fountain.spire.position.y = 0.62 + Math.sin(elapsed * 1.9) * 0.08;
    fountain.jetDrops.forEach((d) => {
      const t = (elapsed * 0.9 + d.phase) % 1;
      const r = 0.25 + t * 1.55;
      const y = 1.35 + Math.sin(t * Math.PI) * 1.1 - t * 0.72;
      d.mesh.position.set(Math.cos(d.angle) * r, y, Math.sin(d.angle) * r);
    });

    // Cabin fairy lights twinkle & chimney smoke drift
    cabin.fairyLights.forEach((fl) => {
      const s = 0.78 + 0.32 * Math.sin(elapsed * 4.2 + fl.phase);
      fl.mesh.scale.setScalar(s);
    });
    cabin.smokePuffs.forEach((sp) => {
      const t = (elapsed * 0.24 + sp.offset) % 1;
      sp.mesh.position.set(
        -1.7 + Math.sin(t * 4.5 + elapsed * 0.8) * 0.42 + t * 0.55,
        6.4 + t * 3.8,
        -1.2 + Math.cos(t * 3.8 + elapsed * 0.5) * 0.26
      );
      sp.mesh.scale.setScalar(0.65 + t * 1.65);
      sp.mesh.material.opacity = Math.sin(t * Math.PI) * 0.36;
    });

    // Woods lanterns sway & Tinker Workshop windmill turns
    lanterns.forEach((l) => {
      l.pivot.rotation.z = Math.sin(elapsed * 1.6 + l.phase) * 0.12;
    });
    gearRotor.rotation.z = elapsed * 0.85;

    // Sanctuary Glacial Reflection Pond water, Voronoi caustics & shoreline reed sway
    sanctuaryPond.water.material.uniforms.time.value = elapsed * 0.35;
    sanctuaryPond.water.material.uniforms.waterColor.value.lerpColors(pondWaterDayCol, pondWaterTwCol, skyFactor);
    sanctuaryPond.water.material.uniforms.sunColor.value.lerpColors(pondSunDayCol, pondSunTwCol, skyFactor);
    if (sanctuaryPond.water.material.uniforms.uSkyFactor) {
      sanctuaryPond.water.material.uniforms.uSkyFactor.value = skyFactor;
    }
    sanctuaryPond.riverbedMat.uniforms.uTime.value = elapsed;
    sanctuaryPond.riverbedMat.uniforms.uSkyFactor.value = skyFactor;
    sanctuaryPond.reeds.forEach((rd) => {
      rd.pivot.rotation.z = Math.sin(elapsed * 1.5 + rd.phase) * 0.06;
    });

    // Update all clear pool water shaders (fountain, stable trough, waterfall plunge, spring)
    animatedWaterMats.forEach((wm) => {
      wm.uniforms.uTime.value = elapsed;
      wm.uniforms.uSkyFactor.value = skyFactor;
    });

    // Waterfall shader & thermal spring steam
    waterfallMat.uniforms.uTime.value = elapsed;
    waterfallMat.uniforms.uSkyFactor.value = skyFactor;
    steamPuffs.forEach((sm) => {
      const t = (elapsed * 0.4 + sm.offset) % 1;
      sm.mesh.position.set(
        sm.baseX + Math.sin(t * 5 + elapsed) * 0.22,
        sm.baseY + t * 2.1,
        sm.baseZ
      );
      sm.mesh.scale.setScalar(0.7 + t * 1.1);
      sm.mesh.material.opacity = Math.sin(t * Math.PI) * 0.42;
    });

    // Collectables bob & spin
    collectables.forEach((c, idx) => {
      if (c.collected) {
        c.mesh.visible = false;
        return;
      }
      c.mesh.rotation.y = elapsed * 1.7 + idx * 0.5;
      c.mesh.position.y = c.basePos.y + Math.sin(elapsed * 2.4 + idx) * 0.22;
    });

    // Campsite campfire gentle flame flicker
    campsite.flames.forEach((fl, idx) => {
      const flicker = 0.86 + Math.sin(elapsed * 11 + fl.phase) * 0.14 + Math.cos(elapsed * 17 + idx) * 0.08;
      fl.mesh.scale.set(0.95 + (flicker - 1) * 0.4, flicker, 0.95 + (flicker - 1) * 0.4);
      fl.mesh.position.y = fl.baseY + (flicker - 1) * 0.16;
    });
  }

  return {
    group,
    interactables,
    interactableMeshes,
    colliders,
    stableInfo: {
      center: stable.center,
      doorway: stable.doorway,
      doorInner: stable.doorInner,
      radius: stable.radius,
      rotY: stable.rotY,
      doorHalfAngle: stable.doorHalfAngle,
      stalls: stable.stalls,
    },
    campsiteInfo: { center: campsite.center, sleepSpots: campsite.sleepSpots },
    academyCrystalPos: { x: academyCrystal.position.x, z: academyCrystal.position.z },
    shrines,
    gates,
    collectables,
    getCloverPositions,
    spawnDroppedApple,
    removeApple,
    setGateUnlocked,
    shatterGate,
    setSeason,
    update,
  };
}
