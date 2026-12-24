/* =====================================================================
   Unicorn Island 3D — Distance-Culled Frozen 3D Stable Stalls
   Exports: createStableSlots(scene, stableInfo)
   Renders parked herd unicorns in their barn stalls with zero per-frame
   limb animation, zero shadows, and barn-vicinity culling hysteresis.
   ===================================================================== */

import * as THREE from 'three';
import { createUnicornPet } from '../entities/unicornPet.js';
import { loadGLB } from '../assets/modelLoader.js';

const DEFAULT_CENTER = { x: 8.0, z: -7.2 };
const SHOW_DIST_SQ = 100; // 10 m radius
const HIDE_DIST_SQ = 169; // 13 m radius
const UNICORN_GLB_URL = './models/unicorn.glb';

function disableAllShadows(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = false;
      child.receiveShadow = false;
    }
  });
}

function findStall(stableInfo, stallIndex) {
  const stalls = stableInfo?.stalls;
  if (!Array.isArray(stalls)) return null;
  if (stalls[stallIndex]) return stalls[stallIndex];
  return stalls.find((s) => s?.index === stallIndex) || null;
}

export function createStableSlots(scene, stableInfo) {
  const root = new THREE.Group();
  root.name = 'ParkedStableHerd';
  root.visible = false;
  if (scene) scene.add(root);

  const slots = new Map();
  let visible = false;
  let disposed = false;

  function syncFromState(parkedStables = []) {
    if (disposed) return;
    const list = Array.isArray(parkedStables) ? parkedStables : [];
    const activeIds = new Set();

    for (let i = 0; i < list.length; i++) {
      const entry = list[i];
      if (!entry || entry.id == null) continue;
      const id = entry.id;
      activeIds.add(id);

      const stallIndex = entry.stallIndex;
      const stall = findStall(stableInfo, stallIndex);
      const existing = slots.get(id);
      let pet;

      if (existing) {
        pet = existing.pet;
        pet.applyAppearance(entry.appearance, 1);
        disableAllShadows(pet.group);
      } else {
        pet = createUnicornPet(entry.appearance, 1);
        root.add(pet.group);
        disableAllShadows(pet.group);
        // Re-disable shadows after asynchronous GLB hydration finishes
        // (hydrateFromGLB creates bound meshes with castShadow = true).
        loadGLB(UNICORN_GLB_URL).then(() => {
          if (!disposed && slots.get(id)?.pet === pet) {
            disableAllShadows(pet.group);
          }
        });
      }

      if (stall) {
        pet.group.position.set(stall.x, stall.y, stall.z);
        pet.group.rotation.y = stall.yaw;
      }

      slots.set(id, {
        id,
        name: entry.name || 'Unicorn',
        stallIndex,
        x: stall ? stall.x : pet.group.position.x,
        z: stall ? stall.z : pet.group.position.z,
        pet,
      });
    }

    for (const [id, record] of slots.entries()) {
      if (!activeIds.has(id)) {
        if (record.pet) {
          record.pet.dispose?.();
          root.remove(record.pet.group);
        }
        slots.delete(id);
      }
    }
  }

  function update(playerPos) {
    if (disposed || !playerPos || !stableInfo?.center) {
      visible = false;
      root.visible = false;
      return;
    }

    const center = stableInfo.center || DEFAULT_CENTER;
    const cx = center.x ?? DEFAULT_CENTER.x;
    const cz = center.z ?? DEFAULT_CENTER.z;
    const dx = playerPos.x - cx;
    const dz = playerPos.z - cz;
    const distSq = dx * dx + dz * dz;

    if (!visible && distSq <= SHOW_DIST_SQ) {
      visible = true;
      root.visible = true;
    } else if (visible && distSq >= HIDE_DIST_SQ) {
      visible = false;
      root.visible = false;
    }
  }

  function getNearbyParkedStall(playerPos, radius = 2.4) {
    if (!playerPos || !visible) return null;

    let best = null;
    let bestDist = Infinity;

    for (const record of slots.values()) {
      const dist = Math.hypot(playerPos.x - record.x, playerPos.z - record.z);
      if (dist <= radius && dist < bestDist) {
        best = record;
        bestDist = dist;
      }
    }

    if (!best) return null;
    return {
      id: best.id,
      name: best.name,
      stallIndex: best.stallIndex,
      stallNum: best.stallIndex + 1,
      dist: bestDist,
    };
  }

  function isCulled() {
    return !visible;
  }

  function getSlotCount() {
    return slots.size;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    visible = false;
    root.visible = false;

    for (const record of slots.values()) {
      if (record.pet) {
        record.pet.dispose?.();
        root.remove(record.pet.group);
      }
    }
    slots.clear();

    if (scene) scene.remove(root);
  }

  return {
    syncFromState,
    update,
    getNearbyParkedStall,
    isCulled,
    getSlotCount,
    dispose,
  };
}
