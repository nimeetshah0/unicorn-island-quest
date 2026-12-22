/* =====================================================================
   Unicorn Island 3D — Player, Mount, Camera & Interaction Controller
   Exports: createWorldController(opts)
   ===================================================================== */

import * as THREE from 'three';
import { BIOMES } from '../data/catalog.js';

const MAX_ISLAND_RADIUS = 53;
const GRAVITY = 19.5;
const RIDE_SEAT_OFFSET_Y = 0.56;
const RIDE_SEAT_OFFSET_Z = 0.02;
const STUDIO_PLAYER_YAW = 0.22;
const DEFAULT_CAM_YAW = 0.0;
const DEFAULT_CAM_PITCH = 0.28;
const DEFAULT_CAM_DIST = 7.4;

function lerpAngle(a, b, t) {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * Math.min(1, t);
}

function getBiomeGateInfo(biomeId) {
  return BIOMES.find((b) => b.id === biomeId) || null;
}

/**
 * Smooth sliding 2D collision resolution against circle & oriented-box colliders.
 * Runs 3 quick relaxation passes so players & pets slide cleanly along walls/fountain/trees.
 */
export function resolveCollisions(x, z, actorRadius, colliders) {
  if (!Array.isArray(colliders) || colliders.length === 0) return { x, z };
  let rx = x;
  let rz = z;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.type === 'circle') {
        const dx = rx - c.x;
        const dz = rz - c.z;
        const minDist = c.r + actorRadius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist < 0.0001) {
            rx = c.x + minDist;
          } else {
            const push = (minDist - dist) / dist;
            rx += dx * push;
            rz += dz * push;
          }
        }
      } else if (c.type === 'box') {
        const dx = rx - c.x;
        const dz = rz - c.z;
        const cosN = Math.cos(-c.rotY);
        const sinN = Math.sin(-c.rotY);
        let lx = dx * cosN - dz * sinN;
        let lz = dx * sinN + dz * cosN;
        const cx = Math.max(-c.hx, Math.min(c.hx, lx));
        const cz = Math.max(-c.hz, Math.min(c.hz, lz));

        if (lx === cx && lz === cz) {
          // Inside box: push out along nearest face
          const penX = c.hx - Math.abs(lx) + actorRadius;
          const penZ = c.hz - Math.abs(lz) + actorRadius;
          if (penX < penZ) {
            lx += lx >= 0 ? penX : -penX;
          } else {
            lz += lz >= 0 ? penZ : -penZ;
          }
          const cosP = Math.cos(c.rotY);
          const sinP = Math.sin(c.rotY);
          rx = c.x + lx * cosP - lz * sinP;
          rz = c.z + lx * sinP + lz * cosP;
        } else {
          const odx = lx - cx;
          const odz = lz - cz;
          const distSq = odx * odx + odz * odz;
          if (distSq < actorRadius * actorRadius) {
            const dist = Math.sqrt(distSq) || 0.0001;
            const push = (actorRadius - dist) / dist;
            lx += odx * push;
            lz += odz * push;
            const cosP = Math.cos(c.rotY);
            const sinP = Math.sin(c.rotY);
            rx = c.x + lx * cosP - lz * sinP;
            rz = c.z + lx * sinP + lz * cosP;
          }
        }
      }
    }
  }
  return { x: rx, z: rz };
}

