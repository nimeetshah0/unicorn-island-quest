import * as THREE from 'three';
import { BIOMES } from '../data/catalog.js';
import {
  getTerrainHeight,
  createWoodTexture,
  createStoneTexture,
} from './terrainAndSky.js';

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
  ctx.roundRect(34, 48, 60, 52, 12);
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
  group.add(collar);

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: biome.hex,
    emissive: biome.hex,
    emissiveIntensity: 0.55,
    roughness: 0.14,
    metalness: 0.1,
    clearcoat: 1.0,
    transmission: 0.45,
    transparent: true,
    opacity: 0.92,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), crystalMat);
  crystal.position.y = 2.05;
  crystal.scale.set(0.82, 1.35, 0.82);
  crystal.castShadow = true;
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

/**
 * Helper: Build a cozy Cedar Cabin with snow-laden roof, glowing windows,
 * porch, fairy lights, and animated chimney smoke.
 */
function buildCedarCabin(woodMat, stoneMat) {
  const cabin = new THREE.Group();
  cabin.name = 'SanctuaryCabin';
  const cx = -5.4;
  const cz = -6.0;
  const cy = getTerrainHeight(cx, cz);
  cabin.position.set(cx, cy, cz);
  cabin.rotation.y = 0.52;

  // Stone foundation
  const found = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.5, 4.6), stoneMat);
  found.position.y = 0.25;
  found.castShadow = true;
  found.receiveShadow = true;
  cabin.add(found);

  // Main cedar walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.0, 4.1), woodMat);
  walls.position.y = 2.0;
  walls.castShadow = true;
  walls.receiveShadow = true;
  cabin.add(walls);

  // Pitched roof (2 angled planes / prism) + thick snow layer
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1e, roughness: 0.85 });
  const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.72 });

  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.22, 2.95), roofMat);
  leftSlope.position.set(0, 4.05, -1.05);
  leftSlope.rotation.x = 0.56;
  leftSlope.castShadow = true;
  cabin.add(leftSlope);

  const leftSnow = new THREE.Mesh(new THREE.BoxGeometry(5.95, 0.24, 3.0), snowRoofMat);
  leftSnow.position.set(0, 4.22, -1.08);
  leftSnow.rotation.x = 0.56;
  leftSnow.receiveShadow = true;
  cabin.add(leftSnow);

  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.22, 2.95), roofMat);
  rightSlope.position.set(0, 4.05, 1.05);
  rightSlope.rotation.x = -0.56;
  rightSlope.castShadow = true;
  cabin.add(rightSlope);

  const rightSnow = new THREE.Mesh(new THREE.BoxGeometry(5.95, 0.24, 3.0), snowRoofMat);
  rightSnow.position.set(0, 4.22, 1.08);
  rightSnow.rotation.x = -0.56;
  rightSnow.receiveShadow = true;
  cabin.add(rightSnow);

  // Gable fill triangles
  const gableGeo = new THREE.ConeGeometry(2.05, 1.45, 4);
  const gable = new THREE.Mesh(gableGeo, woodMat);
  gable.rotation.y = Math.PI / 4;
  gable.scale.set(2.55, 1.0, 1.42);
  gable.position.y = 4.18;
  cabin.add(gable);

  // Porch deck + steps + posts
  const porch = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.24, 1.6), woodMat);
  porch.position.set(0, 0.42, 2.8);
  porch.castShadow = true;
  porch.receiveShadow = true;
  cabin.add(porch);

  const step = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 0.6), woodMat);
  step.position.set(0, 0.16, 3.85);
  step.receiveShadow = true;
  cabin.add(step);

  for (const px of [-2.4, -1.0, 1.0, 2.4]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.18), woodMat);
    post.position.set(px, 1.65, 3.4);
    post.castShadow = true;
    cabin.add(post);
  }

  // Door
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.0, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 })
  );
  door.position.set(0, 1.5, 2.08);
  cabin.add(door);

  // Warm glowing amber windows
  const glowWinMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  for (const wx of [-1.65, 1.65]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.1), glowWinMat);
    win.position.set(wx, 2.05, 2.08);
    cabin.add(win);
    const frameH = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.14), roofMat);
    frameH.position.set(wx, 2.05, 2.09);
    cabin.add(frameH);
    const frameV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.14), roofMat);
    frameV.position.set(wx, 2.05, 2.09);
    cabin.add(frameV);
  }
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 1.0), glowWinMat);
  sideWin.position.set(2.62, 2.05, 0);
  cabin.add(sideWin);

  // Twinkling fairy lights along front eave
  const fairyLights = [];
  const lightColors = [0xfef08a, 0xf9a8d4, 0x7dd3fc, 0x6ee7b7];
  const bulbGeo = new THREE.SphereGeometry(0.085, 8, 8);
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const lx = -2.6 + t * 5.2;
    const sag = Math.sin(t * Math.PI) * 0.22;
    const bulbMat = new THREE.MeshBasicMaterial({ color: lightColors[i % lightColors.length] });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(lx, 3.05 - sag, 3.45);
    cabin.add(bulb);
    fairyLights.push({ mesh: bulb, phase: i * 0.9 });
  }

  // Stone chimney + animated rising smoke puffs
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.6, 0.82), stoneMat);
  chimney.position.set(-1.7, 4.5, -1.2);
  chimney.castShadow = true;
  cabin.add(chimney);

  const smokePuffs = [];
  const puffGeo = new THREE.SphereGeometry(0.32, 10, 10);
  for (let i = 0; i < 6; i++) {
    const puffMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      transparent: true,
      opacity: 0.55,
      roughness: 1.0,
    });
    const puff = new THREE.Mesh(puffGeo, puffMat);
    puff.position.set(-1.7, 6.0 + i * 0.55, -1.2);
    cabin.add(puff);
    smokePuffs.push({ mesh: puff, offset: i / 6 });
  }

  return { group: cabin, fairyLights, smokePuffs, worldPos: new THREE.Vector3(cx, cy + 2.5, cz) };
}

