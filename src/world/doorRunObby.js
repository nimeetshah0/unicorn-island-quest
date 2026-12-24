/* =====================================================================
   Unicorn Island 3D — Roblox "Pick the Right Door!" 3-Stage Sky-Bridge
   Ocean-view elevated Rainbow Sky-Bridge at { x: 0, z: 72 }, deck y=2.6.
   3 solid Door Walls (x = -7, +2, +11) with hinged colorful 3D Doors,
   reusable pooled CanvasTexture labels (4 total), solid box colliders
   on unopened walls, door shake/bounce on wrong picks, and Golden Crown
   Trophy victory pad at x = +16.5!
   ===================================================================== */

import * as THREE from 'three';
import { createSafePBRMaterial } from '../utils/device.js';
import { createChoiceLabelPool } from './choiceLabelPool.js';

export const DOOR_BRIDGE_CENTER = { x: 0, z: 72 };
export const DOOR_BRIDGE_Y = 2.6;
export const DOOR_START_POS = { x: -15.2, z: 72, y: 2.6 };

const BRIDGE_MIN_X = -18;
const BRIDGE_MAX_X = 19;
const BRIDGE_HALF_W = 5.5;
const WALL_XS = [-7, 2, 11];
const TROPHY_POS = { x: 16.4, z: 72 };
const DOOR_COLORS = [
  { hex: 0xec4899, css: '#ec4899', badge: 'A' },
  { hex: 0x0284c7, css: '#0284c7', badge: 'B' },
  { hex: 0x10b981, css: '#10b981', badge: 'C' },
  { hex: 0x8b5cf6, css: '#8b5cf6', badge: 'D' },
];
const BOUNCE_SPEED = 4.2;
const WRONG_COOLDOWN_SEC = 0.95;

