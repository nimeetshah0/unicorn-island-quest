/* =====================================================================
   Unicorn Island 3D — Minimal Frosted-Glass Open-World HUD
   Pointer-events pass-through wrapper with >=48px kid-friendly buttons.
   ===================================================================== */

import { BIOMES } from '../data/catalog.js';
import { getState, getBondLevel, isBiomeUnlocked } from '../state/gameState.js';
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

  function renderCareBar(emoji, label, meterKey, value) {
    const pct = Math.max(0, Math.min(100, Math.round(value)));
    return el('div', { className: 'care-row', title: `${label}: ${pct}%` }, [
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
    const explorerBadge = el('span', {
      className: 'hud-badge',
      text: `👧 ${state.playerName || 'Vaani'}`,
    });

    const gemBadge = el('span', {
      className: 'hud-badge',
      'aria-label': `${state.gems} Gems`,
      text: `✨ ${state.gems}`,
    });

    const bondPill = el('div', { className: 'hud-badge', style: { gap: '8px' } }, [
      el('span', { text: `🌈 Lv ${bond.level}` }),
      el('div', {
        className: 'bond-track',
        role: 'progressbar',
        'aria-label': `Bond level ${bond.level} progress`,
        'aria-valuemin': '0',
        'aria-valuemax': '100',
        'aria-valuenow': String(bondPct),
      }, [
        el('div', { className: 'bond-fill', style: { width: `${bondPct}%` } }),
      ]),
    ]);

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

    const topLeft = el('div', { className: 'hud-pill-row' }, [
      explorerBadge,
      gemBadge,
      bondPill,
    ]);

    const topRight = el('div', { className: 'hud-pill-row' }, [
      soundBtn,
      pauseBtn,
      parentBtn,
    ]);

    const topBar = el('div', { className: 'hud-top' }, [topLeft, topRight]);

    // ── Middle-Top Cluster: Care Mini-Bars + Quest Compass Pill ───────
    const carePanel = el('div', { className: 'hud-panel care-bar-group', 'aria-label': 'Unicorn care meters' }, [
      renderCareBar('🍎', 'Hunger', 'hunger', state.care.hunger),
      renderCareBar('🪮', 'Groom', 'sparkle', state.care.sparkle),
      renderCareBar('💖', 'Joy', 'happiness', state.care.happiness),
    ]);

    const readGoalBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minWidth: '48px', padding: '0 10px' },
      'aria-label': 'Read goal aloud',
      text: '🔊',
    });
    readGoalBtn.addEventListener('click', () => {
      playSound('tap');
      speakText(compassMsg);
    });

    const compassPill = el('div', {
      className: 'hud-panel hud-pill-row',
      style: { maxWidth: '420px', padding: '6px 12px' },
    }, [
      el('span', { style: { fontWeight: '800', fontSize: '0.88rem', flex: '1' }, text: `🧭 ${compassMsg}` }),
      readGoalBtn,
    ]);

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
      el('div', { style: { pointerEvents: 'auto' } }, [carePanel]),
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
    const feedBtn = el('button', { type: 'button', className: 'ui-btn', text: '🍎 Feed' });
    feedBtn.addEventListener('click', () => {
      playSound('munch');
      callbacks.onCare?.('feed');
    });

    const brushBtn = el('button', { type: 'button', className: 'ui-btn', text: '🪮 Brush' });
    brushBtn.addEventListener('click', () => {
      playSound('shatter');
      callbacks.onCare?.('brush');
    });

    const petBtn = el('button', { type: 'button', className: 'ui-btn', text: '💖 Pet' });
    petBtn.addEventListener('click', () => {
      playSound('pet');
      callbacks.onCare?.('pet');
    });

    const canRide = bond.level >= 2;
    const rideBtn = el('button', {
      type: 'button',
      className: `ui-btn${canRide && isRiding ? ' ui-btn-teal' : canRide ? ' ui-btn-primary' : ''}`,
      'aria-disabled': canRide ? undefined : 'true',
      style: canRide ? undefined : { opacity: '0.72' },
      text: canRide ? (isRiding ? '🦄 Dismount' : '🦄 Ride') : '🦄 🔒 Lv 2',
    });
    rideBtn.addEventListener('click', () => {
      if (!canRide) {
        playSound('retry');
        showToast('Reach Bond Lv 2 by caring or solving quests to Ride!');
        return;
      }
      playSound('hop');
      const result = callbacks.onToggleRide?.();
      if (typeof result === 'boolean') {
        isRiding = result;
      } else {
        isRiding = !isRiding;
      }
      render();
    });

    const dockButtons = [feedBtn, brushBtn, petBtn, rideBtn];

    if (bond.level >= 3 && isRiding) {
      const glideBtn = el('button', { type: 'button', className: 'ui-btn ui-btn-teal', text: '✨ Glide' });
      glideBtn.addEventListener('click', () => {
        playSound('hop');
        callbacks.onJump?.();
      });
      dockButtons.push(glideBtn);
    }

    if (bond.level >= 4) {
      const magicBtn = el('button', { type: 'button', className: 'ui-btn ui-btn-primary', text: '🌈 Magic' });
      magicBtn.addEventListener('click', () => {
        playSound('levelup');
        callbacks.onMagic?.();
      });
      dockButtons.push(magicBtn);
    }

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

    dockButtons.push(styleBtn, mapBtn);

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

  return { render, showBubble, showToast, setStatus };
}
