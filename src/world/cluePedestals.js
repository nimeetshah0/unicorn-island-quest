/* =====================================================================
   Unicorn Island 3D — Single Pooled Clue Pedestal + 4 Floor Answer Pads
   Supports 2, 3, and preserved 4-option META_OPTION_RE pedestal items.
   Reuses createSafePBRMaterial() and createChoiceLabelPool(4).
   ===================================================================== */

import * as THREE from 'three';
import { createSafePBRMaterial } from '../utils/device.js';
import { createChoiceLabelPool } from './choiceLabelPool.js';

const PAD_BADGES = ['A', 'B', 'C', 'D'];
const PAD_COLORS = ['#ec4899', '#0284c7', '#10b981', '#f59e0b'];
const PAD_HEX = [0xec4899, 0x0284c7, 0x10b981, 0xf59e0b];

const ENTER_RADIUS = 4.5;
const EXIT_RADIUS = 12.0;
const PAD_TRIGGER_RADIUS = 1.45;
const BOUNCE_SPEED = 3.5;
const WRONG_COOLDOWN_SEC = 1.1;

export function createCluePedestals(scene, { getTerrainHeight, spawnBurst, onEnter, onExit, onCorrect, onWrong } = {}) {
  const root = new THREE.Group();
  root.name = 'FestivalCluePedestal';
  root.visible = false;
  scene.add(root);

  const labelPool = createChoiceLabelPool(4, { width: 512, height: 160, planeW: 2.35, planeH: 0.74 });

  // Central glowing Clue Pedestal
  const baseGeo = new THREE.CylinderGeometry(0.65, 0.85, 0.95, 16);
  const baseMat = createSafePBRMaterial(THREE, {
    color: 0xe2e8f0,
    roughness: 0.42,
    metalness: 0.14,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = 0.48;
  root.add(baseMesh);

  const crystalGeo = new THREE.OctahedronGeometry(0.46, 0);
  const crystalMat = createSafePBRMaterial(THREE, {
    color: 0x38bdf8,
    emissive: 0x7c3aed,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.25,
  });
  const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
  crystalMesh.position.y = 1.65;
  root.add(crystalMesh);

  // 4 Floor answer pads in a semicircle facing the player
  const padGeo = new THREE.CylinderGeometry(1.18, 1.26, 0.12, 22);
  const pads = [];
  for (let i = 0; i < 4; i++) {
    const pg = new THREE.Group();
    const padMat = createSafePBRMaterial(THREE, {
      color: PAD_HEX[i],
      emissive: PAD_HEX[i],
      emissiveIntensity: 0.3,
      roughness: 0.38,
      metalness: 0.1,
    });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.y = 0.06;
    pg.add(padMesh);

    const signMesh = labelPool.items[i].mesh;
    signMesh.position.set(0, 1.35, 0);
    pg.add(signMesh);

    root.add(pg);
    pads.push({
      group: pg,
      padMesh,
      padMat,
      option: null,
      worldPos: new THREE.Vector3(),
    });
  }

  let stations = [];
  let activeStationId = null;
  let activeQuest = null;
  let activeMeta = null;
  let playerInRange = false;
  let completed = false;
  let wrongCooldown = 0;
  let centerX = 0;
  let centerZ = 0;

  function setStations(list = []) {
    stations = Array.isArray(list) ? [...list] : [];
  }

  function layoutPads(count) {
    const angles =
      count === 2
        ? [-0.55, 0.55]
        : count === 3
          ? [-0.88, 0, 0.88]
          : [-1.18, -0.39, 0.39, 1.18];
    const radius = 3.55;
    for (let i = 0; i < 4; i++) {
      if (i >= count) continue;
      const ang = angles[i];
      const lx = Math.sin(ang) * radius;
      const lz = Math.cos(ang) * radius;
      pads[i].group.position.set(lx, 0, lz);
    }
  }

  function activateQuest(stationId, quest, meta = null) {
    const st = stations.find((s) => s.id === stationId) || meta?.anchor || null;
    if (!quest || !st) {
      clear();
      return;
    }

    activeStationId = stationId;
    activeQuest = quest;
    activeMeta = meta || { station: st };
    completed = false;
    wrongCooldown = 0;
    playerInRange = false;

    centerX = Number(st.x) || 0;
    centerZ = Number(st.z) || 0;
    const cy = typeof getTerrainHeight === 'function' ? getTerrainHeight(centerX, centerZ) : 0;
    const yaw = Number(st.yaw) || 0;
    root.position.set(centerX, cy, centerZ);
    root.rotation.y = yaw;

    const opts = Array.isArray(quest.displayOptions) ? quest.displayOptions : (quest.options || []);
    const visibleCount = Math.max(2, Math.min(4, opts.length));
    layoutPads(visibleCount);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    for (let i = 0; i < 4; i++) {
      const p = pads[i];
      if (i >= visibleCount) {
        p.group.visible = false;
        p.option = null;
        continue;
      }
      p.option = opts[i];
      p.group.visible = true;
      const lx = p.group.position.x;
      const lz = p.group.position.z;
      const wx = centerX + lx * cosY + lz * sinY;
      const wz = centerZ - lx * sinY + lz * cosY;
      const wy = typeof getTerrainHeight === 'function' ? getTerrainHeight(wx, wz) : cy;
      p.group.position.y = wy - cy;
      p.worldPos.set(wx, wy, wz);
      const labelText = String(opts[i] ?? '').length <= 22 ? String(opts[i] ?? '') : `Choice ${PAD_BADGES[i]}`;
      labelPool.setLabel(i, PAD_BADGES[i], labelText, PAD_COLORS[i], '#fde047');
    }

    root.visible = true;
    onEnter?.(activeQuest, activeMeta);
    playerInRange = true;
  }

  function update(dt, playerPos, applyImpulse) {
    if (!root.visible || !activeQuest || !playerPos) return;
    if (wrongCooldown > 0) wrongCooldown = Math.max(0, wrongCooldown - (dt || 0));

    // Gentle crystal spin & bob
    const t = performance.now() * 0.002;
    crystalMesh.rotation.y = t;
    crystalMesh.position.y = 1.65 + Math.sin(t * 1.5) * 0.14;

    const distToCenter = Math.hypot(playerPos.x - centerX, playerPos.z - centerZ);
    if (!playerInRange && distToCenter <= ENTER_RADIUS) {
      playerInRange = true;
      onEnter?.(activeQuest, activeMeta);
    } else if (playerInRange && !completed && distToCenter > EXIT_RADIUS) {
      const exitedMeta = activeMeta;
      clear();
      onExit?.(exitedMeta);
      return;
    }

    if (completed) return;

    for (let i = 0; i < 4; i++) {
      const p = pads[i];
      if (!p.group.visible || p.option === null) continue;
      const dx = playerPos.x - p.worldPos.x;
      const dz = playerPos.z - p.worldPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > PAD_TRIGGER_RADIUS) continue;

      const isRight =
        String(p.option).trim().toLowerCase() === String(activeQuest.answer ?? '').trim().toLowerCase();

      if (isRight) {
        completed = true;
        spawnBurst?.(new THREE.Vector3(p.worldPos.x, p.worldPos.y + 1.0, p.worldPos.z), 0xfde047, 18);
        spawnBurst?.(new THREE.Vector3(centerX, root.position.y + 1.6, centerZ), 0x38bdf8, 14);
        const q = activeQuest;
        const m = activeMeta;
        clear();
        onCorrect?.(q, m);
        return;
      }

      if (wrongCooldown <= 0) {
        wrongCooldown = WRONG_COOLDOWN_SEC;
        const nx = dist > 0.01 ? dx / dist : 0;
        const nz = dist > 0.01 ? dz / dist : 1;
        applyImpulse?.(nx * BOUNCE_SPEED, nz * BOUNCE_SPEED);
        spawnBurst?.(new THREE.Vector3(playerPos.x, (playerPos.y || p.worldPos.y) + 0.9, playerPos.z), 0xf9a8d4, 10);
        onWrong?.(activeQuest.hint || 'Try another answer pad!', activeQuest, i);
      }
      return;
    }
  }

  function clear() {
    root.visible = false;
    activeStationId = null;
    activeQuest = null;
    activeMeta = null;
    playerInRange = false;
    completed = false;
    wrongCooldown = 0;
  }

  function markTexturesDirty() {
    labelPool.markAllDirty();
  }

  function dispose() {
    clear();
    if (root.parent) root.parent.remove(root);
    baseGeo.dispose();
    baseMat.dispose();
    crystalGeo.dispose();
    crystalMat.dispose();
    padGeo.dispose();
    pads.forEach((p) => p.padMat.dispose());
    labelPool.dispose();
  }

  return {
    setStations,
    activateQuest,
    update,
    markTexturesDirty,
    getActiveStationId: () => activeStationId,
    getActiveMeta: () => activeMeta,
    isActive: () => Boolean(root.visible && activeQuest),
    getPadWorldPos: (idx) => (pads[idx]?.group.visible ? pads[idx].worldPos.clone() : null),
    clear,
    dispose,
  };
}