function makeNoShadow(geo, mat, name = '') {
  const m = new THREE.Mesh(geo, mat);
  if (name) m.name = name;
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

function getDoorZs(count) {
  if (count === 2) return [72 - 2.35, 72 + 2.35];
  if (count === 3) return [72 - 3.3, 72, 72 + 3.3];
  return [72 - 3.9, 72 - 1.3, 72 + 1.3, 72 + 3.9];
}

function createSkySign(label, bgHexA = '#0284c7', bgHexB = '#7c3aed') {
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
  grad.addColorStop(0, bgHexA);
  grad.addColorStop(1, bgHexB);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();
  ctx.font = 'bold 34px "Nunito", "Quicksand", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 256, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.8, 1.05, 1);
  return { sprite, tex, mat };
}

export function createDoorRunObby(
  scene,
  { spawnBurst, onStageSolved, onWrongDoor, onRunComplete, onExit } = {}
) {
  const root = new THREE.Group();
  root.name = 'DoorRunSkyBridge';
  scene?.add?.(root);

  const ownedGeos = [];
  const ownedMats = [];
  const trackGeo = (g) => { ownedGeos.push(g); return g; };
  const trackMat = (m) => { ownedMats.push(m); return m; };

  const bridgeLen = BRIDGE_MAX_X - BRIDGE_MIN_X;
  const bridgeMidX = (BRIDGE_MIN_X + BRIDGE_MAX_X) / 2;
  const cz = DOOR_BRIDGE_CENTER.z;

  // --- Permanent Rainbow Sky-Bridge Deck & Guardrails ---
  const deckMat = trackMat(createSafePBRMaterial(THREE, {
    color: 0xf8fafc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.16,
    roughness: 0.38,
    metalness: 0.18,
  }));
  const railMat = trackMat(createSafePBRMaterial(THREE, {
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.38,
    roughness: 0.25,
    metalness: 0.6,
  }));
  const pillarMat = trackMat(createSafePBRMaterial(THREE, {
    color: 0xc4b5fd,
    emissive: 0x7c3aed,
    emissiveIntensity: 0.22,
    roughness: 0.35,
    metalness: 0.2,
  }));
  const wallFrameMat = trackMat(createSafePBRMaterial(THREE, {
    color: 0xede9fe,
    emissive: 0x6366f1,
    emissiveIntensity: 0.18,
    roughness: 0.42,
    metalness: 0.15,
  }));
  const knobMat = trackMat(createSafePBRMaterial(THREE, {
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.85,
  }));

  const deck = makeNoShadow(
    trackGeo(new THREE.BoxGeometry(bridgeLen, 0.48, BRIDGE_HALF_W * 2)),
    deckMat,
    'DoorBridgeDeck'
  );
  deck.position.set(bridgeMidX, DOOR_BRIDGE_Y - 0.24, cz);
  root.add(deck);

  // Rainbow stripe trim down center
  const stripeColors = [0xf472b6, 0xfbbf24, 0x34d399, 0x38bdf8, 0xa855f7];
  const stripeGeo = trackGeo(new THREE.BoxGeometry(bridgeLen - 0.4, 0.04, 0.65));
  stripeColors.forEach((hex, idx) => {
    const sm = makeNoShadow(
      stripeGeo,
      trackMat(createSafePBRMaterial(THREE, { color: hex, emissive: hex, emissiveIntensity: 0.28, roughness: 0.35 }))
    );
    sm.position.set(bridgeMidX, DOOR_BRIDGE_Y + 0.01, cz - 1.3 + idx * 0.65);
    root.add(sm);
  });

  // Side guardrails
  const railGeo = trackGeo(new THREE.BoxGeometry(bridgeLen, 0.82, 0.26));
  const railN = makeNoShadow(railGeo, railMat);
  railN.position.set(bridgeMidX, DOOR_BRIDGE_Y + 0.41, cz - BRIDGE_HALF_W + 0.16);
  const railS = makeNoShadow(railGeo, railMat);
  railS.position.set(bridgeMidX, DOOR_BRIDGE_Y + 0.41, cz + BRIDGE_HALF_W - 0.16);
  root.add(railN, railS);

  // Support columns down to ground/ocean
  const supportGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.55, 3.6, 10));
  for (const sx of [-16, -7, 2, 11, 17.5]) {
    for (const sz of [cz - BRIDGE_HALF_W + 0.7, cz + BRIDGE_HALF_W - 0.7]) {
      const col = makeNoShadow(supportGeo, pillarMat);
      col.position.set(sx, DOOR_BRIDGE_Y - 1.85, sz);
      root.add(col);
    }
  }

  // Start Arch & Floating Sky Sign
  const startArch = makeNoShadow(
    trackGeo(new THREE.TorusGeometry(4.4, 0.22, 10, 28, Math.PI)),
    railMat
  );
  startArch.rotation.y = Math.PI / 2;
  startArch.position.set(-16.8, DOOR_BRIDGE_Y + 0.8, cz);
  root.add(startArch);

  const skySign = createSkySign('🚪 Pick the Right Door! 🚪');
  if (skySign) {
    skySign.sprite.position.set(-16.8, DOOR_BRIDGE_Y + 5.9, cz);
    root.add(skySign.sprite);
  }

  // Victory Crown Trophy at far end
  const trophyGroup = new THREE.Group();
  trophyGroup.position.set(TROPHY_POS.x, DOOR_BRIDGE_Y + 0.05, TROPHY_POS.z);
  const trophyPad = makeNoShadow(
    trackGeo(new THREE.CylinderGeometry(2.2, 2.4, 0.14, 24)),
    trackMat(createSafePBRMaterial(THREE, { color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.45, roughness: 0.25 }))
  );
  const trophyMesh = makeNoShadow(
    trackGeo(new THREE.OctahedronGeometry(0.95, 0)),
    knobMat
  );
  trophyMesh.position.y = 1.65;
  trophyGroup.add(trophyPad, trophyMesh);
  root.add(trophyGroup);

  // Reusable 4-label pool mounted onto whichever Door Wall is currently active!
  const labelPool = createChoiceLabelPool(4, { width: 512, height: 160, planeW: 2.35, planeH: 0.84 });
  const activeLabelsGroup = new THREE.Group();
  activeLabelsGroup.visible = false;
  root.add(activeLabelsGroup);
  for (let i = 0; i < 4; i++) {
    labelPool.items[i].mesh.rotation.y = -Math.PI / 2; // face -X (player approaching from West)
    activeLabelsGroup.add(labelPool.items[i].mesh);
  }

  // --- 3 Door Walls (each supports up to 4 hinged 3D doors) ---
  const doorPanelGeo = trackGeo(new THREE.BoxGeometry(0.24, 3.05, 1.95));
  const doorTopGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.85, BRIDGE_HALF_W * 2));
  const doorDivGeo = trackGeo(new THREE.BoxGeometry(0.56, 3.3, 0.36));
  const knobGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));

  const walls = WALL_XS.map((wx, wi) => {
    const wg = new THREE.Group();
    wg.name = `DoorWall_${wi}`;
    wg.position.set(wx, DOOR_BRIDGE_Y, cz);

    const lintel = makeNoShadow(doorTopGeo, wallFrameMat);
    lintel.position.set(0, 3.45, 0);
    wg.add(lintel);

    const dividers = [];
    for (let d = 0; d < 5; d++) {
      const div = makeNoShadow(doorDivGeo, wallFrameMat);
      div.position.set(0, 1.65, -BRIDGE_HALF_W + d * 2.75);
      wg.add(div);
      dividers.push(div);
    }

    const doors = DOOR_COLORS.map((col, di) => {
      const mat = trackMat(createSafePBRMaterial(THREE, {
        color: col.hex,
        emissive: col.hex,
        emissiveIntensity: 0.25,
        roughness: 0.32,
        metalness: 0.12,
      }));
      const pivot = new THREE.Group();
      pivot.position.set(0, 1.54, 0);
      const panel = makeNoShadow(doorPanelGeo, mat);
      panel.position.set(0, 0, 0.975); // hinged on -Z edge so rotation swings nicely open!
      const knob = makeNoShadow(knobGeo, knobMat);
      knob.position.set(-0.18, -0.08, 1.65);
      pivot.add(panel, knob);
      wg.add(pivot);
      return {
        index: di,
        pivot,
        panel,
        mat,
        baseHex: col.hex,
        badge: col.badge,
        css: col.css,
        doorZ: cz,
        option: null,
        visible: false,
        openTarget: 0,
        shakeTimer: 0,
        tried: false,
      };
    });

    root.add(wg);
    return {
      index: wi,
      x: wx,
      group: wg,
      doors,
      dividers,
      quest: null,
      solved: false,
      optionCount: 3,
    };
  });

  let active = false;
  let trophyCollected = false;
  let activeWallIdx = 0;
  let activeMeta = null;
  let questsList = [];
  let wrongCooldown = 0;
  let elapsed = 0;

  function configureWall(wall, quest) {
    wall.quest = quest || null;
    wall.solved = false;
    const opts = Array.isArray(quest?.displayOptions) ? quest.displayOptions : (quest?.options || []);
    const count = Math.max(2, Math.min(4, opts.length || 3));
    wall.optionCount = count;
    const zs = getDoorZs(count);

    // Position dividers cleanly outside the active doors
    for (let d = 0; d < wall.dividers.length; d++) {
      wall.dividers[d].visible = d === 0 || d === wall.dividers.length - 1;
    }

    for (let i = 0; i < 4; i++) {
      const door = wall.doors[i];
      door.pivot.rotation.y = 0;
      door.openTarget = 0;
      door.shakeTimer = 0;
      door.tried = false;
      door.mat.color.setHex(door.baseHex);
      door.mat.emissive.setHex(door.baseHex);
      door.mat.emissiveIntensity = 0.25;
      door.mat.opacity = 1;
      door.mat.transparent = false;

      if (i < count) {
        door.visible = true;
        door.pivot.visible = true;
        door.doorZ = zs[i];
        door.pivot.position.set(0, 1.54, zs[i] - cz - 0.975);
        door.option = opts[i];
      } else {
        door.visible = false;
        door.pivot.visible = false;
        door.option = null;
      }
    }
  }

  function mountLabelsOnWall(wallIdx) {
    const wall = walls[wallIdx];
    if (!wall || !wall.quest || wall.solved) {
      activeLabelsGroup.visible = false;
      return;
    }
    activeLabelsGroup.visible = true;
    activeLabelsGroup.position.set(wall.x - 0.55, DOOR_BRIDGE_Y + 3.55, 0);
    for (let i = 0; i < 4; i++) {
      const d = wall.doors[i];
      const lbl = labelPool.items[i].mesh;
      if (d.visible && d.option !== null) {
        lbl.visible = true;
        lbl.position.set(0, 0, d.doorZ);
        labelPool.setLabel(i, d.badge, String(d.option), d.css, '#fde047');
      } else {
        lbl.visible = false;
      }
    }
  }

  function startRun({ subject, subjectMeta, quests = [], meta = null } = {}) {
    questsList = Array.isArray(quests) ? quests.slice(0, 3) : [];
    activeMeta = { ...(meta || {}), subject, subjectMeta };
    activeWallIdx = 0;
    trophyCollected = false;
    wrongCooldown = 0;
    elapsed = 0;
    active = questsList.length > 0;

    for (let i = 0; i < walls.length; i++) {
      if (i < questsList.length) {
        walls[i].group.visible = true;
        configureWall(walls[i], questsList[i]);
      } else {
        walls[i].group.visible = false;
        walls[i].solved = true;
      }
    }
    mountLabelsOnWall(0);
    return {
      startPos: { ...DOOR_START_POS },
      firstQuest: questsList[0] || null,
      totalStages: questsList.length,
    };
  }

  function stop() {
    active = false;
    trophyCollected = false;
    activeLabelsGroup.visible = false;
    questsList = [];
    activeMeta = null;
  }

  function getPlatformAt(x, z, feetY = 0) {
    if (x < BRIDGE_MIN_X - 0.5 || x > BRIDGE_MAX_X + 0.5) return null;
    if (Math.abs(z - cz) > BRIDGE_HALF_W + 0.25) return null;
    if (DOOR_BRIDGE_Y <= feetY + 0.85) {
      return { topY: DOOR_BRIDGE_Y, dx: 0, dz: 0 };
    }
    return null;
  }

  function getColliders() {
    if (!active) return [];
    const list = [
      // Bridge side guardrails (keeps player safely on sky-bridge)
      { type: 'box', x: bridgeMidX, z: cz - BRIDGE_HALF_W + 0.05, hx: bridgeLen / 2 + 0.5, hz: 0.35, rotY: 0 },
      { type: 'box', x: bridgeMidX, z: cz + BRIDGE_HALF_W - 0.05, hx: bridgeLen / 2 + 0.5, hz: 0.35, rotY: 0 },
      // West end cap
      { type: 'box', x: BRIDGE_MIN_X - 0.2, z: cz, hx: 0.35, hz: BRIDGE_HALF_W + 0.4, rotY: 0 },
    ];
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (!w.solved && w.group.visible) {
        list.push({ type: 'box', x: w.x, z: cz, hx: 0.45, hz: BRIDGE_HALF_W + 0.2, rotY: 0 });
      }
    }
    return list;
  }

  function update(dt, playerPos, isRiding, applyImpulse) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
    elapsed += safeDt;

    // Spin Golden Crown Trophy gently even when idle
    trophyMesh.rotation.y = elapsed * 1.4;
    trophyMesh.position.y = 1.65 + Math.sin(elapsed * 2.5) * 0.14;

    // Animate door swings & wrong-door shakes
    for (let wi = 0; wi < walls.length; wi++) {
      const w = walls[wi];
      for (let di = 0; di < w.doors.length; di++) {
        const d = w.doors[di];
        if (!d.visible) continue;
        const target = d.openTarget;
        if (Math.abs(d.pivot.rotation.y - target) > 0.005) {
          d.pivot.rotation.y += (target - d.pivot.rotation.y) * Math.min(1, safeDt * 7.5);
        }
        if (d.shakeTimer > 0) {
          d.shakeTimer = Math.max(0, d.shakeTimer - safeDt);
          d.pivot.position.x = Math.sin(d.shakeTimer * 42) * 0.12;
          if (d.shakeTimer === 0) {
            d.pivot.position.x = 0;
            d.mat.emissive.setHex(d.tried ? 0x64748b : d.baseHex);
            d.mat.emissiveIntensity = d.tried ? 0.08 : 0.25;
          }
        }
      }
    }

    if (!active || !playerPos) return;
    if (wrongCooldown > 0) wrongCooldown = Math.max(0, wrongCooldown - safeDt);

    // Subtle exit guard if player teleports away to another island zone
    if (playerPos.x < BRIDGE_MIN_X - 8 || playerPos.x > BRIDGE_MAX_X + 8 || Math.abs(playerPos.z - cz) > BRIDGE_HALF_W + 10) {
      const metaCopy = activeMeta;
      stop();
      onExit?.(metaCopy);
      return;
    }

    // Active wall door checking
    const wall = walls[activeWallIdx];
    if (wall && !wall.solved && wall.quest && wrongCooldown <= 0) {
      const reachX = isRiding ? 2.45 : 2.15;
      if (playerPos.x >= wall.x - reachX && playerPos.x <= wall.x + 1.2) {
        let bestDoor = null;
        let bestDz = Infinity;
        for (let i = 0; i < wall.doors.length; i++) {
          const d = wall.doors[i];
          if (!d.visible || d.option === null) continue;
          const dz = Math.abs(playerPos.z - d.doorZ);
          if (dz <= 1.35 && dz < bestDz) {
            bestDz = dz;
            bestDoor = d;
          }
        }
        if (bestDoor) {
          const isRight =
            String(bestDoor.option).trim().toLowerCase() ===
            String(wall.quest.answer ?? '').trim().toLowerCase();

          if (isRight) {
            wall.solved = true;
            bestDoor.openTarget = 1.65;
            bestDoor.mat.emissive.setHex(0x10b981);
            bestDoor.mat.emissiveIntensity = 0.85;
            spawnBurst?.(new THREE.Vector3(wall.x, DOOR_BRIDGE_Y + 1.8, bestDoor.doorZ), 0xfde047, 18);
            spawnBurst?.(new THREE.Vector3(wall.x, DOOR_BRIDGE_Y + 1.4, bestDoor.doorZ), 0x34d399, 14);
            const solvedQuest = wall.quest;
            const stageIdx = activeWallIdx;
            const total = questsList.length;
            activeWallIdx += 1;
            const nextQuest = activeWallIdx < total ? questsList[activeWallIdx] : null;
            mountLabelsOnWall(activeWallIdx);
            onStageSolved?.(solvedQuest, stageIdx, total, nextQuest, activeMeta);
          } else {
            wrongCooldown = WRONG_COOLDOWN_SEC;
            bestDoor.shakeTimer = 0.45;
            bestDoor.tried = true;
            bestDoor.mat.emissive.setHex(0xef4444);
            bestDoor.mat.emissiveIntensity = 0.9;
            applyImpulse?.(-BOUNCE_SPEED, 0);
            spawnBurst?.(new THREE.Vector3(wall.x - 0.6, DOOR_BRIDGE_Y + 1.4, bestDoor.doorZ), 0xf87171, 10);
            onWrongDoor?.(wall.quest.hint || 'Try another glowing door!', wall.quest, bestDoor.index);
          }
        }
      }
      return;
    }

    // All walls solved -> check Golden Crown Trophy Pad!
    if (!trophyCollected && activeWallIdx >= questsList.length) {
      const dist = Math.hypot(playerPos.x - TROPHY_POS.x, playerPos.z - TROPHY_POS.z);
      if (dist <= 2.4) {
        trophyCollected = true;
        active = false;
        activeLabelsGroup.visible = false;
        spawnBurst?.(new THREE.Vector3(TROPHY_POS.x, DOOR_BRIDGE_Y + 2.2, TROPHY_POS.z), 0xfde047, 26);
        spawnBurst?.(new THREE.Vector3(TROPHY_POS.x, DOOR_BRIDGE_Y + 1.8, TROPHY_POS.z), 0xec4899, 18);
        spawnBurst?.(new THREE.Vector3(TROPHY_POS.x, DOOR_BRIDGE_Y + 1.8, TROPHY_POS.z), 0x38bdf8, 18);
        const metaDone = activeMeta;
        onRunComplete?.(metaDone);
      }
    }
  }

  function getDoorWorldPos(idx) {
    const wall = walls[activeWallIdx];
    const d = wall?.doors?.[idx];
    if (!wall || !d || !d.visible) return null;
    return new THREE.Vector3(wall.x - 1.2, DOOR_BRIDGE_Y, d.doorZ);
  }

  function markTexturesDirty() {
    labelPool.markAllDirty();
  }

  function dispose() {
    stop();
    if (root.parent) root.parent.remove(root);
    labelPool.dispose();
    skySign?.tex?.dispose?.();
    skySign?.mat?.dispose?.();
    ownedGeos.forEach((g) => g?.dispose?.());
    ownedMats.forEach((m) => m?.dispose?.());
  }

  return {
    startRun,
    stop,
    update,
    getPlatformAt,
    getColliders,
    getDoorWorldPos,
    getCurrentQuest: () => walls[activeWallIdx]?.quest || null,
    getStageProgress: () => ({ current: Math.min(activeWallIdx + 1, questsList.length), total: questsList.length }),
    markTexturesDirty,
    isActive: () => active,
    dispose,
  };
}
