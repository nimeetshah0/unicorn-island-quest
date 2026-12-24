/* =====================================================================
   Unicorn Island 3D — Single Pooled 3-Arch Kinetic Answer Gate System
   Relocates one pooled 3-arch assembly to whichever station is active.
   Reuses createSafePBRMaterial() and createChoiceLabelPool(3).
   ===================================================================== */

import * as THREE from 'three';
import { createSafePBRMaterial } from '../utils/device.js';
import { createChoiceLabelPool } from './choiceLabelPool.js';

const LANE_BADGES = ['A', 'B', 'C'];
const LANE_COLORS = ['#ec4899', '#0284c7', '#10b981'];
const LANE_HEX = [0xec4899, 0x0284c7, 0x10b981];

const GATE_TRIGGER_RADIUS = 1.9;
const EXIT_RADIUS = 28.0;
const BOUNCE_SPEED = 3.5;
const WRONG_COOLDOWN_SEC = 1.1;

export function createObbyGates(scene, { getTerrainHeight, spawnBurst, onCorrect, onWrong, onExit } = {}) {
  const root = new THREE.Group();
  root.name = 'FestivalObbyGates';
  root.visible = false;
  scene.add(root);

  const labelPool = createChoiceLabelPool(3, { width: 512, height: 160, planeW: 3.1, planeH: 0.96 });
  const archGeo = new THREE.TorusGeometry(1.75, 0.2, 10, 24, Math.PI);
  const padGeo = new THREE.CylinderGeometry(1.45, 1.55, 0.08, 20);
  const arches = [];

  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const archMat = createSafePBRMaterial(THREE, {
      color: LANE_HEX[i],
      emissive: LANE_HEX[i],
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.18,
    });
    const archMesh = new THREE.Mesh(archGeo, archMat);
    archMesh.position.y = 1.45;
    g.add(archMesh);

    const floorMat = createSafePBRMaterial(THREE, {
      color: LANE_HEX[i],
      emissive: LANE_HEX[i],
      emissiveIntensity: 0.22,
      roughness: 0.45,
      metalness: 0.08,
      transparent: true,
      opacity: 0.72,
    });
    const floorMesh = new THREE.Mesh(padGeo, floorMat);
    floorMesh.position.y = 0.05;
    g.add(floorMesh);

    const signMesh = labelPool.items[i].mesh;
    signMesh.position.set(0, 3.65, 0);
    g.add(signMesh);

    root.add(g);
    arches.push({
      group: g,
      archMesh,
      archMat,
      floorMesh,
      floorMat,
      option: null,
      worldPos: new THREE.Vector3(),
    });
  }

  let activeQuest = null;
  let activeMeta = null;
  let completed = false;
  let wrongCooldown = 0;
  let centerX = 0;
  let centerZ = 0;

  function mountForQuest(quest, anchorPoints = [], meta = null) {
    activeQuest = quest || null;
    activeMeta = meta || null;
    completed = false;
    wrongCooldown = 0;
    if (!quest || !Array.isArray(anchorPoints) || anchorPoints.length < 2) {
      root.visible = false;
      return;
    }

    const opts = Array.isArray(quest.displayOptions) ? quest.displayOptions : (quest.options || []);
    let sumX = 0;
    let sumZ = 0;
    let activeCount = 0;

    for (let i = 0; i < 3; i++) {
      const a = arches[i];
      const pt = anchorPoints[i];
      if (i >= opts.length || !pt) {
        a.group.visible = false;
        a.option = null;
        continue;
      }
      const x = Number(pt.x) || 0;
      const z = Number(pt.z) || 0;
      const y = typeof getTerrainHeight === 'function' ? getTerrainHeight(x, z) : 0;
      const yaw = Number(pt.yaw) || 0;
      a.group.position.set(x, y, z);
      a.group.rotation.y = yaw;
      a.worldPos.set(x, y, z);
      a.option = opts[i];
      a.group.visible = true;
      labelPool.setLabel(i, LANE_BADGES[i], String(opts[i] ?? ''), LANE_COLORS[i], '#fde047');
      sumX += x;
      sumZ += z;
      activeCount += 1;
    }

    if (activeCount > 0) {
      centerX = sumX / activeCount;
      centerZ = sumZ / activeCount;
      root.visible = true;
    } else {
      root.visible = false;
    }
  }

  function update(dt, playerPos, isRiding, applyImpulse) {
    if (!root.visible || !activeQuest || !playerPos) return;
    if (wrongCooldown > 0) wrongCooldown = Math.max(0, wrongCooldown - (dt || 0));

    // Gentle vertical bob on label signs
    const pulse = Math.sin(performance.now() * 0.004) * 0.08;
    for (let i = 0; i < 3; i++) {
      if (arches[i].group.visible) {
        labelPool.items[i].mesh.position.y = 3.65 + pulse;
      }
    }

    // Auto-clear when wandering far away
    const distFromCenter = Math.hypot(playerPos.x - centerX, playerPos.z - centerZ);
    if (!completed && distFromCenter > EXIT_RADIUS) {
      const exitedMeta = activeMeta;
      clear();
      onExit?.(exitedMeta);
      return;
    }

    if (completed) return;
    const hitRadius = isRiding ? GATE_TRIGGER_RADIUS + 0.3 : GATE_TRIGGER_RADIUS;

    for (let i = 0; i < 3; i++) {
      const a = arches[i];
      if (!a.group.visible || a.option === null) continue;
      const dx = playerPos.x - a.worldPos.x;
      const dz = playerPos.z - a.worldPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > hitRadius) continue;

      const isRight =
        String(a.option).trim().toLowerCase() === String(activeQuest.answer ?? '').trim().toLowerCase();

      if (isRight) {
        completed = true;
        spawnBurst?.(new THREE.Vector3(a.worldPos.x, a.worldPos.y + 1.8, a.worldPos.z), 0xfde047, 18);
        spawnBurst?.(new THREE.Vector3(a.worldPos.x, a.worldPos.y + 1.5, a.worldPos.z), LANE_HEX[i], 14);
        const q = activeQuest;
        const m = activeMeta;
        clear();
        onCorrect?.(q, m);
        return;
      }

      if (wrongCooldown <= 0) {
        wrongCooldown = WRONG_COOLDOWN_SEC;
        const nx = dist > 0.01 ? dx / dist : Math.sin(a.group.rotation.y);
        const nz = dist > 0.01 ? dz / dist : Math.cos(a.group.rotation.y);
        applyImpulse?.(nx * BOUNCE_SPEED, nz * BOUNCE_SPEED);
        spawnBurst?.(new THREE.Vector3(playerPos.x, (playerPos.y || a.worldPos.y) + 1.1, playerPos.z), 0xf9a8d4, 10);
        onWrong?.(activeQuest.hint || 'Try another glowing gate!', activeQuest, i);
      }
      return;
    }
  }

  function clear() {
    root.visible = false;
    activeQuest = null;
    activeMeta = null;
    completed = false;
    wrongCooldown = 0;
  }

  function markTexturesDirty() {
    labelPool.markAllDirty();
  }

  function dispose() {
    clear();
    if (root.parent) root.parent.remove(root);
    archGeo.dispose();
    padGeo.dispose();
    arches.forEach((a) => {
      a.archMat.dispose();
      a.floorMat.dispose();
    });
    labelPool.dispose();
  }

  return {
    mountForQuest,
    update,
    markTexturesDirty,
    getActiveMeta: () => activeMeta,
    isActive: () => Boolean(root.visible && activeQuest),
    getArchWorldPos: (idx) => (arches[idx]?.group.visible ? arches[idx].worldPos.clone() : null),
    clear,
    dispose,
  };
}
