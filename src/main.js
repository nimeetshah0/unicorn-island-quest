/* =====================================================================
   Unicorn Island 3D — Main Application Entry & Module Orchestrator
   Wires WebGL2 PBR scene, Kid Avatar, Unicorn Pet, Controller & UI.
   ===================================================================== */

import * as THREE from 'three';
import { BIOMES } from './data/catalog.js';
import { getDeviceProfile, installSafariCompatShims } from './utils/device.js';
import * as gameState from './state/gameState.js';
import { playSound, speakText, stopSpeaking, installAudioUnlock } from './audio/sound.js';
import { THEME_DEFS, EMOTE_LABELS, VOTE_STICKERS, getThemeById } from './data/coopPresets.js';
import { getRandomQuest, prepareDiegeticQuest } from './data/curriculum.js';
import {
  resolveStationAnchor,
  computeArchAnchors,
  getFestivalStampCount,
  getNextUnstampedSubject,
  getFestivalSubject,
} from './state/festivalLoop.js';
import { createObbyGates } from './world/obbyGates.js';
import { createCluePedestals } from './world/cluePedestals.js';
import { createStableSlots } from './world/stableSlots.js';
import { createRunwayShow, RUNWAY_CENTER, RUNWAY_ENTRANCE } from './world/runwayShow.js';
import { createDoorRunObby, DOOR_START_POS } from './world/doorRunObby.js';
import { createTowerObby, TOWER_CENTER, TOWER_START_POS } from './world/towerObby.js';
import { initRunwayDressUp } from './ui/runwayDressUp.js';
import { initDiegeticPromptBanner } from './ui/diegeticPromptBanner.js';
import { initHelperPad } from './ui/helperPad.js';
import { createSceneManager } from './world/sceneManager.js';
import { createKidAvatar } from './entities/kidAvatar.js';
import { createUnicornPet } from './entities/unicornPet.js';
import { createWorldController } from './entities/controller.js';
import { createRemotePlayersManager } from './entities/remotePlayers.js';
import { createMultiplayerClient, getRestoredRoom, getRestoredRole } from './net/multiplayerClient.js';
import { initMultiplayerModal } from './ui/multiplayerModal.js';
import { initOnboardingStudio } from './ui/onboardingStudio.js';
import { initHud } from './ui/hud.js';
import { initTouchControls } from './ui/touchControls.js';
import { initTutorialOverlay } from './ui/tutorialOverlay.js';
import { initCurriculumAtlas } from './ui/curriculumAtlas.js';
import { initCustomizerModal } from './ui/customizerModal.js';
import { initQuestModal } from './ui/questModal.js';
import { initParentCorner, initMapModal } from './ui/parentCorner.js';
import { createMiniGameManager, MINI_GAME_CATALOG } from './world/miniGames.js';
import { initMiniGamesModal, initMiniGameHud } from './ui/miniGameUi.js';
import { STORY_CHAPTERS, MISSION_BRIEFINGS, getActiveChapter } from './data/story.js';
import { initStoryModal } from './ui/storyModal.js';
import { createCutsceneDirector } from './world/cutsceneDirector.js';

function attachDialogFallback(dialogEl) {
  if (!dialogEl) return;
  let pressedOutside = false;

  dialogEl.addEventListener('pointerdown', (e) => {
    const rect = dialogEl.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    pressedOutside = !inside && e.target === dialogEl;
  });

  dialogEl.addEventListener('pointerup', (e) => {
    if (!pressedOutside) return;
    pressedOutside = false;
    const rect = dialogEl.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    if (!inside && e.target === dialogEl && dialogEl.open) {
      dialogEl.close();
    }
  });

  dialogEl.addEventListener('close', () => {
    dialogEl.returnValue = '';
  });
}

