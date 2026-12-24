/* =====================================================================
   Unicorn Island 3D — South Valley Dress-to-Impress Runway Show
   Raised velvet catwalk stage with front ramp, glowing bulb border,
   golden stanchions, spotlight arch, floating sky sign, backstage
   mirror props, 3 interactive beat rings, and judge unicorn Comet.
   Zero shadows, zero new GLBs, crystal-free & tree-free clearing.
   ===================================================================== */

import * as THREE from 'three';
import { createSafePBRMaterial } from '../utils/device.js';
import { THEME_DEFS, getThemeById } from '../data/coopPresets.js';
import { createUnicornPet } from '../entities/unicornPet.js';
import { loadGLB } from '../assets/modelLoader.js';

export const RUNWAY_CENTER = { x: -5, z: 44 };
export const RUNWAY_ENTRANCE = { x: -5, z: 37.2 };
export const RUNWAY_BEATS = [
  { x: -5, z: 40, label: 'Strut!' },
  { x: -5, z: 44, label: 'Jump Spin!' },
  { x: -5, z: 48, label: 'Star Pose!' },
];

const STAGE_HEIGHT = 0.35;
const DEFAULT_CARPET_COLOR = 0x9d174d;
const DEFAULT_CARPET_EMISSIVE = 0x4c0519;
const DEFAULT_ARCH_COLOR = 0xfde68a;
const DEFAULT_ARCH_EMISSIVE = 0x7c3aed;
const PRE_HIT_RING_COLOR = 0xf472b6;
const PRE_HIT_RING_EMISSIVE = 0xf59e0b;
const PRE_HIT_PAD_COLOR = 0xfbbf24;
const PRE_HIT_PAD_EMISSIVE = 0xec4899;
const HIT_RING_COLOR = 0xfde047;
const HIT_RING_EMISSIVE = 0x10b981;
const BEAT_RADIUS = 1.85;

function disableShadows(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.isMesh || child.isSkinnedMesh || child.isInstancedMesh) {
      child.castShadow = false;
      child.receiveShadow = false;
    }
  });
}

