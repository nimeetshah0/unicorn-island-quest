/* =====================================================================
   Unicorn Island 3D — Live 3D Remote Players & Unicorns Renderer
   Reuses createKidAvatar + createUnicornPet for authentic multiplayer
   friends with floating nameplates, emote bubbles, and power bursts.
   ===================================================================== */

import * as THREE from 'three';
import { createKidAvatar } from './kidAvatar.js';
import { createUnicornPet } from './unicornPet.js';
import { EMOTE_LABELS } from '../data/coopPresets.js';
import { getDeviceProfile } from '../utils/device.js';

function createNameplateSprite(name = 'Explorer') {
  const w = 256;
  const h = 68;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const r = 24;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.beginPath();
  ctx.moveTo(8 + r, 10);
  ctx.lineTo(w - 8 - r, 10);
  ctx.quadraticCurveTo(w - 8, 10, w - 8, 10 + r);
  ctx.lineTo(w - 8, h - 10 - r);
  ctx.quadraticCurveTo(w - 8, h - 10, w - 8 - r, h - 10);
  ctx.lineTo(8 + r, h - 10);
  ctx.quadraticCurveTo(8, h - 10, 8, h - 10 - r);
  ctx.lineTo(8, 10 + r);
  ctx.quadraticCurveTo(8, 10, 8 + r, 10);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2dd4bf';
  ctx.stroke();

  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`👧 ${String(name).slice(0, 14)}`, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.1, 0.56, 1);
  return { sprite, tex, mat };
}

function createEmoteBubbleTexture(emoji = '👋', text = '') {
  const w = 256;
  const h = 84;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const r = 30;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.moveTo(10 + r, 8);
  ctx.lineTo(w - 10 - r, 8);
  ctx.quadraticCurveTo(w - 10, 8, w - 10, 8 + r);
  ctx.lineTo(w - 10, h - 14 - r);
  ctx.quadraticCurveTo(w - 10, h - 14, w - 10 - r, h - 14);
  ctx.lineTo(10 + r, h - 14);
  ctx.quadraticCurveTo(10, h - 14, 10, h - 14 - r);
  ctx.lineTo(10, 8 + r);
  ctx.quadraticCurveTo(10, 8, 10 + r, 8);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ec4899';
  ctx.stroke();

  const label = text ? `${emoji} ${String(text).slice(0, 14)}` : emoji;
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1e1b4b';
  ctx.fillText(label, w / 2, (h - 6) / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, t);
}

