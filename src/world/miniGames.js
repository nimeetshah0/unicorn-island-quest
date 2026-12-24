/* =====================================================================
   Unicorn Island 3D — 4 Live 3D Open-World Mini-Games Engine
   1) race   — Starlight Unicorn Race (with Rival Unicorn Comet + Boost Pads)
   2) hoops  — Rainbow Sky-Hoops (with Cloud Trampoline Pads!)
   3) stars  — Falling Starlight Catch (45s meteor shower + landing rings)
   4) melody — Rainbow Melody Steps (5 glowing pentatonic pads + Simon-Says)
   ===================================================================== */

import * as THREE from 'three';
import { createUnicornPet } from '../entities/unicornPet.js';
import { playSound, playNote } from '../audio/sound.js';

export const MINI_GAME_CATALOG = [
  {
    id: 'race',
    name: 'Starlight Unicorn Race',
    shortName: 'Unicorn Race',
    emoji: '🏁',
    color: '#ec4899',
    start: { x: 0, z: 30 },
    firstTarget: { x: 14, z: 32 },
    requiresMount: true,
    desc: 'Gallop through 8 rainbow gates against Comet! Hit boost pads to zoom!',
    rewardLabel: '+15 to +25 Gems',
  },
  {
    id: 'hoops',
    name: 'Rainbow Sky-Hoops',
    shortName: 'Sky-Hoops',
    emoji: '🌈',
    color: '#8b5cf6',
    start: { x: -36, z: 29 },
    firstTarget: { x: -42, z: 36 },
    requiresMount: true,
    desc: 'Bounce off glowing cloud pads & soar through 8 sky hoops in 60s!',
    rewardLabel: '+15 to +30 Gems',
  },
  {
    id: 'stars',
    name: 'Falling Starlight Catch',
    shortName: 'Star Catch',
    emoji: '⭐',
    color: '#f59e0b',
    start: { x: 0, z: -28 },
    firstTarget: { x: 0, z: -38 },
    requiresMount: false,
    desc: 'Catch falling golden stars, hearts & super-stars before they fade!',
    rewardLabel: '+12 to +35 Gems',
  },
  {
    id: 'melody',
    name: 'Rainbow Melody Steps',
    shortName: 'Melody Steps',
    emoji: '🎵',
    color: '#14b8a6',
    start: { x: 17, z: -2 },
    firstTarget: { x: 22, z: -3 },
    requiresMount: false,
    desc: 'Repeat the glowing unicorn song on 5 musical pads (or jam anytime!)',
    rewardLabel: '+25 Gems',
  },
  {
    id: 'flowers',
    name: 'Blossom Rush Quest',
    shortName: 'Flower Quest',
    emoji: '🌸',
    color: '#ec4899',
    start: { x: 12, z: 16 },
    firstTarget: { x: 18, z: 19 },
    requiresMount: false,
    desc: 'Pick all 12 glowing meadow flowers before the 45s timer runs out!',
    rewardLabel: '+12 to +30 Gems',
  },
  {
    id: 'tower',
    name: 'Rainbow Tower Obby',
    shortName: 'Tower Obby',
    emoji: '🗼',
    color: '#a855f7',
    start: { x: 9.5, z: 37.6 },
    firstTarget: { x: 9.5, z: 45 },
    requiresMount: false,
    desc: 'Climb 4 rainbow sky stages with moving clouds, trampolines & checkpoints!',
    rewardLabel: '+30 Gems',
  },
];

const FLOWER_CENTER = { x: 18, z: 19 };
const FLOWER_TIME_LIMIT = 45;
const FLOWER_SPOTS = [
  // Inner ring (4 flowers at radius 3.8m)
  { x: 18 + 3.8, z: 19, color: 0xf472b6 },
  { x: 18, z: 19 + 3.8, color: 0xfacc15 },
  { x: 18 - 3.8, z: 19, color: 0xa855f7 },
  { x: 18, z: 19 - 3.8, color: 0x38bdf8 },
  // Outer ring (8 flowers at radius 8.2m)
  ...Array.from({ length: 8 }, (_, i) => {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cols = [0xf43f5e, 0xfb923c, 0xfde047, 0x34d399, 0x38bdf8, 0x818cf8, 0xc084fc, 0xf472b6];
    return {
      x: FLOWER_CENTER.x + Math.cos(ang) * 8.2,
      z: FLOWER_CENTER.z + Math.sin(ang) * 8.2,
      color: cols[i % cols.length],
    };
  }),
];

const STARS_CENTER = { x: 0, z: -38 };

export const RACE_WAYPOINTS = [
  { x: 14, z: 32 },
  { x: 21, z: 44 },
  { x: 13, z: 56 },
  { x: 0, z: 59 },
  { x: -13, z: 56 },
  { x: -21, z: 44 },
  { x: -14, z: 32 },
  { x: 0, z: 30 },
];

const RACE_BOOST_PADS = [
  { x: 7, z: 31 },
  { x: 18, z: 50 },
  { x: -18, z: 50 },
];

export const HOOP_WAYPOINTS = [
  { x: -42, z: 36, h: 1.45, pad: false },
  { x: -50, z: 47, h: 1.95, pad: true },
  { x: -62, z: 46, h: 1.6, pad: false },
  { x: -68, z: 36, h: 2.15, pad: true },
  { x: -65, z: 24, h: 1.6, pad: false },
  { x: -52, z: 20, h: 2.0, pad: true },
  { x: -41, z: 22, h: 1.55, pad: false },
  { x: -36, z: 29, h: 1.85, pad: true },
];

