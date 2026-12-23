/* =====================================================================
   Unicorn Island 3D — Live In-Engine 3D Story Cutscene Director
   Flies the real Three.js camera across island landmarks, animates a
   glowing 3D Aurora Shard prop with fireworks bursts, and renders
   kid-friendly cinema letterbox bars with Read-Aloud & Skip/Next.
   Exports: createCutsceneDirector(opts)
   ===================================================================== */

import * as THREE from 'three';
import { formatStoryText, INTRO_SHOTS, FINALE_OUTRO_SHOT } from '../data/story.js';
import { playSound, playVoiceClip, stopVoiceClip, preloadVoiceClip, stopSpeaking } from '../audio/sound.js';

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'text') node.textContent = valToStr(v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const ch of children) {
    if (ch == null || ch === false) continue;
    node.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
  }
  return node;
}

function valToStr(v) {
  return String(v);
}

function easeInOut(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function lerpVec(a, b, t, out) {
  out.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
  return out;
}

const LANDMARK_SHOTS = {
  academy: {
    posFrom: { x: 6.8, y: 4.8, z: 9.5 },
    posTo: { x: 4.2, y: 3.4, z: 6.4 },
    lookAt: { x: 3.8, y: 1.9, z: 1.4 },
    burstAt: { x: 3.8, y: 2.2, z: 1.4 },
    burstColor: 0xfde047,
  },
  meadow: {
    posFrom: { x: -42.0, y: 7.2, z: 44.0 },
    posTo: { x: -49.0, y: 5.2, z: 43.0 },
    lookAt: { x: -54.0, y: 3.2, z: 34.0 },
    burstAt: { x: -54.0, y: 4.2, z: 34.0 },
    burstColor: 0xf59e0b,
  },
  melody: {
    posFrom: { x: 29.0, y: 6.5, z: 5.5 },
    posTo: { x: 26.5, y: 4.8, z: 2.8 },
    lookAt: { x: 22.0, y: 2.4, z: -3.0 },
    burstAt: { x: 22.0, y: 3.0, z: -3.0 },
    burstColor: 0x14b8a6,
  },
  woods: {
    posFrom: { x: 44.0, y: 8.0, z: 36.0 },
    posTo: { x: 49.5, y: 6.2, z: 33.5 },
    lookAt: { x: 56.0, y: 4.2, z: 28.0 },
    burstAt: { x: 56.0, y: 5.0, z: 28.0 },
    burstColor: 0x10b981,
  },
  race: {
    posFrom: { x: 12.0, y: 7.8, z: 42.0 },
    posTo: { x: 5.0, y: 5.8, z: 38.0 },
    lookAt: { x: 0, y: 2.6, z: 30.0 },
    burstAt: { x: 0, y: 3.6, z: 30.0 },
    burstColor: 0xec4899,
  },
  tinker: {
    posFrom: { x: -55.0, y: 9.2, z: -4.5 },
    posTo: { x: -61.0, y: 7.6, z: -7.5 },
    lookAt: { x: -68.0, y: 5.8, z: -14.0 },
    burstAt: { x: -68.0, y: 6.6, z: -14.0 },
    burstColor: 0xf97316,
  },
  glacier: {
    posFrom: { x: -33.0, y: 12.0, z: -51.0 },
    posTo: { x: -40.5, y: 9.8, z: -53.0 },
    lookAt: { x: -44.2, y: 7.6, z: -63.5 },
    burstAt: { x: -44.0, y: 8.4, z: -62.0 },
    burstColor: 0x38bdf8,
  },
  glade: {
    posFrom: { x: 56.5, y: 9.8, z: -7.0 },
    posTo: { x: 61.5, y: 8.0, z: -8.5 },
    lookAt: { x: 68.0, y: 6.2, z: -16.0 },
    burstAt: { x: 68.0, y: 7.0, z: -16.0 },
    burstColor: 0x14b8a6,
  },
  summit: {
    posFrom: { x: 32.0, y: 15.6, z: -52.0 },
    posTo: { x: 39.0, y: 13.4, z: -54.0 },
    lookAt: { x: 44.0, y: 10.8, z: -64.0 },
    burstAt: { x: 44.0, y: 11.8, z: -64.0 },
    burstColor: 0xec4899,
  },
  hoops: {
    posFrom: { x: -24.0, y: 8.8, z: 36.0 },
    posTo: { x: -30.5, y: 6.8, z: 33.5 },
    lookAt: { x: -36.0, y: 3.6, z: 29.0 },
    burstAt: { x: -36.0, y: 4.5, z: 29.0 },
    burstColor: 0x8b5cf6,
  },
  stars: {
    posFrom: { x: 10.5, y: 10.2, z: -26.0 },
    posTo: { x: 4.0, y: 7.8, z: -29.0 },
    lookAt: { x: 0, y: 4.8, z: -38.0 },
    burstAt: { x: 0, y: 8.0, z: -38.0 },
    burstColor: 0x38bdf8,
  },
  flowers: {
    posFrom: { x: 8.5, y: 6.4, z: 26.0 },
    posTo: { x: 14.5, y: 4.8, z: 24.5 },
    lookAt: { x: 18.0, y: 2.2, z: 19.0 },
    burstAt: { x: 18.0, y: 3.0, z: 19.0 },
    burstColor: 0xec4899,
  },
  bond: {
    posFrom: { x: 5.0, y: 4.2, z: 4.2 },
    posTo: { x: -3.8, y: 3.8, z: 3.6 },
    lookAt: { x: 0, y: 2.1, z: -2.2 },
    burstAt: { x: 0, y: 3.0, z: -2.2 },
    burstColor: 0xa855f7,
  },
  finale: {
    posFrom: { x: 5.5, y: 4.6, z: 4.5 },
    posTo: { x: -3.5, y: 4.2, z: 3.8 },
    lookAt: { x: 0, y: 2.2, z: -2.2 },
    burstAt: { x: 0, y: 3.2, z: -2.2 },
    burstColor: 0xa855f7,
  },
};

function getLandmarkKeyForChapter(chapter) {
  if (!chapter?.target) return 'academy';
  if (chapter.target.kind === 'minigame') return chapter.target.gameId || 'melody';
  if (chapter.target.kind === 'biome') return chapter.target.biomeId || 'woods';
  if (chapter.target.kind === 'finale') return 'finale';
  return 'academy';
}

export function createCutsceneDirector({
  rootEl,
  scene,
  getTerrainHeight = () => 1.2,
  spawnBurst,
  controller,
  avatar,
  unicorn,
  sceneManager,
  onStart,
  onEnd,
}) {
  // Reusable 3D Glowing Aurora Shard prop hovering above the rider & Starlight
  const shardGroup = new THREE.Group();
  shardGroup.name = 'CutsceneAuroraShard';
  const shardCoreGeo = new THREE.OctahedronGeometry(0.42, 0);
  const shardCoreMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.9,
    roughness: 0.14,
    metalness: 0.35,
  });
  const shardCore = new THREE.Mesh(shardCoreGeo, shardCoreMat);
  const shardHaloGeo = new THREE.TorusGeometry(0.62, 0.055, 8, 28);
  const shardHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.85,
  });
  const shardHalo = new THREE.Mesh(shardHaloGeo, shardHaloMat);
  shardGroup.add(shardCore, shardHalo);
  shardGroup.visible = false;
  scene?.add(shardGroup);

  const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  let playing = false;
  let cancellable = false;
  let shots = [];
  let shotIdx = 0;
  let shotTime = 0;
  let burstTimer = 0;
  let sceneTitle = '';
  let onCompleteCb = null;
  let voiceState = 'idle'; // 'idle' | 'speaking' | 'blocked'
  let voiceBtnEl = null;

  function updateVoiceBtn() {
    if (!voiceBtnEl) return;
    if (voiceState === 'speaking') {
      voiceBtnEl.textContent = '🔊 Speaking…';
      voiceBtnEl.classList.add('is-speaking');
    } else if (voiceState === 'blocked') {
      voiceBtnEl.textContent = '🔊 Play Voice';
      voiceBtnEl.classList.remove('is-speaking');
    } else {
      voiceBtnEl.textContent = '🔊 Replay';
      voiceBtnEl.classList.remove('is-speaking');
    }
  }

  function triggerShotVoice(shot) {
    if (!shot) return;
    voiceState = 'idle';
    updateVoiceBtn();
    playVoiceClip(shot.voiceId, shot.text, {
      onStart() {
        voiceState = 'speaking';
        updateVoiceBtn();
      },
      onEnd() {
        voiceState = 'idle';
        updateVoiceBtn();
      },
      onBlocked() {
        voiceState = 'blocked';
        updateVoiceBtn();
      },
    });
  }

  function renderOverlay() {
    if (!rootEl || !playing) return;
    const shot = shots[shotIdx];
    if (!shot) return;

    rootEl.hidden = false;
    rootEl.textContent = '';

    const skipBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm cutscene-skip-btn',
      'aria-label': cancellable ? 'Close without starting mission' : 'Skip cutscene',
      text: cancellable ? '✕ Close' : 'Skip ⏭',
    });
    skipBtn.addEventListener('click', () => {
      playSound('tap');
      stop(!cancellable);
    });

    const topBar = el('div', { className: 'cutscene-bar-top' }, [
      el('span', { className: 'cutscene-title-pill', text: `🎬 ${sceneTitle}` }),
      skipBtn,
    ]);

    const dots = el('div', { className: 'cutscene-dots', 'aria-hidden': 'true' },
      shots.map((_, i) =>
        el('span', { className: `cutscene-dot${i === shotIdx ? ' is-active' : ''}` })
      )
    );

    const readBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-teal ui-btn-sm cutscene-voice-btn',
      text: '🔊 Replay',
    });
    voiceBtnEl = readBtn;
    updateVoiceBtn();
    readBtn.addEventListener('click', () => {
      playSound('tap');
      triggerShotVoice(shot);
    });

    const isLast = shotIdx >= shots.length - 1;
    const nextBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      text: isLast ? (shot.ctaLabel || '✨ Let’s Go!') : 'Next ▸',
    });
    nextBtn.addEventListener('click', () => {
      playSound(isLast ? 'go' : 'tap');
      if (isLast) {
        stop(true);
      } else {
        enterShot(shotIdx + 1, false);
      }
    });

    const actionChildren = [dots, readBtn];
    if (cancellable && isLast) {
      const notNowBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-sm',
        'aria-label': 'Back to island without starting mission',
        text: 'Not Now',
      });
      notNowBtn.addEventListener('click', () => {
        playSound('tap');
        stop(false);
      });
      actionChildren.push(notNowBtn);
    }
    actionChildren.push(nextBtn);

    const card = el('div', { className: 'cutscene-card', role: 'dialog', 'aria-label': sceneTitle }, [
      el('div', { className: 'cutscene-card-main' }, [
        el('span', { className: 'cutscene-avatar', 'aria-hidden': 'true', text: shot.speakerEmoji || '🧚' }),
        el('div', { className: 'cutscene-copy' }, [
          el('div', { className: 'cutscene-speaker', text: shot.speaker || 'Pip the Fairy' }),
          el('p', { className: 'cutscene-text', text: shot.text }),
          shot.badge ? el('span', { className: 'mg-pill', style: { width: 'fit-content' }, text: shot.badge }) : null,
        ]),
      ]),
      el('div', { className: 'cutscene-card-actions' }, actionChildren),
    ]);

    const bottomBar = el('div', { className: 'cutscene-bar-bottom' }, [card]);
    rootEl.append(topBar, bottomBar);
  }

  function enterShot(idx, snap = false) {
    shotIdx = idx;
    shotTime = 0;
    burstTimer = 0.2;
    stopSpeaking();

    const shot = shots[shotIdx];
    if (!shot) return;

    if (shot.sound) playSound(shot.sound);
    if (shot.skyMode && sceneManager?.setSkyMode) sceneManager.setSkyMode(shot.skyMode);
    if (shot.celebrate) {
      avatar?.setAnimationState?.('celebrate');
      unicorn?.setState?.('celebrate');
    }
    if (shot.showShard) {
      const hex = new THREE.Color(shot.shardColor || '#fde047');
      shardCoreMat.color.copy(hex);
      shardCoreMat.emissive.copy(hex);
      shardGroup.visible = true;
    } else {
      shardGroup.visible = false;
    }
    if (shot.burstAt) {
      spawnBurst?.(shot.burstAt, shot.burstColor || 0xfde047, 18);
    }

    controller?.setCutsceneCamera?.(shot.posFrom, shot.lookAt, snap || Boolean(reducedMotionQuery?.matches));
    renderOverlay();
    triggerShotVoice(shot);
    if (shots[shotIdx + 1]?.voiceId) {
      preloadVoiceClip(shots[shotIdx + 1].voiceId);
    }
  }

  function startSequence(title, seqShots, onComplete = null, opts = {}) {
    if (!seqShots || !seqShots.length) return false;
    playing = true;
    cancellable = Boolean(opts.cancellable);
    sceneTitle = title;
    shots = seqShots;
    onCompleteCb = onComplete || null;
    document.body.classList.add('is-cutscene');
    onStart?.();
    enterShot(0, true);
    return true;
  }

  function stop(runCallback = true) {
    if (!playing) return;
    playing = false;
    cancellable = false;
    shots = [];
    shotIdx = 0;
    shotTime = 0;
    shardGroup.visible = false;
    voiceState = 'idle';
    voiceBtnEl = null;
    stopVoiceClip();
    stopSpeaking();
    document.body.classList.remove('is-cutscene');
    if (rootEl) {
      rootEl.hidden = true;
      rootEl.textContent = '';
    }
    controller?.clearCutsceneCamera?.();
    const cb = onCompleteCb;
    onCompleteCb = null;
    onEnd?.();
    if (runCallback && cb) cb();
  }

  function getHeroAnchor() {
    const p = controller?.getPlayerPos?.() || new THREE.Vector3(0, 1.2, 4.5);
    return { x: p.x, y: p.y, z: p.z };
  }

  function playIntro(state = {}, onComplete = null) {
    const hero = getHeroAnchor();
    const seq = [
      {
        voiceId: INTRO_SHOTS[0].id,
        speaker: INTRO_SHOTS[0].speaker,
        speakerEmoji: INTRO_SHOTS[0].speakerEmoji,
        text: INTRO_SHOTS[0].text,
        posFrom: { x: 10, y: 28.0, z: 54 },
        posTo: { x: -8, y: 22.0, z: 34 },
        lookAt: { x: 0, y: 8.5, z: -38 },
        burstAt: { x: 0, y: 12.0, z: -38 },
        burstColor: 0xf472b6,
        duration: 5.5,
        sound: 'shatter',
      },
      {
        voiceId: INTRO_SHOTS[1].id,
        speaker: INTRO_SHOTS[1].speaker,
        speakerEmoji: INTRO_SHOTS[1].speakerEmoji,
        text: INTRO_SHOTS[1].text,
        posFrom: { x: 32, y: 12.0, z: 22 },
        posTo: { x: 25, y: 8.5, z: 10 },
        lookAt: { x: 22, y: 2.5, z: -3 },
        burstAt: { x: 22, y: 3.2, z: -3 },
        burstColor: 0x38bdf8,
        duration: 5.5,
      },
      {
        voiceId: INTRO_SHOTS[2].id,
        speaker: INTRO_SHOTS[2].speaker,
        speakerEmoji: INTRO_SHOTS[2].speakerEmoji,
        text: INTRO_SHOTS[2].text,
        posFrom: { x: hero.x + 2.6, y: hero.y + 2.2, z: hero.z + 5.2 },
        posTo: { x: hero.x + 0.6, y: hero.y + 1.9, z: hero.z + 3.8 },
        lookAt: { x: hero.x + 0.4, y: hero.y + 1.15, z: hero.z },
        burstAt: { x: hero.x + 0.5, y: hero.y + 1.8, z: hero.z },
        burstColor: 0xfde047,
        duration: 5.0,
        celebrate: true,
        sound: 'go',
      },
    ];
    return startSequence('The Shattered Aurora Rainbow', seq, onComplete);
  }

  function playChapterTransition(chapter, rewardInfo, nextChapter, state = {}, onComplete = null) {
    if (!chapter) return false;
    const hero = getHeroAnchor();
    const outro = formatStoryText(chapter.outroText, state);
    const shardHex = chapter.shardColor || '#fde047';
    const seq = [
      {
        voiceId: chapter.outroVoiceId,
        speaker: chapter.speaker || 'Pip the Fairy',
        speakerEmoji: chapter.speakerEmoji || '🧚',
        text: outro,
        badge: `💎 Recovered ${chapter.shardEmoji} ${chapter.shardName}!${rewardInfo?.gemsEarned ? ` · +${rewardInfo.gemsEarned} ✨` : ''}`,
        posFrom: { x: hero.x + 2.8, y: hero.y + 2.3, z: hero.z + 4.4 },
        posTo: { x: hero.x - 2.4, y: hero.y + 2.6, z: hero.z + 4.0 },
        lookAt: { x: hero.x + 0.3, y: hero.y + 1.5, z: hero.z },
        burstAt: { x: hero.x + 0.3, y: hero.y + 2.3, z: hero.z },
        burstColor: new THREE.Color(shardHex).getHex(),
        showShard: true,
        shardColor: shardHex,
        celebrate: true,
        duration: 5.0,
        sound: 'levelup',
      },
    ];

    if (nextChapter) {
      const lmKey = getLandmarkKeyForChapter(nextChapter);
      const lm = LANDMARK_SHOTS[lmKey] || LANDMARK_SHOTS.academy;
      seq.push({
        voiceId: nextChapter.introVoiceId,
        speaker: nextChapter.speaker || 'Pip the Fairy',
        speakerEmoji: nextChapter.speakerEmoji || '🧚',
        text: formatStoryText(nextChapter.introText, state),
        badge: `🎯 Next: ${nextChapter.goalLabel}`,
        posFrom: lm.posFrom,
        posTo: lm.posTo,
        lookAt: lm.lookAt,
        burstAt: lm.burstAt,
        burstColor: lm.burstColor,
        duration: 5.5,
      });
    }
    return startSequence(chapter.title, seq, onComplete);
  }

  function playChapterPreview(chapter, state = {}, onComplete = null, opts = {}) {
    if (!chapter) return false;
    const lmKey = getLandmarkKeyForChapter(chapter);
    const lm = LANDMARK_SHOTS[lmKey] || LANDMARK_SHOTS.academy;
    return startSequence(
      chapter.title,
      [
        {
          voiceId: chapter.introVoiceId,
          speaker: chapter.speaker || 'Pip the Fairy',
          speakerEmoji: chapter.speakerEmoji || '🧚',
          text: formatStoryText(chapter.introText, state),
          badge: opts.badge || `🎯 ${chapter.goalLabel}`,
          ctaLabel: opts.ctaLabel || '✨ Let’s Go!',
          posFrom: lm.posFrom,
          posTo: lm.posTo,
          lookAt: lm.lookAt,
          burstAt: lm.burstAt,
          burstColor: lm.burstColor,
          duration: 5.5,
        },
      ],
      onComplete,
      { cancellable: Boolean(opts.cancellable) }
    );
  }

  function playMissionBriefing(briefing, state = {}, onComplete = null, opts = {}) {
    if (!briefing) return false;
    const lm = LANDMARK_SHOTS[briefing.landmarkKey] || LANDMARK_SHOTS.academy;
    return startSequence(
      briefing.title,
      [
        {
          voiceId: briefing.voiceId,
          speaker: briefing.speaker || 'Pip the Fairy',
          speakerEmoji: briefing.speakerEmoji || '🧚',
          text: formatStoryText(briefing.text, state),
          badge: opts.badge || briefing.incentiveBadge,
          ctaLabel: opts.ctaLabel || '✨ Start Mission!',
          posFrom: lm.posFrom,
          posTo: lm.posTo,
          lookAt: lm.lookAt,
          burstAt: lm.burstAt,
          burstColor: lm.burstColor,
          duration: 7.5,
          sound: 'shatter',
        },
      ],
      onComplete,
      { cancellable: opts.cancellable !== false }
    );
  }

  function playFinale(chapter, rewardInfo, state = {}, onComplete = null) {
    const hero = getHeroAnchor();
    const outro = formatStoryText(
      chapter?.outroText || 'The Aurora Rainbow is restored! You saved Unicorn Island!',
      state
    );
    const seq = [
      {
        voiceId: chapter?.outroVoiceId || 'ch8_outro',
        speaker: 'Pip the Fairy',
        speakerEmoji: '🧚',
        text: outro,
        badge: `👑 All 8 Sapphires Restored! · +${rewardInfo?.gemsEarned || 50} ✨ · 🦋 Aurora Tattoo!`,
        posFrom: { x: hero.x + 2.8, y: hero.y + 1.8, z: hero.z + 3.8 },
        posTo: { x: hero.x - 2.6, y: hero.y + 2.2, z: hero.z + 3.6 },
        lookAt: { x: hero.x + 0.4, y: hero.y + 1.15, z: hero.z },
        burstAt: { x: hero.x + 0.4, y: hero.y + 2.4, z: hero.z },
        burstColor: 0x2dd4bf,
        showShard: true,
        shardColor: '#a855f7',
        skyMode: 'aurora',
        celebrate: true,
        duration: 5.5,
        sound: 'levelup',
      },
      {
        voiceId: FINALE_OUTRO_SHOT.id,
        speaker: FINALE_OUTRO_SHOT.speaker,
        speakerEmoji: FINALE_OUTRO_SHOT.speakerEmoji,
        text: FINALE_OUTRO_SHOT.text,
        badge: '🎉 Aurora Festival Unlocked!',
        posFrom: { x: 0, y: 14, z: 24 },
        posTo: { x: 6, y: 12, z: 18 },
        lookAt: { x: 0, y: 8, z: -12 },
        burstAt: { x: 0, y: 10, z: -12 },
        burstColor: 0xfde047,
        skyMode: 'aurora',
        duration: 6.0,
        sound: 'go',
      },
    ];
    return startSequence('The Grand Aurora Finale', seq, onComplete);
  }

  function update(dt, elapsed) {
    if (!playing) return;
    const shot = shots[shotIdx];
    if (!shot) return;

    shotTime += dt;
    const reduced = Boolean(reducedMotionQuery?.matches);
    const t = reduced ? 1 : easeInOut(Math.min(1, shotTime / Math.max(1, shot.duration || 5)));

    lerpVec(shot.posFrom, shot.posTo, t, tmpPos);
    tmpLook.set(shot.lookAt.x, shot.lookAt.y, shot.lookAt.z);
    // Keep camera safely above mountain slopes & snow hills
    const minY = getTerrainHeight(tmpPos.x, tmpPos.z) + 1.8;
    if (tmpPos.y < minY) tmpPos.y = minY;
    controller?.setCutsceneCamera?.(tmpPos, tmpLook, false);

    if (shardGroup.visible) {
      const hero = getHeroAnchor();
      const rise = Math.min(1.6, shotTime * 0.35);
      shardGroup.position.set(
        hero.x + 0.35,
        hero.y + 2.0 + rise + Math.sin(elapsed * 4) * 0.14,
        hero.z
      );
      shardCore.rotation.y = elapsed * 2.4;
      shardHalo.rotation.x = Math.PI / 2 + Math.sin(elapsed * 2.2) * 0.28;
      shardHalo.rotation.z = -elapsed * 1.8;
    }

    burstTimer -= dt;
    if (burstTimer <= 0 && shot.burstAt && !reduced) {
      burstTimer = 1.45;
      spawnBurst?.(shot.burstAt, shot.burstColor || 0xfde047, 10);
    }
  }

  function onKeyDown(e) {
    if (!playing || e.key !== 'Escape') return;
    e.preventDefault();
    playSound('tap');
    stop(!cancellable);
  }
  window.addEventListener('keydown', onKeyDown);

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    stop(false);
    if (shardGroup.parent) shardGroup.parent.remove(shardGroup);
    shardCoreGeo.dispose();
    shardCoreMat.dispose();
    shardHaloGeo.dispose();
    shardHaloMat.dispose();
  }

  return {
    playIntro,
    playChapterTransition,
    playChapterPreview,
    playMissionBriefing,
    playFinale,
    stop,
    isPlaying: () => playing,
    update,
    dispose,
  };
}