/**
 * Helper: Build open-air Unicorn Stable with hay bales, trough, and apple barrel.
 */
function buildUnicornStable(woodMat) {
  const stable = new THREE.Group();
  stable.name = 'UnicornStable';
  const sx = 6.2;
  const sz = -4.6;
  const sy = getTerrainHeight(sx, sz);
  stable.position.set(sx, sy, sz);
  stable.rotation.y = -0.45;

  // Floor pad
  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 3.8), woodMat);
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  stable.add(floor);

  // Corner timber posts
  for (const px of [-2.4, 2.4]) {
    for (const pz of [-1.7, 1.7]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 0.22), woodMat);
      post.position.set(px, 1.4, pz);
      post.castShadow = true;
      stable.add(post);
    }
  }

  // Back & side half-rails
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.3, 0.18), woodMat);
  backWall.position.set(0, 0.72, -1.7);
  backWall.castShadow = true;
  stable.add(backWall);

  // Slanted snow-topped shelter roof
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.2, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x5c341e, roughness: 0.85 })
  );
  roof.position.y = 2.92;
  roof.rotation.x = 0.18;
  roof.castShadow = true;
  stable.add(roof);

  const roofSnow = new THREE.Mesh(
    new THREE.BoxGeometry(5.9, 0.2, 4.45),
    new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.75 })
  );
  roofSnow.position.y = 3.08;
  roofSnow.rotation.x = 0.18;
  roofSnow.receiveShadow = true;
  stable.add(roofSnow);

  // Golden hay bales
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.92 });
  const hay1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 0.72), hayMat);
  hay1.position.set(-1.55, 0.44, -0.95);
  hay1.rotation.y = 0.12;
  hay1.castShadow = true;
  stable.add(hay1);

  const hay2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.52, 0.68), hayMat);
  hay2.position.set(-1.45, 0.96, -1.0);
  hay2.rotation.y = -0.18;
  hay2.castShadow = true;
  stable.add(hay2);

  // Water trough
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.46, 0.62), woodMat);
  trough.position.set(1.25, 0.36, -1.05);
  trough.castShadow = true;
  stable.add(trough);

  const troughWater = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 0.46),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.1,
      metalness: 0.1,
      clearcoat: 1.0,
    })
  );
  troughWater.rotation.x = -Math.PI / 2;
  troughWater.position.set(1.25, 0.60, -1.05);
  stable.add(troughWater);

  // Apple barrel overflowing with red apples
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.40, 0.85, 12),
    woodMat
  );
  barrel.position.set(2.05, 0.5, 1.05);
  barrel.castShadow = true;
  stable.add(barrel);

  const appleMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 });
  const appleGeo = new THREE.SphereGeometry(0.14, 10, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const apple = new THREE.Mesh(appleGeo, appleMat);
    apple.position.set(2.05 + Math.cos(a) * 0.2, 0.95 + (i % 2) * 0.06, 1.05 + Math.sin(a) * 0.2);
    stable.add(apple);
  }

  return stable;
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

  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(1.92, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.25,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.56;
  f.add(pool);

  const spireMat = new THREE.MeshPhysicalMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 0.65,
    roughness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  });
  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), spireMat);
  spire.scale.set(0.7, 1.9, 0.7);
  spire.position.y = 1.95;
  spire.castShadow = true;
  f.add(spire);

  // Animated water jet droplets orbiting outward in arcs
  const jetDrops = [];
  const dropGeo = new THREE.SphereGeometry(0.085, 8, 8);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 16; i++) {
    const drop = new THREE.Mesh(dropGeo, dropMat);
    f.add(drop);
    jetDrops.push({ mesh: drop, angle: (i / 16) * Math.PI * 2, phase: (i % 4) * 0.25 });
  }

  return { group: f, spire, jetDrops };
}