function bootstrap() {
  installSafariCompatShims();
  installAudioUnlock();
  const deviceProfile = getDeviceProfile();
  const tBootStart = performance.now();
  const bootSplash = document.getElementById('boot-splash');
  const canvasHost = document.getElementById('game-canvas-host');
  const hudRoot = document.getElementById('hud-root');
  const touchControlsRoot = document.getElementById('touch-controls-root');
  const proximityRoot = document.getElementById('proximity-root');
  const fairyEdgeRoot = document.getElementById('fairy-edge-root');
  const miniGameHudRoot = document.getElementById('minigame-hud-root');
  const diegeticBannerRoot = document.getElementById('diegetic-banner-root');
  const runwayClosetRoot = document.getElementById('runway-closet-root');
  const helperPadRoot = document.getElementById('helper-pad-root');
  const webglRecoveryRoot = document.getElementById('webgl-recovery-root');
  const tutorialRoot = document.getElementById('tutorial-root');
  const cutsceneRoot = document.getElementById('cutscene-root');
  const onboardingRoot = document.getElementById('onboarding-root');
  const customizerDialog = document.getElementById('customizer-dialog');
  const questDialog = document.getElementById('quest-dialog');
  const mapDialog = document.getElementById('map-dialog');
  const minigamesDialog = document.getElementById('minigames-dialog');
  const storyDialog = document.getElementById('story-dialog');
  const atlasDialog = document.getElementById('atlas-dialog');
  const parentDialog = document.getElementById('parent-dialog');
  const confirmResetDialog = document.getElementById('confirm-reset-dialog');
  const multiplayerDialog = document.getElementById('multiplayer-dialog');

  // Safari / older-browser closedby="any" backdrop fallback & returnValue reset
  [customizerDialog, questDialog, mapDialog, minigamesDialog, storyDialog, atlasDialog, parentDialog, confirmResetDialog, multiplayerDialog].forEach(
    attachDialogFallback
  );

  // 1. Initialize Three.js WebGL2 PBR Scene Manager (with context-loss recovery)
  let ctxRecoveryTimer = null;
  let obbyGates = null;
  let cluePedestals = null;
  let doorRunObby = null;
  let towerObby = null;
  let runwayDressUp = null;
  let activeRunwayScore = null;
  let runwayHasTempLoan = false;
  let diegeticBanner = null;
  let helperPad = null;

  function showWebGLRecovery(showReloadBtn = false) {
    if (!webglRecoveryRoot) return;
    webglRecoveryRoot.textContent = '';
    const card = document.createElement('div');
    card.className = 'webgl-recovery-card';
    const title = document.createElement('div');
    title.style.cssText = 'font-weight:900;font-size:1.15rem;';
    title.textContent = '✨ Restoring Island Magic…';
    const sub = document.createElement('p');
    sub.style.cssText = 'margin:0;font-size:0.9rem;color:var(--ink-muted);font-weight:700;';
    sub.textContent = showReloadBtn
      ? 'Your saved progress and room code are safe. Tap below to reload the island.'
      : 'Freeing up graphics memory on your device…';
    card.append(title, sub);
    if (showReloadBtn) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ui-btn ui-btn-primary';
      btn.style.minHeight = '48px';
      btn.textContent = 'Resume Island';
      btn.addEventListener('click', () => {
        try {
          gameState.persist();
        } catch {
          // ignore
        }
        const url = new URL(window.location.href);
        if (url.searchParams.get('ipadSafe') !== '1') {
          url.searchParams.set('ipadSafe', '1');
        }
        try {
          const reloads = Number(window.sessionStorage?.getItem('unicorn_webgl_reloads') || 0);
          window.sessionStorage?.setItem('unicorn_webgl_reloads', String(reloads + 1));
        } catch {
          // ignore
        }
        window.location.href = url.toString();
      });
      card.appendChild(btn);
    }
    webglRecoveryRoot.appendChild(card);
    webglRecoveryRoot.hidden = false;
  }

  function hideWebGLRecovery() {
    if (ctxRecoveryTimer) {
      window.clearTimeout(ctxRecoveryTimer);
      ctxRecoveryTimer = null;
    }
    if (webglRecoveryRoot) {
      webglRecoveryRoot.textContent = '';
      webglRecoveryRoot.hidden = true;
    }
  }

  const sceneManager = createSceneManager(canvasHost, {
    onContextLost() {
      try {
        gameState.persist();
      } catch {
        // ignore
      }
      showWebGLRecovery(false);
      if (ctxRecoveryTimer) window.clearTimeout(ctxRecoveryTimer);
      let priorReloads = 0;
      try {
        priorReloads = Number(window.sessionStorage?.getItem('unicorn_webgl_reloads') || 0);
      } catch {
        priorReloads = 0;
      }
      ctxRecoveryTimer = window.setTimeout(() => {
        ctxRecoveryTimer = null;
        if (sceneManager?.isContextLost?.()) {
          showWebGLRecovery(priorReloads < 3);
        }
      }, 4000);
    },
    onContextRestored() {
      hideWebGLRecovery();
      obbyGates?.markTexturesDirty?.();
      cluePedestals?.markTexturesDirty?.();
      doorRunObby?.markTexturesDirty?.();
    },
  });
  const sceneBuildMs = Math.round(performance.now() - tBootStart);
  const initialState = gameState.getState();
  sceneManager.setSkyMode(initialState.skyMode || 'day');
  sceneManager.setSeason(initialState.worldSeason || 'winter');

  // Sync already-unlocked gates immediately on load
  for (const biome of BIOMES) {
    if (!biome.alwaysOpen && gameState.isBiomeUnlocked(biome.id)) {
      sceneManager.biomes.setGateUnlocked(biome.id, true);
    }
  }

  // Respect prefers-reduced-motion gracefully
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  sceneManager.setMotionPaused(motionQuery.matches);
  motionQuery.addEventListener?.('change', (ev) => {
    sceneManager.setMotionPaused(ev.matches);
  });

  // 2. Instantiate 3D Kid Avatar & Unicorn Pet
  const initialBond = gameState.getBondLevel().level;
  const avatar = createKidAvatar(initialState.appearance.avatar);
  const unicorn = createUnicornPet(initialState.appearance.unicorn, initialBond);
  sceneManager.scene.add(avatar.group);
  sceneManager.scene.add(unicorn.group);

  // Local runtime flags
  let isPaused = false;
  let isRiding = false;
  let activeApple = null; // { id, x, z }
  let careDecayAccum = 0;
  let rideDistAccum = 0;

  function syncEntitiesFromState() {
    const s = gameState.getState();
    const bond = gameState.getBondLevel().level;
    avatar.applyAppearance(s.appearance.avatar);
    unicorn.applyAppearance(s.appearance.unicorn, bond);
    mpClient?.sendProfileUpdate?.();
  }

  function anyModalOpen() {
    return Boolean(
      customizerDialog?.open ||
        questDialog?.open ||
        mapDialog?.open ||
        minigamesDialog?.open ||
        storyDialog?.open ||
        atlasDialog?.open ||
        parentDialog?.open ||
        confirmResetDialog?.open ||
        multiplayerDialog?.open
    );
  }

  function updateInputState() {
    const s = gameState.getState();
    const modalOpen = anyModalOpen();
    document.body.classList.toggle('has-open-dialog', modalOpen);
    const enabled = Boolean(s.onboardingComplete) && !isPaused && !modalOpen && !cutsceneDirector?.isPlaying();
    controller.setInputEnabled(enabled);
    touchControls?.setVisible(enabled);
    if (enabled && touchControls) {
      touchControls.setRiding(isRiding);
      touchControls.setGlideHint(isRiding && gameState.getBondLevel().level >= 3);
    }
  }

  let activeFestivalMeta = null;
  let activeBeaconExpiresAt = 0;
  let poseTimer = 0;
  let runwayShow = null;
  const floatingVotes = [];
  const cometStickerTimers = [];

  // Lightweight 3D Scout Beacon ring for adult helper coop_ping
  const beaconGeo = new THREE.RingGeometry(1.1, 1.55, 28);
  beaconGeo.rotateX(-Math.PI / 2);
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scoutBeaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
  scoutBeaconMesh.visible = false;
  sceneManager.scene.add(scoutBeaconMesh);

  function showScoutBeacon(ping, expiresAtMs = 0) {
    if (!ping) {
      scoutBeaconMesh.visible = false;
      activeBeaconExpiresAt = 0;
      return;
    }
    const bx = Number(ping.x) || 0;
    const bz = Number(ping.z) || 0;
    const by = sceneManager.getTerrainHeight(bx, bz) + 0.16;
    scoutBeaconMesh.position.set(bx, by, bz);
    scoutBeaconMesh.visible = true;
    activeBeaconExpiresAt = expiresAtMs || Date.now() + 30000;
    sceneManager.spawnBurst(new THREE.Vector3(bx, by + 0.8, bz), 0x2dd4bf, 12);
  }

  function spawnFloatingVoteSticker(voteId) {
    const sticker = VOTE_STICKERS[voteId];
    if (!sticker) return;
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.font = '112px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sticker.emoji, 80, 86);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    const p = controller.getPlayerPos();
    sprite.position.set(p.x + (Math.random() - 0.5) * 1.4, p.y + 2.4, p.z + (Math.random() - 0.5) * 1.4);
    sprite.scale.set(1.25, 1.25, 1);
    sceneManager.scene.add(sprite);
    floatingVotes.push({ sprite, tex, mat, life: 2.2, maxLife: 2.2 });
    hud?.showToast(`${sticker.emoji} Judge Stamp: ${sticker.label}`);
  }

  // 2b. Distance-Culled Frozen 3D Stable Slots (Slice 2)
  const stableSlots = createStableSlots(sceneManager.scene, sceneManager.biomes.stableInfo);
  stableSlots.syncFromState(initialState.parkedStables);

  function notifyAdoptedUnicorns(adoptedList) {
    if (!Array.isArray(adoptedList) || adoptedList.length === 0) return;
    stableSlots.syncFromState(gameState.getState().parkedStables);
    for (const u of adoptedList) {
      if (!u) continue;
      hud?.showToast(`🦄 New Herd Friend! ${u.name} moved into Stall #${(u.stallIndex ?? 0) + 1}!`);
    }
  }

  function clearCometStickerTimers() {
    while (cometStickerTimers.length > 0) {
      window.clearTimeout(cometStickerTimers.pop());
    }
  }

  diegeticBanner = initDiegeticPromptBanner(diegeticBannerRoot, {
    isNarrationMuted: () => Boolean(gameState.getState().muted || gameState.getState().narrationMuted),
    onSpeak(text) {
      speakText(text);
    },
    onExit() {
      obbyGates?.clear?.();
      cluePedestals?.clear?.();
      doorRunObby?.stop?.();
      towerObby?.stop?.();
      runwayShow?.stop?.();
      runwayDressUp?.close?.();
      if (runwayHasTempLoan) {
        runwayHasTempLoan = false;
        syncEntitiesFromState();
      }
      activeRunwayScore = null;
      clearCometStickerTimers();
      activeFestivalMeta = null;
      stopSpeaking();
    },
  });

  function handleDiegeticComplete(completedQuest, meta) {
    diegeticBanner?.clear?.();
    activeFestivalMeta = null;
    stopSpeaking();
    const res = gameState.completeDiegeticChallenge({
      quest: completedQuest,
      biomeId: meta?.biomeId || null,
      challengeId: meta?.challengeId || null,
      awardFestivalStamp: Boolean(meta?.awardFestivalStamp),
    });
    if (res?.duplicate) return;
    playSound(res.festivalJustCompleted ? 'levelup' : 'success');
    controller.triggerMagicBurst();
    for (const biome of BIOMES) {
      if (!biome.alwaysOpen && gameState.isBiomeUnlocked(biome.id)) {
        sceneManager.biomes.shatterGate(biome.id);
      }
    }
    const subj = getFestivalSubject(completedQuest.subject);
    const label = subj ? `${subj.emoji} ${subj.label}` : 'BC Quest';
    const msg = res.festivalJustCompleted
      ? `🎉 Festival Day 6/6 Complete! +${res.gemsEarned} ✨ Gems!`
      : (meta?.awardFestivalStamp ? `✅ ${label} stamped! +${res.gemsEarned} ✨ Gems` : `✅ ${label} complete! +${res.gemsEarned} ✨ Gems`);
    hud?.showToast(msg);
    hud?.showBubble(res.why || msg);
    if (res.adoptedUnicorns?.length) {
      notifyAdoptedUnicorns(res.adoptedUnicorns);
    }
    if (runwayHasTempLoan && meta?.fromRunway) {
      runwayHasTempLoan = false;
      syncEntitiesFromState();
    }
    tutorial?.notifyQuestComplete?.();
    hud?.render();
    updateGuideTarget();
  }

  obbyGates = createObbyGates(sceneManager.scene, {
    getTerrainHeight: sceneManager.getTerrainHeight,
    spawnBurst: sceneManager.spawnBurst,
    onCorrect: handleDiegeticComplete,
    onWrong(hintText) {
      playSound('retry');
      diegeticBanner?.showHint(hintText);
    },
    onExit() {
      diegeticBanner?.clear?.();
      activeFestivalMeta = null;
    },
  });

  cluePedestals = createCluePedestals(sceneManager.scene, {
    getTerrainHeight: sceneManager.getTerrainHeight,
    spawnBurst: sceneManager.spawnBurst,
    onEnter(q) {
      diegeticBanner?.show(q, { mode: 'pedestal', storyText: q.story || '' });
    },
    onExit() {
      diegeticBanner?.clear?.();
      activeFestivalMeta = null;
    },
    onCorrect: handleDiegeticComplete,
    onWrong(hintText) {
      playSound('retry');
      diegeticBanner?.showHint(hintText);
    },
  });

  function triggerRunwayPose() {
    poseTimer = 0.7;
    controller.triggerMagicBurst();
    playSound('coin');
  }

  runwayShow = createRunwayShow(sceneManager.scene, {
    getTerrainHeight: sceneManager.getTerrainHeight,
    spawnBurst: sceneManager.spawnBurst,
    onBeatHit({ hitCount, total, label, theme }) {
      playSound('coin');
      diegeticBanner?.showRunwayStatus?.({
        theme,
        hitCount,
        total,
        nextCue: hitCount < total ? `Nice! Next beat: ${label}` : 'Final Arts/PHE question!',
        onPose: triggerRunwayPose,
      });
    },
    onRunwayWalkComplete({ theme, finishAnchor }) {
      playSound('levelup');
      controller.triggerMagicBurst();
      const score = activeRunwayScore;
      activeRunwayScore = null;
      if (score && score.bonusGems > 0) {
        gameState.collectGem(score.bonusGems);
      }
      const mp = mpClient?.getStatus?.() || { state: 'offline', peers: [] };
      const helperPresent = Boolean(
        mp.state === 'online' &&
        (mp.role === 'helper' || (Array.isArray(mp.peers) && mp.peers.some((p) => p?.role === 'helper')))
      );
      if (!helperPresent) {
        clearCometStickerTimers();
        ['star', 'heart', 'crown'].forEach((vid, idx) => {
          const tid = window.setTimeout(() => spawnFloatingVoteSticker(vid), idx * 350);
          cometStickerTimers.push(tid);
        });
      }
      const s = gameState.getState();
      const rawQuest = getRandomQuest('artsPhe', s.gradeMode, null, s.topicStats, gameState.getSeenPrompts());
      const prepared = prepareDiegeticQuest(rawQuest, 3);
      const anchor = finishAnchor || { x: RUNWAY_CENTER.x, z: RUNWAY_CENTER.z + 4.2, yaw: 0 };
      const challengeId = `runway_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const meta = {
        subject: 'artsPhe',
        biomeId: null,
        anchor,
        challengeId,
        awardFestivalStamp: true,
        fromRunway: true,
      };
      activeFestivalMeta = meta;
      obbyGates.clear();
      cluePedestals.clear();
      cluePedestals.setStations([{ id: 'artsPhe_runway', subject: 'artsPhe', biomeId: null, x: anchor.x, z: anchor.z, yaw: 0 }]);
      if (prepared.mode === 'kinetic') {
        const archAnchors = computeArchAnchors(anchor, 4.2);
        obbyGates.mountForQuest(prepared, archAnchors, meta);
        diegeticBanner.show(prepared, { mode: 'kinetic' });
      } else {
        cluePedestals.activateQuest('artsPhe_runway', prepared, meta);
        diegeticBanner.show(prepared, { mode: 'pedestal', storyText: prepared.story || '' });
      }
      const scoreMsg = score
        ? `⭐ ${score.stars.toFixed(1)}/5! ${score.praise} (+${score.bonusGems} ✨)`
        : `${theme?.emoji || '✨'} Runway complete!`;
      hud?.showToast(`${scoreMsg} Answer 1 Arts/PHE prompt for your stamp!`);
      hud?.showBubble(scoreMsg);
      hud?.render();
    },
  });

  runwayDressUp = initRunwayDressUp(runwayClosetRoot, {
    onPreviewAppearance(look) {
      const bond = gameState.getBondLevel().level;
      if (look?.avatar) avatar.applyAppearance(look.avatar);
      if (look?.unicorn) unicorn.applyAppearance(look.unicorn, bond);
      runwayHasTempLoan = true;
    },
    onEquipOwned(target, patch) {
      gameState.setAppearance(target, patch);
    },
    onFocusChange(focusKey) {
      controller.setStudioFocus(focusKey);
    },
    onRotateSubject() {
      controller.rotateStudioSubject(Math.PI / 2);
    },
    onWalkRunway({ theme, showLook, score }) {
      activeRunwayScore = score;
      controller.setStudioFocus('default');
      controller.setStudioCamera(false);
      hudRoot.hidden = false;
      updateInputState();
      const bond = gameState.getBondLevel().level;
      if (showLook?.avatar) avatar.applyAppearance(showLook.avatar);
      if (showLook?.unicorn) unicorn.applyAppearance(showLook.unicorn, bond);
      startRunwayFinale({ themeId: theme?.id, teleport: true, keepLook: true });
    },
    onCancel() {
      runwayHasTempLoan = false;
      activeRunwayScore = null;
      syncEntitiesFromState();
      controller.setStudioFocus('default');
      controller.setStudioCamera(false);
      hudRoot.hidden = false;
      updateInputState();
      hud?.render();
    },
  });

  function startRunwayDressUp({ themeId = null } = {}) {
    obbyGates.clear();
    cluePedestals.clear();
    doorRunObby?.stop?.();
    towerObby?.stop?.();
    runwayShow?.stop?.();
    clearCometStickerTimers();
    activeFestivalMeta = null;
    stopSpeaking();
    const resolvedTheme =
      getThemeById(themeId || mpClient?.getStatus?.()?.coopState?.activeThemeId) ||
      THEME_DEFS[Math.floor(Math.random() * THEME_DEFS.length)];
    controller.teleportTo(RUNWAY_ENTRANCE.x, RUNWAY_ENTRANCE.z);
    controller.facePoint(RUNWAY_CENTER.x, RUNWAY_CENTER.z);
    hudRoot.hidden = true;
    controller.setStudioCamera(true);
    runwayDressUp.open({
      theme: resolvedTheme,
      savedAppearance: gameState.getState().appearance,
    });
    updateInputState();
    playSound('go');
    return resolvedTheme;
  }

  function startRunwayFinale({ themeId = null, teleport = false, keepLook = false } = {}) {
    obbyGates.clear();
    cluePedestals.clear();
    doorRunObby?.stop?.();
    towerObby?.stop?.();
    clearCometStickerTimers();
    activeFestivalMeta = null;
    stopSpeaking();
    if (!keepLook && runwayHasTempLoan) {
      runwayHasTempLoan = false;
      syncEntitiesFromState();
    }
    const effectiveTheme = themeId || mpClient?.getStatus?.()?.coopState?.activeThemeId || null;
    const info = runwayShow.start(effectiveTheme);
    if (!info) return null;
    if (teleport) {
      controller.teleportTo(RUNWAY_ENTRANCE.x, RUNWAY_ENTRANCE.z);
      controller.facePoint(RUNWAY_CENTER.x, RUNWAY_CENTER.z + 6);
    }
    diegeticBanner.showRunwayStatus({
      theme: info.theme,
      hitCount: 0,
      total: 3,
      nextCue: 'Strut, Jump & Pose across all 3 glowing pads!',
      onPose: triggerRunwayPose,
    });
    controller.setGuideTarget({
      x: RUNWAY_CENTER.x,
      z: RUNWAY_CENTER.z,
      label: `${info.theme.emoji} Runway Finale`,
      cardText: `${info.theme.emoji} ${info.theme.label} Runway!`,
    });
    controller.summonGuide({ persistent: false });
    playSound('go');
    hud?.showToast(`${info.theme.emoji} Theme: ${info.theme.label}! Walk & Pose down the catwalk!`);
    return info;
  }

  doorRunObby = createDoorRunObby(sceneManager.scene, {
    spawnBurst: sceneManager.spawnBurst,
    onStageSolved(solvedQuest, stageIdx, totalStages, nextQuest, meta) {
      playSound('success');
      controller.setSpeedBoost(1.32, 1.25);
      const res = gameState.completeDiegeticChallenge({
        quest: solvedQuest,
        biomeId: stageIdx === totalStages - 1 ? meta?.biomeId || null : null,
        challengeId: `door_${meta?.runId || Date.now()}_${stageIdx}`,
        gems: 10,
        awardFestivalStamp: false,
      });
      if (nextQuest) {
        diegeticBanner?.show(nextQuest, {
          mode: 'door',
          stageLabel: `Door ${stageIdx + 2}/${totalStages}`,
        });
        hud?.showToast(`🚪 Door ${stageIdx + 1} Open! +${res?.gemsEarned || 10} ✨ Gems — Run to Door ${stageIdx + 2}!`);
      } else {
        diegeticBanner?.show(
          { ...solvedQuest, prompt: 'All 3 doors open! Grab the Golden Crown Trophy ahead!' },
          { mode: 'door', stageLabel: '🏆 Finish!' }
        );
        hud?.showToast(`🎉 All 3 doors open! Sprint to the Golden Crown Trophy!`);
      }
      hud?.render();
    },
    onWrongDoor(hintText) {
      playSound('retry');
      diegeticBanner?.showHint(hintText);
    },
    onRunComplete(meta) {
      diegeticBanner?.clear?.();
      activeFestivalMeta = null;
      stopSpeaking();
      playSound('levelup');
      controller.triggerMagicBurst();
      gameState.collectGem(20);
      const stampRes = meta?.awardFestivalStamp ? gameState.recordFestivalStamp(meta.subject) : null;
      for (const biome of BIOMES) {
        if (!biome.alwaysOpen && gameState.isBiomeUnlocked(biome.id)) {
          sceneManager.biomes.shatterGate(biome.id);
        }
      }
      if (stampRes?.adoptedUnicorns?.length) {
        notifyAdoptedUnicorns(stampRes.adoptedUnicorns);
      }
      tutorial?.notifyQuestComplete?.();
      const subj = getFestivalSubject(meta?.subject);
      const label = subj ? `${subj.emoji} ${subj.label}` : 'Door Run';
      const msg = stampRes?.festivalJustCompleted
        ? `🎉 Festival Day 6/6 Complete! +${(stampRes.bonusGems || 0) + 20} ✨ Gems!`
        : `🏆 ${label} Door Run Complete! +20 ✨ Trophy Gems!`;
      hud?.showToast(msg);
      hud?.showBubble(msg);
      hud?.render();
      updateGuideTarget();
    },
    onExit() {
      diegeticBanner?.clear?.();
      activeFestivalMeta = null;
      stopSpeaking();
    },
  });

  towerObby = createTowerObby(sceneManager.scene, {
    getTerrainHeight: sceneManager.getTerrainHeight,
    spawnBurst: sceneManager.spawnBurst,
    onCheckpoint(cpIdx) {
      playSound('coin');
      hud?.showToast(`🚩 Checkpoint ${cpIdx}/3 saved!`);
    },
    onQuizGateOpen() {
      const s = gameState.getState();
      const q = prepareDiegeticQuest(
        getRandomQuest('math', s.gradeMode, null, s.topicStats, gameState.getSeenPrompts()),
        3
      );
      quest.open({
        subject: q.subject,
        topicId: q.topicId,
        title: '🔓 Sky Gate Quiz — Unlock Stage 3!',
        towerGateUnlock: true,
      });
    },
    onFallRescue(cpIdx) {
      playSound('hop');
      hud?.showToast(`✨ Rescued back to Checkpoint ${cpIdx}!`);
    },
    onSummitComplete({ timeSec, gems }) {
      diegeticBanner?.clear?.();
      playSound('levelup');
      controller.triggerPowerUpCelebration();
      const rec = gameState.recordMiniGameResult('tower', { won: true, timeSec, gems });
      const msg = rec.isNewBest
        ? `👑 Summit Crown in ${timeSec}s (NEW BEST!) +${rec.gemsEarned} ✨ Gems!`
        : `👑 Summit Crown in ${timeSec}s! +${rec.gemsEarned} ✨ Gems!`;
      hud?.showToast(msg);
      hud?.showBubble(msg);
      hud?.render();
    },
  });

  function startTowerObby() {
    obbyGates.clear();
    cluePedestals.clear();
    doorRunObby.stop();
    runwayShow?.stop?.();
    runwayDressUp?.close?.();
    clearCometStickerTimers();
    activeFestivalMeta = null;
    stopSpeaking();
    const info = towerObby.startClimb();
    controller.teleportTo(info.startPos.x, info.startPos.z, info.startPos.y);
    controller.facePoint(TOWER_CENTER.x, TOWER_CENTER.z);
    diegeticBanner.showTowerStatus({
      stage: 1,
      checkpoint: 0,
      elapsedSec: 0,
      onRespawn: () => towerObby.respawnAtCheckpoint(controller),
    });
    playSound('go');
    hud?.showToast('🗼 Climb all 4 rainbow stages to reach the Golden Crown!');
    return info;
  }

  function startFestivalStation(subjectId, { teleport = false, biomeOverrideId = null, freeRoamGlade = false } = {}) {
    if (subjectId === 'artsPhe' && !freeRoamGlade) {
      return startRunwayDressUp({});
    }
    runwayShow?.stop?.();
    runwayDressUp?.close?.();
    towerObby?.stop?.();
    clearCometStickerTimers();

    // Launch the 3-Stage Roblox "Pick the Right Door!" Sky-Bridge for the 5 core BC subjects!
    if (!freeRoamGlade && ['math', 'word', 'science', 'world', 'adst'].includes(subjectId)) {
      obbyGates.clear();
      cluePedestals.clear();
      const s = gameState.getState();
      const pickedPrompts = new Set(gameState.getSeenPrompts());
      const quests = [];
      for (let i = 0; i < 3; i++) {
        const raw = getRandomQuest(subjectId, s.gradeMode, null, s.topicStats, [...pickedPrompts]);
        if (raw?.prompt) pickedPrompts.add(raw.prompt);
        quests.push(prepareDiegeticQuest(raw, 3));
      }
      const runId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const subj = getFestivalSubject(subjectId);
      const run = doorRunObby.startRun({
        subject: subjectId,
        subjectMeta: subj,
        quests,
        meta: {
          runId,
          subject: subjectId,
          biomeId: biomeOverrideId || subj?.biomeId || null,
          awardFestivalStamp: true,
        },
      });
      activeFestivalMeta = { subject: subjectId, biomeId: biomeOverrideId || subj?.biomeId || null, mode: 'door' };
      controller.teleportTo(run.startPos.x, run.startPos.z, run.startPos.y);
      controller.facePoint(run.startPos.x + 12, run.startPos.z);
      diegeticBanner.show(run.firstQuest, { mode: 'door', stageLabel: `Door 1/${run.totalStages}` });
      playSound('go');
      hud?.showToast(`🚪 ${subj?.emoji || '✨'} ${subj?.label || 'BC'} Door Run! Pick the right door ×3!`);
      return { quests, run };
    }

    doorRunObby?.stop?.();
    const s = gameState.getState();
    const rawQuest = getRandomQuest(subjectId, s.gradeMode, null, s.topicStats, gameState.getSeenPrompts());
    const prepared = prepareDiegeticQuest(rawQuest, 3);
    const anchor = resolveStationAnchor(subjectId, s.unlockedBiomes);
    const challengeId = `fest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const meta = {
      subject: subjectId,
      biomeId: biomeOverrideId || (anchor.inClearing ? null : anchor.biomeId),
      anchor,
      challengeId,
      awardFestivalStamp: !freeRoamGlade,
    };
    activeFestivalMeta = meta;
    obbyGates.clear();
    cluePedestals.clear();
    cluePedestals.setStations([{ id: subjectId, subject: subjectId, biomeId: anchor.biomeId, x: anchor.x, z: anchor.z, yaw: anchor.yaw }]);

    if (prepared.mode === 'kinetic') {
      const archAnchors = computeArchAnchors(anchor, 4.2);
      obbyGates.mountForQuest(prepared, archAnchors, meta);
      diegeticBanner.show(prepared, { mode: 'kinetic' });
      if (teleport) {
        const backX = anchor.x + Math.sin(anchor.yaw) * 8.5;
        const backZ = anchor.z + Math.cos(anchor.yaw) * 8.5;
        controller.teleportTo(backX, backZ);
        controller.facePoint(anchor.x, anchor.z);
      }
    } else {
      cluePedestals.activateQuest(subjectId, prepared, meta);
      if (teleport) {
        const frontX = anchor.x + Math.sin(anchor.yaw) * 6.8;
        const frontZ = anchor.z + Math.cos(anchor.yaw) * 6.8;
        controller.teleportTo(frontX, frontZ);
        controller.facePoint(anchor.x, anchor.z);
      }
    }
    const subjLabel = `${anchor.emoji} ${anchor.label}`;
    hud?.showToast(
      anchor.inClearing
        ? `${subjLabel} station ready at Festival Clearing!`
        : `${subjLabel} Festival station ready!`
    );
    controller.setGuideTarget({ x: anchor.x, z: anchor.z, label: subjLabel, cardText: `${subjLabel} Challenge` });
    controller.summonGuide({ persistent: false });
    playSound('go');
    return { quest: prepared, anchor, meta };
  }

  helperPad = initHelperPad(helperPadRoot, {
    onSelectTheme(themeId) {
      mpClient?.sendRunwayTheme?.(themeId);
      const t = getThemeById(themeId);
      if (t) hud?.showToast(`${t.emoji} Theme sent: ${t.label}`);
    },
    onSendPing(payload) {
      mpClient?.sendCoopPing?.(payload);
    },
    onSendVote(voteId) {
      mpClient?.sendRunwayVote?.(voteId);
    },
    getTargetCoords(targetKind, laneIdx) {
      if (targetKind === 'runway') {
        return { x: RUNWAY_CENTER.x, z: RUNWAY_CENTER.z, laneIdx: null };
      }
      if (targetKind === 'gate' && laneIdx !== null) {
        const doorPos = doorRunObby?.getDoorWorldPos?.(laneIdx);
        if (doorPos) return { x: doorPos.x, z: doorPos.z, laneIdx };
        const archPos = obbyGates?.getArchWorldPos?.(laneIdx) || cluePedestals?.getPadWorldPos?.(laneIdx);
        if (archPos) return { x: archPos.x, z: archPos.z, laneIdx };
      }
      if (activeFestivalMeta?.anchor) {
        return { x: activeFestivalMeta.anchor.x, z: activeFestivalMeta.anchor.z, laneIdx };
      }
      const p = controller.getPlayerPos();
      return { x: p.x, z: p.z, laneIdx };
    },
  });

  // Forward-declared modal handles
  let hud;
  let touchControls;
  let tutorial;
  let onboarding;
  let customizer;
  let quest;
  let map;
  let minigamesModal;
  let miniGameHud;
  let storyModal;
  let cutsceneDirector;
  let multiplayerModal;
  let mpClient;
  let remotePlayers;
  let atlas;
  let parent;
  let lastNearbyId = null;
  let lastFairyEdgeKey = '';
  let currentGuideGoal = null;
  let lastCompletedGuideId = null;
  let manualGuideIndex = -1;
  let pendingStoryCelebration = null;
  let pendingPowerUpCelebration = null;
  let pendingTutorialAfterIntro = false;
  let activeMiniGameStoryChapterId = null;
  let lastMiniGameStoryChapterId = null;

  const BC_SUBJECT_LABELS = {
    math: 'BC Math',
    word: 'BC Reading',
    adst: 'BC ADST',
    science: 'BC Science',
    artsPhe: 'BC Arts & PHE',
    world: 'BC Social Studies',
  };

  function getNextRecommendedSubject() {
    const s = gameState.getState();
    const candidates = [
      { id: 'math', biomeId: 'meadow' },
      { id: 'word', biomeId: 'woods' },
      { id: 'adst', biomeId: 'tinker' },
      { id: 'science', biomeId: 'glacier' },
      { id: 'artsPhe', biomeId: 'glade' },
      { id: 'world', biomeId: 'summit' },
    ].filter((c) => gameState.isBiomeUnlocked(c.biomeId));
    if (!candidates.length) return 'math';
    candidates.sort((a, b) => (s.stats?.[a.id] || 0) - (s.stats?.[b.id] || 0));
    return candidates[0].id;
  }

  function startRecommendedQuest(opts = {}) {
    const subj = getNextRecommendedSubject();
    const b = BIOMES.find((item) => item.subject === subj) || BIOMES.find((item) => item.id === 'meadow');
    const s = gameState.getState();
    openQuestWithBriefing({
      subject: subj,
      biomeId: b?.id === 'sanctuary' ? null : b?.id,
      title: opts?.title || `Grade ${s.gradeMode} ${subj === 'word' ? 'Reading' : subj.charAt(0).toUpperCase() + subj.slice(1)} Quest`,
      storyChapterId: opts?.storyChapterId || null,
      skipBriefing: Boolean(opts?.skipBriefing),
    });
  }

  function startStoryChapter(chapter) {
    if (!chapter?.target) return;
    const t = chapter.target;
    if (t.kind === 'minigame' && t.gameId) {
      startMiniGame(t.gameId, { storyChapterId: chapter.id });
      return;
    }
    if (t.kind === 'academy') {
      const launchCh1 = () =>
        startRecommendedQuest({
          storyChapterId: chapter.id,
          title: `${chapter.shardEmoji} ${chapter.title}`,
          skipBriefing: true,
        });
      if (cutsceneDirector && !cutsceneDirector.isPlaying()) {
        gameState.markBriefingSeen(`story_${chapter.id}`);
        cutsceneDirector.playChapterPreview(
          chapter,
          gameState.getState(),
          launchCh1,
          {
            cancellable: true,
            ctaLabel: '✨ Start Chapter!',
            badge: `💎 Win ${chapter.shardEmoji} ${chapter.shardName} · +${chapter.rewardGems} ✨`,
          }
        );
        return;
      }
      launchCh1();
      return;
    }
    if (t.kind === 'biome') {
      const b = BIOMES.find((item) => item.id === t.biomeId);
      const qOpts = {
        biomeId: b?.id || t.biomeId || null,
        subject: t.subject || b?.subject || 'math',
        title: `${chapter.shardEmoji} ${chapter.title}`,
        storyChapterId: chapter.id,
        skipBriefing: true,
      };
      const previewKey = `story_${chapter.id}`;
      if (cutsceneDirector && !cutsceneDirector.isPlaying()) {
        gameState.markBriefingSeen(previewKey);
        cutsceneDirector.playChapterPreview(
          chapter,
          gameState.getState(),
          () => quest.open(qOpts),
          {
            cancellable: true,
            ctaLabel: '✨ Start Chapter!',
            badge: `💎 Win ${chapter.shardEmoji} ${chapter.shardName} · +${chapter.rewardGems} ✨`,
          }
        );
        return;
      }
      quest.open(qOpts);
      return;
    }
    if (t.kind === 'finale') {
      const s = gameState.getState();
      if ((s.bondLevel || 1) < 2) {
        hud?.showToast('🌈 Reach Bond Lv 2 with Starlight first, then come back for the Ch 8 Story Finale!');
        startBondMission();
        return;
      }
      const b = BIOMES.find((item) => item.id === 'glade') || BIOMES.find((item) => item.id === 'summit');
      const qOpts = {
        biomeId: b?.id || 'glade',
        subject: 'artsPhe',
        title: `${chapter.shardEmoji} ${chapter.title}`,
        storyChapterId: chapter.id,
        skipBriefing: true,
      };
      const previewKey = `story_${chapter.id}`;
      if (cutsceneDirector && !cutsceneDirector.isPlaying()) {
        gameState.markBriefingSeen(previewKey);
        cutsceneDirector.playChapterPreview(
          chapter,
          s,
          () => quest.open(qOpts),
          {
            cancellable: true,
            ctaLabel: '👑 Start Finale!',
            badge: `💎 Win ${chapter.shardEmoji} ${chapter.shardName} · +${chapter.rewardGems} ✨`,
          }
        );
        return;
      }
      quest.open(qOpts);
    }
  }

  function openQuestWithBriefing(questOpts = {}) {
    const briefingKey =
      questOpts.mode === 'bondMission'
        ? 'bond'
        : questOpts.biomeId && MISSION_BRIEFINGS[questOpts.biomeId]
          ? questOpts.biomeId
          : null;
    if (
      briefingKey &&
      !questOpts.skipBriefing &&
      !questOpts.unlockItem &&
      cutsceneDirector &&
      !cutsceneDirector.isPlaying()
    ) {
      const briefing = MISSION_BRIEFINGS[briefingKey];
      const alreadyCleared = briefingKey !== 'bond' && gameState.hasClearedShrine(briefingKey);
      const badge = alreadyCleared && briefing.incentiveBadge
        ? briefing.incentiveBadge.replace('+22 First-Clear Gems', '+12 Quest Gems')
        : undefined;
      gameState.markBriefingSeen(briefingKey);
      cutsceneDirector.playMissionBriefing(
        briefing,
        gameState.getState(),
        () => {
          quest.open(questOpts);
        },
        badge ? { badge } : {}
      );
      return;
    }
    quest.open(questOpts);
  }

  function startBondMission() {
    const bond = gameState.getBondLevel();
    if (!bond.nextLevel) {
      hud.showToast('👑 You reached max BC Curriculum Champion Bond Lv 7!');
      return;
    }
    if (!bond.careReady) {
      playSound('retry');
      const uName = gameState.getState().unicornName || 'Starlight';
      hud.showToast(`First care for ${uName}: ${bond.missingCare.join(' · ')}!`);
      return;
    }
    openQuestWithBriefing({
      mode: 'bondMission',
      subjects: bond.nextLevel.missionSubjects,
      targetLevel: bond.nextLevel.level,
      perk: bond.nextLevel.perk,
      title: bond.nextLevel.missionTitle,
    });
  }

  const miniGames = createMiniGameManager({
    scene: sceneManager.scene,
    getTerrainHeight: sceneManager.getTerrainHeight,
    spawnBurst: sceneManager.spawnBurst,
    interactables: sceneManager.biomes.interactables,
    interactableMeshes: sceneManager.biomes.interactableMeshes,
  });

  function getStoryGuideGoal(chapter) {
    if (!chapter?.target) return null;
    const t = chapter.target;
    if (t.kind === 'academy') {
      return {
        id: `story_${chapter.id}`,
        storyChapterId: chapter.id,
        kind: 'academy',
        x: sceneManager.biomes.academyCrystalPos.x,
        z: sceneManager.biomes.academyCrystalPos.z,
        label: `${chapter.shardEmoji} Ch ${chapter.num}: BC Quest`,
        cardText: `${chapter.title} — Solve 1 BC Quest!`,
        subject: getNextRecommendedSubject(),
        biomeId: null,
      };
    }
    if (t.kind === 'minigame') {
      const gm = MINI_GAME_CATALOG.find((m) => m.id === t.gameId);
      if (!gm) return null;
      return {
        id: `story_${chapter.id}`,
        storyChapterId: chapter.id,
        kind: 'minigame',
        gameId: gm.id,
        x: gm.start.x,
        z: gm.start.z,
        label: `${gm.emoji} Ch ${chapter.num}: ${gm.shortName}`,
        cardText: `${chapter.title} — Play ${gm.emoji} ${gm.name}!`,
        subject: null,
        biomeId: null,
      };
    }
    if (t.kind === 'biome') {
      const b = BIOMES.find((item) => item.id === t.biomeId);
      if (!b) return null;
      const unlocked = gameState.isBiomeUnlocked(b.id);
      const gatePos = !unlocked ? sceneManager.biomes.gates?.[b.id]?.position : null;
      const subjLabel = BC_SUBJECT_LABELS[b.subject] || 'BC Quest';
      return {
        id: `story_${chapter.id}`,
        storyChapterId: chapter.id,
        kind: 'biome',
        x: gatePos ? gatePos.x : b.x,
        z: gatePos ? gatePos.z : b.z,
        label: unlocked ? `${b.emoji} Ch ${chapter.num}: ${subjLabel}` : `🔓 ${b.emoji} Ch ${chapter.num}: ${subjLabel}`,
        cardText: `${chapter.title} — ${chapter.goalLabel}!`,
        subject: t.subject || b.subject,
        biomeId: b.id,
      };
    }
    if (t.kind === 'finale') {
      const s = gameState.getState();
      if ((s.bondLevel || 1) < 2) {
        return {
          id: `story_${chapter.id}`,
          storyChapterId: null,
          kind: 'bondMission',
          x: 0,
          z: -2.2,
          label: `👑 Ch ${chapter.num}: Bond Fountain`,
          cardText: `${chapter.title} — Reach Bond Lv 2 at the 🌈 Fountain!`,
          subject: null,
          biomeId: null,
        };
      }
      const b = BIOMES.find((item) => item.id === 'glade') || BIOMES.find((item) => item.id === 'summit');
      const unlocked = b ? gameState.isBiomeUnlocked(b.id) : false;
      const gatePos = b && !unlocked ? sceneManager.biomes.gates?.[b.id]?.position : null;
      return {
        id: `story_${chapter.id}`,
        storyChapterId: chapter.id,
        kind: 'biome',
        x: gatePos ? gatePos.x : b?.x || 0,
        z: gatePos ? gatePos.z : b?.z || -12,
        label: `👑 Ch ${chapter.num}: Finale Quest`,
        cardText: `${chapter.title} — Solve 1 Arts/PHE or Social Quest!`,
        subject: 'artsPhe',
        biomeId: b?.id || 'glade',
      };
    }
    return null;
  }

  function checkStoryProgression({ storyChapterId = null, run = null, fromMiniGame = false } = {}) {
    if (!storyChapterId || !run) return null;
    const s = gameState.getState();
    if (s.story?.completedChapters?.includes(storyChapterId)) return null;
    const ch = STORY_CHAPTERS.find((item) => item.id === storyChapterId);
    if (!ch || !ch.isRunComplete(run, s)) return null;

    const rewardInfo = gameState.completeStoryChapter(ch.id, ch.rewardGems, ch.rewardItemId);
    if (!rewardInfo.newlyCompleted) return null;

    const updatedState = gameState.getState();
    const allRecovered = (updatedState.story?.completedChapters?.length || 0) >= STORY_CHAPTERS.length;

    if (rewardInfo.unlockedItemId === 'auroraButterfly') {
      gameState.setAppearance('unicorn', { tattoo: 'auroraButterfly' });
      syncEntitiesFromState();
      controller.triggerMagicBurst();
    }
    if (allRecovered) {
      sceneManager.setSkyMode('aurora');
      gameState.setOption('skyMode', 'aurora');
      controller.triggerMagicBurst();
    }

    const nextChapter = getActiveChapter(gameState.getState());
    const bundle = { chapter: ch, rewardInfo, nextChapter, isGrandFinale: allRecovered };
    pendingStoryCelebration = bundle;
    updateGuideTarget({ resetToStory: true });
    hud?.render();

    if (!fromMiniGame) {
      hud?.showToast(`💎 Recovered ${ch.shardEmoji} ${ch.shardName}! (+${rewardInfo.gemsEarned} ✨)`);
    }
    return bundle;
  }

  function openPendingStoryCelebration() {
    if (!pendingStoryCelebration) return false;
    const bundle = pendingStoryCelebration;
    pendingStoryCelebration = null;
    const s = gameState.getState();
    if (bundle.isGrandFinale && cutsceneDirector) {
      cutsceneDirector.playFinale(bundle.chapter, bundle.rewardInfo, s, () => {
        updateGuideTarget({ resetToStory: true });
        hud?.render();
      });
    } else if (cutsceneDirector) {
      cutsceneDirector.playChapterTransition(bundle.chapter, bundle.rewardInfo, bundle.nextChapter, s, () => {
        updateGuideTarget({ resetToStory: true });
        controller.summonGuide(10.0, { face: true });
        hud?.render();
      });
    } else {
      storyModal?.openChapterComplete(bundle.chapter, bundle.rewardInfo, bundle.nextChapter);
    }
    updateInputState();
    return true;
  }

  function buildGuideCandidates() {
    const s = gameState.getState();
    const bond = gameState.getBondLevel();
    const card = gameState.getSessionFestival();
    const nextFestivalSubj = getNextUnstampedSubject(card);
    const stampedCount = getFestivalStampCount(card);
    let festivalCandidate = null;
    if (nextFestivalSubj) {
      if (nextFestivalSubj === 'artsPhe') {
        festivalCandidate = {
          id: 'festival_artsPhe',
          kind: 'festival',
          subject: 'artsPhe',
          biomeId: null,
          x: RUNWAY_CENTER.x,
          z: RUNWAY_CENTER.z,
          label: '✨ Dress-to-Impress Runway',
          cardText: `🎪 Festival Day (${stampedCount}/6) — Walk the ✨ Runway Finale!`,
        };
      } else {
        const anchor = resolveStationAnchor(nextFestivalSubj, s.unlockedBiomes);
        festivalCandidate = {
          id: `festival_${nextFestivalSubj}`,
          kind: 'festival',
          subject: nextFestivalSubj,
          biomeId: anchor.inClearing ? null : anchor.biomeId,
          x: anchor.x,
          z: anchor.z,
          label: `${anchor.emoji} Festival ${anchor.label}`,
          cardText: `🎪 Festival Day (${stampedCount}/6) — Play 3D ${anchor.emoji} ${anchor.label}!`,
        };
      }
    }

    if (tutorial?.getStep() === 'quest' || s.questsCompleted === 0) {
      if (festivalCandidate) return [festivalCandidate];
      const activeStory = getActiveChapter(s);
      const storyGoal = activeStory ? getStoryGuideGoal(activeStory) : null;
      if (storyGoal) return [storyGoal];
      return [
        {
          id: 'academy',
          storyChapterId: null,
          kind: 'academy',
          x: sceneManager.biomes.academyCrystalPos.x,
          z: sceneManager.biomes.academyCrystalPos.z,
          label: '✨ BC Quest Crystal',
          cardText: 'Tap the ✨ BC Quest Crystal for a BC quest!',
          subject: getNextRecommendedSubject(),
          biomeId: null,
        },
      ];
    }

    const bcBiomes = ['meadow', 'woods', 'tinker', 'glacier', 'glade', 'summit']
      .map((id) => BIOMES.find((b) => b.id === id))
      .filter(Boolean);

    const candidates = bcBiomes.map((b, order) => {
      const unlocked = gameState.isBiomeUnlocked(b.id);
      const subjLabel = BC_SUBJECT_LABELS[b.subject] || 'BC Quest';
      const gatePos = !unlocked ? sceneManager.biomes.gates?.[b.id]?.position : null;
      return {
        id: b.id,
        kind: 'biome',
        x: gatePos ? gatePos.x : b.x,
        z: gatePos ? gatePos.z : b.z,
        label: unlocked ? `${b.emoji} ${subjLabel}` : `🔓 ${b.emoji} ${subjLabel}`,
        cardText: unlocked
          ? `Explore ${b.emoji} ${b.name} (${subjLabel})`
          : `Unlock ${b.emoji} ${b.name} (${subjLabel})`,
        subject: b.subject,
        biomeId: b.id,
        unlocked,
        solvedCount: s.stats?.[b.subject] || 0,
        wasJustDone: lastCompletedGuideId === b.id,
        order,
      };
    });

    candidates.sort((a, b) => {
      if (a.wasJustDone !== b.wasJustDone) return a.wasJustDone ? 1 : -1;
      if (a.solvedCount !== b.solvedCount) return a.solvedCount - b.solvedCount;
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
      return a.order - b.order;
    });

    // Keep the next uncompleted Story Mission right behind active Festival Day
    const activeStory = getActiveChapter(s);
    const storyGoal = activeStory ? getStoryGuideGoal(activeStory) : null;
    if (storyGoal) {
      const dupIdx = candidates.findIndex((c) => c.id === storyGoal.id);
      if (dupIdx !== -1) candidates.splice(dupIdx, 1);
      candidates.unshift(storyGoal);
    }

    if (festivalCandidate) {
      candidates.unshift(festivalCandidate);
    }

    const bondCandidate =
      bond.nextLevel && bond.careReady
        ? {
            id: 'bondMission',
            kind: 'bondMission',
            x: 0,
            z: -2.2,
            label: '🌈 Bond Fountain',
            cardText: 'Level up Starlight at the 🌈 Bond Fountain!',
            subject: null,
            biomeId: null,
          }
        : null;

    if (bondCandidate) {
      const isBondMilestone =
        !storyGoal &&
        s.questsCompleted >= bond.level * 3 &&
        lastCompletedGuideId !== 'bondMission';
      if (isBondMilestone && !candidates.some((c) => c.kind === 'bondMission')) {
        candidates.unshift(bondCandidate);
      } else if (!candidates.some((c) => c.kind === 'bondMission')) {
        candidates.push(bondCandidate);
      }
    }

    return candidates;
  }

  function updateGuideTarget({ advance = false, resetToStory = false } = {}) {
    if (miniGames.isActive()) return;
    if (resetToStory) {
      lastCompletedGuideId = null;
      manualGuideIndex = -1;
    } else if (advance) {
      if (currentGuideGoal && !currentGuideGoal.storyChapterId) {
        lastCompletedGuideId = currentGuideGoal.id;
      }
      manualGuideIndex = -1;
    }
    const prevId = currentGuideGoal?.id || null;
    const list = buildGuideCandidates();
    currentGuideGoal =
      manualGuideIndex >= 0 && list.length
        ? list[manualGuideIndex % list.length]
        : list[0] || null;

    controller.setGuideTarget(
      currentGuideGoal
        ? { x: currentGuideGoal.x, z: currentGuideGoal.z, label: currentGuideGoal.label }
        : null
    );
    if ((currentGuideGoal?.id || null) !== prevId) {
      hud?.render();
    }
  }

  function cycleGuideTarget() {
    if (miniGames.isActive()) return;
    const list = buildGuideCandidates();
    if (!list.length) return;
    const currIdx = currentGuideGoal ? list.findIndex((g) => g.id === currentGuideGoal.id) : -1;
    manualGuideIndex = (currIdx + 1) % list.length;
    currentGuideGoal = list[manualGuideIndex];
    controller.setGuideTarget({
      x: currentGuideGoal.x,
      z: currentGuideGoal.z,
      label: currentGuideGoal.label,
    });
    controller.summonGuide(9.0, { face: true });
    playSound('tap');
    hud?.showToast(`🧚 Pip: Let’s go to ${currentGuideGoal.label}!`);
    hud?.render();
  }

  function toggleGuideFairy() {
    if (controller.isGuideVisible()) {
      controller.hideGuide();
      playSound('tap');
    } else {
      const doneSet = new Set(gameState.getState().story?.completedChapters || []);
      const staleStory =
        currentGuideGoal?.storyChapterId && doneSet.has(currentGuideGoal.storyChapterId);
      const isTrail = Boolean(currentGuideGoal?.id?.startsWith('trail_'));
      if (!currentGuideGoal || staleStory || isTrail) {
        updateGuideTarget({ resetToStory: true });
      }
      controller.summonGuide(10.0, { face: true });
      playSound('coin');
      hud?.showToast('🧚 Pip will guide you for 10 seconds!');
    }
    hud?.render();
  }

  function launchCurrentGuideGoal() {
    if (!currentGuideGoal) {
      startRecommendedQuest();
      return;
    }
    if (currentGuideGoal.kind === 'festival' && currentGuideGoal.subject) {
      startFestivalStation(currentGuideGoal.subject, {
        teleport: true,
        biomeOverrideId: currentGuideGoal.biomeId || null,
      });
      return;
    }
    if (currentGuideGoal.storyChapterId) {
      const ch = STORY_CHAPTERS.find((item) => item.id === currentGuideGoal.storyChapterId);
      if (ch) {
        startStoryChapter(ch);
        return;
      }
    }
    if (currentGuideGoal.kind === 'minigame' && currentGuideGoal.gameId) {
      startMiniGame(currentGuideGoal.gameId);
      return;
    }
    if (currentGuideGoal.kind === 'bondMission') {
      startBondMission();
      return;
    }
    if (currentGuideGoal.biomeId) {
      const b = BIOMES.find((item) => item.id === currentGuideGoal.biomeId);
      const s = gameState.getState();
      const subj = currentGuideGoal.subject || b?.subject || 'math';
      const unlocked = gameState.isBiomeUnlocked(currentGuideGoal.biomeId);
      openQuestWithBriefing({
        biomeId: currentGuideGoal.biomeId,
        subject: subj,
        title: unlocked
          ? `${b?.emoji || '✨'} Grade ${s.gradeMode} ${BC_SUBJECT_LABELS[subj] || b?.name || 'Quest'}`
          : `Unlock ${b?.emoji || '🌈'} ${b?.name || 'New Land'}`,
      });
      return;
    }
    startRecommendedQuest();
  }

  function launchMiniGameNow(gameId, storyChId = null) {
    if (gameId === 'tower') {
      startTowerObby();
      return;
    }
    const meta = MINI_GAME_CATALOG.find((m) => m.id === gameId);
    if (!meta) return;
    activeMiniGameStoryChapterId = storyChId || null;
    lastMiniGameStoryChapterId = storyChId || null;
    if (customizerDialog?.open) customizerDialog.close();
    if (questDialog?.open) questDialog.close();
    if (mapDialog?.open) mapDialog.close();
    if (minigamesDialog?.open) minigamesDialog.close();
    if (storyDialog?.open) storyDialog.close();
    if (atlasDialog?.open) atlasDialog.close();
    if (parentDialog?.open) parentDialog.close();
    if (tutorialRoot) tutorialRoot.hidden = true;
    miniGameHud?.clear();
    if (meta.requiresMount && !isRiding) {
      if (unicorn.isParkedInStall?.()) {
        if (!isNearStableOrCamp()) {
          const uName = gameState.getState().unicornName || 'Starlight';
          const stallNum = unicorn.getParkedStall?.()?.num;
          const where = stallNum ? `Stall #${stallNum} of the Magic Stable` : 'the Magic Stable';
          playSound('tap');
          const msg = `🦄 ${uName} is parked in ${where}! Go back to the stable and call ${uName} before playing ${meta.name}!`;
          hud?.showBubble(msg);
          hud?.showToast(msg);
          const door = sceneManager.biomes.stableInfo?.doorway || { x: 6.2, z: -2.6 };
          controller.setGuideTarget({ x: door.x, z: door.z, label: '🦄 Magic Stable Door' });
          controller.summonGuide(10.0, { face: true });
          return;
        }
        unicorn.callFromStall?.();
        touchControls?.setParked?.(false);
      }
      controller.cancelMount?.('interrupted');
      touchControls?.setMounting?.(false);
      isRiding = true;
      controller.setRiding(true);
      hud?.setRidingState(true);
      touchControls?.setRiding(true);
      touchControls?.setGlideHint(gameState.getBondLevel().level >= 3);
    }
    miniGames.startGame(gameId, {
      controller,
      onFlash(txt) {
        miniGameHud?.showFlash(txt);
      },
    });
    controller.setGuidePersistent(true);
    updateInputState();
  }

  function startMiniGame(gameId, { storyChapterId = null, skipBriefing = false } = {}) {
    const meta = MINI_GAME_CATALOG.find((m) => m.id === gameId);
    if (!meta) return;

    const doneChapters = new Set(gameState.getState().story?.completedChapters || []);
    const storyCh = storyChapterId
      ? STORY_CHAPTERS.find(
          (ch) => ch.id === storyChapterId && !doneChapters.has(ch.id) && ch.target?.kind === 'minigame' && ch.target.gameId === gameId
        ) || null
      : null;

    if (storyCh && !skipBriefing && cutsceneDirector && !cutsceneDirector.isPlaying()) {
      gameState.markBriefingSeen(`mg_${gameId}`);
      cutsceneDirector.playChapterPreview(
        storyCh,
        gameState.getState(),
        () => launchMiniGameNow(gameId, storyCh.id),
        {
          cancellable: true,
          ctaLabel: '🎮 Start Game!',
          badge: `💎 Win ${storyCh.shardEmoji} ${storyCh.shardName} · +${storyCh.rewardGems} ✨`,
        }
      );
      return;
    }
    if (gameId === 'flowers' && !skipBriefing && MISSION_BRIEFINGS.flowers && cutsceneDirector && !cutsceneDirector.isPlaying()) {
      cutsceneDirector.playMissionBriefing(
        MISSION_BRIEFINGS.flowers,
        gameState.getState(),
        () => launchMiniGameNow('flowers', null),
        { ctaLabel: '🌸 Start Picking!' }
      );
      return;
    }
    launchMiniGameNow(gameId, storyCh ? storyCh.id : null);
  }

  function renderFairyEdgeHint(hint) {
    if (!fairyEdgeRoot) return;
    const show = Boolean(hint?.offscreen && gameState.getState().onboardingComplete && !anyModalOpen());
    if (!show) {
      if (lastFairyEdgeKey !== '') {
        lastFairyEdgeKey = '';
        fairyEdgeRoot.hidden = true;
        fairyEdgeRoot.textContent = '';
      }
      return;
    }
    const key = `${hint.side}|${hint.behind}|${hint.label}|${hint.dist}`;
    if (key === lastFairyEdgeKey) return;
    lastFairyEdgeKey = key;
    fairyEdgeRoot.hidden = false;
    fairyEdgeRoot.textContent = '';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `fairy-edge-btn side-${hint.side}`;
    const main = document.createElement('span');
    main.className = 'fairy-edge-main';
    main.textContent =
      hint.side === 'left'
        ? `◀ 🧚 ${hint.label} (${hint.dist}m)`
        : `🧚 ${hint.label} (${hint.dist}m) ▶`;
    const sub = document.createElement('span');
    sub.className = 'fairy-edge-sub';
    sub.textContent = hint.behind ? 'Behind you! Tap to turn' : 'Tap to turn camera';
    btn.append(main, sub);
    btn.addEventListener('click', () => {
      playSound('tap');
      controller.faceGuideTarget();
    });
    fairyEdgeRoot.appendChild(btn);
  }

  function activateInteractable(it) {
    if (!it) return;
    if (it.kind === 'minigame') {
      startMiniGame(it.gameId);
    } else if (it.kind === 'stableRest' || it.kind === 'campsiteRest') {
      handleCare('rest');
    } else if (it.kind === 'stableFeed') {
      playSound('munch');
      handleCare('feed');
    } else if (it.kind === 'stableBrush') {
      playSound('shatter');
      handleCare('brush');
    } else if (it.kind === 'bondMission') {
      startBondMission();
    } else if (it.kind === 'customizer') {
      customizer.open('avatar');
    } else if (it.kind === 'shrine') {
      if (it.subject === 'next') {
        const nextSubj = getNextUnstampedSubject(gameState.getSessionFestival()) || getNextRecommendedSubject();
        startFestivalStation(nextSubj, { teleport: true });
      } else if (it.biomeId === 'glade') {
        startFestivalStation('artsPhe', { teleport: false, biomeOverrideId: 'glade', freeRoamGlade: true });
      } else {
        const b = BIOMES.find((item) => item.id === it.biomeId);
        startFestivalStation(it.subject || b?.subject || 'math', {
          teleport: false,
          biomeOverrideId: it.biomeId,
        });
      }
    } else if (it.kind === 'gate' && it.biomeId && !gameState.isBiomeUnlocked(it.biomeId)) {
      const b = BIOMES.find((item) => item.id === it.biomeId);
      startFestivalStation(b?.subject || 'math', {
        teleport: false,
        biomeOverrideId: it.biomeId,
      });
    }
  }

  function renderProximityPrompt(it) {
    if (!proximityRoot) return;
    if (controller.isSleeping()) {
      if (lastNearbyId === '__wake__') return;
      lastNearbyId = '__wake__';
      proximityRoot.textContent = '';
      const wakeBtn = document.createElement('button');
      wakeBtn.type = 'button';
      wakeBtn.className = 'proximity-btn';
      wakeBtn.textContent = '☀️ Wake Up!';
      wakeBtn.addEventListener('click', () => {
        playSound('coin');
        controller.wakeFromCampsite(false);
      });
      proximityRoot.appendChild(wakeBtn);
      proximityRoot.hidden = false;
      return;
    }

    const insideNow = isInsideStable();
    const nearbyParked = stableSlots.getNearbyParkedStall(avatar.group.position, 2.4);

    function handleSwapUnicorn(targetId) {
      if (isRiding) {
        isRiding = false;
        controller.setRiding(false);
        hud?.setRidingState(false);
        touchControls?.setMounting?.(false);
        touchControls?.setRiding(false);
        touchControls?.setGlideHint(false);
      }
      if (unicorn.isParkedInStall?.()) {
        unicorn.callFromStall?.();
        touchControls?.setParked?.(false);
      }
      const res = gameState.swapActiveUnicorn(targetId);
      if (!res.ok) {
        playSound('retry');
        hud?.showToast('Could not swap unicorn right now — please try again.');
        return;
      }
      syncEntitiesFromState();
      stableSlots.syncFromState(gameState.getState().parkedStables);
      playSound('levelup');
      const p = avatar.group.position;
      sceneManager.spawnBurst({ x: p.x, y: p.y + 1.0, z: p.z }, 0xfde047, 18);
      hud?.showToast(`🦄 Now riding ${res.unicornName}!`);
      hud?.showBubble(`🦄 Hello ${res.unicornName}!`);
      hud?.render();
      lastNearbyId = '';
    }

    if (insideNow || nearbyParked) {
      const parked = Boolean(unicorn.isParkedInStall?.());
      const stateKey = `__inside_stable__:${insideNow ? '1' : '0'}:${parked ? '1' : '0'}:${it?.kind || ''}:${nearbyParked?.id || ''}`;
      if (lastNearbyId === stateKey) return;
      lastNearbyId = stateKey;
      proximityRoot.textContent = '';

      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;';

      if (nearbyParked) {
        const swapBtn = document.createElement('button');
        swapBtn.type = 'button';
        swapBtn.className = 'proximity-btn';
        swapBtn.textContent = `🦄 Ride ${nearbyParked.name} (Stall #${nearbyParked.stallNum})`;
        swapBtn.addEventListener('click', () => {
          handleSwapUnicorn(nearbyParked.id);
        });
        row.appendChild(swapBtn);
      }

      if (insideNow) {
        const parkBtn = document.createElement('button');
        parkBtn.type = 'button';
        parkBtn.className = 'proximity-btn';
        parkBtn.textContent = parked ? '🦄 Call Unicorn' : '🦄 Park in Stall';
        parkBtn.addEventListener('click', () => {
          if (unicorn.isParkedInStall?.()) {
            callUnicornFromStable();
          } else {
            parkUnicornInStable();
          }
          lastNearbyId = '';
        });

        if (it?.kind === 'stableFeed' || it?.kind === 'stableBrush') {
          const careBtn = document.createElement('button');
          careBtn.type = 'button';
          careBtn.className = 'proximity-btn';
          careBtn.textContent = it.kind === 'stableFeed' ? '🍎 Feed Unicorn in Stable!' : '🪮 Brush Unicorn in Stable!';
          careBtn.addEventListener('click', () => {
            playSound('tap');
            activateInteractable(it);
          });
          row.append(careBtn, parkBtn);
        } else {
          const sleepBtn = document.createElement('button');
          sleepBtn.type = 'button';
          sleepBtn.className = 'proximity-btn';
          sleepBtn.textContent = '😴 Sleep (Stall + Camp)';
          sleepBtn.addEventListener('click', () => {
            handleCare('rest');
          });
          row.append(parkBtn, sleepBtn);
        }
      }

      proximityRoot.appendChild(row);
      proximityRoot.hidden = false;
      return;
    }

    const nearRunway = !it && !runwayShow.isActive() && runwayShow.isNearEntrance(avatar.group.position, 3.2);
    if (nearRunway) {
      if (lastNearbyId === '__runway_entrance__') return;
      lastNearbyId = '__runway_entrance__';
      proximityRoot.textContent = '';
      const rBtn = document.createElement('button');
      rBtn.type = 'button';
      rBtn.className = 'proximity-btn';
      rBtn.textContent = '✨ Start Runway Finale!';
      rBtn.addEventListener('click', () => {
        playSound('tap');
        startRunwayFinale({ teleport: false });
      });
      proximityRoot.appendChild(rBtn);
      proximityRoot.hidden = false;
      return;
    }

    const parkedDoor = !insideNow && it?.kind === 'stableRest' && Boolean(unicorn.isParkedInStall?.());
    const nextId = it ? (it.kind === 'stableRest' ? `${it.id}:${parkedDoor ? '1' : '0'}` : it.id) : null;
    if (nextId === lastNearbyId) return;
    lastNearbyId = nextId;
    proximityRoot.textContent = '';
    if (!it) {
      proximityRoot.hidden = true;
      return;
    }
    if (parkedDoor) {
      const uName = gameState.getState().unicornName || 'Starlight';
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;';
      const callBtn = document.createElement('button');
      callBtn.type = 'button';
      callBtn.className = 'proximity-btn';
      callBtn.textContent = `🦄 Call ${uName} Out!`;
      callBtn.addEventListener('click', () => {
        callUnicornFromStable();
      });
      const sleepBtn = document.createElement('button');
      sleepBtn.type = 'button';
      sleepBtn.className = 'proximity-btn';
      sleepBtn.textContent = '😴 Sleep (Stall + Camp)';
      sleepBtn.addEventListener('click', () => {
        handleCare('rest');
      });
      row.append(callBtn, sleepBtn);
      proximityRoot.appendChild(row);
      proximityRoot.hidden = false;
      return;
    }
    let label = '✨ Interact';
    if (it.kind === 'minigame') label = `🎮 Play ${it.name}! (+Gems)`;
    else if (it.kind === 'stableFeed') label = '🍎 Feed Unicorn in Stable!';
    else if (it.kind === 'stableBrush') label = '🪮 Brush Unicorn in Stable!';
    else if (it.kind === 'stableRest') label = '🦄 Walk Inside or Sleep in Stable!';
    else if (it.kind === 'campsiteRest') label = '⛺ Sleep at Rider Campsite!';
    else if (it.kind === 'bondMission') label = '🌈 Start Bond Mission!';
    else if (it.kind === 'customizer') label = '🎨 Open Style Mirror!';
    else if (it.kind === 'shrine') {
      if (it.subject === 'next') {
        label = '✨ Start BC Quest! (+Gems)';
      } else if (it.biomeId && MISSION_BRIEFINGS[it.biomeId]) {
        if (!gameState.hasClearedShrine(it.biomeId)) label = `🎬 ${it.name} — Story & +22 ✨!`;
        else label = `🎬 ${it.name} (+12 ✨)`;
      } else {
        label = `✨ ${it.name}!`;
      }
    } else if (it.kind === 'gate') label = `🔓 Unlock ${it.name}! (+New Land)`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'proximity-btn';
    btn.textContent = label;
    btn.addEventListener('click', () => {
      playSound('tap');
      activateInteractable(it);
    });
    proximityRoot.appendChild(btn);
    proximityRoot.hidden = false;
  }

  function callUnicornFromStable() {
    const uName = gameState.getState().unicornName || 'Starlight';
    unicorn.callFromStall?.();
    touchControls?.setParked?.(false);
    playSound('coin');
    const uPos = unicorn.group.position;
    sceneManager.spawnBurst({ x: uPos.x, y: uPos.y + 1.0, z: uPos.z }, 0xfde047, 14);
    lastNearbyId = '';
    hud?.showBubble(`🦄 ${uName} is coming with you!`);
  }

  function toggleRide() {
    if (controller.isSleeping()) controller.wakeFromCampsite(false);
    const uName = gameState.getState().unicornName || 'Starlight';
    if (isRiding) {
      isRiding = false;
      controller.setRiding(false);
      hud?.setRidingState(false);
      touchControls?.setMounting?.(false);
      touchControls?.setRiding(false);
      touchControls?.setGlideHint(false);
      playSound('hop');
      hud?.showBubble(`✨ Safely dismounted beside ${uName}.`);
      return false;
    }
    if (controller.isMounting?.()) {
      controller.cancelMount('user_cancel');
      touchControls?.setMounting?.(false);
      playSound('tap');
      hud?.showBubble(`✨ Okay, staying on foot!`);
      return false;
    }
    if (unicorn.isParkedInStall?.()) {
      if (!isNearStableOrCamp()) {
        const stallNum = unicorn.getParkedStall?.()?.num;
        const where = stallNum ? `Stall #${stallNum}` : 'the Magic Stable';
        playSound('tap');
        const msg = `🦄 ${uName} is parked in ${where}! Walk back to the Magic Stable to call ${uName}!`;
        hud?.showBubble(msg);
        hud?.showToast(msg);
        const door = sceneManager.biomes.stableInfo?.doorway || { x: 6.2, z: -2.6 };
        controller.setGuideTarget({ x: door.x, z: door.z, label: '🦄 Magic Stable Door' });
        controller.summonGuide(10.0, { face: true });
        return false;
      }
      unicorn.callFromStall?.();
      touchControls?.setParked?.(false);
    }
    const status = controller.requestMount({
      onHopStart() {
        playSound('hop');
      },
      onComplete() {
        isRiding = true;
        hud?.setRidingState(true);
        touchControls?.setMounting?.(false);
        touchControls?.setRiding(true);
        touchControls?.setGlideHint(gameState.getBondLevel().level >= 3);
        hud?.showBubble(`🦄 Wheee! Riding ${uName}!`);
        tutorial?.notifyRide();
      },
      onCancel(reason) {
        touchControls?.setMounting?.(false);
        if (reason === 'blocked') {
          const msg = `🦄 ${uName} couldn’t reach you around an obstacle — step into an open spot and tap Ride!`;
          hud?.showBubble(msg);
          hud?.showToast(msg);
        }
      },
    });
    if (status === 'approaching') {
      touchControls?.setMounting?.(true);
      playSound('coin');
      hud?.showBubble(`🦄 Calling ${uName} over…`);
    } else if (status === 'hopping') {
      touchControls?.setMounting?.(true);
    }
    return status !== 'cancelled';
  }

  // 3. Pet / Care helper
  function isInsideStable() {
    const info = sceneManager.biomes.stableInfo;
    if (!info?.center) return false;
    const pPos = avatar.group.position;
    return Math.hypot(pPos.x - info.center.x, pPos.z - info.center.z) < (info.radius || 5.2) + 0.25;
  }

  function findBestStall() {
    const stalls = sceneManager.biomes.stableInfo?.stalls || [];
    if (!stalls.length) return null;
    const s = gameState.getState();
    const occupied = new Set((s.parkedStables || []).map((p) => p.stallIndex));
    const preferredIdx = s.activeStallIndex;
    if (stalls[preferredIdx] && !occupied.has(preferredIdx)) {
      return stalls[preferredIdx];
    }
    const freeStalls = stalls.filter((st) => !occupied.has(st.index));
    const pool = freeStalls.length ? freeStalls : stalls;
    const pos = unicorn.group.position;
    let bestStall = pool[0] || null;
    let bestDist = Infinity;
    for (const st of pool) {
      const d = Math.hypot(pos.x - st.x, pos.z - st.z);
      if (d < bestDist) {
        bestDist = d;
        bestStall = st;
      }
    }
    return bestStall;
  }

  function parkUnicornInStable() {
    const uName = gameState.getState().unicornName || 'Starlight';
    controller.cancelMount?.('interrupted');
    touchControls?.setMounting?.(false);
    if (isRiding) {
      isRiding = false;
      controller.setRiding(false);
      hud?.setRidingState(false);
      touchControls?.setRiding(false);
      touchControls?.setGlideHint(false);
    }
    const stall = findBestStall();
    if (!stall) return;
    unicorn.parkInStall(stall);
    touchControls?.setParked?.(true);
    playSound('coin');
    sceneManager.spawnBurst({ x: stall.x, y: stall.y + 1.0, z: stall.z }, 0xf472b6, 16);
    hud?.showBubble(`🦄 Parked ${uName} in Stall #${stall.num}! ${uName} will stay safely here until you come back and call!`);
  }

  function isNearStableOrCamp() {
    const stableC = sceneManager.biomes.stableInfo?.center;
    const campC = sceneManager.biomes.campsiteInfo?.center;
    const pPos = avatar.group.position;
    if (stableC && Math.hypot(pPos.x - stableC.x, pPos.z - stableC.z) <= 7.6) return true;
    if (campC && Math.hypot(pPos.x - campC.x, pPos.z - campC.z) <= 6.5) return true;
    return false;
  }

  function handleCare(type) {
    const uName = gameState.getState().unicornName || 'Starlight';
    const pos = unicorn.group.position;

    // Unicorns cannot sleep on the ground — riders must walk them to the Magic Unicorn Stable!
    if (type === 'rest') {
      if (!isNearStableOrCamp()) {
        playSound('tap');
        const msg = `⛺ ${uName} can’t sleep on the ground! Walk through the Magic Stable door — Pip will guide you!`;
        hud.showBubble(msg);
        hud.showToast(msg);
        const door = sceneManager.biomes.stableInfo?.doorway || { x: 6.2, z: -2.6 };
        controller.setGuideTarget({ x: door.x, z: door.z, label: '🦄 Magic Stable Door' });
        controller.summonGuide(12.0, { face: true });
        return;
      }

      const wasCareReady = Boolean(gameState.getBondLevel().careReady);
      const res = gameState.careAction('rest', { inStable: true });
      if (!res.ok) return;

      if (isRiding) {
        isRiding = false;
        controller.setRiding(false);
        hud?.setRidingState(false);
        touchControls?.setRiding(false);
        touchControls?.setGlideHint(false);
      }

      const bestStall = findBestStall();
      if (bestStall) {
        unicorn.sendToStableStall(bestStall);
        sceneManager.spawnBurst({ x: bestStall.x, y: bestStall.y + 0.9, z: bestStall.z }, 0xfde047, 16);
      } else {
        unicorn.setState('rest');
      }

      const sleepSpot = sceneManager.biomes.campsiteInfo?.sleepSpots?.[0];
      if (sleepSpot) {
        controller.startCampsiteSleep(sleepSpot);
        sceneManager.spawnBurst({ x: sleepSpot.x, y: sleepSpot.y + 0.8, z: sleepSpot.z }, 0x7dd3fc, 14);
      }

      playSound('rest');
      hud.showBubble(
        bestStall
          ? `😴 ${uName} is cozy in Stall #${bestStall.num}, and you’re sleeping at the Campsite next door! Move anytime to wake up!`
          : `😴 Sweet dreams at the 5-Stall Stable & Campsite!`
      );

      if (!wasCareReady && res.careReady && gameState.getBondLevel().nextLevel) {
        hud.showToast('✨ All 4 care needs complete! Tap ⬆️ Bond Up! for your BC Bond Mission!');
      }
      tutorial?.notifyCare();
      hud.render();
      tutorial?.refreshHighlights();
      updateGuideTarget();
      return;
    }

    if (unicorn.isParkedInStall?.() && !isNearStableOrCamp()) {
      const stallNum = unicorn.getParkedStall?.()?.num;
      const where = stallNum ? `Stall #${stallNum}` : 'the Magic Stable';
      playSound('tap');
      const msg = `🦄 ${uName} is parked in ${where}! Visit the Magic Stable to care for or call ${uName}!`;
      hud.showBubble(msg);
      hud.showToast(msg);
      const door = sceneManager.biomes.stableInfo?.doorway || { x: 6.2, z: -2.6 };
      controller.setGuideTarget({ x: door.x, z: door.z, label: '🦄 Magic Stable Door' });
      controller.summonGuide(10.0, { face: true });
      return;
    }

    const wasCareReady = Boolean(gameState.getBondLevel().careReady);
    const res = gameState.careAction(type, { inStable: isInsideStable() });
    if (!res.ok) return;

    if (type === 'feed') {
      const yaw = avatar.group.rotation.y;
      let dropX = avatar.group.position.x + Math.sin(yaw) * 1.35;
      let dropZ = avatar.group.position.z + Math.cos(yaw) * 1.35;
      if (unicorn.isParkedInStall?.()) {
        const uYaw = unicorn.group.rotation.y;
        dropX = unicorn.group.position.x + Math.sin(uYaw) * 1.1;
        dropZ = unicorn.group.position.z + Math.cos(uYaw) * 1.1;
      }
      if (activeApple) {
        sceneManager.biomes.removeApple(activeApple.id);
        activeApple = null;
      }
      const spawned = sceneManager.biomes.spawnDroppedApple(dropX, dropZ);
      activeApple = { id: spawned.id, x: spawned.position.x, z: spawned.position.z };
      unicorn.setTargetApple(activeApple);
      hud.showBubble(`🍎 Yummy! ${uName} trots over for a crisp apple!`);
      sceneManager.spawnBurst({ x: dropX, y: spawned.position.y + 0.4, z: dropZ }, 0xfb7185, 10);
    } else if (type === 'brush') {
      unicorn.setState('groom');
      avatar.setAnimationState('pet');
      sceneManager.spawnBurst({ x: pos.x, y: pos.y + 1.15, z: pos.z }, 0xfde047, 18);
      hud.showBubble(`✨ Sparkling clean! ${uName} loves a cozy brush!`);
    } else if (type === 'pet') {
      unicorn.setState('pet');
      avatar.setAnimationState('pet');
      sceneManager.spawnBurst({ x: pos.x, y: pos.y + 1.25, z: pos.z }, 0xf472b6, 16);
      hud.showBubble(`💖 ${uName} nuzzles you happily!`);
    }

    if (!wasCareReady && res.careReady && gameState.getBondLevel().nextLevel) {
      hud.showToast('✨ All 4 care needs complete! Tap ⬆️ Bond Up! for your BC Bond Mission!');
    }

    tutorial?.notifyCare();
    hud.render();
    tutorial?.refreshHighlights();
    updateGuideTarget();
  }

  // 4. World Controller
  const controller = createWorldController({
    camera: sceneManager.camera,
    domElement: sceneManager.renderer.domElement,
    avatar,
    unicorn,
    world: sceneManager,
    stateApi: gameState,
    callbacks: {
      onPetUnicorn() {
        playSound('pet');
        handleCare('pet');
      },
      onStableRest() {
        handleCare('rest');
      },
      onStableFeed() {
        playSound('munch');
        handleCare('feed');
      },
      onStableBrush() {
        playSound('shatter');
        handleCare('brush');
      },
      onCampsiteRest() {
        handleCare('rest');
      },
      onWakeFromCampsite() {
        const uName = gameState.getState().unicornName || 'Starlight';
        playSound('coin');
        if (unicorn.isStrictlyParked?.()) {
          hud?.showBubble(`☀️ Good morning! ${uName} is still waiting in the stable — come call when ready!`);
        } else {
          unicorn.callFromStall?.();
          touchControls?.setParked?.(false);
          hud?.showBubble(`☀️ Good morning! You and ${uName} are rested and ready!`);
        }
      },
      onOpenShrine(biomeId, subject) {
        if (subject === 'next') {
          const nextSubj = getNextUnstampedSubject(gameState.getSessionFestival()) || getNextRecommendedSubject();
          startFestivalStation(nextSubj, { teleport: true });
          return;
        }
        if (biomeId === 'glade') {
          startFestivalStation('artsPhe', { teleport: false, biomeOverrideId: 'glade', freeRoamGlade: true });
          return;
        }
        const b = BIOMES.find((item) => item.id === biomeId);
        startFestivalStation(subject || b?.subject || 'math', {
          teleport: false,
          biomeOverrideId: biomeId,
        });
      },
      onStartBondMission: startBondMission,
      onStartMiniGame: startMiniGame,
      onActivateNearby: activateInteractable,
      onBlockedGate(biomeId) {
        const b = BIOMES.find((item) => item.id === biomeId);
        playSound('retry');
        hud.showToast(`🔒 ${b?.name || 'Gate'} is sealed! Solve the 3D challenge to shatter it open!`);
        startFestivalStation(b?.subject || 'math', {
          teleport: false,
          biomeOverrideId: biomeId,
        });
      },
      onOpenCustomizer() {
        playSound('tap');
        customizer.open('avatar');
      },
      onCollectCrystal(item) {
        if (!item || item.collected) return;
        item.collected = true;
        if (item.mesh) item.mesh.visible = false;
        playSound('coin');
        const value = item.value || 2;
        gameState.collectGem(value);
        const p = item.position || item.mesh?.position || controller.getPlayerPos();
        sceneManager.spawnBurst({ x: p.x, y: p.y + 0.3, z: p.z }, 0x38bdf8, 14);
        hud.showToast(`✨ +${value} Stardust Gems!`);
        hud.render();
      },
      onToggleRideShortcut: toggleRide,
      onGuideVisibilityChange() {
        hud?.render();
      },
    },
  });

  // Register elevated 3D platform providers & dynamic solid wall colliders
  controller.addPlatformProvider(runwayShow.getPlatformAt);
  controller.addPlatformProvider(doorRunObby.getPlatformAt);
  controller.addPlatformProvider(towerObby.getPlatformAt);
  controller.addExtraColliderProvider(doorRunObby.getColliders);
  controller.addExtraColliderProvider(towerObby.getColliders);

  // 5. Confirm Reset Dialog
  function renderConfirmReset() {
    const body = document.getElementById('confirm-reset-dialog-body');
    if (!body) return;
    body.textContent = '';

    const wrap = document.createElement('div');
    wrap.className = 'dialog-inner';

    const title = document.createElement('h2');
    title.id = 'confirm-reset-dialog-title';
    title.textContent = 'Reset Island Progress?';

    const msg = document.createElement('p');
    msg.style.margin = '0';
    msg.style.lineHeight = '1.45';
    msg.textContent = 'This clears unlocked items, Bond XP, Gems, and names so you can start fresh.';

    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.gap = '10px';
    row.style.justifyContent = 'flex-end';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'ui-btn';
    cancelBtn.textContent = 'Keep Playing';
    cancelBtn.addEventListener('click', () => {
      playSound('tap');
      confirmResetDialog.close();
    });

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'ui-btn ui-btn-danger';
    confirmBtn.textContent = 'Reset Everything';
    confirmBtn.addEventListener('click', () => {
      playSound('retry');
      gameState.resetAll();
      pendingPowerUpCelebration = null;
      activeMiniGameStoryChapterId = null;
      lastMiniGameStoryChapterId = null;
      lastCompletedGuideId = null;
      manualGuideIndex = -1;
      currentGuideGoal = null;
      controller.cancelMount?.('interrupted');
      touchControls?.setMounting?.(false);
      isRiding = false;
      unicorn.callFromStall?.();
      touchControls?.setParked?.(false);
      controller.setRiding(false);
      hud?.setRidingState(false);
      touchControls?.setRiding(false);
      touchControls?.setGlideHint(false);
      sceneManager.setSkyMode('day');
      sceneManager.setSeason('winter');
      syncEntitiesFromState();
      confirmResetDialog.close();
      parent?.close();
      hudRoot.hidden = true;
      tutorial?.stop();
      renderProximityPrompt(null);
      controller.setStudioCamera(true);
      onboarding.show();
      updateInputState();
    });

    row.append(cancelBtn, confirmBtn);
    wrap.append(title, msg, row);
    body.appendChild(wrap);
  }

  function openResetConfirm() {
    renderConfirmReset();
    if (confirmResetDialog && !confirmResetDialog.open) {
      confirmResetDialog.showModal();
    }
  }

  // 6. Initialize UI Modules
  tutorial = initTutorialOverlay(tutorialRoot, {
    onStartFirstQuest() {
      const ch1Pending = !gameState.getState().story?.completedChapters?.includes('ch1_sunbeam');
      startRecommendedQuest({
        storyChapterId: ch1Pending ? 'ch1_sunbeam' : null,
        skipBriefing: true,
      });
    },
    onStepChange(stepId) {
      controller.setGuidePersistent(stepId === 'quest');
      updateGuideTarget();
    },
    onComplete() {
      controller.setGuidePersistent(false);
      controller.hideGuide();
      controller.triggerMagicBurst();
      hud?.showToast('🎉 Tutorial complete! Tap 🧚 anytime you want Pip to show the way!');
      updateGuideTarget();
    },
  });

  touchControls = initTouchControls(touchControlsRoot, {
    onMove(nx, ny) {
      controller.setStickVector(nx, ny);
    },
    onJump() {
      poseTimer = 0.6;
      playSound('hop');
      controller.triggerJump();
    },
    onToggleRide: toggleRide,
  });

  hud = initHud(hudRoot, {
    onCare: handleCare,
    onToggleRide: toggleRide,
    onStartBondMission: startBondMission,
    onStartRecommendedQuest: startRecommendedQuest,
    onStartFlowerQuest() {
      startMiniGame('flowers');
    },
    onStartTowerObby: startTowerObby,
    onShowUnicornPower() {
      const uName = gameState.getState().unicornName || 'Starlight';
      controller.triggerPowerUpCelebration();
      mpClient?.sendPowerBurst?.();
      hud.showBubble(`✨ ${uName} Magic Power Burst!`);
    },
    getMultiplayerStatus: () => mpClient?.getStatus() || { state: 'offline', peerCount: 0, peers: [] },
    onOpenMultiplayer() {
      multiplayerModal?.open();
      updateInputState();
    },
    onSendEmote(emoji) {
      mpClient?.sendEmote?.(emoji);
      const label = EMOTE_LABELS[emoji] || '';
      hud?.showBubble(label ? `${emoji} ${label}` : emoji);
    },
    onToggleNarration() {
      const next = !gameState.getState().narrationMuted;
      gameState.setOption('narrationMuted', next);
      if (next) stopSpeaking();
      else playSound('tap');
      diegeticBanner?.refreshMuteState?.();
    },
    onLaunchFestivalNext() {
      const card = gameState.getSessionFestival();
      const nextSubj = getNextUnstampedSubject(card) || 'math';
      startFestivalStation(nextSubj, { teleport: true });
    },
    onOpenHerd() {
      const s = gameState.getState();
      const parked = Array.isArray(s.parkedStables) ? s.parkedStables : [];
      const totalHerd = 1 + parked.length;
      const nextMilestone = gameState.MILESTONE_UNICORNS.find(
        (m) => m.id !== s.activeUnicornId && !parked.some((p) => p.id === m.id)
      );
      const stableInfo = sceneManager.biomes.stableInfo;
      const door = stableInfo?.doorway || { x: 6.2, z: -2.2 };
      controller.teleportTo(door.x, door.z);
      if (stableInfo?.center) {
        controller.facePoint(stableInfo.center.x, stableInfo.center.z);
      }
      playSound('coin');
      if (parked.length > 0) {
        hud?.showToast(`🦄 Stable Herd (${totalHerd}/5)! Walk inside to swap & ride your parked unicorns!`);
      } else {
        hud?.showToast(`🦄 Stable Herd (1/5) — Finish Festival Day 6/6 to welcome ${nextMilestone?.name || 'Maple'} into Stall #2!`);
      }
    },
    getGuideGoal: () => currentGuideGoal,
    isGuideVisible: () => controller.isGuideVisible(),
    onToggleGuide: toggleGuideFairy,
    onCycleGuide: cycleGuideTarget,
    onLaunchGuideGoal: launchCurrentGuideGoal,
    onSelectSubject(subjectId, biomeId) {
      startFestivalStation(subjectId, {
        teleport: true,
        biomeOverrideId: biomeId || null,
      });
    },
    onJump() {
      poseTimer = 0.6;
      controller.triggerJump();
    },
    onMagic() {
      poseTimer = 0.6;
      controller.triggerMagicBurst();
      hud.showBubble('🌈 Rainbow Magic Burst!');
    },
    onOpenCustomizer(tab = 'avatar') {
      customizer.open(tab);
    },
    onEditNames() {
      customizer.open('avatar', { focusName: true });
      updateInputState();
    },
    onOpenAtlas(filter = 'all') {
      atlas.open(filter);
      updateInputState();
    },
    onOpenMap() {
      map.open();
    },
    onOpenMiniGames() {
      minigamesModal.open();
      updateInputState();
    },
    onOpenStory() {
      storyModal.openJournal();
      updateInputState();
    },
    onOpenParent() {
      parent.open();
    },
    onTogglePause(paused) {
      isPaused = Boolean(paused);
      updateInputState();
    },
    onToggleSound() {
      const nextMuted = !gameState.getState().muted;
      gameState.setOption('muted', nextMuted);
      if (nextMuted) stopSpeaking();
      else playSound('tap');
    },
  });

  customizer = initCustomizerModal(customizerDialog, {
    onPreviewAppearance(overrides) {
      const s = gameState.getState();
      const bond = gameState.getBondLevel().level;
      avatar.applyAppearance({ ...s.appearance.avatar, ...(overrides?.avatar || {}) });
      unicorn.applyAppearance({ ...s.appearance.unicorn, ...(overrides?.unicorn || {}) }, bond);
    },
    onFocusChange(focusKey) {
      controller.setStudioFocus(focusKey);
      if (String(focusKey).startsWith('unicorn') && !unicorn.isParkedInStall?.()) {
        unicorn.setState('follow');
      }
    },
    onRotateSubject() {
      controller.rotateStudioSubject(Math.PI / 2);
    },
    onAppearanceChange() {
      const pos = controller.getPlayerPos();
      sceneManager.spawnBurst({ x: pos.x + 0.5, y: pos.y + 1.2, z: pos.z }, 0xf472b6, 12);
    },
    onNameChange() {
      hud?.render();
      updateGuideTarget();
    },
    onLaunchUnlockQuest(item) {
      quest.open({
        subject: item.questSubject || 'math',
        unlockItem: item,
        title: `Unlock ${item.emoji} ${item.name}`,
      });
    },
    onClose() {
      syncEntitiesFromState();
      controller.setStudioFocus('default');
      if (gameState.getState().onboardingComplete) {
        controller.setStudioCamera(false);
        hudRoot.hidden = false;
      }
      updateInputState();
      hud.render();
    },
  });

  const origCustomizerOpen = customizer.open;
  customizer.open = (tab = 'avatar', opts) => {
    hudRoot.hidden = true;
    controller.setStudioCamera(true);
    origCustomizerOpen(tab, opts);
    updateInputState();
  };

  quest = initQuestModal(questDialog, {
    onReplayBriefing(briefingKey, ctx) {
      const briefing = MISSION_BRIEFINGS[briefingKey];
      if (!briefing || !cutsceneDirector) {
        quest.open({ ...ctx, skipBriefing: true });
        return;
      }
      cutsceneDirector.playMissionBriefing(briefing, gameState.getState(), () => {
        quest.open({ ...ctx, skipBriefing: true });
      });
    },
    onQuestComplete(rewardInfo) {
      if (towerObby?.isActive?.() && towerObby.getHudSnapshot().quizGateLocked) {
        towerObby.unlockSkyGate();
        hud.showToast('🌈 Sky Quiz Barrier shattered! Keep climbing to the Golden Crown!');
      }
      syncEntitiesFromState();
      controller.triggerMagicBurst();
      for (const biome of BIOMES) {
        if (!biome.alwaysOpen && gameState.isBiomeUnlocked(biome.id)) {
          sceneManager.biomes.shatterGate(biome.id);
        }
      }
      if (rewardInfo.unlockedItem) {
        // Equip newly unlocked item onto avatar/unicorn immediately!
        const item = rewardInfo.unlockedItem;
        const catToField = {
          hairStyle: ['avatar', 'hairStyle'],
          hairColor: ['avatar', 'hairColor'],
          outfit: ['avatar', 'outfit'],
          avatarAccessory: ['avatar', 'accessory'],
          unicornCoat: ['unicorn', 'coat'],
          unicornMane: ['unicorn', 'mane'],
          unicornHorn: ['unicorn', 'horn'],
          unicornAccessory: ['unicorn', 'accessory'],
          unicornTattoo: ['unicorn', 'tattoo'],
        };
        const mapping = catToField[item.category];
        if (mapping) {
          gameState.setAppearance(mapping[0], { [mapping[1]]: item.id });
          syncEntitiesFromState();
        }
        hud.showToast(`🎁 Unlocked & Equipped ${item.emoji} ${item.name}!`);
      }
      if (rewardInfo.leveledUp) {
        pendingPowerUpCelebration = {
          level: rewardInfo.newBondLevel,
          perk: rewardInfo.perk || 'New Unicorn Power!',
        };
      } else if (rewardInfo.unlockedItem && String(rewardInfo.unlockedItem.category || '').startsWith('unicorn')) {
        pendingPowerUpCelebration = {
          level: gameState.getBondLevel().level,
          perk: `${rewardInfo.unlockedItem.emoji} ${rewardInfo.unlockedItem.name}`,
        };
      }
      tutorial?.notifyQuestComplete();
      const storyCleared = checkStoryProgression({
        storyChapterId: rewardInfo.storyChapterId || null,
        run: {
          kind: 'quest',
          isBondMission: Boolean(rewardInfo.isBondMission),
          subject: rewardInfo.subject,
          biomeId: rewardInfo.biomeId || null,
        },
        fromMiniGame: false,
      });
      if (!storyCleared) {
        updateGuideTarget({ advance: !currentGuideGoal?.storyChapterId });
      }
      hud.render();
    },
    onClose() {
      updateInputState();
      hud.render();
      if (pendingPowerUpCelebration) {
        const p = pendingPowerUpCelebration;
        pendingPowerUpCelebration = null;
        const uName = gameState.getState().unicornName || 'Starlight';
        controller.triggerPowerUpCelebration();
        mpClient?.sendPowerBurst?.();
        hud.showBubble(`✨ ${uName} Power Burst! ${p.perk}`);
        hud.showToast(`🌟 New Unicorn Power: ${p.perk}`);
        if (pendingStoryCelebration) {
          window.setTimeout(() => openPendingStoryCelebration(), 3100);
        }
        return;
      }
      if (pendingStoryCelebration) {
        window.setTimeout(() => openPendingStoryCelebration(), 120);
      }
    },
  });

  map = initMapModal(mapDialog, {
    getPlayerPos: () => controller.getPlayerPos(),
    getRemotePeers: () => remotePlayers?.getPeersList() || [],
    onFollowTrail(biome) {
      currentGuideGoal = {
        id: `trail_${biome.id}`,
        kind: 'biome',
        x: biome.x,
        z: biome.z,
        label: `${biome.emoji} ${biome.name}`,
        cardText: `Ride the mountain trail to ${biome.emoji} ${biome.name}!`,
        subject: biome.subject || 'math',
        biomeId: biome.id,
      };
      controller.setGuideTarget({ x: biome.x, z: biome.z, label: `${biome.emoji} ${biome.name}` });
      controller.summonGuide(18.0, { face: true });
      hud.showBubble(`🧭 Follow the mountain trail to ${biome.emoji} ${biome.name}!`);
      hud.setStatus(`Following trail to ${biome.emoji} ${biome.name} — mount up with Ride!`);
      hud.render();
    },
    onTravel(biome) {
      controller.teleportTo(biome.x, biome.z + 5.0);
      hud.showBubble(`${biome.emoji} Welcome to ${biome.name}!`);
      if (biome.subject) {
        hud.setStatus(`Near ${biome.emoji} ${biome.name} — tap the glowing crystal to quest!`);
      } else {
        hud.setStatus('');
      }
    },
    onLaunchBiomeQuest(biome) {
      openQuestWithBriefing({
        biomeId: biome.id,
        subject: biome.subject || 'math',
        title: `Unlock ${biome.emoji} ${biome.name}`,
      });
    },
    onPlayMiniGame(gameId) {
      startMiniGame(gameId);
    },
    onClose() {
      updateInputState();
    },
  });

  minigamesModal = initMiniGamesModal(minigamesDialog, {
    onPlayGame(gameId) {
      startMiniGame(gameId);
    },
    onClose() {
      updateInputState();
    },
  });

  miniGameHud = initMiniGameHud(miniGameHudRoot, {
    onQuit() {
      activeMiniGameStoryChapterId = null;
      miniGames.stopGame();
      controller.setGuidePersistent(false);
      controller.hideGuide();
      miniGameHud.clear();
      if (tutorial?.isActive() && tutorialRoot) tutorialRoot.hidden = false;
      updateGuideTarget();
      hud?.render();
    },
    onReplayMelody() {
      miniGames.replayMelody();
    },
    onPlayAgain(gameId) {
      const done = new Set(gameState.getState().story?.completedChapters || []);
      const retryStoryId =
        lastMiniGameStoryChapterId && !done.has(lastMiniGameStoryChapterId)
          ? lastMiniGameStoryChapterId
          : null;
      startMiniGame(gameId, { storyChapterId: retryStoryId, skipBriefing: true });
    },
    onClaimStoryChapter() {
      openPendingStoryCelebration();
    },
    onDone() {
      activeMiniGameStoryChapterId = null;
      controller.setGuidePersistent(false);
      controller.hideGuide();
      if (tutorial?.isActive() && tutorialRoot) tutorialRoot.hidden = false;
      updateGuideTarget();
      hud?.render();
    },
  });

  cutsceneDirector = createCutsceneDirector({
    rootEl: cutsceneRoot,
    scene: sceneManager.scene,
    getTerrainHeight: sceneManager.getTerrainHeight,
    spawnBurst: sceneManager.spawnBurst,
    controller,
    avatar,
    unicorn,
    sceneManager,
    onStart() {
      updateInputState();
    },
    onEnd() {
      if (!miniGames.isActive()) {
        activeMiniGameStoryChapterId = null;
      }
      updateInputState();
      hud?.render();
    },
  });

  storyModal = initStoryModal(storyDialog, {
    onStartChapterAction(chapter) {
      startStoryChapter(chapter);
    },
    onWatchIntro() {
      cutsceneDirector.playIntro(gameState.getState(), () => {
        updateGuideTarget();
      });
    },
    onWatchChapter(ch) {
      if (ch.id === 'ch8_finale') {
        cutsceneDirector.playFinale(ch, { gemsEarned: ch.rewardGems }, gameState.getState(), () => {
          updateGuideTarget();
        });
      } else {
        cutsceneDirector.playChapterPreview(ch, gameState.getState(), () => {
          updateGuideTarget();
        });
      }
    },
    onClose(closedKind) {
      updateInputState();
      hud?.render();
      if (closedKind === 'intro' && pendingTutorialAfterIntro) {
        pendingTutorialAfterIntro = false;
        if (!gameState.getState().tutorialComplete) {
          tutorial.start();
        }
        updateGuideTarget();
      }
    },
  });

  atlas = initCurriculumAtlas(atlasDialog, {
    onLaunchTopic(topic) {
      quest.open({
        subject: topic.subject,
        topicId: topic.id,
        title: `${topic.emoji} ${topic.name}`,
      });
    },
    onClose() {
      updateInputState();
      hud.render();
    },
  });

  parent = initParentCorner(parentDialog, {
    onNameChange() {
      hud?.render();
      updateGuideTarget();
    },
    onSkyChange(skyId) {
      sceneManager.setSkyMode(skyId);
    },
    onSeasonChange(season) {
      sceneManager.setSeason(season);
      const currAv = gameState.getState().appearance?.avatar || {};
      const winterStarterCoats = new Set(['cozyTeal', 'berryParka', 'alpineBlue']);
      const summerStarterOutfits = new Set(['sunshineTee', 'meadowSundress']);
      const patch = {};
      if (season === 'sunny') {
        if (winterStarterCoats.has(currAv.outfit)) patch.outfit = 'sunshineTee';
        if (currAv.accessory === 'knitBeanie') patch.accessory = 'strawSunHat';
        if (Object.keys(patch).length > 0) {
          gameState.setAppearance('avatar', patch);
          syncEntitiesFromState();
        }
        hud?.showToast('☀️ Sunny World is on! Try Summer Outfits, Straw Hat & Shades in 🎨 Style!');
      } else {
        if (summerStarterOutfits.has(currAv.outfit)) patch.outfit = 'cozyTeal';
        if (currAv.accessory === 'strawSunHat') patch.accessory = 'knitBeanie';
        if (Object.keys(patch).length > 0) {
          gameState.setAppearance('avatar', patch);
          syncEntitiesFromState();
        }
      }
    },
    onOpenAtlas(filter = 'all') {
      atlas.open(filter);
      updateInputState();
    },
    onReplayOnboarding() {
      hudRoot.hidden = true;
      tutorial?.stop();
      renderProximityPrompt(null);
      controller.setStudioCamera(true);
      onboarding.show();
      updateInputState();
    },
    onReplayTutorial() {
      if (!gameState.getState().onboardingComplete) {
        gameState.setOption('onboardingComplete', true);
        onboarding.hide();
        controller.setStudioCamera(false);
        hudRoot.hidden = false;
        hud.render();
      }
      updateInputState();
      tutorial.restart();
      updateGuideTarget();
    },
    onOpenReset: openResetConfirm,
    onClose() {
      updateInputState();
    },
  });

  let pendingRoomRestore = getRestoredRoom();

  onboarding = initOnboardingStudio(onboardingRoot, {
    onAppearanceChange() {
      syncEntitiesFromState();
      const pos = controller.getPlayerPos();
      sceneManager.spawnBurst({ x: pos.x + 0.5, y: pos.y + 1.15, z: pos.z }, 0xfde047, 10);
    },
    onFocusChange(focusKey) {
      controller.setStudioFocus(focusKey);
      if (String(focusKey).startsWith('unicorn') && !unicorn.isParkedInStall?.()) {
        unicorn.setState('follow');
      }
    },
    onRotateSubject() {
      controller.rotateStudioSubject(Math.PI / 2);
    },
    onOpenParent() {
      parent.open();
    },
    onFinish() {
      controller.setStudioFocus('default');
      controller.setStudioCamera(false);
      hudRoot.hidden = false;
      hud.render();
      controller.triggerMagicBurst();
      const pName = gameState.getState().playerName || 'Explorer';
      const uName = gameState.getState().unicornName || 'Starlight';
      hud.showBubble(`🌈 Welcome to Unicorn Island, ${pName} & ${uName}!`);
      updateInputState();
      if (pendingRoomRestore && mpClient) {
        const target = pendingRoomRestore.room;
        const role = getRestoredRole(target);
        pendingRoomRestore = null;
        mpClient.connect(target, role);
        hud?.showToast(`🌈 Joining ${target === 'ISLAND' ? 'Public Island' : `Room ${target}`}…`);
      }
      if (!gameState.getState().story?.introSeen) {
        gameState.markStoryIntroSeen();
        cutsceneDirector.playIntro(gameState.getState(), () => {
          if (!gameState.getState().tutorialComplete) {
            tutorial.start();
          }
          updateGuideTarget();
        });
      } else if (!gameState.getState().tutorialComplete) {
        tutorial.start();
      }
      updateGuideTarget();
    },
  });

  // Live 3D Remote Players & Cloudflare Durable Object Multiplayer Sync
  remotePlayers = createRemotePlayersManager({
    scene: sceneManager.scene,
    getTerrainHeight: sceneManager.getTerrainHeight,
    spawnBurst: sceneManager.spawnBurst,
    spawnMagicPowerWave: sceneManager.spawnMagicPowerWave,
  });

  let lastLocalCtrlState = null;
  mpClient = createMultiplayerClient({
    getLocalProfile() {
      const s = gameState.getState();
      return {
        name: s.playerName || 'Explorer',
        unicornName: s.unicornName || 'Starlight',
        bondLevel: gameState.getBondLevel().level,
        appearance: s.appearance,
      };
    },
    getLocalPose() {
      const c = lastLocalCtrlState;
      const p = c?.playerPos || controller.getPlayerPos();
      return {
        pos: { x: p.x, y: p.y, z: p.z },
        yaw: c?.playerYaw || 0,
        riding: Boolean(c?.isRiding),
        moving: Boolean(c?.isMoving),
        speedRatio: Number(c?.speedRatio || 0),
        anim: c?.isRiding ? 'ride' : (c?.isMoving ? (c.speedRatio > 0.55 ? 'run' : 'walk') : 'idle'),
        grounded: c ? c.isGrounded !== false : true,
      };
    },
    onPeerJoin(peer) {
      remotePlayers.upsertPeer(peer);
      if (peer?.name) {
        hud?.showToast(`🌈 ${peer.name} & ${peer.unicornName || 'Unicorn'} joined the island!`);
      }
      if (multiplayerDialog?.open) multiplayerModal?.render();
    },
    onPeerUpdate(peer) {
      remotePlayers.upsertPeer(peer);
      if (multiplayerDialog?.open) multiplayerModal?.render();
    },
    onPeerState(id, pose) {
      remotePlayers.applyPeerState(id, pose);
    },
    onPeerEmote(id, emoji) {
      remotePlayers.showEmote(id, emoji);
    },
    onPeerPowerBurst(id) {
      remotePlayers.triggerPeerPowerBurst(id);
    },
    onCoopState(coop) {
      showScoutBeacon(coop?.activePing || null, coop?.activePingExpiresAt || 0);
      helperPad?.setActiveTheme?.(coop?.activeThemeId || null);
      hud?.render();
    },
    onPeerVote(_id, voteId) {
      spawnFloatingVoteSticker(voteId);
    },
    onPeerLeave(id) {
      const list = remotePlayers.getPeersList();
      const leaving = list.find((p) => p.id === id);
      remotePlayers.removePeer(id);
      if (leaving?.name) {
        hud?.showToast(`👋 ${leaving.name} left the island.`);
      }
      if (multiplayerDialog?.open) multiplayerModal?.render();
    },
    onStatusChange(status) {
      const showHelper = Boolean(status?.state === 'online' && status?.room !== 'ISLAND' && status?.role === 'helper');
      helperPad?.setVisible?.(showHelper);
      hud?.render();
      if (multiplayerDialog?.open) multiplayerModal?.render();
    },
  });

  multiplayerModal = initMultiplayerModal(multiplayerDialog, {
    getStatus: () => mpClient.getStatus(),
    getRemotePeers: () => remotePlayers.getPeersList(),
    onJoinRoom(code, role = 'explorer') {
      pendingRoomRestore = null;
      const clean = mpClient.connect(code, role);
      hud?.showToast(`🌈 Joining ${clean === 'ISLAND' ? 'Public Island' : `Room ${clean}`}…`);
    },
    onLeaveRoom() {
      pendingRoomRestore = null;
      mpClient.disconnect();
      remotePlayers.clearAll();
      showScoutBeacon(null);
      helperPad?.setVisible?.(false);
      hud?.showToast('🦄 Switched back to Solo mode.');
    },
    onTeleportToPeer(peer) {
      if (!peer) return;
      controller.teleportTo(peer.x + 1.6, peer.z + 1.2);
      hud?.showBubble(`✨ Teleported next to ${peer.name}!`);
    },
    onSendEmote(emoji) {
      mpClient.sendEmote(emoji);
      const label = EMOTE_LABELS[emoji] || '';
      hud?.showBubble(label ? `${emoji} ${label}` : emoji);
    },
    onNotify(msg) {
      hud?.showToast(msg);
    },
    onClose() {
      updateInputState();
      hud?.render();
    },
  });

  // Auto-restore room & role from URL ?room=CODE, sessionStorage, or localStorage once onboarding is complete
  if (pendingRoomRestore && gameState.getState().onboardingComplete) {
    const target = pendingRoomRestore.room;
    const src = pendingRoomRestore.source;
    const role = getRestoredRole(target);
    pendingRoomRestore = null;
    mpClient.connect(target, role);
    const verb = src === 'url' ? 'Joining' : 'Reconnecting to';
    hud?.showToast(`🌈 ${verb} ${target === 'ISLAND' ? 'Public Island' : `Room ${target}`}…`);
  }

  // Subscribe UI to state updates
  gameState.subscribe((state, reason) => {
    if (reason === 'option:skyMode') {
      sceneManager.setSkyMode(state.skyMode);
    }
    if (reason === 'option:worldSeason') {
      sceneManager.setSeason(state.worldSeason);
    }
    if (reason === 'festival-complete') {
      playSound('levelup');
      controller.triggerPowerUpCelebration();
      stableSlots.syncFromState(state.parkedStables);
      hud?.showToast('🎉 Festival Day Complete! +40 Bonus Gems!');
    }
    if (reason === 'unicorn-swap' || reason === 'unicorn-adopted' || reason === 'reset') {
      stableSlots.syncFromState(state.parkedStables);
    }
    if (hud && !hudRoot.hidden && reason !== 'care-decay') {
      hud.render();
    }
  });

  // Show Onboarding or Live World HUD based on saved state
  if (initialState.onboardingComplete) {
    controller.setStudioCamera(false);
    hudRoot.hidden = false;
    onboardingRoot.hidden = true;
    hud.render();
    if (!initialState.tutorialComplete) {
      tutorial.start();
    }
    updateGuideTarget();
    const bootDone = getFestivalStampCount(gameState.getSessionFestival());
    hud.showToast(`🎪 Festival Day (${bootDone}/6) ready! Tap 🎪 Play 3D! or ✨ Runway to jump right in!`);
  } else {
    controller.setStudioCamera(true);
    hudRoot.hidden = true;
    onboarding.show();
  }
  updateInputState();

  // Window & iOS visualViewport resize listeners
  window.addEventListener('resize', () => sceneManager.resize());
  window.visualViewport?.addEventListener('resize', () => sceneManager.resize());
  window.addEventListener('orientationchange', () => window.setTimeout(() => sceneManager.resize(), 120));

  // Main Animation Loop (clamping dt <= 0.05)
  let lastTime = null;
  let elapsed = 0;
  let towerHudSec = -1;
  let lastGuideVisible = false;
  let lastMiniGameActive = false;
  const saddleTmpVec = new THREE.Vector3();

  function animate(now) {
    requestAnimationFrame(animate);
    let dt = 0.016;
    if (lastTime !== null) {
      dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    }
    lastTime = now;

    const ctxLostNow = Boolean(sceneManager?.isContextLost?.());
    if (!isPaused && !ctxLostNow) {
      elapsed += dt;
      if (gameState.getState().onboardingComplete && !anyModalOpen()) {
        careDecayAccum += dt;
        if (careDecayAccum >= 18) {
          careDecayAccum = 0;
          if (gameState.tickCareDecay(isRiding) && !hudRoot.hidden) {
            hud.render();
          }
        }
      }
    }

    if (ctxLostNow) return;

    cutsceneDirector?.update(isPaused ? 0 : dt, elapsed);
    const ctrl = controller.update(isPaused ? 0 : dt, elapsed);
    lastLocalCtrlState = ctrl;
    if (!isPaused) {
      remotePlayers?.update(dt, elapsed);
      mpClient?.tick(dt);
      obbyGates?.update(dt, ctrl.studioMode ? null : ctrl.playerPos, ctrl.isRiding, controller.applyImpulse);
      cluePedestals?.update(dt, ctrl.studioMode ? null : ctrl.playerPos, controller.applyImpulse);
      doorRunObby?.update(dt, ctrl.studioMode ? null : ctrl.playerPos, ctrl.isRiding, controller.applyImpulse);
      towerObby?.update(dt, elapsed, ctrl.studioMode ? null : ctrl.playerPos, controller);
      if (towerObby?.isActive?.()) {
        const snap = towerObby.getHudSnapshot();
        if (snap.elapsedSec !== towerHudSec && !questDialog?.open) {
          towerHudSec = snap.elapsedSec;
          diegeticBanner?.showTowerStatus?.({
            stage: snap.stage,
            checkpoint: snap.checkpoint,
            elapsedSec: snap.elapsedSec,
            onRespawn: () => towerObby.respawnAtCheckpoint(controller),
          });
        }
      } else {
        towerHudSec = -1;
      }
      stableSlots.update(ctrl.studioMode ? null : ctrl.playerPos);
      if (poseTimer > 0) poseTimer = Math.max(0, poseTimer - dt);
      runwayShow?.update(dt, ctrl.studioMode ? null : ctrl.playerPos, {
        moving: ctrl.isMoving,
        grounded: ctrl.isGrounded,
        posing: poseTimer > 0,
      });

      if (scoutBeaconMesh.visible) {
        if (activeBeaconExpiresAt && Date.now() > activeBeaconExpiresAt) {
          scoutBeaconMesh.visible = false;
        } else {
          const pulse = 1 + Math.sin(elapsed * 5.0) * 0.14;
          scoutBeaconMesh.scale.setScalar(pulse);
        }
      }

      for (let i = floatingVotes.length - 1; i >= 0; i--) {
        const fv = floatingVotes[i];
        fv.life -= dt;
        fv.sprite.position.y += dt * 0.85;
        fv.mat.opacity = Math.max(0, fv.life / fv.maxLife);
        if (fv.life <= 0) {
          sceneManager.scene.remove(fv.sprite);
          fv.tex.dispose();
          fv.mat.dispose();
          floatingVotes.splice(i, 1);
        }
      }
    }
    if (!isPaused && isRiding && ctrl.movedDelta > 0 && !anyModalOpen()) {
      rideDistAccum += ctrl.movedDelta;
      if (rideDistAccum >= 20) {
        rideDistAccum -= 20;
        if (gameState.drainCareForActivity('ride') && !hudRoot.hidden) {
          hud.render();
        }
      }
    }
    if (ctrl.movedDelta > 0 && tutorial?.isActive()) {
      tutorial.notifyMove(ctrl.movedDelta);
    }
    const mg = miniGames.update(isPaused ? 0 : dt, elapsed, ctrl.studioMode ? null : ctrl.playerPos, controller);
    if (mg.finishedResult) {
      controller.setGuidePersistent(false);
      controller.hideGuide();
      const rec = gameState.recordMiniGameResult(mg.finishedResult.gameId, {
        score: mg.finishedResult.score || 0,
        timeSec: mg.finishedResult.timeSec ?? null,
        won: Boolean(mg.finishedResult.won),
        gems: mg.finishedResult.gems || 15,
      });
      playSound('levelup');
      controller.triggerMagicBurst();
      const finishedStoryChId = activeMiniGameStoryChapterId;
      activeMiniGameStoryChapterId = null;
      const storyCleared = checkStoryProgression({
        storyChapterId: finishedStoryChId,
        run: {
          kind: 'minigame',
          gameId: mg.finishedResult.gameId,
          score: mg.finishedResult.score || 0,
          won: Boolean(mg.finishedResult.won),
          timeSec: mg.finishedResult.timeSec ?? null,
        },
        fromMiniGame: true,
      });
      miniGameHud.showVictory({
        ...mg.finishedResult,
        gemsEarned: rec.gemsEarned,
        isNewBest: rec.isNewBest,
        storyChapterCleared: storyCleared,
      });
      updateGuideTarget(storyCleared ? { resetToStory: true } : undefined);
      hud?.render();
    } else if (mg.active) {
      if (mg.guideOverride) controller.setGuideTarget(mg.guideOverride);
      miniGameHud.update(mg.hudSnapshot);
    }
    renderProximityPrompt(mg.active ? null : ctrl.nearbyInteractable);
    renderFairyEdgeHint(ctrl.fairyScreenHint);
    if (ctrl.guideVisible !== lastGuideVisible) {
      lastGuideVisible = ctrl.guideVisible;
      hud?.render();
    }

    const mgActiveNow = Boolean(miniGameHudRoot && !miniGameHudRoot.hidden);
    if (mgActiveNow !== lastMiniGameActive) {
      lastMiniGameActive = mgActiveNow;
      document.body.classList.toggle('is-minigame-active', mgActiveNow);
    }

    unicorn.update(isPaused ? 0 : dt, elapsed, {
      playerPos: ctrl.studioMode ? null : ctrl.playerPos,
      playerYaw: ctrl.playerYaw,
      isMoving: ctrl.studioMode ? false : ctrl.isMoving,
      isRiding: ctrl.isRiding,
      speedRatio: ctrl.studioMode ? 0 : ctrl.speedRatio,
      moveSpeed: ctrl.studioMode ? 0 : ctrl.currentSpeed,
      turnBank: ctrl.studioMode ? 0 : ctrl.turnBank,
      slopePitch: ctrl.studioMode ? 0 : ctrl.slopePitch,
      isGrounded: ctrl.isGrounded,
      velocityY: ctrl.velocityY,
      landingDip: ctrl.landingDip,
      studioMode: ctrl.studioMode,
      careState: gameState.getState().care,
      getTerrainHeight: (ux, uz) =>
        (doorRunObby?.isActive?.() || runwayShow?.isActive?.()
          ? controller.getSupportHeight(ux, uz, ctrl.playerPos.y)
          : sceneManager.getTerrainHeight(ux, uz)),
      colliders: sceneManager.biomes.colliders,
      resolveCollisions: controller.resolveCollisions,
      stableInfo: sceneManager.biomes.stableInfo,
      activeApple: ctrl.studioMode ? null : activeApple,
      onEatApple(eatenId) {
        if (activeApple && activeApple.id === eatenId) {
          sceneManager.biomes.removeApple(eatenId);
          activeApple = null;
        }
        playSound('munch');
        const hp = unicorn.getHeadWorldPos();
        sceneManager.spawnBurst(hp, 0xfb7185, 14);
        sceneManager.spawnBurst(hp, 0xfde047, 10);
      },
    });

    // Lock rider cleanly onto Starlight's animated saddle anchor when riding
    if (avatar?.group) {
      if (ctrl.isRiding && !ctrl.studioMode && !cutsceneDirector?.isPlaying() && unicorn.getSaddleWorldPos) {
        unicorn.getSaddleWorldPos(saddleTmpVec);
        avatar.group.position.copy(saddleTmpVec);
        avatar.group.rotation.order = 'YXZ';
        avatar.group.rotation.y = ctrl.playerYaw;
        avatar.group.rotation.x = ctrl.slopePitch * 0.45;
        avatar.group.rotation.z = ctrl.turnBank * 0.85;
      } else if (!ctrl.isRiding || ctrl.studioMode || cutsceneDirector?.isPlaying()) {
        avatar.group.rotation.x = 0;
        avatar.group.rotation.z = 0;
      }
    }

    sceneManager.renderFrame(dt, elapsed, gameState.getState().unlockedBiomes, ctrl.playerPos);
  }

  // Compile shaders & paint Frame 1 immediately before dismissing splash
  const tFirstFrameStart = performance.now();
  controller.update(0.016, 0);
  unicorn.update(0.016, 0, {
    playerPos: null,
    playerYaw: 0,
    isMoving: false,
    isRiding: false,
    careState: gameState.getState().care,
    getTerrainHeight: sceneManager.getTerrainHeight,
    activeApple: null,
  });
  sceneManager.renderFrame(0.016, 0, gameState.getState().unlockedBiomes);
  const firstFrameMs = Math.round(performance.now() - tFirstFrameStart);
  const totalBootMs = Math.round(performance.now() - tBootStart);

  if (bootSplash) {
    bootSplash.classList.add('is-hidden');
    window.setTimeout(() => bootSplash.remove(), 300);
  }

  requestAnimationFrame(animate);

  // Clean debug handle for smoke testing
  window.UnicornApp = {
    bootMetrics: { sceneBuildMs, firstFrameMs, totalBootMs },
    deviceProfile,
    sceneManager,
    controller,
    miniGames,
    obbyGates,
    cluePedestals,
    stableSlots,
    runwayShow,
    runwayDressUp,
    doorRunObby,
    towerObby,
    startRunwayDressUp,
    startRunwayFinale,
    startTowerObby,
    diegeticBanner,
    helperPad,
    startFestivalStation,
    minigamesModal,
    storyModal,
    cutsceneDirector,
    mpClient,
    remotePlayers,
    multiplayerModal,
    avatar,
    unicorn,
    state: gameState,
    hud,
    touchControls,
    tutorial,
    customizer,
    quest,
    map,
    atlas,
    parent,
    onboarding,
    openResetConfirm,
  };
}

requestAnimationFrame(() => bootstrap());