export function createWorldController(opts = {}) {
  const {
    camera,
    domElement,
    avatar,
    unicorn,
    world,
    stateApi,
    callbacks = {},
  } = opts;

  const getTerrainHeight = (x, z) => {
    if (world && typeof world.getTerrainHeight === 'function') {
      return world.getTerrainHeight(x, z);
    }
    return 0;
  };

  const getBondLevelNum = () => {
    if (stateApi && typeof stateApi.getBondLevel === 'function') {
      return stateApi.getBondLevel().level ?? 1;
    }
    return 1;
  };

  const isBiomeOpen = (biomeId) => {
    if (stateApi && typeof stateApi.isBiomeUnlocked === 'function') {
      return stateApi.isBiomeUnlocked(biomeId);
    }
    return biomeId === 'sanctuary' || biomeId === 'meadow';
  };

  // Player position & kinematics
  const playerPos = new THREE.Vector3(0, getTerrainHeight(0, 6.5), 6.5);
  let playerYaw = Math.PI; // Facing -Z away from 3rd-person camera toward cabin & island
  let velocityY = 0;
  let isGrounded = true;
  let isGliding = false;
  let isRiding = false;
  let studioMode = false;
  let inputEnabled = true;

  // Analog virtual thumbstick vector (x = right/left, y = forward/back in [-1, 1])
  let stickX = 0;
  let stickY = 0;
  let guideTarget = null; // { x, z }
  let lastNearby = null;

  // ── Magical Animated 3D Guide Fairy + Sparkle-Dust Trail ─────────────
  function createFairyGlowTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    g.addColorStop(0.0, 'rgba(255, 255, 240, 0.96)');
    g.addColorStop(0.28, 'rgba(236, 72, 153, 0.78)');
    g.addColorStop(0.62, 'rgba(109, 40, 217, 0.36)');
    g.addColorStop(1.0, 'rgba(76, 29, 149, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSparkleStarTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    function traceStar(outerR, innerR) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
    traceStar(26, 8);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#6d28d9';
    ctx.stroke();

    traceStar(23, 7);
    ctx.fillStyle = '#fde047';
    ctx.fill();

    traceStar(13, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const guideFairyGroup = new THREE.Group();
  const fairyScaleWrap = new THREE.Group();
  fairyScaleWrap.scale.setScalar(1.32);
  guideFairyGroup.add(fairyScaleWrap);

  const fairyGlowTex = createFairyGlowTexture();
  const fairyGlowMat = new THREE.SpriteMaterial({
    map: fairyGlowTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const fairyGlowSprite = new THREE.Sprite(fairyGlowMat);
  fairyGlowSprite.scale.set(1.55, 1.55, 1);
  fairyGlowSprite.position.y = 0.08;
  fairyScaleWrap.add(fairyGlowSprite);

  const fairyDressGeo = new THREE.ConeGeometry(0.14, 0.34, 10);
  const fairyDressMat = new THREE.MeshStandardMaterial({
    color: 0xdb2777,
    emissive: 0xbe185d,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.12,
  });
  const fairyDress = new THREE.Mesh(fairyDressGeo, fairyDressMat);
  fairyDress.position.y = -0.04;
  fairyScaleWrap.add(fairyDress);

  const fairySashGeo = new THREE.TorusGeometry(0.085, 0.022, 6, 14);
  const fairyGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.72,
  });
  const fairySash = new THREE.Mesh(fairySashGeo, fairyGoldMat);
  fairySash.rotation.x = Math.PI / 2;
  fairySash.position.y = 0.05;
  fairyScaleWrap.add(fairySash);

  const fairyHeadGeo = new THREE.SphereGeometry(0.095, 12, 10);
  const fairySkinMat = new THREE.MeshStandardMaterial({
    color: 0xfde6c8,
    roughness: 0.5,
  });
  const fairyHead = new THREE.Mesh(fairyHeadGeo, fairySkinMat);
  fairyHead.position.y = 0.21;
  fairyScaleWrap.add(fairyHead);

  const fairyHairGeo = new THREE.SphereGeometry(0.082, 10, 8);
  const fairyHairMat = new THREE.MeshStandardMaterial({
    color: 0x4c1d95,
    roughness: 0.42,
    metalness: 0.1,
  });
  const fairyBun = new THREE.Mesh(fairyHairGeo, fairyHairMat);
  fairyBun.position.set(0, 0.27, -0.06);
  fairyScaleWrap.add(fairyBun);

  const fairyStarGeo = new THREE.OctahedronGeometry(0.055, 0);
  const fairyHeadStar = new THREE.Mesh(fairyStarGeo, fairyGoldMat);
  fairyHeadStar.position.set(0, 0.30, 0.07);
  fairyHeadStar.scale.setScalar(0.65);
  fairyScaleWrap.add(fairyHeadStar);

  // Tiny star wand held out in front
  const wandShaftGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6);
  const wandShaft = new THREE.Mesh(wandShaftGeo, fairyGoldMat);
  wandShaft.rotation.x = Math.PI / 2 - 0.35;
  wandShaft.position.set(0.11, 0.08, 0.18);
  const wandStar = new THREE.Mesh(fairyStarGeo, fairyGoldMat);
  wandStar.position.set(0.11, 0.13, 0.31);
  fairyScaleWrap.add(wandShaft, wandStar);

  // 4 Fluttering translucent butterfly wings with dark-indigo rim outline
  const wingGeo = new THREE.SphereGeometry(0.19, 10, 8);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0xc084fc,
    emissiveIntensity: 0.65,
    roughness: 0.18,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const wingOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x312e81,
    side: THREE.BackSide,
  });

  function makeFairyWing(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.04, 0.09, -0.08);
    const upper = new THREE.Mesh(wingGeo, wingMat);
    upper.scale.set(1.25, 0.72, 0.08);
    upper.position.set(side * 0.19, 0.10, -0.02);
    upper.rotation.z = side * 0.48;
    const upperRim = new THREE.Mesh(wingGeo, wingOutlineMat);
    upperRim.scale.set(1.36, 0.84, 0.12);
    upperRim.position.copy(upper.position);
    upperRim.rotation.copy(upper.rotation);

    const lower = new THREE.Mesh(wingGeo, wingMat);
    lower.scale.set(0.92, 0.56, 0.08);
    lower.position.set(side * 0.14, -0.09, -0.02);
    lower.rotation.z = -side * 0.38;
    const lowerRim = new THREE.Mesh(wingGeo, wingOutlineMat);
    lowerRim.scale.set(1.02, 0.66, 0.12);
    lowerRim.position.copy(lower.position);
    lowerRim.rotation.copy(lower.rotation);

    pivot.add(upper, upperRim, lower, lowerRim);
    return pivot;
  }

  const fairyWingL = makeFairyWing(-1);
  const fairyWingR = makeFairyWing(1);
  fairyScaleWrap.add(fairyWingL, fairyWingR);

  guideFairyGroup.visible = false;
  world?.scene?.add(guideFairyGroup);

  // 6 Shimmering fairy-dust sparkle stars rippling toward the BC objective
  const sparkleTex = createSparkleStarTexture();
  const fairyTrail = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.SpriteMaterial({
      map: sparkleTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 6;
    sprite.visible = false;
    world?.scene?.add(sprite);
    fairyTrail.push({ sprite, mat, dist: 1.6 + i * 1.4 });
  }

  avatar?.group.position.copy(playerPos);
  if (avatar?.group) avatar.group.rotation.y = playerYaw;

  let blockedCooldown = 0;

  // True Roblox 3rd-person over-the-back camera orbit parameters
  let camYaw = DEFAULT_CAM_YAW;
  let camPitch = DEFAULT_CAM_PITCH;
  let camDist = DEFAULT_CAM_DIST;
  const camTarget = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();
  const desiredLookAt = new THREE.Vector3();

  // Keyboard & multi-touch pointer input state
  const keys = new Set();
  const activePointers = new Map(); // pointerId -> { x, y, startX, startY, button, moved }
  let pinchStartDist = 0;
  let pinchStartCamDist = DEFAULT_CAM_DIST;
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let collectCheckCooldown = 0;
  let celebrationTimer = 0;

  function setPointerNDC(clientX, clientY) {
    const rect = domElement.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function findHitMetadata(hitObj) {
    let curr = hitObj;
    while (curr) {
      const ud = curr.userData || {};
      if (ud.entity === 'unicorn') return { kind: 'unicorn' };
      if (ud.type === 'shrine' || ud.kind === 'shrine') {
        return { kind: 'shrine', biomeId: ud.biomeId, subject: ud.subject };
      }
      if (ud.type === 'bondMission' || ud.kind === 'bondMission') {
        return { kind: 'bondMission', biomeId: ud.biomeId };
      }
      if (ud.type === 'gate' || ud.kind === 'gate') {
        return { kind: 'gate', biomeId: ud.biomeId };
      }
      if (ud.type === 'customizer' || ud.kind === 'customizer' || ud.type === 'cabin' || ud.kind === 'cabin' || ud.type === 'stable' || ud.kind === 'stable') {
        return { kind: 'customizer' };
      }
      if (ud.type === 'collectable' || ud.kind === 'collectable' || ud.type === 'crystal' || ud.kind === 'crystal') {
        return { kind: 'collectable', item: ud.item || ud };
      }
      curr = curr.parent;
    }
    return null;
  }

  function handleTapOrClick(clientX, clientY) {
    if (!inputEnabled || studioMode || !camera || !domElement) return;
    setPointerNDC(clientX, clientY);
    raycaster.setFromCamera(pointerNDC, camera);

    // 1. Check unicorn pet first
    if (unicorn?.group) {
      const uHits = raycaster.intersectObject(unicorn.group, true);
      if (uHits.length > 0) {
        callbacks.onPetUnicorn?.();
        return;
      }
    }

    // 2. Check world interactables (shrines, gates, cabin/stable, collectibles)
    const rawInteractables = world?.biomes?.interactableMeshes || world?.biomes?.interactables || [];
    const interactables = rawInteractables.filter((o) => o && o.isObject3D);
    if (interactables.length > 0) {
      const iHits = raycaster.intersectObjects(interactables, true);
      for (const hit of iHits) {
        const meta = findHitMetadata(hit.object);
        if (!meta) continue;
        if (meta.kind === 'shrine') {
          callbacks.onOpenShrine?.(meta.biomeId, meta.subject);
          return;
        }
        if (meta.kind === 'bondMission') {
          callbacks.onStartBondMission?.();
          return;
        }
        if (meta.kind === 'gate') {
          if (meta.biomeId && !isBiomeOpen(meta.biomeId)) {
            callbacks.onBlockedGate?.(meta.biomeId);
            return;
          }
        }
        if (meta.kind === 'customizer') {
          callbacks.onOpenCustomizer?.();
          return;
        }
        if (meta.kind === 'collectable') {
          callbacks.onCollectCrystal?.(meta.item);
          return;
        }
      }
    }
    // No click-to-move: tapping empty terrain intentionally does nothing (Roblox-style controls).
  }

  function clampToIsland(x, z) {
    const dist = Math.hypot(x, z);
    if (dist <= MAX_ISLAND_RADIUS) return { x, z };
    const s = MAX_ISLAND_RADIUS / dist;
    return { x: x * s, z: z * s };
  }

  function deflectFromLockedGates(nextX, nextZ) {
    for (const biome of BIOMES) {
      if (biome.alwaysOpen || isBiomeOpen(biome.id)) continue;
      const dist = Math.hypot(nextX - biome.x, nextZ - biome.z);
      const gateRadius = 9.2;
      if (dist < gateRadius) {
        const nx = (nextX - biome.x) / (dist || 1);
        const nz = (nextZ - biome.z) / (dist || 1);
        const pushedX = biome.x + nx * gateRadius;
        const pushedZ = biome.z + nz * gateRadius;
        if (blockedCooldown <= 0) {
          callbacks.onBlockedGate?.(biome.id);
          blockedCooldown = 1.6;
        }
        return { x: pushedX, z: pushedZ, blocked: true };
      }
    }
    return { x: nextX, z: nextZ, blocked: false };
  }

  function checkAutoCollectCrystals() {
    const list = world?.biomes?.collectables || [];
    for (const item of list) {
      if (!item || item.collected || item.mesh?.visible === false) continue;
      const pos = item.position || item.mesh?.position;
      if (!pos) continue;
      const d = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
      if (d < 1.85) {
        callbacks.onCollectCrystal?.(item);
      }
    }
  }

  // Event listeners
  function onKeyDown(e) {
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    keys.add(e.code);
    if (!inputEnabled || studioMode) return;
    if (e.code === 'Space') {
      e.preventDefault();
      triggerJump();
    } else if ((e.code === 'KeyR' || e.code === 'KeyE') && !e.repeat) {
      e.preventDefault();
      callbacks.onToggleRideShortcut?.();
    } else if (e.code === 'KeyF' && !e.repeat && lastNearby) {
      e.preventDefault();
      callbacks.onActivateNearby?.(lastNearby);
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function getTwoPointerDist() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  function onPointerDown(e) {
    if (!inputEnabled) return;
    activePointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      button: e.button,
      moved: 0,
    });
    if (activePointers.size === 2) {
      pinchStartDist = getTwoPointerDist();
      pinchStartCamDist = camDist;
    }
  }

  function onPointerMove(e) {
    const entry = activePointers.get(e.pointerId);
    if (!entry) return;
    const dx = e.clientX - entry.x;
    const dy = e.clientY - entry.y;
    entry.x = e.clientX;
    entry.y = e.clientY;
    entry.moved += Math.hypot(dx, dy);

    if (!inputEnabled || studioMode) return;

    if (activePointers.size === 2) {
      const currDist = getTwoPointerDist();
      if (pinchStartDist > 12 && currDist > 12) {
        camDist = THREE.MathUtils.clamp(pinchStartCamDist * (pinchStartDist / currDist), 4.2, 15.5);
      }
      return;
    }

    // Single-finger drag anywhere on the canvas orbits the 3rd-person camera (Roblox-style)
    if (entry.button === 2 || entry.button === 1 || entry.moved > 4) {
      camYaw -= dx * 0.0072;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0052, 0.08, 1.05);
    }
  }

  function onPointerUp(e) {
    const entry = activePointers.get(e.pointerId);
    if (!entry) return;
    const wasSingle = activePointers.size === 1;
    const dist = Math.hypot(e.clientX - entry.startX, e.clientY - entry.startY);
    const wasPrimary = entry.button === 0 || entry.button === undefined;
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) pinchStartDist = 0;

    if (e.type === 'pointerup' && wasSingle && wasPrimary && dist < 8) {
      handleTapOrClick(e.clientX, e.clientY);
    }
  }

  function onWheel(e) {
    if (!inputEnabled || studioMode) return;
    camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.006, 4.2, 15.5);
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  if (domElement) {
    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    domElement.addEventListener('wheel', onWheel, { passive: true });
    domElement.addEventListener('contextmenu', onContextMenu);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function triggerJump() {
    if (!isGrounded) {
      // At Bond Lv 3+, riding triggers graceful Wing Glide Jump!
      if (isRiding && getBondLevelNum() >= 3 && !isGliding) {
        isGliding = true;
        velocityY = Math.max(velocityY, 3.2);
        unicorn?.setState('celebrate');
        world?.spawnBurst?.(
          new THREE.Vector3(playerPos.x, playerPos.y + 1.0, playerPos.z),
          0xbae6fd,
          14
        );
      }
      return;
    }
    isGrounded = false;
    isGliding = false;
    velocityY = isRiding ? 9.2 : 7.8;
    if (isRiding && getBondLevelNum() >= 3) {
      isGliding = true;
      world?.spawnBurst?.(
        new THREE.Vector3(playerPos.x, playerPos.y + 0.6, playerPos.z),
        0xfde047,
        10
      );
    }
  }

  function triggerMagicBurst() {
    celebrationTimer = 1.9;
    avatar?.setAnimationState('celebrate');
    unicorn?.setState('celebrate');
    const center = new THREE.Vector3(playerPos.x, playerPos.y + 1.1, playerPos.z);
    if (world?.spawnBurst) {
      world.spawnBurst(center, 0xf472b6, 18);
      world.spawnBurst(center, 0xfde047, 18);
      world.spawnBurst(center, 0x38bdf8, 16);
    }
  }

  function setGuideTarget(pos) {
    if (!pos || typeof pos.x !== 'number' || typeof pos.z !== 'number') {
      guideTarget = null;
      return;
    }
    guideTarget = { x: pos.x, z: pos.z };
  }

  function findNearbyInteractable() {
    const list = world?.biomes?.interactables || [];
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!it?.position) continue;
      const d = Math.hypot(playerPos.x - it.position.x, playerPos.z - it.position.z);
      const reach = it.radius ? it.radius + 1.3 : 4.6;
      if (d <= reach && d < bestDist) {
        best = it;
        bestDist = d;
      }
    }
    return best;
  }

  function setStickVector(x, y) {
    const mag = Math.hypot(x, y);
    if (mag < 0.08) {
      stickX = 0;
      stickY = 0;
      return;
    }
    const clamped = Math.min(1, mag);
    stickX = (x / mag) * clamped;
    stickY = (y / mag) * clamped;
  }

  function setStudioCamera(enabled) {
    const wasStudio = studioMode;
    studioMode = Boolean(enabled);
    if (studioMode) {
      stickX = 0;
      stickY = 0;
      // Face Vaani warmly toward the +Z portrait camera immediately on entering studio mode
      playerYaw = STUDIO_PLAYER_YAW;
      if (avatar?.group) avatar.group.rotation.y = playerYaw;
    } else if (wasStudio) {
      // Snap cleanly into classic Roblox 3rd-person over-the-back view facing the cabin & island
      playerYaw = Math.PI;
      camYaw = DEFAULT_CAM_YAW;
      camPitch = DEFAULT_CAM_PITCH;
      camDist = DEFAULT_CAM_DIST;
      if (avatar?.group && !isRiding) avatar.group.rotation.y = playerYaw;
    }
  }

  function setRiding(flag) {
    isRiding = Boolean(flag);
    if (!isRiding) {
      isGliding = false;
      const groundY = getTerrainHeight(playerPos.x, playerPos.z);
      playerPos.y = groundY;
      velocityY = 0;
      isGrounded = true;
      avatar?.group.position.copy(playerPos);
      // Place unicorn gently beside Vaani when dismounting, outside solid objects
      const sideX = playerPos.x + Math.cos(playerYaw) * 1.55;
      const sideZ = playerPos.z - Math.sin(playerYaw) * 1.55;
      const safeU = resolveCollisions(sideX, sideZ, 0.58, world?.biomes?.colliders);
      unicorn?.group.position.set(safeU.x, getTerrainHeight(safeU.x, safeU.z), safeU.z);
      unicorn?.setState('follow');
    } else {
      if (unicorn?.group) {
        unicorn.group.position.copy(playerPos);
        unicorn.group.rotation.y = playerYaw;
      }
      avatar?.setAnimationState('ride');
      world?.spawnBurst?.(new THREE.Vector3(playerPos.x, playerPos.y + 1.0, playerPos.z), 0xf472b6, 12);
    }
  }

  function teleportTo(x, z) {
    const clamped = clampToIsland(x, z);
    const safe = resolveCollisions(clamped.x, clamped.z, isRiding ? 0.68 : 0.45, world?.biomes?.colliders);
    const groundY = getTerrainHeight(safe.x, safe.z);
    playerPos.set(safe.x, groundY, safe.z);
    velocityY = 0;
    isGrounded = true;
    isGliding = false;
    avatar?.group.position.copy(playerPos);
    if (unicorn?.group) {
      const safeU = resolveCollisions(safe.x + 1.55, safe.z - 0.5, 0.58, world?.biomes?.colliders);
      unicorn.group.position.set(safeU.x, getTerrainHeight(safeU.x, safeU.z), safeU.z);
    }
    world?.spawnBurst?.(new THREE.Vector3(safe.x, groundY + 1.0, safe.z), 0xa855f7, 18);
  }

  function getPlayerPos() {
    return playerPos.clone();
  }

  function setInputEnabled(enabled) {
    inputEnabled = Boolean(enabled);
    if (!inputEnabled) {
      keys.clear();
      stickX = 0;
      stickY = 0;
      activePointers.clear();
    }
  }

  function update(dt, elapsed) {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    if (blockedCooldown > 0) blockedCooldown -= clampedDt;
    if (celebrationTimer > 0) celebrationTimer -= clampedDt;

    let moveX = 0;
    let moveZ = 0;
    let isMoving = false;
    let moveMag = 0;

    if (inputEnabled && !studioMode) {
      // Combine Roblox analog thumbstick & WASD/Arrow keys relative to camera yaw
      const forwardX = -Math.sin(camYaw);
      const forwardZ = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw);
      const rightZ = -Math.sin(camYaw);

      let inputF = stickY;
      let inputR = stickX;
      if (keys.has('KeyW') || keys.has('ArrowUp')) inputF += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) inputF -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) inputR += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inputR -= 1;

      const rawMag = Math.hypot(inputR, inputF);
      if (rawMag > 0.08) {
        moveMag = Math.min(1, rawMag);
        inputF /= rawMag;
        inputR /= rawMag;
        moveX = forwardX * inputF + rightX * inputR;
        moveZ = forwardZ * inputF + rightZ * inputR;
        isMoving = true;
      }
    }

    const baseSpeed = isRiding ? (getBondLevelNum() >= 2 ? 9.8 : 8.6) : 5.2;
    const isRunning = isMoving && (isRiding || keys.has('ShiftLeft') || keys.has('ShiftRight') || moveMag >= 0.65);
    const speed = isRunning && !isRiding ? 6.4 : baseSpeed;

    const prevX = playerPos.x;
    const prevZ = playerPos.z;

    if (isMoving) {
      const nextX = playerPos.x + moveX * speed * moveMag * clampedDt;
      const nextZ = playerPos.z + moveZ * speed * moveMag * clampedDt;
      const clamped = clampToIsland(nextX, nextZ);
      const checked = deflectFromLockedGates(clamped.x, clamped.z);
      const resolved = resolveCollisions(
        checked.x,
        checked.z,
        isRiding ? 0.68 : 0.45,
        world?.biomes?.colliders
      );
      playerPos.x = resolved.x;
      playerPos.z = resolved.z;
      const targetYaw = Math.atan2(moveX, moveZ);
      playerYaw = lerpAngle(playerYaw, targetYaw, clampedDt * 12);
    } else if (studioMode) {
      // Rotate playerYaw directly toward +Z 3/4 portrait so we always see Vaani's smiling face
      playerYaw = lerpAngle(playerYaw, STUDIO_PLAYER_YAW, clampedDt * 8);
    }

    const movedDelta = Math.hypot(playerPos.x - prevX, playerPos.z - prevZ);

    // Vertical physics + Bond Lv 3+ Wing Glide Jump
    const groundY = getTerrainHeight(playerPos.x, playerPos.z);
    if (!isGrounded) {
      const grav = isGliding && velocityY < 0 ? GRAVITY * 0.28 : GRAVITY;
      velocityY -= grav * clampedDt;
      playerPos.y += velocityY * clampedDt;
      if (playerPos.y <= groundY) {
        playerPos.y = groundY;
        velocityY = 0;
        isGrounded = true;
        isGliding = false;
      }
    } else {
      playerPos.y = groundY;
    }

    // Sync avatar & unicorn positions
    if (isRiding && unicorn?.group) {
      unicorn.group.position.copy(playerPos);
      unicorn.group.rotation.y = playerYaw;

      if (avatar?.group) {
        const seatOffsetX = Math.sin(playerYaw) * RIDE_SEAT_OFFSET_Z;
        const seatOffsetZ = Math.cos(playerYaw) * RIDE_SEAT_OFFSET_Z;
        const gallopBounce = isMoving ? Math.abs(Math.sin(elapsed * 11.5)) * 0.07 : Math.sin(elapsed * 2.5) * 0.012;
        avatar.group.position.set(
          playerPos.x + seatOffsetX,
          playerPos.y + RIDE_SEAT_OFFSET_Y + gallopBounce,
          playerPos.z + seatOffsetZ
        );
        avatar.group.rotation.y = playerYaw;
      }
    } else {
      if (avatar?.group) {
        avatar.group.position.copy(playerPos);
        avatar.group.rotation.y = playerYaw;
      }
    }

    // Animation state updates
    if (avatar) {
      if (celebrationTimer > 0) avatar.setAnimationState('celebrate');
      else if (isRiding) avatar.setAnimationState('ride');
      else if (isMoving) avatar.setAnimationState(isRunning ? 'run' : 'walk');
      else avatar.setAnimationState('idle');
      avatar.update(clampedDt, elapsed);
    }

    // Collect nearby stardust crystals automatically
    collectCheckCooldown -= clampedDt;
    if (collectCheckCooldown <= 0) {
      collectCheckCooldown = 0.15;
      checkAutoCollectCrystals();
    }

    // Camera framing
    if (camera) {
      if (studioMode) {
        // Adapt framing for both wide (1280x800) and narrow (~780x820) split panes
        // so Vaani and Starlight stand fully visible in the left ~52% clear of the right card
        const aspect = camera.aspect || 1.6;
        const isNarrow = aspect < 1.2;
        const midX = isNarrow ? playerPos.x + 1.95 : playerPos.x + 1.42;
        const midZ = isNarrow ? playerPos.z - 0.12 : playerPos.z - 0.1;
        const midY = isNarrow ? playerPos.y + 0.92 : playerPos.y + 0.88;
        const studioDist = isNarrow ? 6.0 : 4.85;
        desiredLookAt.set(midX, midY, midZ);
        desiredCamPos.set(midX - 0.12, midY + (isNarrow ? 0.50 : 0.44), midZ + studioDist);

        // Pose Starlight warmly beside Vaani facing into the portrait
        if (unicorn?.group && !isRiding) {
          const sx = isNarrow ? playerPos.x + 1.22 : playerPos.x + 1.34;
          const sz = isNarrow ? playerPos.z - 0.12 : playerPos.z + 0.08;
          const targetStarYaw = isNarrow ? -0.42 : -0.48;
          unicorn.group.position.x += (sx - unicorn.group.position.x) * Math.min(1, clampedDt * 6);
          unicorn.group.position.z += (sz - unicorn.group.position.z) * Math.min(1, clampedDt * 6);
          unicorn.group.position.y = getTerrainHeight(unicorn.group.position.x, unicorn.group.position.z);
          unicorn.group.rotation.y = lerpAngle(unicorn.group.rotation.y, targetStarYaw, clampedDt * 6);
        }
      } else {
        const activeDist = isRiding ? Math.max(camDist, 8.2) : camDist;
        const horizDist = Math.cos(camPitch) * activeDist;
        const vertDist = Math.sin(camPitch) * activeDist + (isRiding ? 1.15 : 0.75);
        const cx = playerPos.x + Math.sin(camYaw) * horizDist;
        const cz = playerPos.z + Math.cos(camYaw) * horizDist;
        const minCamY = getTerrainHeight(cx, cz) + 0.95;
        desiredCamPos.set(cx, Math.max(minCamY, playerPos.y + vertDist), cz);
        desiredLookAt.set(playerPos.x, playerPos.y + (isRiding ? 1.75 : 1.32), playerPos.z);
      }

      const camSmooth = Math.min(1, clampedDt * (studioMode ? 5.5 : 7.0));
      camera.position.lerp(desiredCamPos, camSmooth);
      camTarget.lerp(desiredLookAt, camSmooth);
      camera.lookAt(camTarget);
    }

    // Update magical animated 3D Guide Fairy & shimmering sparkle-dust trail
    if (!studioMode && guideTarget) {
      const gx = guideTarget.x - playerPos.x;
      const gz = guideTarget.z - playerPos.z;
      const gd = Math.hypot(gx, gz);
      const wingFlap = Math.sin(elapsed * 26.0) * 0.65;
      fairyWingL.rotation.y = 0.28 + wingFlap;
      fairyWingR.rotation.y = -0.28 - wingFlap;
      guideFairyGroup.visible = true;

      if (gd > 3.2) {
        const dirX = gx / gd;
        const dirZ = gz / gd;
        const perpX = -dirZ;
        const perpZ = dirX;
        const yawToTarget = Math.atan2(dirX, dirZ);
        const leadDist = Math.min(2.6, gd * 0.55);
        const weave = Math.cos(elapsed * 2.4) * 0.35;
        const fx = playerPos.x + dirX * leadDist + perpX * weave;
        const fz = playerPos.z + dirZ * leadDist + perpZ * weave;
        const fy = getTerrainHeight(fx, fz) + (isRiding ? 2.25 : 1.75) + Math.sin(elapsed * 4.2) * 0.24;

        guideFairyGroup.position.set(fx, fy, fz);
        guideFairyGroup.rotation.set(0.18, yawToTarget, Math.sin(elapsed * 2.4) * 0.14);

        const glowPulse = 1.42 + Math.sin(elapsed * 6.0) * 0.18;
        fairyGlowSprite.scale.set(glowPulse, glowPulse, 1);

        for (let i = 0; i < fairyTrail.length; i++) {
          const mote = fairyTrail[i];
          if (mote.dist < gd - 0.8) {
            const sway = Math.sin(elapsed * 3.0 + i * 1.1) * 0.32;
            const mx = playerPos.x + dirX * mote.dist + perpX * sway;
            const mz = playerPos.z + dirZ * mote.dist + perpZ * sway;
            const my = getTerrainHeight(mx, mz) + 0.72 + (i % 3) * 0.22 + Math.sin(elapsed * 4.5 + i) * 0.18;
            const wave = 0.5 + 0.5 * Math.sin(elapsed * 5.2 - i * 0.9);
            mote.sprite.visible = true;
            mote.sprite.position.set(mx, my, mz);
            const s = 0.42 + wave * 0.36;
            mote.sprite.scale.set(s, s, 1);
            mote.mat.opacity = 0.38 + wave * 0.62;
          } else {
            mote.sprite.visible = false;
          }
        }
      } else {
        // Arrived! Fairy orbits joyfully around the target BC Quest Crystal
        const orbitAng = elapsed * 2.4;
        const ox = guideTarget.x + Math.cos(orbitAng) * 1.15;
        const oz = guideTarget.z + Math.sin(orbitAng) * 1.15;
        const oy = getTerrainHeight(guideTarget.x, guideTarget.z) + 2.1 + Math.sin(elapsed * 4.5) * 0.22;
        guideFairyGroup.position.set(ox, oy, oz);
        guideFairyGroup.rotation.set(0.1, -orbitAng, 0.12);
        fairyTrail.forEach((m) => { m.sprite.visible = false; });
      }
    } else {
      guideFairyGroup.visible = false;
      fairyTrail.forEach((m) => { m.sprite.visible = false; });
    }

    lastNearby = !studioMode && inputEnabled ? findNearbyInteractable() : null;

    return { playerPos, playerYaw, isMoving, isRiding, studioMode, nearbyInteractable: lastNearby, movedDelta };
  }

  function dispose() {
    if (domElement) {
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
      domElement.removeEventListener('contextmenu', onContextMenu);
    }
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    if (guideFairyGroup.parent) guideFairyGroup.parent.remove(guideFairyGroup);
    fairyDressGeo.dispose();
    fairyDressMat.dispose();
    fairySashGeo.dispose();
    fairyGoldMat.dispose();
    fairyHeadGeo.dispose();
    fairySkinMat.dispose();
    fairyHairGeo.dispose();
    fairyHairMat.dispose();
    fairyStarGeo.dispose();
    wandShaftGeo.dispose();
    wingGeo.dispose();
    wingMat.dispose();
    wingOutlineMat.dispose();
    fairyGlowMat.dispose();
    fairyGlowTex.dispose();
    fairyTrail.forEach((m) => {
      if (m.sprite.parent) m.sprite.parent.remove(m.sprite);
      m.mat.dispose();
    });
    sparkleTex.dispose();
  }

  // Expose biome helper safely
  void getBiomeGateInfo;

  return {
    update,
    setStudioCamera,
    setRiding,
    setStickVector,
    setGuideTarget,
    resolveCollisions,
    teleportTo,
    triggerJump,
    triggerMagicBurst,
    getPlayerPos,
    setInputEnabled,
    dispose,
  };
}