/**
 * Helper: Build a Wardrobe Crystal pedestal in the Sanctuary plaza.
 */
function buildWardrobeCrystal(stoneMat) {
  const g = new THREE.Group();
  const wx = 5.2;
  const wz = 2.6;
  const wy = getTerrainHeight(wx, wz);
  g.position.set(wx, wy, wz);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.45, 8), stoneMat);
  base.position.y = 0.225;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const mirror = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.56, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.52,
      roughness: 0.1,
      clearcoat: 1.0,
    })
  );
  mirror.position.y = 1.5;
  mirror.scale.set(0.9, 1.3, 0.55);
  mirror.castShadow = true;
  g.add(mirror);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.3, 28),
    new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);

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
  const shrines = [];
  const gates = {};
  const collectables = [];
  const droppedApples = new Map();
  let appleSeq = 1;

  // --- 1. SANCTUARY (0,0) ---
  const cabin = buildCedarCabin(woodMat, stoneMat);
  group.add(cabin.group);

  const stable = buildUnicornStable(woodMat);
  group.add(stable);

  const fountain = buildCrystalFountain(stoneMat);
  group.add(fountain.group);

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
  });

  // Cozy Canadian Cocoa Stand with red/white striped awning
  const cocoaStand = new THREE.Group();
  const csx = meadowBiome.x + 4.8;
  const csz = meadowBiome.z + 3.6;
  cocoaStand.position.set(csx, getTerrainHeight(csx, csz), csz);
  cocoaStand.rotation.y = -0.6;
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

  // Giant luminous Storybook Cedar Tree with hanging lanterns
  const treeGroup = new THREE.Group();
  const tx = woodsBiome.x + 3.4;
  const tz = woodsBiome.z - 4.2;
  treeGroup.position.set(tx, getTerrainHeight(tx, tz), tz);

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

  // Translucent glacial blue ice crystal clusters
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    roughness: 0.12,
    clearcoat: 1.0,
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

  // Animated Waterfall Ribbon splashing into turquoise pool
  const waterfallTex = createWaterfallTexture();
  const wfX = glacierBiome.x - 1.2;
  const wfZ = glacierBiome.z - 6.8;
  const wfY = getTerrainHeight(wfX, wfZ);

  const cliff = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 2.8), stoneMat);
  cliff.position.set(wfX, wfY + 2.2, wfZ - 1.1);
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  group.add(cliff);

  const wfRibbon = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 4.8),
    new THREE.MeshBasicMaterial({ map: waterfallTex, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  wfRibbon.position.set(wfX, wfY + 2.35, wfZ + 0.36);
  group.add(wfRibbon);

  const wfPool = new THREE.Mesh(
    new THREE.CircleGeometry(2.65, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.3,
      roughness: 0.08,
      transparent: true,
      opacity: 0.85,
    })
  );
  wfPool.rotation.x = -Math.PI / 2;
  wfPool.position.set(wfX, wfY + 0.08, wfZ + 2.1);
  group.add(wfPool);

  // Bubbling thermal spring with steam puffs
  const spX = glacierBiome.x + 4.8;
  const spZ = glacierBiome.z + 2.8;
  const spY = getTerrainHeight(spX, spZ);
  const springRim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.28, 8, 18), stoneMat);
  springRim.rotation.x = Math.PI / 2;
  springRim.position.set(spX, spY + 0.12, spZ);
  group.add(springRim);
  const springWater = new THREE.Mesh(
    new THREE.CircleGeometry(1.38, 20),
    new THREE.MeshBasicMaterial({ color: 0x2dd4bf })
  );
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

  // Crystal Pavilion
  const pavGroup = new THREE.Group();
  const pvX = summitBiome.x;
  const pvZ = summitBiome.z;
  const pvY = getTerrainHeight(pvX, pvZ);
  pavGroup.position.set(pvX, pvY, pvZ);

  const pavColMat = new THREE.MeshPhysicalMaterial({
    color: 0xf9a8d4,
    roughness: 0.18,
    metalness: 0.15,
    clearcoat: 1.0,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.2, 8), pavColMat);
    col.position.set(Math.cos(a) * 4.4, 2.1, Math.sin(a) * 4.4);
    col.castShadow = true;
    pavGroup.add(col);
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

  // --- 6. SNOW-DUSTED BC PINES (Instanced) ---
  const pinePositions = [];
  const goldenAngle = 2.3999632;
  for (let i = 0; i < 82; i++) {
    const rad = 11.5 + Math.sqrt(i / 82) * 35.5;
    const ang = i * goldenAngle;
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad;

    // Keep clear of all 5 biome clearings
    let tooClose = false;
    for (const b of BIOMES) {
      if (Math.hypot(px - b.x, pz - b.z) < 9.2) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    const py = getTerrainHeight(px, pz);
    if (py < 0.35) continue;

    pinePositions.push({ x: px, y: py, z: pz, scale: 0.8 + (i % 5) * 0.18, phase: i * 0.7 });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.8, 6);
  const cone1Geo = new THREE.ConeGeometry(1.55, 2.6, 7);
  const cone2Geo = new THREE.ConeGeometry(1.15, 2.2, 7);
  const snowCapGeo = new THREE.ConeGeometry(0.76, 1.35, 7);

  const pineCount = pinePositions.length;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, woodMat, pineCount);
  const cone1Inst = new THREE.InstancedMesh(
    cone1Geo,
    new THREE.MeshStandardMaterial({ color: 0x1e5645, roughness: 0.86 }),
    pineCount
  );
  const cone2Inst = new THREE.InstancedMesh(
    cone2Geo,
    new THREE.MeshStandardMaterial({ color: 0x266b56, roughness: 0.84 }),
    pineCount
  );
  const snowCapInst = new THREE.InstancedMesh(
    snowCapGeo,
    new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.72 }),
    pineCount
  );

  trunkInst.castShadow = true;
  cone1Inst.castShadow = true;
  cone2Inst.castShadow = true;

  const dummy = new THREE.Object3D();
  pinePositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 0.9 * p.scale, p.z);
    dummy.rotation.set(0, p.phase, 0);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 2.4 * p.scale, p.z);
    dummy.updateMatrix();
    cone1Inst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 3.85 * p.scale, p.z);
    dummy.updateMatrix();
    cone2Inst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 4.95 * p.scale, p.z);
    dummy.updateMatrix();
    snowCapInst.setMatrixAt(idx, dummy.matrix);
  });

  group.add(trunkInst, cone1Inst, cone2Inst, snowCapInst);

  // --- 7. GLOWING SNOW-CLOVER GRAZING PATCHES ---
  const cloverPositions = [
    new THREE.Vector3(-4.2, getTerrainHeight(-4.2, 4.6), 4.6),
    new THREE.Vector3(3.4, getTerrainHeight(3.4, 5.2), 5.2),
    new THREE.Vector3(-8.0, getTerrainHeight(-8.0, 2.2), 2.2),
    new THREE.Vector3(-22.5, getTerrainHeight(-22.5, 16.0), 16.0),
    new THREE.Vector3(-29.2, getTerrainHeight(-29.2, 9.2), 9.2),
  ];
  const cloverPatchMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 0.42,
    roughness: 0.55,
  });
  cloverPositions.forEach((pos) => {
    const patch = new THREE.Group();
    patch.position.copy(pos);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.42, 7), cloverPatchMat);
      leaf.rotation.x = -Math.PI / 2;
      leaf.position.set(Math.cos(a) * 0.34, 0.05, Math.sin(a) * 0.34);
      patch.add(leaf);
    }
    group.add(patch);
  });

  // --- 8. INTERACTIVE LOCKED RAINBOW GATES ---
  const padlockTex = createPadlockIconTexture();
  ['woods', 'glacier', 'summit'].forEach((biomeId) => {
    const biome = BIOMES.find((b) => b.id === biomeId);
    const dir = new THREE.Vector3(biome.x, 0, biome.z).normalize();
    const gatePos = dir.clone().multiplyScalar(Math.hypot(biome.x, biome.z) - 10.2);
    const gy = getTerrainHeight(gatePos.x, gatePos.z);

    const g = new THREE.Group();
    g.name = `RainbowGate-${biomeId}`;
    g.position.set(gatePos.x, gy, gatePos.z);
    g.rotation.y = Math.atan2(dir.x, dir.z);

    // Gate pillars
    const pilMat = new THREE.MeshPhysicalMaterial({
      color: biome.hex,
      roughness: 0.2,
      clearcoat: 1.0,
    });
    for (const px of [-2.8, 2.8]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 4.4, 8), pilMat);
      pil.position.set(px, 2.2, 0);
      pil.castShadow = true;
      g.add(pil);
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

  // --- 9. FLOATING STARDUST CRYSTALS ---
  const gemGeo = new THREE.OctahedronGeometry(0.36, 0);
  const gemColors = [0xf472b6, 0x38bdf8, 0xfbbf24, 0xa855f7, 0x34d399];
  const gemLocations = [];
  for (const b of BIOMES) {
    if (b.id === 'sanctuary') continue;
    for (let s = 1; s <= 4; s++) {
      const t = s / 5;
      const gx = b.x * t + Math.sin(s * 2.1 + b.x) * 1.4;
      const gz = b.z * t + Math.cos(s * 1.7 + b.z) * 1.4;
      gemLocations.push({ x: gx, z: gz, biomeId: b.id });
    }
  }
  gemLocations.forEach((loc, idx) => {
    const baseY = getTerrainHeight(loc.x, loc.z) + 1.05;
    const mat = new THREE.MeshPhysicalMaterial({
      color: gemColors[idx % gemColors.length],
      emissive: gemColors[idx % gemColors.length],
      emissiveIntensity: 0.58,
      roughness: 0.12,
      clearcoat: 1.0,
    });
    const mesh = new THREE.Mesh(gemGeo, mat);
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

  function update(elapsed, dt, unlockedBiomes = []) {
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
      s.crystal.position.y = 2.05 + Math.sin(elapsed * 2.1 + idx) * 0.16;
      const pulse = 1 + Math.sin(elapsed * 2.4 + idx) * 0.08;
      s.ringMesh.scale.set(pulse, pulse, 1);
    });

    // Spin wardrobe crystal
    wardrobe.crystal.rotation.y = elapsed * 0.9;
    wardrobe.crystal.position.y = 1.5 + Math.sin(elapsed * 2.0) * 0.12;

    // Spin Magic Fountain spire & animate water jets
    fountain.spire.rotation.y = -elapsed * 0.85;
    fountain.spire.position.y = 1.95 + Math.sin(elapsed * 1.9) * 0.12;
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
      const t = (elapsed * 0.28 + sp.offset) % 1;
      sp.mesh.position.set(
        -1.7 + Math.sin(t * 5 + elapsed) * 0.35,
        5.8 + t * 3.4,
        -1.2 + Math.cos(t * 4) * 0.22
      );
      sp.mesh.scale.setScalar(0.7 + t * 1.45);
      sp.mesh.material.opacity = Math.sin(t * Math.PI) * 0.52;
    });

    // Woods lanterns sway
    lanterns.forEach((l) => {
      l.pivot.rotation.z = Math.sin(elapsed * 1.6 + l.phase) * 0.12;
    });

    // Waterfall scrolling UV & thermal spring steam
    waterfallTex.offset.y = (elapsed * 0.95) % 1;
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
  }

  return {
    group,
    interactables,
    interactableMeshes,
    shrines,
    gates,
    collectables,
    getCloverPositions,
    spawnDroppedApple,
    removeApple,
    setGateUnlocked,
    shatterGate,
    update,
  };
}
