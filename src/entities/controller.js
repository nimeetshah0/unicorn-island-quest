/* =====================================================================
   Unicorn Island 3D — Player, Mount, Camera & Interaction Controller
   Exports: createWorldController(opts)
   ===================================================================== */

import * as THREE from 'three';
import { BIOMES } from '../data/catalog.js';

const MAX_ISLAND_RADIUS = 48;
const GRAVITY = 19.5;
const RIDE_SEAT_OFFSET_Y = 0.88;
const RIDE_SEAT_OFFSET_Z = -0.02;
const STUDIO_PLAYER_YAW = 0.22;

function lerpAngle(a, b, t) {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * Math.min(1, t);
}

function getBiomeGateInfo(biomeId) {
  return BIOMES.find((b) => b.id === biomeId) || null;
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
  let playerYaw = Math.PI; // Facing Sanctuary cabin on start (turns to 0.22 in studioMode)
  let velocityY = 0;
  let isGrounded = true;
  let isGliding = false;
  let isRiding = false;
  let studioMode = false;
  let inputEnabled = true;

  avatar?.group.position.copy(playerPos);
  if (avatar?.group) avatar.group.rotation.y = playerYaw;

  // Soft glowing click/tap waypoint ring
  const waypointGroup = new THREE.Group();
  const wpRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  wpRing.rotation.x = -Math.PI / 2;
  const wpInner = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 20),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
    })
  );
  wpInner.rotation.x = -Math.PI / 2;
  wpInner.position.y = 0.01;
  waypointGroup.add(wpRing, wpInner);
  waypointGroup.visible = false;
  world?.scene?.add(waypointGroup);

  let waypoint = null; // { x, z }
  let blockedCooldown = 0;

  // Camera orbit parameters
  let camYaw = 0.25;
  let camPitch = 0.24;
  let camDist = 9.5;
  const camTarget = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();
  const desiredLookAt = new THREE.Vector3();

  // Keyboard & pointer input state
  const keys = new Set();
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let isDragging = false;
  let dragButton = 0;
  let dragStartX = 0;
  let dragStartY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let movedDistance = 0;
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

    // 3. Fallback: terrain click → place waypoint & walk/ride there
    const terrainMesh = world?.terrain?.terrainMesh;
    if (terrainMesh) {
      const tHits = raycaster.intersectObject(terrainMesh, false);
      if (tHits.length > 0) {
        const pt = tHits[0].point;
        const clamped = clampToIsland(pt.x, pt.z);
        waypoint = { x: clamped.x, z: clamped.z };
        waypointGroup.position.set(clamped.x, getTerrainHeight(clamped.x, clamped.z) + 0.08, clamped.z);
        waypointGroup.visible = true;
      }
    }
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
        waypoint = null;
        waypointGroup.visible = false;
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
    if (e.code === 'Space' && inputEnabled && !studioMode) {
      e.preventDefault();
      triggerJump();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerDown(e) {
    if (!inputEnabled) return;
    isDragging = true;
    dragButton = e.button;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    movedDistance = 0;
  }

  function onPointerMove(e) {
    if (!isDragging || !inputEnabled || studioMode) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    movedDistance += Math.hypot(dx, dy);

    // Orbit gently with right-drag, middle-drag, or any pointer drag past 6px
    if (dragButton === 2 || dragButton === 1 || movedDistance > 6) {
      camYaw -= dx * 0.0065;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0048, 0.22, 0.92);
    }
  }

  function onPointerUp(e) {
    if (!isDragging) return;
    const dist = Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);
    const wasLeft = dragButton === 0;
    isDragging = false;
    if (wasLeft && dist < 7) {
      handleTapOrClick(e.clientX, e.clientY);
    }
  }

  function onWheel(e) {
    if (!inputEnabled || studioMode) return;
    camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.006, 5.5, 16.5);
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  if (domElement) {
    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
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

  function setStudioCamera(enabled) {
    studioMode = Boolean(enabled);
    if (studioMode) {
      waypoint = null;
      waypointGroup.visible = false;
      // Face Vaani warmly toward the +Z portrait camera immediately on entering studio mode
      playerYaw = STUDIO_PLAYER_YAW;
      if (avatar?.group) avatar.group.rotation.y = playerYaw;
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
      // Place unicorn gently beside Vaani when dismounting
      const sideX = playerPos.x + Math.cos(playerYaw) * 1.55;
      const sideZ = playerPos.z - Math.sin(playerYaw) * 1.55;
      unicorn?.group.position.set(sideX, getTerrainHeight(sideX, sideZ), sideZ);
      unicorn?.setState('follow');
    } else {
      avatar?.setAnimationState('ride');
    }
  }

  function teleportTo(x, z) {
    const clamped = clampToIsland(x, z);
    const groundY = getTerrainHeight(clamped.x, clamped.z);
    playerPos.set(clamped.x, groundY, clamped.z);
    velocityY = 0;
    isGrounded = true;
    isGliding = false;
    waypoint = null;
    waypointGroup.visible = false;
    avatar?.group.position.copy(playerPos);
    if (unicorn?.group) {
      const ux = clamped.x + 1.55;
      const uz = clamped.z - 0.5;
      unicorn.group.position.set(ux, getTerrainHeight(ux, uz), uz);
    }
    world?.spawnBurst?.(new THREE.Vector3(clamped.x, groundY + 1.0, clamped.z), 0xa855f7, 18);
  }

  function getPlayerPos() {
    return playerPos.clone();
  }

  function setInputEnabled(enabled) {
    inputEnabled = Boolean(enabled);
    if (!inputEnabled) keys.clear();
  }

  function update(dt, elapsed) {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    if (blockedCooldown > 0) blockedCooldown -= clampedDt;
    if (celebrationTimer > 0) celebrationTimer -= clampedDt;

    let moveX = 0;
    let moveZ = 0;
    let isMoving = false;

    if (inputEnabled && !studioMode) {
      // WASD / Arrow movement relative to camera yaw
      const forwardX = -Math.sin(camYaw);
      const forwardZ = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw);
      const rightZ = -Math.sin(camYaw);

      let inputF = 0;
      let inputR = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) inputF += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) inputF -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) inputR += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inputR -= 1;

      if (inputF !== 0 || inputR !== 0) {
        waypoint = null;
        waypointGroup.visible = false;
        const len = Math.hypot(inputF, inputR);
        inputF /= len;
        inputR /= len;
        moveX = forwardX * inputF + rightX * inputR;
        moveZ = forwardZ * inputF + rightZ * inputR;
        isMoving = true;
      } else if (waypoint) {
        const dx = waypoint.x - playerPos.x;
        const dz = waypoint.z - playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.35) {
          moveX = dx / dist;
          moveZ = dz / dist;
          isMoving = true;
        } else {
          waypoint = null;
          waypointGroup.visible = false;
        }
      }
    }

    // Pulse waypoint ring
    if (waypointGroup.visible) {
      const s = 1 + Math.sin(elapsed * 6) * 0.14;
      wpRing.scale.set(s, s, 1);
      wpRing.rotation.z = elapsed * 1.4;
    }

    const baseSpeed = isRiding ? 8.6 : 5.2;
    const isRunning = isMoving && (isRiding || keys.has('ShiftLeft') || keys.has('ShiftRight') || Boolean(waypoint));
    const speed = isRunning && !isRiding ? 6.4 : baseSpeed;

    if (isMoving) {
      const nextX = playerPos.x + moveX * speed * clampedDt;
      const nextZ = playerPos.z + moveZ * speed * clampedDt;
      const clamped = clampToIsland(nextX, nextZ);
      const checked = deflectFromLockedGates(clamped.x, clamped.z);
      playerPos.x = checked.x;
      playerPos.z = checked.z;
      const targetYaw = Math.atan2(moveX, moveZ);
      playerYaw = lerpAngle(playerYaw, targetYaw, clampedDt * 11);
    } else if (studioMode) {
      // Rotate playerYaw directly toward +Z 3/4 portrait so we always see Vaani's smiling face
      playerYaw = lerpAngle(playerYaw, STUDIO_PLAYER_YAW, clampedDt * 8);
    }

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
        avatar.group.position.set(
          playerPos.x + seatOffsetX,
          playerPos.y + RIDE_SEAT_OFFSET_Y,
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
        const horizDist = Math.cos(camPitch) * camDist;
        const vertDist = Math.sin(camPitch) * camDist + (isRiding ? 1.0 : 0.6);
        desiredCamPos.set(
          playerPos.x + Math.sin(camYaw) * horizDist,
          Math.max(getTerrainHeight(playerPos.x + Math.sin(camYaw) * horizDist, playerPos.z + Math.cos(camYaw) * horizDist) + 1.35, playerPos.y + vertDist),
          playerPos.z + Math.cos(camYaw) * horizDist
        );
        desiredLookAt.set(playerPos.x, playerPos.y + (isRiding ? 1.65 : 1.15), playerPos.z);
      }

      const camSmooth = Math.min(1, clampedDt * (studioMode ? 5.5 : 7.0));
      camera.position.lerp(desiredCamPos, camSmooth);
      camTarget.lerp(desiredLookAt, camSmooth);
      camera.lookAt(camTarget);
    }

    return { playerPos, playerYaw, isMoving, isRiding, studioMode };
  }

  function dispose() {
    if (domElement) {
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
      domElement.removeEventListener('contextmenu', onContextMenu);
    }
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    if (waypointGroup.parent) waypointGroup.parent.remove(waypointGroup);
    wpRing.geometry.dispose();
    wpRing.material.dispose();
    wpInner.geometry.dispose();
    wpInner.material.dispose();
  }

  // Expose biome helper safely
  void getBiomeGateInfo;

  return {
    update,
    setStudioCamera,
    setRiding,
    teleportTo,
    triggerJump,
    triggerMagicBurst,
    getPlayerPos,
    setInputEnabled,
    dispose,
  };
}
