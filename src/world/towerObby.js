/* =====================================================================
   Unicorn Island 3D — Roblox "Rainbow Sky-Tower Obby"
   Permanent 4-stage spiral climbing tower at { x: 9.5, z: 45 } with:
   - 18 wide kid-friendly platforms (step dy <= 1.18m, easy on foot!)
   - 2 moving cloud platforms (carry dx/dz passed through getPlatformAt)
   - 1 bouncy rainbow trampoline pad (super-jump onto Checkpoint 2)
   - 3 checkpoint flags with automatic fall rescue
   - Optional 1-question Sky Quiz Barrier at Checkpoint 2 during climb
   - Spinning Golden Unicorn Trophy Summit Crown at top!
   Zero shadows, zero new GLBs, createSafePBRMaterial throughout.
   ===================================================================== */

import * as THREE from 'three';
import { createSafePBRMaterial } from '../utils/device.js';

export const TOWER_CENTER = { x: 9.5, z: 45 };
export const TOWER_START_POS = { x: 9.5, z: 37.6 };

const STAGE_COLORS = [0xf472b6, 0xfbbf24, 0x38bdf8, 0xa855f7];

function makeNoShadow(geo, mat, name = '') {
  const m = new THREE.Mesh(geo, mat);
  if (name) m.name = name;
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

function createTowerSign(text) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 512, 112);
  const pad = 10;
  const w = 512 - pad * 2;
  const h = 112 - pad * 2;
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(pad + w - r, pad);
  ctx.arc(pad + w - r, pad + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(pad + r, pad + h);
  ctx.arc(pad + r, pad + r, r, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#7c3aed');
  grad.addColorStop(0.5, '#ec4899');
  grad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();
  ctx.font = 'bold 33px "Nunito", "Quicksand", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 256, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(5.2, 1.12, 1);
  return { sprite, tex, mat };
}

export function createTowerObby(
  scene,
  { getTerrainHeight, spawnBurst, onCheckpoint, onQuizGateOpen, onSummitComplete, onFallRescue } = {}
) {
  const yAt = (x, z) => (typeof getTerrainHeight === 'function' ? getTerrainHeight(x, z) : 1.8);
  const cx = TOWER_CENTER.x;
  const cz = TOWER_CENTER.z;
  const baseY = yAt(cx, cz);

  const root = new THREE.Group();
  root.name = 'RainbowTowerObby';
  scene?.add?.(root);

  const ownedGeos = [];
  const ownedMats = [];
  const trackGeo = (g) => { ownedGeos.push(g); return g; };
  const trackMat = (m) => { ownedMats.push(m); return m; };

  // Central shimmering pastel crystal spire core
  const coreHeight = 23.0;
  const coreMat = trackMat(createSafePBRMaterial(THREE, {
    color: 0xe0e7ff,
    emissive: 0x8b5cf6,
    emissiveIntensity: 0.28,
    roughness: 0.25,
    metalness: 0.35,
  }));
  const core = makeNoShadow(
    trackGeo(new THREE.CylinderGeometry(1.05, 1.35, coreHeight, 12)),
    coreMat,
    'TowerCore'
  );
  core.position.set(cx, baseY + coreHeight / 2, cz);
  root.add(core);

  const skySign = createTowerSign('🗼 Rainbow Tower Obby 🗼');
  if (skySign) {
    skySign.sprite.position.set(cx, baseY + coreHeight + 2.8, cz);
    root.add(skySign.sprite);
  }

  // Wide Base Start Pad
  const startPadMat = trackMat(createSafePBRMaterial(THREE, {
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 0.3,
    roughness: 0.4,
  }));
  const startPad = makeNoShadow(trackGeo(new THREE.CylinderGeometry(2.6, 2.8, 0.32, 20)), startPadMat);
  startPad.position.set(cx, baseY + 0.16, cz - 7.1);
  root.add(startPad);

  // Build 18 spiral platforms around (cx, cz) — easy kid-friendly jump gaps!
  const platforms = [];
  const checkpoints = [];
  const cpMats = [];
  const cpFlagMats = [];

  function addPlatform({ x, y, z, w, d, color, stage, moving = null, isBouncer = false, checkpointIdx = -1, isSummit = false }) {
    const h = 0.4;
    const mat = trackMat(createSafePBRMaterial(THREE, {
      color,
      emissive: color,
      emissiveIntensity: isBouncer ? 0.6 : (isSummit ? 0.55 : 0.22),
      roughness: isBouncer ? 0.22 : 0.38,
      metalness: isSummit ? 0.55 : 0.15,
    }));
    const mesh = makeNoShadow(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y - h / 2, z);
    root.add(mesh);

    const rec = {
      x, y, z,
      baseX: x,
      baseZ: z,
      dx: 0,
      dz: 0,
      hx: w / 2,
      hz: d / 2,
      stage,
      moving,
      isBouncer,
      isSummit,
      checkpointIdx,
      bounceCooldown: 0,
      mesh,
      mat,
    };
    platforms.push(rec);

    if (checkpointIdx >= 0) {
      const pole = makeNoShadow(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6)),
        trackMat(createSafePBRMaterial(THREE, { color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.4 }))
      );
      pole.position.set(x, y + 1.1, z);
      const flagMat = trackMat(createSafePBRMaterial(THREE, {
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 0.45,
      }));
      const flag = makeNoShadow(trackGeo(new THREE.BoxGeometry(0.95, 0.55, 0.08)), flagMat);
      flag.position.set(x + 0.48, y + 1.88, z);
      root.add(pole, flag);
      checkpoints[checkpointIdx] = { x, y, z, reached: false };
      cpMats[checkpointIdx] = mat;
      cpFlagMats[checkpointIdx] = flagMat;
    }

    return rec;
  }

  // Spiral angle starts straight at -Z (facing startPad) and winds smoothly upward
  const spiralRadius = 4.65;
  const totalSteps = 18;
  let angle = -Math.PI / 2;
  let py = baseY + 0.95;

  for (let i = 0; i < totalSteps; i++) {
    const stage = i < 5 ? 1 : i < 10 ? 2 : i < 15 ? 3 : 4;
    const isCP1 = i === 4;
    const isCP2 = i === 9;
    const isCP3 = i === 14;
    const isMoving = i === 6 || i === 8;
    const isBouncer = i === 7;
    const px = cx + Math.cos(angle) * spiralRadius;
    const pz = cz + Math.sin(angle) * spiralRadius;
    const isCP = isCP1 || isCP2 || isCP3;
    const w = isCP ? 3.8 : (isBouncer ? 3.1 : 3.2);
    const d = isCP ? 3.8 : (isBouncer ? 3.1 : 3.0);
    const color = isBouncer ? 0xec4899 : STAGE_COLORS[stage - 1];

    addPlatform({
      x: px,
      y: py,
      z: pz,
      w,
      d,
      color,
      stage,
      moving: isMoving ? { amp: 1.35, speed: 0.85, phase: i * 1.4, axisX: -Math.sin(angle), axisZ: Math.cos(angle) } : null,
      isBouncer,
      checkpointIdx: isCP1 ? 1 : isCP2 ? 2 : isCP3 ? 3 : -1,
    });

    angle += 0.56;
    py += isBouncer ? 1.55 : 1.08;
  }

  // Summit Platform + Golden Spinning Unicorn Trophy!
  const summitY = py + 0.45;
  const summitPad = addPlatform({
    x: cx,
    y: summitY,
    z: cz,
    w: 7.4,
    d: 7.4,
    color: 0xfde047,
    stage: 4,
    isSummit: true,
  });

  const trophyMat = trackMat(createSafePBRMaterial(THREE, {
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.88,
  }));
  const trophyMesh = makeNoShadow(trackGeo(new THREE.OctahedronGeometry(1.15, 0)), trophyMat, 'TowerSummitTrophy');
  trophyMesh.position.set(cx, summitY + 1.85, cz);
  root.add(trophyMesh);

  // Sky Quiz Barrier ring sitting above Checkpoint 2 during an active climb
  const quizBarrierMat = trackMat(createSafePBRMaterial(THREE, {
    color: 0xa855f7,
    emissive: 0xec4899,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
  }));
  const quizBarrierMesh = makeNoShadow(trackGeo(new THREE.TorusGeometry(2.1, 0.25, 10, 24)), quizBarrierMat);
  quizBarrierMesh.rotation.x = Math.PI / 2;
  quizBarrierMesh.visible = false;
  if (checkpoints[2]) {
    quizBarrierMesh.position.set(checkpoints[2].x, checkpoints[2].y + 1.4, checkpoints[2].z);
  }
  root.add(quizBarrierMesh);

  // Checkpoint 0 = base start pad
  checkpoints[0] = { x: TOWER_START_POS.x, y: baseY, z: TOWER_START_POS.z, reached: true };

  let active = false;
  let climbElapsed = 0;
  let currentCheckpointIdx = 0;
  let currentStage = 1;
  let quizGateLocked = false;
  let quizGateTriggered = false;
  let summitReached = false;

  function startClimb() {
    active = true;
    climbElapsed = 0;
    currentCheckpointIdx = 0;
    currentStage = 1;
    quizGateLocked = false;
    quizGateTriggered = false;
    summitReached = false;
    quizBarrierMesh.visible = false;
    for (let i = 1; i <= 3; i++) {
      if (checkpoints[i]) checkpoints[i].reached = false;
      if (cpFlagMats[i]) {
        cpFlagMats[i].color.setHex(0xf43f5e);
        cpFlagMats[i].emissive.setHex(0xf43f5e);
      }
    }
    return { startPos: { x: TOWER_START_POS.x, z: TOWER_START_POS.z, y: baseY } };
  }

  function stop() {
    active = false;
    quizGateLocked = false;
    quizBarrierMesh.visible = false;
  }

  function unlockSkyGate() {
    quizGateLocked = false;
    quizBarrierMesh.visible = false;
    if (checkpoints[2]) {
      spawnBurst?.(new THREE.Vector3(checkpoints[2].x, checkpoints[2].y + 1.4, checkpoints[2].z), 0xfde047, 18);
      spawnBurst?.(new THREE.Vector3(checkpoints[2].x, checkpoints[2].y + 1.4, checkpoints[2].z), 0x38bdf8, 14);
    }
  }

  function respawnAtCheckpoint(controller) {
    const cp = checkpoints[currentCheckpointIdx] || checkpoints[0];
    controller?.teleportTo?.(cp.x, cp.z, cp.y);
    spawnBurst?.(new THREE.Vector3(cp.x, cp.y + 1.0, cp.z), 0x38bdf8, 12);
    return cp;
  }

  function getPlatformAt(x, z, feetY = 0) {
    // Check base start pad
    if (Math.hypot(x - cx, z - (cz - 7.1)) <= 2.7 && baseY + 0.32 <= feetY + 0.72) {
      return { topY: baseY + 0.32, dx: 0, dz: 0 };
    }
    let best = null;
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (Math.abs(x - p.x) <= p.hx + 0.25 && Math.abs(z - p.z) <= p.hz + 0.25) {
        if (p.y <= feetY + 0.72 && (!best || p.y > best.topY)) {
          best = { topY: p.y, dx: p.dx, dz: p.dz };
        }
      }
    }
    return best;
  }

  function getColliders() {
    // Central spire cylinder keeps players spiraling around the outside
    const list = [{ type: 'circle', x: cx, z: cz, r: 1.05 }];
    if (quizGateLocked && checkpoints[2]) {
      list.push({ type: 'circle', x: checkpoints[2].x, z: checkpoints[2].z + 2.2, r: 1.25 });
    }
    return list;
  }

  function update(dt, elapsed, playerPos, controller) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    const t = Number(elapsed) || 0;

    // Spin Golden Trophy
    trophyMesh.rotation.y = t * 1.5;
    trophyMesh.position.y = summitY + 1.85 + Math.sin(t * 2.4) * 0.18;

    // Update moving cloud platforms and compute exact per-frame carry dx/dz
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (p.bounceCooldown > 0) p.bounceCooldown = Math.max(0, p.bounceCooldown - safeDt);
      if (p.moving) {
        const offset = Math.sin(t * p.moving.speed + p.moving.phase) * p.moving.amp;
        const nextX = p.baseX + p.moving.axisX * offset;
        const nextZ = p.baseZ + p.moving.axisZ * offset;
        p.dx = nextX - p.x;
        p.dz = nextZ - p.z;
        p.x = nextX;
        p.z = nextZ;
        p.mesh.position.x = nextX;
        p.mesh.position.z = nextZ;
      } else {
        p.dx = 0;
        p.dz = 0;
      }
    }

    if (!active || !playerPos) return;
    climbElapsed += safeDt;

    // Bouncy trampoline pad
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (!p.isBouncer || p.bounceCooldown > 0) continue;
      if (
        Math.abs(playerPos.x - p.x) <= p.hx + 0.1 &&
        Math.abs(playerPos.z - p.z) <= p.hz + 0.1 &&
        Math.abs(playerPos.y - p.y) <= 0.65
      ) {
        p.bounceCooldown = 0.65;
        controller?.triggerSuperJump?.(11.4);
      }
    }

    // Checkpoints
    for (let cpIdx = 1; cpIdx <= 3; cpIdx++) {
      const cp = checkpoints[cpIdx];
      if (!cp || cp.reached) continue;
      if (Math.hypot(playerPos.x - cp.x, playerPos.z - cp.z) <= 2.3 && Math.abs(playerPos.y - cp.y) <= 1.2) {
        cp.reached = true;
        currentCheckpointIdx = cpIdx;
        currentStage = Math.min(4, cpIdx + 1);
        if (cpFlagMats[cpIdx]) {
          cpFlagMats[cpIdx].color.setHex(0xfde047);
          cpFlagMats[cpIdx].emissive.setHex(0xf59e0b);
        }
        spawnBurst?.(new THREE.Vector3(cp.x, cp.y + 1.5, cp.z), 0xfde047, 16);
        onCheckpoint?.(cpIdx, cp);

        if (cpIdx === 2 && !quizGateTriggered) {
          quizGateTriggered = true;
          quizGateLocked = true;
          quizBarrierMesh.visible = true;
          onQuizGateOpen?.();
        }
      }
    }

    // Gentle fall rescue back to highest reached checkpoint
    const activeCp = checkpoints[currentCheckpointIdx];
    if (activeCp && currentCheckpointIdx > 0 && playerPos.y < activeCp.y - 4.8) {
      respawnAtCheckpoint(controller);
      onFallRescue?.(currentCheckpointIdx);
    }

    // Summit Trophy check
    if (!summitReached && Math.hypot(playerPos.x - summitPad.x, playerPos.z - summitPad.z) <= 3.6 && Math.abs(playerPos.y - summitY) <= 1.8) {
      summitReached = true;
      active = false;
      const finalTime = Math.round(climbElapsed * 10) / 10;
      spawnBurst?.(new THREE.Vector3(cx, summitY + 2.4, cz), 0xfde047, 28);
      spawnBurst?.(new THREE.Vector3(cx, summitY + 2.0, cz), 0xec4899, 20);
      spawnBurst?.(new THREE.Vector3(cx, summitY + 2.0, cz), 0x38bdf8, 20);
      onSummitComplete?.({ timeSec: finalTime, gems: 30 });
    }
  }

  function isNearBase(playerPos, radius = 3.8) {
    if (!playerPos) return false;
    return Math.hypot(playerPos.x - TOWER_START_POS.x, playerPos.z - TOWER_START_POS.z) <= radius;
  }

  function getHudSnapshot() {
    return {
      active,
      stage: currentStage,
      checkpoint: currentCheckpointIdx,
      elapsedSec: Math.floor(climbElapsed),
      quizGateLocked,
    };
  }

  function dispose() {
    stop();
    if (root.parent) root.parent.remove(root);
    skySign?.tex?.dispose?.();
    skySign?.mat?.dispose?.();
    ownedGeos.forEach((g) => g?.dispose?.());
    ownedMats.forEach((m) => m?.dispose?.());
  }

  return {
    startClimb,
    stop,
    unlockSkyGate,
    respawnAtCheckpoint,
    update,
    getPlatformAt,
    getColliders,
    getHudSnapshot,
    isNearBase,
    isActive: () => active,
    getSummitY: () => summitY,
    getCheckpoints: () => checkpoints.map((c) => ({ ...c })),
    dispose,
  };
}
