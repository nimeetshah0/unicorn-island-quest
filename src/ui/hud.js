/* =====================================================================
   Unicorn Island 3D — Minimal Frosted-Glass Open-World HUD
   Pointer-events pass-through wrapper with >=48px kid-friendly buttons.
   ===================================================================== */

import { BIOMES } from '../data/catalog.js';
import { getThemeById } from '../data/coopPresets.js';
import { FESTIVAL_SUBJECT_IDS, getFestivalStampCount } from '../state/festivalLoop.js';
import { getState, getBondLevel, getSessionFestival, isBiomeUnlocked } from '../state/gameState.js';
import { playSound, speakText } from '../audio/sound.js';

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === undefined || val === null || val === false) continue;
    if (key === 'className') {
      node.className = val;
    } else if (key === 'style' && typeof val === 'object') {
      Object.assign(node.style, val);
    } else if (key === 'dataset' && typeof val === 'object') {
      Object.assign(node.dataset, val);
    } else if (key === 'text') {
      node.textContent = val;
    } else {
      node.setAttribute(key, val === true ? '' : String(val));
    }
  }
  for (const child of children) {
    if (child == null || child === false) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

export function initHud(rootEl, callbacks = {}) {
  let isPaused = false;
  let isRiding = false;
  let statusText = '';
  let bubbleText = '';
  let bubbleTimer = null;

  function getCompassGoal(state, bond) {
    if (statusText) return statusText;

    const activeGoal = callbacks.getGuideGoal?.();
    if (activeGoal?.cardText) return activeGoal.cardText;

    const lockedNext = BIOMES.find((b) => !b.alwaysOpen && !isBiomeUnlocked(b.id));
    const unlockedQuestBiome = BIOMES.find((b) => b.subject && isBiomeUnlocked(b.id));
    if (state.questsCompleted === 0 && unlockedQuestBiome) {
      return `Head to ${unlockedQuestBiome.emoji} ${unlockedQuestBiome.name} to solve your first crystal!`;
    }
    if (lockedNext) {
      const needBond = lockedNext.unlockRule?.bondLevel || 2;
      const needQuests = lockedNext.unlockRule?.questsCompleted || 2;
      return `Next land: ${lockedNext.emoji} ${lockedNext.name} (Bond Lv ${needBond} or ${needQuests} quests)`;
    }
    return `All lands open! Bond Lv ${bond.level} · ${bond.title}`;
  }

  function showToast(text) {
    const stack = document.getElementById('toast-stack');
    if (!stack || !text) return;
    const toast = el('div', { className: 'toast', text });
    stack.appendChild(toast);
    const announcer = document.getElementById('sr-announcer');
    if (announcer) announcer.textContent = text;
    window.setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  function showBubble(text) {
    if (!text) return;
    bubbleText = text;
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    render();
    bubbleTimer = window.setTimeout(() => {
      bubbleText = '';
      render();
    }, 4500);
  }

  function setStatus(text) {
    statusText = text || '';
    render();
  }

  function renderCareBar(emoji, label, meterKey, value, isDone = false) {
    const pct = Math.max(0, Math.min(100, Math.round(value)));
    const isLow = pct < 50;
    return el('div', {
      className: `care-row${isLow ? ' is-low' : ''}`,
      title: `${label}: ${pct}%${isDone ? ' ✓ Done' : ''}`,
    }, [
      el('span', { 'aria-hidden': 'true', text: emoji }),
      el('div', {
        className: 'care-track',
        role: 'progressbar',
        'aria-label': label,
        'aria-valuemin': '0',
        'aria-valuemax': '100',
        'aria-valuenow': String(pct),
      }, [
        el('div', {
          className: 'care-fill',
          dataset: { meter: meterKey },
          style: { width: `${pct}%` },
        }),
      ]),
      el('span', { style: { textAlign: 'right' }, text: `${pct}%` }),
      el('span', {
        className: `care-check${isDone ? ' is-done' : ''}`,
        'aria-label': isDone ? `${label} cared for` : `${label} still needed`,
        text: isDone ? '✓' : '○',
      }),
    ]);
  }

  function render() {
    if (!rootEl) return;
    const state = getState();
    const bond = getBondLevel();
    const bondPct = Math.round(bond.progress * 100);
    const compassMsg = getCompassGoal(state, bond);

    rootEl.textContent = '';

    // ── Top Bar ────────────────────────────────────────────────────────
    const explorerBadge = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minHeight: '42px', padding: '0 12px', fontSize: '0.88rem' },
      title: 'Change your name or unicorn’s name',
      'aria-label': 'Change explorer or unicorn name',
      text: `👧 ${state.playerName || 'Explorer'} ✏️`,
    });
    explorerBadge.addEventListener('click', () => {
      playSound('tap');
      callbacks.onEditNames?.();
    });

    const gemBadge = el('span', {
      className: 'hud-badge',
      'aria-label': `${state.gems} Gems`,
      text: `✨ ${state.gems}`,
    });

    const bondLevelBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minHeight: '34px', padding: '0 8px', fontSize: '0.84rem', border: 'none', background: 'transparent', boxShadow: 'none' },
      title: 'Tap to see your unicorn magic power burst!',
      'aria-label': `Bond level ${bond.level} — trigger magic power burst`,
      text: `🌈 Lv ${bond.level}`,
    });
    bondLevelBtn.addEventListener('click', () => {
      callbacks.onShowUnicornPower?.();
    });

    const bondChildren = [
      bondLevelBtn,
      el('div', {
        className: 'bond-track',
        role: 'progressbar',
        'aria-label': `Bond level ${bond.level} of 7`,
        'aria-valuemin': '0',
        'aria-valuemax': '100',
        'aria-valuenow': String(bondPct),
      }, [
        el('div', { className: 'bond-fill', style: { width: `${bondPct}%` } }),
      ]),
    ];

    if (bond.nextLevel) {
      const bondUpBtn = el('button', {
        type: 'button',
        className: `ui-btn ui-btn-sm bond-up-btn${bond.careReady ? ' ui-btn-primary' : ''}`,
        style: { minHeight: '36px', padding: '0 10px', fontSize: '0.82rem' },
        title: bond.careReady
          ? `Start ${bond.nextLevel.missionTitle}`
          : `Care needed: ${bond.missingCare.join(', ')}`,
        text: bond.careReady ? '⬆️ Bond Up!' : `🔒 Care ${bond.careDoneCount}/${bond.careTotal}`,
      });
      bondUpBtn.addEventListener('click', () => {
        playSound('tap');
        callbacks.onStartBondMission?.();
      });
      bondChildren.push(bondUpBtn);
    }

    const bondPill = el('div', { className: 'hud-badge', style: { gap: '8px', padding: '4px 10px' } }, bondChildren);

    const soundBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-pressed': String(!state.muted),
      'aria-label': state.muted ? 'Turn sound on' : 'Turn sound off',
      text: state.muted ? '🔇' : '🔊',
    });
    soundBtn.addEventListener('click', () => {
      callbacks.onToggleSound?.();
      render();
    });

    const voiceMuted = Boolean(state.narrationMuted);
    const voiceBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-pressed': String(!voiceMuted),
      'aria-label': voiceMuted ? 'Turn voice narration on' : 'Mute voice narration',
      title: voiceMuted ? 'Voice Off (sound effects stay on)' : 'Voice On (tap to mute during FaceTime)',
      text: voiceMuted ? '🔇 Voice Off' : '🗣️ Voice',
    });
    voiceBtn.addEventListener('click', () => {
      callbacks.onToggleNarration?.();
      render();
    });

    const pauseBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      text: isPaused ? '▶️ Play' : '⏸️ Pause',
    });
    pauseBtn.addEventListener('click', () => {
      playSound('tap');
      isPaused = !isPaused;
      callbacks.onTogglePause?.(isPaused);
      render();
    });

    const parentBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      text: '☕ Grown-Ups',
    });
    parentBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenParent?.();
    });

    const storyDoneCount = state.story?.completedChapters?.length || 0;
    const storyBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm story-hud-btn',
      style: { minHeight: '42px', padding: '0 10px', fontSize: '0.82rem' },
      title: 'Open Aurora Story Journal',
      'aria-label': `Aurora Story progress ${storyDoneCount} of 8 chapters`,
      text: `📖 Story ${storyDoneCount}/8`,
    });
    storyBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenStory?.();
    });

    const mpStatus = callbacks.getMultiplayerStatus?.() || { state: 'offline', peerCount: 0 };
    const mpLabel =
      mpStatus.state === 'online'
        ? `🟢 ${mpStatus.peerCount + 1} Live`
        : mpStatus.state === 'connecting'
          ? '🟡 Joining…'
          : '👥 Friends';
    const mpBtn = el('button', {
      type: 'button',
      className: `ui-btn ui-btn-sm mp-hud-btn${mpStatus.state === 'online' ? ' is-online' : ''}`,
      style: { minHeight: '42px', padding: '0 10px', fontSize: '0.82rem' },
      title: 'Play with friends on the same map!',
      'aria-label': mpStatus.state === 'online' ? `Multiplayer online: ${mpStatus.peerCount + 1} explorers` : 'Open Friends multiplayer menu',
      text: mpLabel,
    });
    mpBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenMultiplayer?.();
    });

    const festivalCard = getSessionFestival();
    const festivalDone = getFestivalStampCount(festivalCard);
    const festivalPill = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm festival-day-pill',
      title: 'Festival Day: finish all 6 BC subjects for +40 bonus gems!',
      'aria-label': `Festival Day progress ${festivalDone} of 6 subjects`,
    }, [
      el('span', { text: `🎪 ${festivalDone}/6` }),
      el(
        'span',
        { className: 'festival-dots', 'aria-hidden': 'true' },
        FESTIVAL_SUBJECT_IDS.map((sid) =>
          el('span', { className: `festival-dot${festivalCard.stamps?.[sid] ? ' is-stamped' : ''}` })
        )
      ),
    ]);
    festivalPill.addEventListener('click', () => {
      playSound('tap');
      callbacks.onLaunchFestivalNext?.();
    });

    const activeTheme = mpStatus.coopState?.activeThemeId ? getThemeById(mpStatus.coopState.activeThemeId) : null;
    const themePill = activeTheme
      ? el('span', {
          className: 'theme-challenge-pill',
          'aria-label': `Active theme: ${activeTheme.label}`,
          text: `${activeTheme.emoji} ${activeTheme.label}`,
        })
      : null;

    const helperPresent = Boolean(
      mpStatus.state === 'online' &&
      (mpStatus.role === 'helper' || (Array.isArray(mpStatus.peers) && mpStatus.peers.some((p) => p?.role === 'helper')))
    );
    const helperPill = helperPresent
      ? el('span', { className: 'helper-active-pill', text: '🧭 Helper' })
      : null;

    const parkedCountForTop = Array.isArray(state.parkedStables) ? state.parkedStables.length : 0;
    const herdPill = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm herd-hud-pill',
      title: 'Visit the 5-stall Magic Stable to view or swap your unicorn herd!',
      'aria-label': `Stable Herd ${1 + parkedCountForTop} of 5 unicorns`,
      text: `🦄 Herd ${1 + parkedCountForTop}/5`,
    });
    herdPill.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenHerd?.();
    });

    const topLeft = el('div', { className: 'hud-pill-row' }, [
      explorerBadge,
      gemBadge,
      bondPill,
      festivalPill,
      herdPill,
      storyBtn,
      mpBtn,
      helperPill,
      themePill,
    ]);

    const topRight = el('div', { className: 'hud-pill-row' }, [
      voiceBtn,
      soundBtn,
      pauseBtn,
      parentBtn,
    ]);

    const topBar = el('div', { className: 'hud-top' }, [topLeft, topRight]);

    // ── Middle-Top Cluster: Care Mini-Bars + Quest Compass Pill ───────
    const activeUniName = state.unicornName || 'Starlight';
    const parkedCount = Array.isArray(state.parkedStables) ? state.parkedStables.length : 0;
    const herdBadge = parkedCount > 0 ? ` (${1 + parkedCount}/5)` : '';
    const careHead = el('div', {
      className: `care-panel-head${bond.careReady ? ' is-ready' : ''}`,
      text: bond.nextLevel
        ? (bond.careReady ? `✨ ${activeUniName} Ready! (4/4)${herdBadge}` : `🦄 ${activeUniName} Care · ${bond.careDoneCount}/${bond.careTotal}${herdBadge}`)
        : `🦄 ${activeUniName} Care${herdBadge}`,
    });
    const carePanel = el('div', { className: 'hud-panel care-bar-group', 'aria-label': 'Unicorn care meters' }, [
      careHead,
      renderCareBar('🍎', 'Hunger', 'hunger', state.care.hunger, bond.careStatus?.feed),
      renderCareBar('⚡', 'Energy', 'energy', state.care.energy, bond.careStatus?.rest),
      renderCareBar('🪮', 'Groom', 'sparkle', state.care.sparkle, bond.careStatus?.brush),
      renderCareBar('💖', 'Joy', 'happiness', state.care.happiness, bond.careStatus?.pet),
    ]);

    const readGoalBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minWidth: '42px', minHeight: '42px', padding: '0 8px' },
      'aria-label': 'Read goal aloud',
      text: '🔊',
    });
    readGoalBtn.addEventListener('click', () => {
      playSound('tap');
      speakText(compassMsg);
    });

    const guideOn = Boolean(callbacks.isGuideVisible?.());
    const fairyToggleBtn = el('button', {
      type: 'button',
      className: `ui-btn ui-btn-sm${guideOn ? ' ui-btn-primary' : ''}`,
      style: { minWidth: '42px', minHeight: '42px', padding: '0 8px' },
      title: 'Show or hide Pip the Guide Fairy (G)',
      'aria-label': guideOn ? 'Hide Pip the Guide Fairy' : 'Call Pip the Guide Fairy',
      'aria-pressed': String(guideOn),
      text: '🧚',
    });
    fairyToggleBtn.addEventListener('click', () => {
      callbacks.onToggleGuide?.();
    });

    const activeGoal = callbacks.getGuideGoal?.();
    const nextGuideBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minHeight: '42px', padding: '0 10px', fontSize: '0.82rem' },
      title: 'Point Pip to a different BC subject',
      'aria-label': 'Point fairy to a different BC subject',
      text: '🔀 Next',
    });
    nextGuideBtn.addEventListener('click', () => {
      callbacks.onCycleGuide?.();
    });

    const goGoalBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary ui-btn-sm',
      style: { minHeight: '42px', padding: '0 12px', fontSize: '0.85rem' },
      text:
        activeGoal?.kind === 'festival'
          ? (activeGoal.subject === 'artsPhe' ? '✨ Runway!' : '🎪 Play 3D!')
          : activeGoal?.kind === 'bondMission'
            ? '🌈 Bond!'
            : activeGoal?.kind === 'minigame'
              ? '🎮 Play!'
              : '✨ Go!',
    });
    goGoalBtn.addEventListener('click', () => {
      playSound('tap');
      if (callbacks.onLaunchGuideGoal) {
        callbacks.onLaunchGuideGoal();
      } else {
        callbacks.onStartRecommendedQuest?.();
      }
    });

    const subjectDefs = [
      { id: 'math', emoji: '🔢', label: 'Math', biomeId: 'meadow' },
      { id: 'word', emoji: '📖', label: 'ELA', biomeId: 'woods' },
      { id: 'science', emoji: '🔬', label: 'Sci', biomeId: 'glacier' },
      { id: 'world', emoji: '🌎', label: 'Social', biomeId: 'summit' },
      { id: 'adst', emoji: '🛠️', label: 'ADST', biomeId: 'tinker' },
      { id: 'artsPhe', emoji: '🎨', label: 'Arts/PHE', biomeId: 'glade' },
    ];
    const subjectRow = el('div', { className: 'subject-chip-row', 'aria-label': 'BC curriculum subjects' });
    for (const s of subjectDefs) {
      const stamped = Boolean(festivalCard.stamps?.[s.id]);
      const isRunway = s.id === 'artsPhe';
      const chip = el('button', {
        type: 'button',
        className: `subject-chip${isRunway ? ' subject-chip-runway' : ''}${stamped ? ' is-stamped' : ''}`,
        title: isRunway
          ? 'Launch the Sanctuary Plaza Dress-to-Impress Runway Finale!'
          : `Play 3D Festival Day ${s.label} challenge!`,
        text: isRunway
          ? (stamped ? '✅ Runway' : '✨ Runway')
          : `${stamped ? '✅' : s.emoji} ${s.label}`,
      });
      chip.addEventListener('click', () => {
        playSound('tap');
        callbacks.onSelectSubject?.(s.id, s.biomeId);
      });
      subjectRow.appendChild(chip);
    }
    const towerObbyBtn = el('button', {
      type: 'button',
      className: 'subject-chip subject-chip-tower',
      title: 'Climb the 4-stage Rainbow Sky-Tower Obby!',
      text: '🗼 Tower Obby',
    });
    towerObbyBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onStartTowerObby?.();
    });
    subjectRow.appendChild(towerObbyBtn);

    const flowerQuestBtn = el('button', {
      type: 'button',
      className: 'subject-chip',
      style: { borderColor: 'var(--accent-2)', color: 'var(--accent-2)' },
      title: 'Play Blossom Rush — pick 12 flowers before time runs out!',
      text: '🌸 Flower Quest',
    });
    flowerQuestBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onStartFlowerQuest?.();
    });
    subjectRow.appendChild(flowerQuestBtn);

    const allTopicsBtn = el('button', {
      type: 'button',
      className: 'subject-chip subject-chip-atlas',
      text: '📚 All 31 Topics',
    });
    allTopicsBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenAtlas?.('all');
    });
    subjectRow.appendChild(allTopicsBtn);

    const compassPill = el('div', {
      className: 'hud-panel bc-mission-card',
    }, [
      el('div', { className: 'hud-pill-row', style: { flexWrap: 'nowrap', gap: '8px' } }, [
        el('span', { style: { fontWeight: '800', fontSize: '0.86rem', flex: '1', lineHeight: '1.25' }, text: `🎯 ${compassMsg}` }),
        readGoalBtn,
        fairyToggleBtn,
        nextGuideBtn,
        goGoalBtn,
      ]),
      subjectRow,
    ]);

    const quickEmoteRow =
      mpStatus.state === 'online'
        ? el('div', { className: 'mp-emote-bar', 'aria-label': 'Quick waves to friends' }, [
            { emoji: '👋', text: 'Hi!' },
            { emoji: '❤️', text: 'Yay!' },
            { emoji: '🦄', text: 'Follow me!' },
            { emoji: '✨', text: 'Magic!' },
          ].map((em) => {
            const eb = el('button', {
              type: 'button',
              className: 'ui-btn ui-btn-sm mp-emote-btn',
              'aria-label': `Send ${em.text} emote`,
              title: em.text,
              text: em.emoji,
            });
            eb.addEventListener('click', () => {
              playSound('coin');
              callbacks.onSendEmote?.(em.emoji);
            });
            return eb;
          }))
        : null;

    const midRow = el('div', {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '10px',
        pointerEvents: 'none',
        marginTop: '8px',
      },
    }, [
      el('div', { style: { pointerEvents: 'auto', display: 'grid', gap: '8px' } }, [carePanel, quickEmoteRow].filter(Boolean)),
      el('div', { style: { pointerEvents: 'auto' } }, [compassPill]),
    ]);

    // ── Speech Bubble Toast (optional) ────────────────────────────────
    const bubbleNode = bubbleText
      ? el('div', {
          className: 'hud-panel',
          style: {
            alignSelf: 'center',
            maxWidth: '460px',
            borderRadius: '999px',
            padding: '10px 18px',
            fontWeight: '800',
            fontSize: '0.96rem',
            textAlign: 'center',
            borderColor: 'var(--accent-2)',
          },
          text: bubbleText,
        })
      : null;

    // ── Bottom Kid Action Dock ─────────────────────────────────────────
    const careBtnCls = (meterVal, statusKey) => {
      const done = Boolean(bond.careStatus?.[statusKey]);
      const urgent = Number(meterVal ?? 100) < 50 || Boolean(bond.nextLevel && !done);
      return `ui-btn hud-care-btn${urgent ? ' needs-care' : ''}${bond.nextLevel && done ? ' is-done' : ''}`;
    };

    const feedBtn = el('button', { type: 'button', className: careBtnCls(state.care.hunger, 'feed'), text: '🍎 Feed' });
    feedBtn.addEventListener('click', () => {
      playSound('munch');
      callbacks.onCare?.('feed');
    });

    const brushBtn = el('button', { type: 'button', className: careBtnCls(state.care.sparkle, 'brush'), text: '🪮 Brush' });
    brushBtn.addEventListener('click', () => {
      playSound('shatter');
      callbacks.onCare?.('brush');
    });

    const petBtn = el('button', { type: 'button', className: careBtnCls(state.care.happiness, 'pet'), text: '💖 Pet' });
    petBtn.addEventListener('click', () => {
      playSound('pet');
      callbacks.onCare?.('pet');
    });

    const restBtn = el('button', {
      type: 'button',
      className: careBtnCls(state.care.energy, 'rest'),
      title: 'Walk your unicorn to the 5-Stall Stable & sleep at the Campsite!',
      text: '😴 Rest',
    });
    restBtn.addEventListener('click', () => {
      callbacks.onCare?.('rest');
    });

    const dockButtons = [feedBtn, brushBtn, petBtn, restBtn];

    if (bond.level >= 4) {
      const magicBtn = el('button', { type: 'button', className: 'ui-btn ui-btn-primary', text: '🌈 Magic' });
      magicBtn.addEventListener('click', () => {
        playSound('levelup');
        callbacks.onMagic?.();
      });
      dockButtons.push(magicBtn);
    }

    const gamesBtn = el('button', { type: 'button', className: 'ui-btn ui-btn-teal', text: '🎮 Games' });
    gamesBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenMiniGames?.();
    });

    const styleBtn = el('button', { type: 'button', className: 'ui-btn', text: '🎨 Style' });
    styleBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenCustomizer?.('avatar');
    });

    const mapBtn = el('button', { type: 'button', className: 'ui-btn', text: '🗺️ Map' });
    mapBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenMap?.();
    });

    dockButtons.push(gamesBtn, styleBtn, mapBtn);

    const dock = el('nav', {
      className: 'hud-panel hud-pill-row',
      'aria-label': 'Explorer actions',
      style: { margin: '0 auto', justifyContent: 'center' },
    }, dockButtons);

    const bottomBar = el('div', { className: 'hud-bottom' }, [dock]);

    const topGroup = el('div', { style: { pointerEvents: 'none', display: 'grid', gap: '4px' } }, [
      el('div', { style: { pointerEvents: 'auto' } }, [topBar]),
      midRow,
    ]);

    rootEl.appendChild(topGroup);
    if (bubbleNode) rootEl.appendChild(bubbleNode);
    rootEl.appendChild(bottomBar);
  }

  function setRidingState(flag) {
    isRiding = Boolean(flag);
  }

  return { render, showBubble, showToast, setStatus, setRidingState };
}