export const MELODY_CENTER = { x: 22, z: -3 };
const MELODY_PADS = [
  { idx: 0, note: 'C4', freq: 261.63, color: 0xef4444, glow: 0xfca5a5, label: 'Do' },
  { idx: 1, note: 'D4', freq: 293.66, color: 0xf97316, glow: 0xfdba74, label: 'Re' },
  { idx: 2, note: 'E4', freq: 329.63, color: 0xeab308, glow: 0xfde047, label: 'Mi' },
  { idx: 3, note: 'G4', freq: 392.0, color: 0x10b981, glow: 0x6ee7b7, label: 'Sol' },
  { idx: 4, note: 'A4', freq: 440.0, color: 0x8b5cf6, glow: 0xc4b5fd, label: 'La' },
];

const PENTATONIC_HOOP_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

function createPillSign(label, bgColor = '#7c3aed') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const pad = 12;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(pad + w - r, pad);
  ctx.arc(pad + w - r, pad + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(pad + r, pad + h);
  ctx.arc(pad + r, pad + r, r, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();

  ctx.font = 'bold 40px "Nunito", "Quicksand", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.4, 0.74, 1);
  return { sprite, tex, mat };
}

function createCheckeredTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#1e1b4b';
      ctx.fillRect(x * 16, y * 16, 16, 16);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createMiniGameManager({
  scene,
  getTerrainHeight,
  spawnBurst,
  interactables,
  interactableMeshes,
}) {
  const root = new THREE.Group();
  root.name = 'MiniGamesRoot';
  scene?.add(root);

  const disposables = [];
  function track(obj) {
    if (obj) disposables.push(obj);
    return obj;
  }

  // Shared materials
  const postMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 }));
  const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.7 }));
  const checkerTex = track(createCheckeredTexture());
  const checkerMat = track(new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.45 }));

  function registerStartInteractable(gameMeta, meshGroup) {
    meshGroup.traverse((c) => {
      c.userData.kind = 'minigame';
      c.userData.gameId = gameMeta.id;
    });
    if (Array.isArray(interactableMeshes)) {
      interactableMeshes.push(meshGroup);
    }
    if (Array.isArray(interactables)) {
      interactables.push({
        id: `minigame-${gameMeta.id}`,
        kind: 'minigame',
        gameId: gameMeta.id,
        name: gameMeta.shortName,
        position: new THREE.Vector3(
          gameMeta.start.x,
          getTerrainHeight(gameMeta.start.x, gameMeta.start.z),
          gameMeta.start.z
        ),
        radius: 3.8,
      });
    }
  }

  function buildStartPost(gameMeta, signText, accentHex) {
    const g = new THREE.Group();
    const gy = getTerrainHeight(gameMeta.start.x, gameMeta.start.z);
    g.position.set(gameMeta.start.x, gy, gameMeta.start.z);

    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.52, 0.65, 0.32, 12)), goldMat);
    base.position.y = 0.16;
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 2.7, 10)), postMat);
    pole.position.y = 1.45;
    const orbMat = track(new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }));
    const orb = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.36, 0)), orbMat);
    orb.position.y = 3.0;

    const sign = createPillSign(signText, gameMeta.color);
    track(sign.tex);
    track(sign.mat);
    sign.sprite.position.set(0, 3.85, 0);

    g.add(base, pole, orb, sign.sprite);
    root.add(g);
    registerStartInteractable(gameMeta, g);
    return { group: g, orb };
  }

  // ── 1. RACE START ARCH, CHECKPOINT GATES & BOOST PADS ────────────────────
  const raceMeta = MINI_GAME_CATALOG[0];
  const raceStartArch = new THREE.Group();
  {
    const gy = getTerrainHeight(raceMeta.start.x, raceMeta.start.z);
    raceStartArch.position.set(raceMeta.start.x, gy, raceMeta.start.z);
    // Orient arch perpendicular to start -> gate 1
    const dx = RACE_WAYPOINTS[0].x - raceMeta.start.x;
    const dz = RACE_WAYPOINTS[0].z - raceMeta.start.z;
    raceStartArch.rotation.y = Math.atan2(dx, dz);

    const pillarGeo = track(new THREE.CylinderGeometry(0.22, 0.28, 4.2, 10));
    const leftP = new THREE.Mesh(pillarGeo, postMat);
    leftP.position.set(-2.9, 2.1, 0);
    const rightP = new THREE.Mesh(pillarGeo, postMat);
    rightP.position.set(2.9, 2.1, 0);

    const banner = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.68, 0.22)), checkerMat);
    banner.position.set(0, 3.9, 0);

    const archRainbow = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.95, 0.16, 10, 28, Math.PI)),
      track(new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xdb2777, emissiveIntensity: 0.45 }))
    );
    archRainbow.position.set(0, 3.95, 0);

    const sign = createPillSign('🏁 Unicorn Race', '#db2777');
    track(sign.tex);
    track(sign.mat);
    sign.sprite.position.set(0, 5.2, 0);

    raceStartArch.add(leftP, rightP, banner, archRainbow, sign.sprite);
    root.add(raceStartArch);
    registerStartInteractable(raceMeta, raceStartArch);
  }

  const raceGates = RACE_WAYPOINTS.map((wp, idx) => {
    const g = new THREE.Group();
    const gy = getTerrainHeight(wp.x, wp.z);
    g.position.set(wp.x, gy, wp.z);
    const next = RACE_WAYPOINTS[(idx + 1) % RACE_WAYPOINTS.length];
    g.rotation.y = Math.atan2(next.x - wp.x, next.z - wp.z);

    const mat = track(new THREE.MeshStandardMaterial({
      color: idx === RACE_WAYPOINTS.length - 1 ? 0xfbbf24 : 0x38bdf8,
      emissive: idx === RACE_WAYPOINTS.length - 1 ? 0xf59e0b : 0xec4899,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.88,
      roughness: 0.2,
    }));
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(2.65, 0.22, 10, 28, Math.PI)), mat);
    ring.position.y = 0.2;
    const floorRing = new THREE.Mesh(
      track(new THREE.RingGeometry(1.85, 2.35, 28)),
      track(new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }))
    );
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.16;

    g.add(ring, floorRing);
    g.visible = false;
    root.add(g);
    return { group: g, ring, mat, floorRing, wp };
  });

  const boostPadGeo = track(new THREE.BoxGeometry(2.4, 0.14, 3.4));
  const boostPadMat = track(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.2,
  }));
  const raceBoostPads = RACE_BOOST_PADS.map((bp, idx) => {
    const pad = new THREE.Mesh(boostPadGeo, boostPadMat);
    const next = RACE_WAYPOINTS[idx === 0 ? 0 : idx === 1 ? 2 : 6];
    pad.position.set(bp.x, getTerrainHeight(bp.x, bp.z) + 0.1, bp.z);
    pad.rotation.y = Math.atan2(next.x - bp.x, next.z - bp.z);
    pad.visible = false;
    root.add(pad);
    return { mesh: pad, x: bp.x, z: bp.z, cooldown: 0 };
  });

  // Lazy rival unicorn Comet (built on first race start)
  let comet = null;
  let cometWpIdx = 0;

  // ── 2. SKY-HOOPS START POST, HOOPS & CLOUD TRAMPOLINE PADS ───────────────
  const hoopsMeta = MINI_GAME_CATALOG[1];
  const hoopsPost = buildStartPost(hoopsMeta, '🌈 Sky-Hoops', 0x8b5cf6);

  const hoopColorList = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x06b6d4, 0x3b82f6, 0x8b5cf6, 0xec4899];
  const cloudPadMat = track(new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.52,
    roughness: 0.4,
  }));
  const cloudPadGeo = track(new THREE.CylinderGeometry(1.45, 1.65, 0.34, 18));

  const skyHoops = HOOP_WAYPOINTS.map((hp, idx) => {
    const prev = idx === 0 ? hoopsMeta.start : HOOP_WAYPOINTS[idx - 1];
    const dirX = hp.x - prev.x;
    const dirZ = hp.z - prev.z;
    const len = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / len;
    const uz = dirZ / len;
    const gy = getTerrainHeight(hp.x, hp.z);

    const g = new THREE.Group();
    const centerY = gy + hp.h + 1.1;
    g.position.set(hp.x, centerY, hp.z);
    g.rotation.y = Math.atan2(ux, uz);

    const col = hoopColorList[idx % hoopColorList.length];
    const mat = track(new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.25,
    }));
    const torus = new THREE.Mesh(track(new THREE.TorusGeometry(2.05, 0.22, 12, 32)), mat);
    g.add(torus);
    g.visible = false;
    root.add(g);

    let pad = null;
    if (hp.pad) {
      const px = hp.x - ux * 3.4;
      const pz = hp.z - uz * 3.4;
      const py = getTerrainHeight(px, pz);
      const padMesh = new THREE.Mesh(cloudPadGeo, cloudPadMat);
      padMesh.position.set(px, py + 0.18, pz);
      padMesh.visible = false;
      root.add(padMesh);
      pad = { mesh: padMesh, x: px, z: pz, cooldown: 0 };
    }

    return { group: g, torus, mat, wp: hp, centerY, pad };
  });

  // ── 3. FALLING STARLIGHT CATCH POST & STAR POOL ──────────────────────────
  const starsMeta = MINI_GAME_CATALOG[2];
  const starsPost = buildStartPost(starsMeta, '⭐ Star Catch', 0xfbbf24);
  const fallingStars = [];
  const starGeo = track(new THREE.OctahedronGeometry(0.56, 0));
  const landingRingGeo = track(new THREE.RingGeometry(0.85, 1.25, 24));
  landingRingGeo.rotateX(-Math.PI / 2);

  function clearFallingStars() {
    while (fallingStars.length > 0) {
      const st = fallingStars.pop();
      root.remove(st.mesh);
      root.remove(st.ring);
      st.mat.dispose();
      st.ringMat.dispose();
    }
  }

  function spawnFallingStar() {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * 8.2;
    const sx = STARS_CENTER.x + Math.cos(angle) * rad;
    const sz = STARS_CENTER.z + Math.sin(angle) * rad;
    const groundY = getTerrainHeight(sx, sz);

    const roll = Math.random();
    let kind = 'gold';
    let points = 1;
    let color = 0xfde047;
    if (roll > 0.84) {
      kind = 'rainbow';
      points = 3;
      color = 0x38bdf8;
    } else if (roll > 0.56) {
      kind = 'heart';
      points = 2;
      color = 0xf472b6;
    }

    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.35,
    });
    const mesh = new THREE.Mesh(starGeo, mat);
    mesh.position.set(sx, groundY + 12 + Math.random() * 4, sz);

    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(landingRingGeo, ringMat);
    ring.position.set(sx, groundY + 0.16, sz);

    root.add(mesh, ring);
    fallingStars.push({
      mesh,
      ring,
      mat,
      ringMat,
      x: sx,
      z: sz,
      groundY,
      speed: 3.0 + Math.random() * 1.2,
      landed: false,
      stayTimer: 4.5,
      points,
      kind,
      color,
    });
  }

  // ── 4. RAINBOW MELODY STEPS (ALWAYS-VISIBLE FREE-ROAM PIANO + SIMON-SAYS) ─
  const melodyMeta = MINI_GAME_CATALOG[3];
  const melodyPost = buildStartPost(melodyMeta, '🎵 Melody Steps', 0x14b8a6);
  const padGeo = track(new THREE.CylinderGeometry(1.05, 1.2, 0.28, 18));
  const pillarGeo = track(new THREE.CylinderGeometry(0.65, 0.95, 3.2, 16, 1, true));

  const melodyPads = MELODY_PADS.map((def, i) => {
    // Semicircle facing toward sanctuary side
    const ang = Math.PI * 0.62 + (i / (MELODY_PADS.length - 1)) * Math.PI * 0.96;
    const px = MELODY_CENTER.x + Math.cos(ang) * 3.6;
    const pz = MELODY_CENTER.z + Math.sin(ang) * 3.6;
    const py = getTerrainHeight(px, pz);

    const mat = track(new THREE.MeshStandardMaterial({
      color: def.color,
      emissive: def.color,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.15,
    }));
    const mesh = new THREE.Mesh(padGeo, mat);
    mesh.position.set(px, py + 0.14, pz);

    const pillarMat = track(new THREE.MeshBasicMaterial({
      color: def.glow,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(px, py + 1.7, pz);

    root.add(mesh, pillar);
    return {
      ...def,
      x: px,
      z: pz,
      y: py,
      mesh,
      mat,
      pillar,
      pillarMat,
      litTimer: 0,
      stepCooldown: 0,
    };
  });

  function lightPad(padIdx, duration = 0.48) {
    const pad = melodyPads[padIdx];
    if (!pad) return;
    pad.litTimer = Math.max(pad.litTimer, duration);
    pad.mat.emissiveIntensity = 1.4;
    pad.pillarMat.opacity = 0.58;
    playNote(pad.freq, 0.38);
    spawnBurst?.(new THREE.Vector3(pad.x, pad.y + 0.6, pad.z), pad.color, 6);
  }

  // ── 5. BLOSSOM RUSH TIMED FLOWER-PICKING QUEST ───────────────────────────
  const flowersMeta = MINI_GAME_CATALOG[4];
  const flowersPost = buildStartPost(flowersMeta, '🌸 Flower Quest', 0xec4899);
  const fStemGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 0.62, 6));
  const fStemMat = track(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 }));
  const fLeafGeo = track(new THREE.SphereGeometry(0.16, 6, 5));
  const fPetalGeo = track(new THREE.SphereGeometry(0.19, 8, 6));
  const fCenterGeo = track(new THREE.SphereGeometry(0.14, 8, 6));
  const fCenterMat = track(new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.3,
  }));
  const fRingGeo = track(new THREE.RingGeometry(0.65, 0.92, 24));

  const questFlowers = FLOWER_SPOTS.map((spot, idx) => {
    const g = new THREE.Group();
    const gy = getTerrainHeight(spot.x, spot.z);
    g.position.set(spot.x, gy, spot.z);

    const bloom = new THREE.Group();
    bloom.position.y = 0.25;

    const stem = new THREE.Mesh(fStemGeo, fStemMat);
    stem.position.y = 0.3;
    bloom.add(stem);

    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(fLeafGeo, fStemMat);
      leaf.scale.set(1.4, 0.35, 0.72);
      leaf.position.set(side * 0.16, 0.22, 0);
      leaf.rotation.z = side * 0.45;
      bloom.add(leaf);
    }

    const petalMat = track(new THREE.MeshStandardMaterial({
      color: spot.color,
      emissive: spot.color,
      emissiveIntensity: 0.48,
      roughness: 0.32,
    }));
    const head = new THREE.Group();
    head.position.y = 0.66;
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(fPetalGeo, petalMat);
      petal.position.set(Math.cos(ang) * 0.24, 0, Math.sin(ang) * 0.24);
      petal.scale.set(1.0, 0.46, 1.0);
      head.add(petal);
    }
    const center = new THREE.Mesh(fCenterGeo, fCenterMat);
    center.scale.set(1.0, 0.75, 1.0);
    center.position.y = 0.06;
    head.add(center);
    bloom.add(head);

    const ringMat = track(new THREE.MeshBasicMaterial({
      color: spot.color,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(fRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;

    g.add(bloom, ring);
    g.visible = false;
    root.add(g);
    return {
      idx,
      x: spot.x,
      z: spot.z,
      y: gy,
      color: spot.color,
      group: g,
      bloom,
      ring,
      ringMat,
      picked: false,
    };
  });

  // ── ACTIVE GAME STATE ────────────────────────────────────────────────────
  let activeGameId = null;
  let phase = 'idle'; // 'countdown' | 'playing' | 'playback' | 'input'
  let timer = 0;
  let countdownTimer = 0;
  let lastCountdownNum = 0;
  let score = 0;
  let checkpointIdx = 0;
  let spawnAccum = 0;
  let melodySeq = [];
  let melodyRound = 1;
  let melodyPlayIdx = 0;
  let melodyPlayWait = 0;
  let melodyInputIdx = 0;
  let flashCallback = null;
  let controllerRef = null;
  let playerInsidePadIdx = -1;

  function emitFlash(text) {
    flashCallback?.(text);
  }

  function hideAllCourseVisuals() {
    hoopsPost.group.visible = true;
    starsPost.group.visible = true;
    melodyPost.group.visible = true;
    flowersPost.group.visible = true;
    raceGates.forEach((g) => { g.group.visible = false; });
    raceBoostPads.forEach((p) => { p.mesh.visible = false; });
    if (comet?.group) comet.group.visible = false;
    skyHoops.forEach((h) => {
      h.group.visible = false;
      if (h.pad) h.pad.mesh.visible = false;
    });
    questFlowers.forEach((fl) => {
      fl.group.visible = false;
      fl.picked = false;
    });
    clearFallingStars();
  }

  function buildMelodySequence(len) {
    const seq = [];
    for (let i = 0; i < len; i++) {
      seq.push(Math.floor(Math.random() * MELODY_PADS.length));
    }
    return seq;
  }

  function beginMelodyPlayback() {
    phase = 'playback';
    melodyPlayIdx = 0;
    melodyPlayWait = 0.5;
    melodyInputIdx = 0;
    emitFlash(`🎵 Round ${melodyRound}: Listen!`);
  }

  function stopGame() {
    activeGameId = null;
    phase = 'idle';
    controllerRef?.setMovementLocked?.(false);
    hideAllCourseVisuals();
  }

  function startGame(gameId, { controller, onFlash } = {}) {
    stopGame();
    const meta = MINI_GAME_CATALOG.find((m) => m.id === gameId);
    if (!meta) return false;

    activeGameId = gameId;
    controllerRef = controller || controllerRef;
    flashCallback = onFlash || flashCallback;
    score = 0;
    timer = 0;
    checkpointIdx = 0;

    controllerRef?.teleportTo(meta.start.x, meta.start.z);
    controllerRef?.facePoint(meta.firstTarget.x, meta.firstTarget.z, true);

    if (gameId === 'race') {
      phase = 'countdown';
      countdownTimer = 3.0;
      lastCountdownNum = 3;
      controllerRef?.setMovementLocked?.(true);
      raceGates.forEach((g, i) => {
        g.group.visible = true;
        g.mat.opacity = i === 0 ? 0.96 : 0.34;
        g.ring.scale.setScalar(i === 0 ? 1.08 : 0.94);
      });
      raceBoostPads.forEach((p) => {
        p.mesh.visible = true;
        p.cooldown = 0;
      });

      if (!comet) {
        comet = createUnicornPet(
          { coat: 'lavenderMist', mane: 'skyBlue', horn: 'classicGold', accessory: 'royalTiara' },
          3
        );
        comet.group.name = 'RivalUnicornComet';
        scene?.add(comet.group);
      }
      comet.group.visible = true;
      cometWpIdx = 0;
      const startSideX = meta.start.x - 1.5;
      const startSideZ = meta.start.z + 1.1;
      comet.group.position.set(startSideX, getTerrainHeight(startSideX, startSideZ), startSideZ);
      comet.group.rotation.y = Math.atan2(
        RACE_WAYPOINTS[0].x - startSideX,
        RACE_WAYPOINTS[0].z - startSideZ
      );
      emitFlash('3… Get Ready!');
      playSound('countdown');
    } else if (gameId === 'hoops') {
      phase = 'playing';
      timer = 60;
      hoopsPost.group.visible = false;
      skyHoops.forEach((h, i) => {
        h.group.visible = true;
        h.mat.opacity = i === 0 ? 1 : 0.45;
        h.group.scale.setScalar(i === 0 ? 1.1 : 0.92);
        if (h.pad) {
          h.pad.mesh.visible = true;
          h.pad.cooldown = 0;
        }
      });
      emitFlash('🌈 Soar through 8 Hoops!');
      playSound('go');
    } else if (gameId === 'stars') {
      phase = 'playing';
      timer = 45;
      starsPost.group.visible = false;
      spawnAccum = 0;
      for (let i = 0; i < 3; i++) spawnFallingStar();
      emitFlash('⭐ Catch Falling Stars!');
      playSound('go');
    } else if (gameId === 'melody') {
      melodyPost.group.visible = false;
      melodyRound = 1;
      melodySeq = buildMelodySequence(3);
      beginMelodyPlayback();
    } else if (gameId === 'flowers') {
      phase = 'playing';
      timer = FLOWER_TIME_LIMIT;
      score = 0;
      flowersPost.group.visible = false;
      questFlowers.forEach((fl) => {
        fl.picked = false;
        fl.group.visible = true;
        fl.group.scale.setScalar(1);
      });
      emitFlash(`🌸 Pick all 12 Flowers in ${FLOWER_TIME_LIMIT}s!`);
      playSound('go');
    }
    return true;
  }

  function replayMelody() {
    if (activeGameId === 'melody' && phase === 'input') {
      beginMelodyPlayback();
    }
  }

  function update(dt, elapsed, playerPos, controller) {
    if (controller) controllerRef = controller;

    // Gentle idle spin on start-post crystals
    hoopsPost.orb.rotation.y = elapsed * 1.4;
    starsPost.orb.rotation.y = -elapsed * 1.4;
    melodyPost.orb.rotation.y = elapsed * 1.2;
    flowersPost.orb.rotation.y = -elapsed * 1.5;

    // Decay melody pad lights & support ALWAYS-ON free-roam unicorn floor piano!
    let steppedPadIdx = -1;
    for (let i = 0; i < melodyPads.length; i++) {
      const p = melodyPads[i];
      if (p.litTimer > 0) {
        p.litTimer = Math.max(0, p.litTimer - dt);
        const k = p.litTimer / 0.48;
        p.mat.emissiveIntensity = 0.25 + k * 1.15;
        p.pillarMat.opacity = k * 0.58;
      }
      if (p.stepCooldown > 0) p.stepCooldown -= dt;
      if (playerPos && Math.hypot(playerPos.x - p.x, playerPos.z - p.z) < 1.38) {
        steppedPadIdx = i;
      }
    }

    if (steppedPadIdx !== -1 && steppedPadIdx !== playerInsidePadIdx) {
      const pad = melodyPads[steppedPadIdx];
      if (pad.stepCooldown <= 0) {
        pad.stepCooldown = 0.28;
        if (activeGameId === 'melody' && phase === 'input') {
          lightPad(steppedPadIdx, 0.5);
          if (steppedPadIdx === melodySeq[melodyInputIdx]) {
            melodyInputIdx += 1;
            if (melodyInputIdx >= melodySeq.length) {
              score = melodyRound;
              if (melodyRound >= 3) {
                playSound('levelup');
                const finishedResult = {
                  gameId: 'melody',
                  title: '🎵 Rainbow Melody Champion!',
                  summary: 'You played all 3 magical unicorn songs!',
                  score: 3,
                  gems: 25,
                  won: true,
                };
                stopGame();
                return { active: false, guideOverride: null, hudSnapshot: null, finishedResult };
              }
              melodyRound += 1;
              melodySeq = buildMelodySequence(melodyRound + 2);
              playSound('success');
              emitFlash(`✨ Yay! Round ${melodyRound}!`);
              beginMelodyPlayback();
            }
          } else {
            playSound('retry');
            emitFlash('💛 Almost! Listen again…');
            beginMelodyPlayback();
          }
        } else if (!activeGameId) {
          // Free-roam musical floor piano!
          lightPad(steppedPadIdx, 0.42);
        }
      }
    }
    playerInsidePadIdx = steppedPadIdx;

    if (!activeGameId) {
      return { active: false, guideOverride: null, hudSnapshot: null, finishedResult: null };
    }

    let guideOverride = null;
    let hudSnapshot = null;
    let finishedResult = null;

    if (activeGameId === 'race') {
      if (phase === 'countdown') {
        controllerRef?.setMovementLocked?.(true);
        countdownTimer -= dt;
        const cNum = Math.ceil(countdownTimer);
        if (cNum !== lastCountdownNum && cNum > 0) {
          lastCountdownNum = cNum;
          emitFlash(`${cNum}…`);
          playSound('countdown');
        }
        if (comet) {
          comet.update(dt, elapsed, {
            isRiding: true,
            isMoving: false,
            playerPos: null,
            getTerrainHeight,
          });
        }
        if (countdownTimer <= 0) {
          phase = 'playing';
          controllerRef?.setMovementLocked?.(false);
          emitFlash('GO!! 🏁');
          playSound('go');
        }
      } else if (phase === 'playing') {
        timer += dt;

        // Boost pads
        for (const bp of raceBoostPads) {
          if (bp.cooldown > 0) bp.cooldown -= dt;
          bp.mesh.position.y = getTerrainHeight(bp.x, bp.z) + 0.1 + Math.sin(elapsed * 5) * 0.04;
          if (playerPos && bp.cooldown <= 0 && Math.hypot(playerPos.x - bp.x, playerPos.z - bp.z) < 2.2) {
            bp.cooldown = 2.0;
            controllerRef?.setSpeedBoost?.(1.48, 2.2);
            playSound('boost');
            emitFlash('⚡ TURBO BOOST!');
          }
        }

        // Move Rival Unicorn Comet around the 8 waypoints with encouraging rubber-banding
        if (comet && comet.group) {
          const targetWp = RACE_WAYPOINTS[cometWpIdx];
          const cdx = targetWp.x - comet.group.position.x;
          const cdz = targetWp.z - comet.group.position.z;
          const cdist = Math.hypot(cdx, cdz);
          if (cdist < 2.4 && cometWpIdx < RACE_WAYPOINTS.length - 1) {
            cometWpIdx += 1;
          }
          const aheadDelta = cometWpIdx - checkpointIdx;
          const cometSpeed = aheadDelta > 1 ? 6.2 : aheadDelta < -1 ? 7.9 : 7.0;
          if (cdist > 0.25) {
            comet.group.position.x += (cdx / cdist) * cometSpeed * dt;
            comet.group.position.z += (cdz / cdist) * cometSpeed * dt;
            comet.group.position.y = getTerrainHeight(comet.group.position.x, comet.group.position.z);
            comet.group.rotation.y = Math.atan2(cdx, cdz);
          }
          comet.update(dt, elapsed, {
            isRiding: true,
            isMoving: cdist > 0.25,
            playerPos: null,
            getTerrainHeight,
          });
        }

        // Check active race gate
        const currGate = raceGates[checkpointIdx];
        if (currGate && playerPos) {
          currGate.ring.rotation.z = Math.sin(elapsed * 3) * 0.05;
          const d = Math.hypot(playerPos.x - currGate.wp.x, playerPos.z - currGate.wp.z);
          if (d < 4.0) {
            playSound('hoop');
            spawnBurst?.(new THREE.Vector3(currGate.wp.x, getTerrainHeight(currGate.wp.x, currGate.wp.z) + 1.4, currGate.wp.z), 0xfde047, 12);
            currGate.mat.opacity = 0.22;
            checkpointIdx += 1;
            if (checkpointIdx >= RACE_WAYPOINTS.length) {
              const won = cometWpIdx < RACE_WAYPOINTS.length - 1 || timer < 28;
              const timeSec = Math.round(timer * 10) / 10;
              finishedResult = {
                gameId: 'race',
                title: won ? '🥇 1st Place Champion!' : '🥈 Awesome Race Finish!',
                summary: `Finished in ${timeSec}s against Comet!`,
                timeSec,
                won,
                gems: won ? 25 : 15,
              };
              stopGame();
              return { active: false, guideOverride: null, hudSnapshot: null, finishedResult };
            }
            const nextGate = raceGates[checkpointIdx];
            nextGate.mat.opacity = 0.96;
            nextGate.ring.scale.setScalar(1.08);
          }
        }
      }

      const activeWp = RACE_WAYPOINTS[Math.min(checkpointIdx, RACE_WAYPOINTS.length - 1)];
      guideOverride = {
        x: activeWp.x,
        z: activeWp.z,
        label: `🏁 Gate ${checkpointIdx + 1}/${RACE_WAYPOINTS.length}`,
      };
      const rank = checkpointIdx >= cometWpIdx ? '1st 🥇' : '2nd 🥈';
      hudSnapshot = {
        gameId: 'race',
        emoji: '🏁',
        title: 'Starlight Unicorn Race',
        statA: `Gate ${Math.min(checkpointIdx + 1, RACE_WAYPOINTS.length)}/${RACE_WAYPOINTS.length}`,
        statB: phase === 'countdown' ? `${Math.max(1, Math.ceil(countdownTimer))}…` : `${timer.toFixed(1)}s`,
        statC: phase === 'countdown' ? 'Wait for GO!' : rank,
        showReplay: false,
      };
    } else if (activeGameId === 'hoops') {
      timer = Math.max(0, timer - dt);
      const curr = skyHoops[checkpointIdx];
      skyHoops.forEach((h, i) => {
        if (i >= checkpointIdx) {
          h.torus.rotation.z = elapsed * (i === checkpointIdx ? 1.8 : 0.7);
        }
        if (h.pad) {
          if (h.pad.cooldown > 0) h.pad.cooldown -= dt;
          h.pad.mesh.position.y = getTerrainHeight(h.pad.x, h.pad.z) + 0.18 + Math.sin(elapsed * 4.5 + i) * 0.05;
          if (playerPos && h.pad.cooldown <= 0 && Math.hypot(playerPos.x - h.pad.x, playerPos.z - h.pad.z) < 1.95) {
            h.pad.cooldown = 0.9;
            controllerRef?.triggerSuperJump?.(12.2);
            playSound('hop');
          }
        }
      });

      if (curr && playerPos) {
        const horiz = Math.hypot(playerPos.x - curr.wp.x, playerPos.z - curr.wp.z);
        const vert = Math.abs((playerPos.y + 1.0) - curr.centerY);
        if (horiz < 2.95 && vert < 2.35) {
          score += 1;
          playNote(PENTATONIC_HOOP_FREQS[score - 1] || 1046.5, 0.36);
          spawnBurst?.(new THREE.Vector3(curr.wp.x, curr.centerY, curr.wp.z), hoopColorList[checkpointIdx], 16);
          emitFlash(`🌈 Hoop ${score}/8!`);
          curr.group.visible = false;
          checkpointIdx += 1;
          if (checkpointIdx >= skyHoops.length) {
            finishedResult = {
              gameId: 'hoops',
              title: '🌈 All 8 Sky-Hoops Cleared!',
              summary: `Amazing flying with ${Math.ceil(timer)}s left!`,
              score: 8,
              gems: 30,
              won: true,
            };
            stopGame();
            return { active: false, guideOverride: null, hudSnapshot: null, finishedResult };
          }
          skyHoops[checkpointIdx].group.scale.setScalar(1.12);
          skyHoops[checkpointIdx].mat.opacity = 1;
        }
      }

      if (timer <= 0) {
        finishedResult = {
          gameId: 'hoops',
          title: '🌈 Sky-Hoops Complete!',
          summary: `You soared through ${score} of 8 hoops!`,
          score,
          gems: Math.max(15, 12 + score * 2),
          won: score >= 5,
        };
        stopGame();
        return { active: false, guideOverride: null, hudSnapshot: null, finishedResult };
      }

      const nextHoop = skyHoops[Math.min(checkpointIdx, skyHoops.length - 1)];
      guideOverride = {
        x: nextHoop.wp.x,
        z: nextHoop.wp.z,
        label: `🌈 Hoop ${checkpointIdx + 1}/8`,
      };
      hudSnapshot = {
        gameId: 'hoops',
        emoji: '🌈',
        title: 'Rainbow Sky-Hoops',
        statA: `Hoops ${score}/8`,
        statB: `${Math.ceil(timer)}s`,
        statC: nextHoop.wp.pad ? 'Bounce Pad!' : 'Jump!',
        showReplay: false,
      };
    } else if (activeGameId === 'stars') {
      timer = Math.max(0, timer - dt);
      spawnAccum += dt;
      if (fallingStars.length < 4 && spawnAccum > 1.35) {
        spawnAccum = 0;
        spawnFallingStar();
      }

      let nearestStar = null;
      let nearestDist = Infinity;
      for (let i = fallingStars.length - 1; i >= 0; i--) {
        const st = fallingStars[i];
        st.mesh.rotation.y += dt * 2.8;
        st.mesh.rotation.x += dt * 1.4;
        if (!st.landed) {
          st.mesh.position.y -= st.speed * dt;
          if (st.mesh.position.y <= st.groundY + 0.72) {
            st.mesh.position.y = st.groundY + 0.72;
            st.landed = true;
          }
        } else {
          st.stayTimer -= dt;
          st.mesh.position.y = st.groundY + 0.72 + Math.sin(elapsed * 5 + i) * 0.14;
          st.ringMat.opacity = Math.max(0, Math.min(0.75, st.stayTimer / 1.5));
        }

        const pDist = playerPos ? Math.hypot(playerPos.x - st.x, playerPos.z - st.z) : 99;
        if (pDist < 2.55 && st.mesh.position.y < st.groundY + 3.6) {
          score += st.points;
          playSound('star');
          spawnBurst?.(st.mesh.position, st.color, 14);
          emitFlash(st.points === 3 ? '🌟 +3 SUPER STAR!' : st.points === 2 ? '💖 +2 HEART GEM!' : '⭐ +1 STAR!');
          root.remove(st.mesh);
          root.remove(st.ring);
          st.mat.dispose();
          st.ringMat.dispose();
          fallingStars.splice(i, 1);
          continue;
        }
        if (st.stayTimer <= 0) {
          root.remove(st.mesh);
          root.remove(st.ring);
          st.mat.dispose();
          st.ringMat.dispose();
          fallingStars.splice(i, 1);
          continue;
        }
        if (pDist < nearestDist) {
          nearestDist = pDist;
          nearestStar = st;
        }
      }

      if (timer <= 0) {
        finishedResult = {
          gameId: 'stars',
          title: '⭐ Starlight Catch Complete!',
          summary: `You collected ${score} sparkling points!`,
          score,
          gems: Math.min(35, 12 + score * 2),
          won: score >= 6,
        };
        stopGame();
        return { active: false, guideOverride: null, hudSnapshot: null, finishedResult };
      }

      guideOverride = nearestStar
        ? { x: nearestStar.x, z: nearestStar.z, label: '⭐ Catch Star!' }
        : { x: STARS_CENTER.x, z: STARS_CENTER.z, label: '⭐ Star Bowl' };
      hudSnapshot = {
        gameId: 'stars',
        emoji: '⭐',
        title: 'Falling Starlight Catch',
        statA: `Score ${score}`,
        statB: `${Math.ceil(timer)}s`,
        statC: 'Look for rings!',
        showReplay: false,
      };
    } else if (activeGameId === 'melody') {
      if (phase === 'playback') {
        melodyPlayWait -= dt;
        if (melodyPlayWait <= 0) {
          if (melodyPlayIdx < melodySeq.length) {
            const pIdx = melodySeq[melodyPlayIdx];
            lightPad(pIdx, 0.46);
            melodyPlayIdx += 1;
            melodyPlayWait = 0.64;
          } else {
            phase = 'input';
            emitFlash('Your turn! Step on the pads!');
          }
        }
      }
      const nextPadIdx = phase === 'input' ? melodySeq[melodyInputIdx] : null;
      const nextPad = nextPadIdx !== null && melodyPads[nextPadIdx] ? melodyPads[nextPadIdx] : null;
      guideOverride = nextPad
        ? { x: nextPad.x, z: nextPad.z, label: `🎵 Step ${nextPad.label}!` }
        : { x: MELODY_CENTER.x, z: MELODY_CENTER.z, label: '🎵 Listen!' };
      hudSnapshot = {
        gameId: 'melody',
        emoji: '🎵',
        title: 'Rainbow Melody Steps',
        statA: `Round ${melodyRound}/3`,
        statB: phase === 'playback' ? 'Listen…' : `Step ${melodyInputIdx}/${melodySeq.length}`,
        statC: phase === 'playback' ? 'Watch lights!' : 'Your turn!',
        showReplay: phase === 'input',
      };
    } else if (activeGameId === 'flowers') {
      timer = Math.max(0, timer - dt);
      let nearestFlower = null;
      let nearestDist = Infinity;

      for (let i = 0; i < questFlowers.length; i++) {
        const fl = questFlowers[i];
        if (fl.picked) continue;

        fl.bloom.rotation.y = elapsed * 1.6 + fl.idx * 0.6;
        fl.bloom.position.y = 0.28 + Math.sin(elapsed * 3.8 + fl.idx) * 0.12;
        const pulse = 0.92 + Math.sin(elapsed * 4.5 + fl.idx) * 0.14;
        fl.ring.scale.set(pulse, pulse, 1);

        const pDist = playerPos ? Math.hypot(playerPos.x - fl.x, playerPos.z - fl.z) : 99;
        if (pDist < 2.35) {
          fl.picked = true;
          fl.group.visible = false;
          score += 1;
          playSound('flower');
          playNote(PENTATONIC_HOOP_FREQS[(score - 1) % PENTATONIC_HOOP_FREQS.length] || 1046.5, 0.24);
          spawnBurst?.(new THREE.Vector3(fl.x, fl.y + 0.9, fl.z), fl.color, 14);
          spawnBurst?.(new THREE.Vector3(fl.x, fl.y + 0.9, fl.z), 0xfde047, 8);
          if (score >= questFlowers.length) {
            const timeSec = Math.round((FLOWER_TIME_LIMIT - timer) * 10) / 10;
            emitFlash('💐 ALL 12 FLOWERS PICKED!');
            playSound('levelup');
            finishedResult = {
              gameId: 'flowers',
              title: '🌸 Flower Garden Champion!',
              summary: `You picked all 12 glowing flowers with ${Math.ceil(timer)}s left!`,
              score: questFlowers.length,
              timeSec,
              gems: 30,
              won: true,
            };
            stopGame();
            return { active: false, guideOverride: null, hudSnapshot: null, finishedResult };
          }
          emitFlash(
            score === questFlowers.length - 1
              ? '🌸 11/12 — 1 Flower Left!'
              : `🌸 ${score}/${questFlowers.length} Picked!`
          );
          continue;
        }
        if (pDist < nearestDist) {
          nearestDist = pDist;
          nearestFlower = fl;
        }
      }

      if (timer <= 0) {
        finishedResult = {
          gameId: 'flowers',
          title: '⏰ Time’s Up! Nice Picking!',
          summary: `You picked ${score} of ${questFlowers.length} glowing flowers! Try again to get them all in time!`,
          score,
          gems: Math.max(10, score * 2),
          won: false,
        };
        stopGame();
        return { active: false, guideOverride: null, hudSnapshot: null, finishedResult };
      }

      const remaining = questFlowers.length - score;
      guideOverride = nearestFlower
        ? { x: nearestFlower.x, z: nearestFlower.z, label: `🌸 Pick Flower (${remaining} left)!` }
        : { x: FLOWER_CENTER.x, z: FLOWER_CENTER.z, label: '🌸 Flower Garden' };
      hudSnapshot = {
        gameId: 'flowers',
        emoji: '🌸',
        title: 'Blossom Rush Quest',
        statA: `🌸 ${score}/${questFlowers.length}`,
        statB: `⏱️ ${Math.ceil(timer)}s`,
        statC: remaining <= 2 ? 'Almost done!' : 'Pick all 12!',
        showReplay: false,
      };
    }

    return { active: true, guideOverride, hudSnapshot, finishedResult };
  }

  function dispose() {
    stopGame();
    if (comet) {
      if (comet.group?.parent) comet.group.parent.remove(comet.group);
      comet.dispose?.();
      comet = null;
    }
    if (root.parent) root.parent.remove(root);
    disposables.forEach((d) => d?.dispose?.());
  }

  return {
    startGame,
    stopGame,
    replayMelody,
    isActive: () => Boolean(activeGameId),
    getActiveGameId: () => activeGameId,
    update,
    dispose,
  };
}