export function createRemotePlayersManager({
  scene,
  getTerrainHeight = () => 1.2,
  spawnBurst,
  spawnMagicPowerWave,
}) {
  const maxPeers = getDeviceProfile().lowPowerTier ? 6 : 12;
  const peers = new Map();
  const saddleTmp = new THREE.Vector3();

  function disposeEntry(entry) {
    if (entry.avatar?.group?.parent) entry.avatar.group.parent.remove(entry.avatar.group);
    if (entry.unicorn?.group?.parent) entry.unicorn.group.parent.remove(entry.unicorn.group);
    if (entry.nameplate?.sprite?.parent) entry.nameplate.sprite.parent.remove(entry.nameplate.sprite);
    if (entry.emoteSprite?.parent) entry.emoteSprite.parent.remove(entry.emoteSprite);
    entry.avatar?.dispose?.();
    entry.unicorn?.dispose?.();
    entry.nameplate?.mat?.dispose?.();
    entry.nameplate?.tex?.dispose?.();
    entry.emoteMat?.map?.dispose?.();
    entry.emoteMat?.dispose?.();
  }

  function upsertPeer(peerData) {
    if (!peerData?.id || !scene) return;
    const existing = peers.get(peerData.id);
    if (existing) {
      if (existing.name !== peerData.name) {
        existing.name = peerData.name || 'Explorer';
        if (existing.nameplate?.sprite?.parent) {
          existing.nameplate.sprite.parent.remove(existing.nameplate.sprite);
        }
        existing.nameplate?.mat?.dispose?.();
        existing.nameplate?.tex?.dispose?.();
        existing.nameplate = createNameplateSprite(existing.name);
        scene.add(existing.nameplate.sprite);
      }
      existing.unicornName = peerData.unicornName || existing.unicornName;
      existing.bondLevel = peerData.bondLevel || existing.bondLevel;
      if (peerData.appearance?.avatar) {
        existing.avatar.applyAppearance(peerData.appearance.avatar);
      }
      if (peerData.appearance?.unicorn) {
        existing.unicorn.applyAppearance(peerData.appearance.unicorn, existing.bondLevel);
      }
      if (peerData.pose) applyPeerState(peerData.id, peerData.pose);
      return;
    }

    if (peers.size >= maxPeers) return;

    const pose = peerData.pose || { pos: { x: 2.2, y: 1.2, z: 4.8 }, yaw: 0, riding: false, moving: false, grounded: true };
    const startX = Number(pose.pos?.x ?? 2.2);
    const startZ = Number(pose.pos?.z ?? 4.8);
    const startY = Number(pose.pos?.y ?? getTerrainHeight(startX, startZ));

    const avatar = createKidAvatar(peerData.appearance?.avatar || {});
    avatar.group.name = `RemotePlayer-${peerData.id}`;
    avatar.group.position.set(startX, startY, startZ);
    avatar.group.rotation.y = Number(pose.yaw || 0);
    scene.add(avatar.group);

    const unicorn = createUnicornPet(peerData.appearance?.unicorn || {}, peerData.bondLevel || 1);
    unicorn.group.name = `RemoteUnicorn-${peerData.id}`;
    unicorn.group.position.set(startX + 1.5, getTerrainHeight(startX + 1.5, startZ), startZ);
    scene.add(unicorn.group);

    const nameplate = createNameplateSprite(peerData.name || 'Explorer');
    nameplate.sprite.position.set(startX, startY + 2.05, startZ);
    scene.add(nameplate.sprite);

    const emoteMat = new THREE.SpriteMaterial({ transparent: true, opacity: 0.98, depthWrite: false });
    const emoteSprite = new THREE.Sprite(emoteMat);
    emoteSprite.scale.set(2.2, 0.72, 1);
    emoteSprite.visible = false;
    scene.add(emoteSprite);

    const entry = {
      id: peerData.id,
      name: peerData.name || 'Explorer',
      unicornName: peerData.unicornName || 'Starlight',
      bondLevel: peerData.bondLevel || 1,
      role: peerData.role === 'helper' ? 'helper' : 'explorer',
      avatar,
      unicorn,
      nameplate,
      emoteSprite,
      emoteMat,
      emoteTimer: 0,
      currPos: new THREE.Vector3(startX, startY, startZ),
      targetPos: new THREE.Vector3(startX, startY, startZ),
      currYaw: Number(pose.yaw || 0),
      targetYaw: Number(pose.yaw || 0),
      riding: Boolean(pose.riding),
      moving: Boolean(pose.moving),
      speedRatio: Number(pose.speedRatio || 0),
      anim: pose.anim || 'idle',
      grounded: pose.grounded !== false,
    };

    peers.set(peerData.id, entry);
    spawnBurst?.(new THREE.Vector3(startX, startY + 1.0, startZ), 0x2dd4bf, 12);
  }

  function applyPeerState(id, pose) {
    const entry = peers.get(id);
    if (!entry || !pose) return;
    if (pose.pos) {
      entry.targetPos.set(
        Number(pose.pos.x ?? entry.targetPos.x),
        Number(pose.pos.y ?? entry.targetPos.y),
        Number(pose.pos.z ?? entry.targetPos.z)
      );
    }
    if (typeof pose.yaw === 'number') entry.targetYaw = pose.yaw;
    entry.riding = Boolean(pose.riding);
    entry.moving = Boolean(pose.moving);
    entry.speedRatio = Number(pose.speedRatio || 0);
    entry.anim = pose.anim || 'idle';
    entry.grounded = pose.grounded !== false;
  }

  function showEmote(id, emoji) {
    const entry = peers.get(id);
    if (!entry) return;
    const safeEmoji = Object.prototype.hasOwnProperty.call(EMOTE_LABELS, emoji) ? emoji : '👋';
    const localLabel = EMOTE_LABELS[safeEmoji] || '';
    if (entry.emoteMat.map) entry.emoteMat.map.dispose();
    entry.emoteMat.map = createEmoteBubbleTexture(safeEmoji, localLabel);
    entry.emoteMat.needsUpdate = true;
    entry.emoteSprite.visible = true;
    entry.emoteTimer = 3.8;
    spawnBurst?.(entry.currPos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xf472b6, 8);
  }

  function triggerPeerPowerBurst(id) {
    const entry = peers.get(id);
    if (!entry) return;
    entry.unicorn?.triggerPowerBurst?.({
      duration: 3.0,
      onBurstPeak() {
        const bPos = entry.unicorn.getBodyWorldPos?.() || entry.currPos.clone();
        const hPos = entry.unicorn.getHornWorldPos?.() || entry.currPos.clone().add(new THREE.Vector3(0, 1.8, 0));
        spawnMagicPowerWave?.(bPos, hPos);
      },
    });
  }

  function removePeer(id) {
    const entry = peers.get(id);
    if (!entry) return;
    disposeEntry(entry);
    peers.delete(id);
  }

  function clearAll() {
    for (const entry of peers.values()) disposeEntry(entry);
    peers.clear();
  }

  function getPeersList() {
    return [...peers.values()].map((e) => ({
      id: e.id,
      name: e.name,
      unicornName: e.unicornName,
      bondLevel: e.bondLevel,
      x: e.currPos.x,
      y: e.currPos.y,
      z: e.currPos.z,
      riding: e.riding,
    }));
  }

  function update(dt, elapsed) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const alpha = 1 - Math.exp(-11 * safeDt);

    for (const entry of peers.values()) {
      entry.currPos.lerp(entry.targetPos, alpha);
      entry.currYaw = lerpAngle(entry.currYaw, entry.targetYaw, alpha);

      if (entry.riding) {
        entry.unicorn.group.position.set(entry.currPos.x, entry.currPos.y, entry.currPos.z);
        entry.unicorn.group.rotation.y = entry.currYaw;
        entry.unicorn.update(safeDt, elapsed, {
          playerPos: entry.currPos,
          playerYaw: entry.currYaw,
          isMoving: entry.moving,
          isRiding: true,
          speedRatio: entry.speedRatio,
          moveSpeed: entry.speedRatio * 8.0,
          isGrounded: entry.grounded,
          getTerrainHeight,
        });
        if (entry.unicorn.getSaddleWorldPos) {
          entry.unicorn.getSaddleWorldPos(saddleTmp);
          entry.avatar.group.position.copy(saddleTmp);
        } else {
          entry.avatar.group.position.set(entry.currPos.x, entry.currPos.y + 0.56, entry.currPos.z);
        }
        entry.avatar.group.rotation.y = entry.currYaw;
        entry.avatar.setAnimationState('ride');
      } else {
        entry.avatar.group.position.set(entry.currPos.x, entry.currPos.y, entry.currPos.z);
        entry.avatar.group.rotation.y = entry.currYaw;
        entry.avatar.setAnimationState(entry.anim);
        entry.unicorn.update(safeDt, elapsed, {
          playerPos: entry.currPos,
          playerYaw: entry.currYaw,
          isMoving: entry.moving,
          isRiding: false,
          speedRatio: entry.speedRatio,
          moveSpeed: entry.speedRatio * 6.0,
          isGrounded: entry.grounded,
          getTerrainHeight,
        });
      }

      entry.avatar.update(safeDt, elapsed, {
        isRiding: entry.riding,
        isMoving: entry.moving,
        speedRatio: entry.speedRatio,
        isGrounded: entry.grounded,
      });

      const nameY = entry.currPos.y + (entry.riding ? 2.55 : 2.05);
      entry.nameplate.sprite.position.set(entry.currPos.x, nameY, entry.currPos.z);

      if (entry.emoteTimer > 0) {
        entry.emoteTimer -= safeDt;
        entry.emoteSprite.visible = true;
        entry.emoteSprite.position.set(
          entry.currPos.x,
          nameY + 0.68 + Math.sin(elapsed * 4.5) * 0.06,
          entry.currPos.z
        );
        if (entry.emoteTimer <= 0) {
          entry.emoteSprite.visible = false;
        }
      }
    }
  }

  function dispose() {
    clearAll();
  }

  return {
    upsertPeer,
    applyPeerState,
    showEmote,
    triggerPeerPowerBurst,
    removePeer,
    clearAll,
    getPeersList,
    update,
    dispose,
  };
}