function makeNoShadowMesh(geometry, material, name = '') {
  const mesh = new THREE.Mesh(geometry, material);
  if (name) mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

export function createRunwayShow(
  scene,
  {
    center = RUNWAY_CENTER,
    length = 12,
    width = 4.4,
    getTerrainHeight,
    spawnBurst,
    onBeatHit,
    onRunwayWalkComplete,
  } = {}
) {
  const yAt = (x, z) => (typeof getTerrainHeight === 'function' ? getTerrainHeight(x, z) : 0);

  const cx = center.x;
  const cz = center.z;
  const halfLen = length / 2;
  const halfWidth = width / 2;
  const baseY = yAt(cx, cz);
  const deckTopY = baseY + STAGE_HEIGHT;

  const entrance = { x: cx, z: cz - halfLen - 0.8 };
  const finishAnchor = { x: cx, z: cz + halfLen - 1.8, yaw: 0 };

  const beatSpacing = length / 3;
  const beats = RUNWAY_BEATS.map((def, i) => ({
    index: i,
    x: cx,
    z: cz + (i - 1) * beatSpacing,
    y: deckTopY,
    label: def.label,
  }));

  const root = new THREE.Group();
  root.name = 'RunwayShow';
  scene?.add?.(root);

  const ownedGeometries = [];
  const ownedMaterials = [];
  const trackGeo = (g) => { ownedGeometries.push(g); return g; };
  const trackMat = (m) => { ownedMaterials.push(m); return m; };

  // --- Raised glowing velvet catwalk stage ---
  const stageBaseMat = trackMat(
    createSafePBRMaterial(THREE, {
      color: 0x3b0764,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.25,
      roughness: 0.45,
      metalness: 0.25,
    })
  );
  const carpetMat = trackMat(
    createSafePBRMaterial(THREE, {
      color: DEFAULT_CARPET_COLOR,
      emissive: DEFAULT_CARPET_EMISSIVE,
      emissiveIntensity: 0.26,
      roughness: 0.82,
      metalness: 0.08,
    })
  );
  const goldMat = trackMat(
    createSafePBRMaterial(THREE, {
      color: 0xf59e0b,
      emissive: 0x92400e,
      emissiveIntensity: 0.2,
      roughness: 0.28,
      metalness: 0.82,
    })
  );
  const bulbMat = trackMat(
    createSafePBRMaterial(THREE, {
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.1,
    })
  );

  const stageDeck = makeNoShadowMesh(
    trackGeo(new THREE.BoxGeometry(width + 0.3, STAGE_HEIGHT, length + 0.3)),
    stageBaseMat,
    'RunwayStageDeck'
  );
  stageDeck.position.set(cx, baseY + STAGE_HEIGHT / 2, cz);
  root.add(stageDeck);

  const carpet = makeNoShadowMesh(
    trackGeo(new THREE.BoxGeometry(width, 0.06, length)),
    carpetMat,
    'RunwayCarpet'
  );
  carpet.position.set(cx, deckTopY + 0.02, cz);
  root.add(carpet);

  // Gentle front entry ramp from ground (z = cz - halfLen - 1.2) up to deckTopY (z = cz - halfLen)
  const rampLen = 1.25;
  const ramp = makeNoShadowMesh(
    trackGeo(new THREE.BoxGeometry(width * 0.85, 0.12, rampLen)),
    carpetMat,
    'RunwayEntryRamp'
  );
  ramp.position.set(cx, baseY + STAGE_HEIGHT / 2 - 0.02, cz - halfLen - rampLen * 0.48);
  ramp.rotation.x = -Math.atan2(STAGE_HEIGHT, rampLen);
  root.add(ramp);

  // Gold side rails & glowing edge bulbs + velvet stanchions
  const railGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.1, length + 0.24));
  const leftRail = makeNoShadowMesh(railGeo, goldMat, 'RunwayRailL');
  leftRail.position.set(cx - halfWidth, deckTopY + 0.05, cz);
  const rightRail = makeNoShadowMesh(railGeo, goldMat, 'RunwayRailR');
  rightRail.position.set(cx + halfWidth, deckTopY + 0.05, cz);
  root.add(leftRail, rightRail);

  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.09, 8, 8));
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.82, 8));
  for (let i = 0; i <= 5; i++) {
    const bz = cz - halfLen + (length / 5) * i;
    for (const side of [-1, 1]) {
      const bx = cx + side * (halfWidth + 0.02);
      const bulb = makeNoShadowMesh(bulbGeo, bulbMat);
      bulb.position.set(bx, deckTopY + 0.14, bz);
      root.add(bulb);
      if (i > 0 && i < 5) {
        const post = makeNoShadowMesh(postGeo, goldMat);
        post.position.set(bx + side * 0.12, deckTopY + 0.41, bz);
        root.add(post);
      }
    }
  }

  // Backstage glowing mirror props flanking the entrance
  const mirrorFrameGeo = trackGeo(new THREE.BoxGeometry(1.15, 2.15, 0.12));
  const mirrorGlassGeo = trackGeo(new THREE.BoxGeometry(0.92, 1.9, 0.14));
  const mirrorGlassMat = trackMat(
    createSafePBRMaterial(THREE, {
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.9,
    })
  );
  for (const side of [-1, 1]) {
    const mg = new THREE.Group();
    mg.position.set(cx + side * (halfWidth + 1.35), baseY + 1.08, cz - halfLen + 0.6);
    mg.rotation.y = side * -0.45;
    mg.add(
      makeNoShadowMesh(mirrorFrameGeo, goldMat),
      makeNoShadowMesh(mirrorGlassGeo, mirrorGlassMat)
    );
    root.add(mg);
  }

  // --- Glowing spotlight arch at far end ---
  const archZ = cz + halfLen;
  const archRadius = halfWidth + 0.2;
  const pillarHeight = 2.6;

  const archGlowMat = trackMat(
    createSafePBRMaterial(THREE, {
      color: DEFAULT_ARCH_COLOR,
      emissive: DEFAULT_ARCH_EMISSIVE,
      emissiveIntensity: 0.48,
      roughness: 0.25,
      metalness: 0.45,
    })
  );
  const pillarMat = trackMat(
    createSafePBRMaterial(THREE, {
      color: 0xfef3c7,
      emissive: DEFAULT_ARCH_EMISSIVE,
      emissiveIntensity: 0.15,
      roughness: 0.35,
      metalness: 0.65,
    })
  );

  const archGroup = new THREE.Group();
  archGroup.name = 'RunwaySpotlightArch';
  archGroup.position.set(cx, deckTopY, archZ);
  root.add(archGroup);

  const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, pillarHeight, 12));
  const leftPillar = makeNoShadowMesh(pillarGeo, pillarMat, 'RunwayArchPillarL');
  leftPillar.position.set(-archRadius, pillarHeight / 2, 0);
  const rightPillar = makeNoShadowMesh(pillarGeo, pillarMat, 'RunwayArchPillarR');
  rightPillar.position.set(archRadius, pillarHeight / 2, 0);
  archGroup.add(leftPillar, rightPillar);

  const archTorus = makeNoShadowMesh(
    trackGeo(new THREE.TorusGeometry(archRadius, 0.17, 12, 32, Math.PI)),
    archGlowMat,
    'RunwayArchTorus'
  );
  archTorus.position.set(0, pillarHeight, 0);
  archGroup.add(archTorus);

  const orbGeo = trackGeo(new THREE.SphereGeometry(0.22, 12, 10));
  const leftOrb = makeNoShadowMesh(orbGeo, archGlowMat);
  leftOrb.position.set(-archRadius, pillarHeight + 0.04, -0.05);
  const rightOrb = makeNoShadowMesh(orbGeo, archGlowMat);
  rightOrb.position.set(archRadius, pillarHeight + 0.04, -0.05);
  const crownOrb = makeNoShadowMesh(orbGeo, archGlowMat);
  crownOrb.position.set(0, pillarHeight + archRadius, -0.05);
  archGroup.add(leftOrb, rightOrb, crownOrb);

  // Floating 3D sky sign
  let signTex = null;
  let signMat = null;
  if (typeof document !== 'undefined') {
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 112;
    const sCtx = signCanvas.getContext('2d');
    if (sCtx) {
      sCtx.clearRect(0, 0, 512, 112);
      const pad = 10;
      const sw = 512 - pad * 2;
      const sh = 112 - pad * 2;
      const sr = sh / 2;
      sCtx.beginPath();
      sCtx.moveTo(pad + sr, pad);
      sCtx.lineTo(pad + sw - sr, pad);
      sCtx.arc(pad + sw - sr, pad + sr, sr, -Math.PI / 2, Math.PI / 2);
      sCtx.lineTo(pad + sr, pad + sh);
      sCtx.arc(pad + sr, pad + sr, sr, Math.PI / 2, -Math.PI / 2);
      sCtx.closePath();
      const grad = sCtx.createLinearGradient(0, 0, 512, 0);
      grad.addColorStop(0, '#9d174d');
      grad.addColorStop(0.5, '#7c3aed');
      grad.addColorStop(1, '#db2777');
      sCtx.fillStyle = grad;
      sCtx.fill();
      sCtx.lineWidth = 6;
      sCtx.strokeStyle = '#fde047';
      sCtx.stroke();
      sCtx.font = 'bold 31px "Nunito", "Quicksand", system-ui, -apple-system, sans-serif';
      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      sCtx.fillStyle = '#ffffff';
      sCtx.fillText('✨ Dress-to-Impress Runway ✨', 256, 58);
      signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;
      signMat = new THREE.SpriteMaterial({ map: signTex, transparent: true, depthWrite: false });
      const signSprite = new THREE.Sprite(signMat);
      signSprite.name = 'RunwaySkySign';
      signSprite.position.set(0, pillarHeight + archRadius + 1.0, 0);
      signSprite.scale.set(4.8, 1.05, 1);
      archGroup.add(signSprite);
    }
  }

  // --- 3 floor beat rings (hidden when inactive) ---
  const beatGroup = new THREE.Group();
  beatGroup.name = 'RunwayBeatRings';
  beatGroup.visible = false;
  root.add(beatGroup);

  const outerRingGeo = trackGeo(new THREE.RingGeometry(1.25, BEAT_RADIUS, 32));
  const innerPadGeo = trackGeo(new THREE.CylinderGeometry(BEAT_RADIUS - 0.08, BEAT_RADIUS - 0.08, 0.03, 28));

  const beatVisuals = beats.map((b, i) => {
    const holder = new THREE.Group();
    holder.position.set(b.x, deckTopY + 0.09, b.z);
    const padMat = trackMat(
      createSafePBRMaterial(THREE, {
        color: PRE_HIT_PAD_COLOR,
        emissive: PRE_HIT_PAD_EMISSIVE,
        emissiveIntensity: 0.48,
        roughness: 0.4,
        metalness: 0.2,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      })
    );
    const pad = makeNoShadowMesh(innerPadGeo, padMat);
    pad.position.y = -0.01;
    const ringMat = trackMat(
      createSafePBRMaterial(THREE, {
        color: PRE_HIT_RING_COLOR,
        emissive: PRE_HIT_RING_EMISSIVE,
        emissiveIntensity: 0.82,
        roughness: 0.3,
        metalness: 0.35,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ring = makeNoShadowMesh(outerRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    holder.add(pad, ring);
    beatGroup.add(holder);
    return { holder, ring, ringMat, pad, padMat };
  });

  // --- Judge Unicorn: Comet (static pose, never updated, hidden when inactive) ---
  const judgeX = cx - halfWidth - 1.2;
  const judgeZ = cz + halfLen - 0.5;
  const judgeY = yAt(judgeX, judgeZ);
  const comet = createUnicornPet(
    {
      coat: 'starlightGalaxy',
      mane: 'northernLights',
      horn: 'starlightHalo',
      accessory: 'royalTiara',
      tattoo: 'starBurst',
    },
    5
  );
  comet.group.name = 'RunwayJudgeComet';
  comet.group.position.set(judgeX, judgeY, judgeZ);
  comet.group.rotation.y = Math.atan2(cx - judgeX, cz - judgeZ);
  comet.group.visible = false;
  disableShadows(comet.group);
  root.add(comet.group);

  let active = false;
  let disposed = false;
  let activeTheme = null;
  let elapsed = 0;
  let beatHit = [false, false, false];

  loadGLB('./models/unicorn.glb').then(() => {
    if (!disposed) disableShadows(comet.group);
  });

  function setDimLandmarkGlow() {
    carpetMat.color.setHex(DEFAULT_CARPET_COLOR);
    carpetMat.emissive.setHex(DEFAULT_CARPET_EMISSIVE);
    carpetMat.emissiveIntensity = 0.26;
    archGlowMat.color.setHex(DEFAULT_ARCH_COLOR);
    archGlowMat.emissive.setHex(DEFAULT_ARCH_EMISSIVE);
    archGlowMat.emissiveIntensity = 0.48;
    pillarMat.emissive.setHex(DEFAULT_ARCH_EMISSIVE);
    pillarMat.emissiveIntensity = 0.15;
  }

  function applyThemeGlow(theme) {
    const themeColor = new THREE.Color(theme?.color || '#7c3aed');
    carpetMat.color.copy(themeColor).lerp(new THREE.Color(DEFAULT_CARPET_COLOR), 0.35);
    carpetMat.emissive.copy(themeColor);
    carpetMat.emissiveIntensity = 0.38;
    archGlowMat.color.copy(themeColor).lerp(new THREE.Color(0xffffff), 0.38);
    archGlowMat.emissive.copy(themeColor);
    archGlowMat.emissiveIntensity = 1.15;
    pillarMat.emissive.copy(themeColor);
    pillarMat.emissiveIntensity = 0.35;
  }

  function resetBeatVisuals() {
    for (let i = 0; i < beatVisuals.length; i++) {
      const v = beatVisuals[i];
      v.holder.scale.set(1, 1, 1);
      v.ringMat.color.setHex(PRE_HIT_RING_COLOR);
      v.ringMat.emissive.setHex(PRE_HIT_RING_EMISSIVE);
      v.ringMat.emissiveIntensity = 0.82;
      v.ringMat.opacity = 0.94;
      v.padMat.color.setHex(PRE_HIT_PAD_COLOR);
      v.padMat.emissive.setHex(PRE_HIT_PAD_EMISSIVE);
      v.padMat.emissiveIntensity = 0.48;
      v.padMat.opacity = 0.36;
    }
  }

  function markBeatVisualHit(i) {
    const v = beatVisuals[i];
    if (!v) return;
    v.holder.scale.set(1.06, 1, 1.06);
    v.ringMat.color.setHex(HIT_RING_COLOR);
    v.ringMat.emissive.setHex(HIT_RING_EMISSIVE);
    v.ringMat.emissiveIntensity = 1.25;
    v.ringMat.opacity = 0.96;
    v.padMat.color.setHex(HIT_RING_EMISSIVE);
    v.padMat.emissive.setHex(HIT_RING_COLOR);
    v.padMat.emissiveIntensity = 0.78;
    v.padMat.opacity = 0.5;
  }

  function spawnArchCelebration() {
    if (typeof spawnBurst !== 'function') return;
    spawnBurst(new THREE.Vector3(cx, deckTopY + pillarHeight + archRadius, archZ), 0xfde047, 20);
    spawnBurst(new THREE.Vector3(cx - archRadius, deckTopY + pillarHeight, archZ), 0xec4899, 14);
    spawnBurst(new THREE.Vector3(cx + archRadius, deckTopY + pillarHeight, archZ), 0x38bdf8, 14);
  }

  function getPlatformAt(x, z, feetY = 0) {
    const dx = Math.abs(x - cx);
    const minZ = cz - halfLen - rampLen;
    const maxZ = cz + halfLen + 0.15;
    if (dx > halfWidth + 0.15 || z < minZ || z > maxZ) return null;
    if (z < cz - halfLen) {
      const t = Math.max(0, Math.min(1, (z - minZ) / rampLen));
      const rampY = baseY + t * STAGE_HEIGHT;
      if (rampY <= feetY + 0.72) return { topY: rampY, dx: 0, dz: 0 };
      return null;
    }
    if (deckTopY <= feetY + 0.72) return { topY: deckTopY, dx: 0, dz: 0 };
    return null;
  }

  function start(themeId) {
    if (disposed) return null;
    const resolved = getThemeById(themeId) || THEME_DEFS[Math.floor(Math.random() * THEME_DEFS.length)];
    activeTheme = resolved;
    beatHit = [false, false, false];
    elapsed = 0;
    active = true;
    applyThemeGlow(activeTheme);
    resetBeatVisuals();
    beatGroup.visible = true;
    comet.group.visible = true;
    disableShadows(comet.group);
    return { theme: activeTheme, entrance: { x: entrance.x, z: entrance.z }, deckTopY };
  }

  function stop() {
    active = false;
    elapsed = 0;
    beatHit = [false, false, false];
    comet.group.visible = false;
    beatGroup.visible = false;
    resetBeatVisuals();
    setDimLandmarkGlow();
  }

  function update(dt, playerPos, playerState = {}) {
    if (!active || disposed || !playerPos) return;
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    elapsed += safeDt;

    for (let i = 0; i < beats.length; i++) {
      if (beatHit[i]) continue;
      const v = beatVisuals[i];
      const wave = 0.5 + 0.5 * Math.sin(elapsed * 4.2 - i * 0.9);
      const pulse = 0.94 + wave * 0.12;
      v.holder.scale.set(pulse, 1, pulse);
      v.ringMat.emissiveIntensity = 0.58 + wave * 0.65;
      v.padMat.opacity = 0.24 + wave * 0.2;
    }
    archGlowMat.emissiveIntensity = 0.95 + (0.5 + 0.5 * Math.sin(elapsed * 3.1)) * 0.5;

    const movingOrActing = Boolean(playerState.moving || playerState.grounded === false || playerState.posing);
    if (!movingOrActing) return;

    for (let i = 0; i < beats.length; i++) {
      if (beatHit[i]) continue;
      const beat = beats[i];
      const dist = Math.hypot(playerPos.x - beat.x, playerPos.z - beat.z);
      if (dist <= BEAT_RADIUS) {
        beatHit[i] = true;
        markBeatVisualHit(i);
        const hitCount = beatHit.filter(Boolean).length;
        spawnBurst?.(new THREE.Vector3(beat.x, deckTopY + 0.55, beat.z), HIT_RING_COLOR, 14);
        onBeatHit?.({ index: i, label: beat.label, hitCount, total: 3, theme: activeTheme });
        if (hitCount === 3) {
          const completedTheme = activeTheme;
          active = false;
          comet.group.visible = false;
          beatGroup.visible = false;
          setDimLandmarkGlow();
          spawnArchCelebration();
          onRunwayWalkComplete?.({ theme: completedTheme, finishAnchor: { ...finishAnchor } });
          return;
        }
      }
    }
  }

  function isNearEntrance(playerPos, radius = 3.2) {
    if (!playerPos) return false;
    return Math.hypot(playerPos.x - entrance.x, playerPos.z - entrance.z) <= radius;
  }

  function getProgress() {
    return { hitCount: beatHit.filter(Boolean).length, total: 3, beats: [...beatHit] };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    active = false;
    comet.dispose();
    signTex?.dispose?.();
    signMat?.dispose?.();
    for (let i = 0; i < ownedGeometries.length; i++) ownedGeometries[i]?.dispose?.();
    for (let i = 0; i < ownedMaterials.length; i++) ownedMaterials[i]?.dispose?.();
    ownedGeometries.length = 0;
    ownedMaterials.length = 0;
    root.parent?.remove?.(root);
  }

  return {
    start,
    update,
    stop,
    getPlatformAt,
    isActive: () => active,
    isNearEntrance,
    getCenter: () => ({ x: cx, z: cz }),
    getActiveTheme: () => activeTheme,
    getProgress,
    dispose,
  };
}
