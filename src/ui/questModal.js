/* =====================================================================
   Unicorn Island 3D — 1-Puzzle-at-a-Time BC Grade 2 & 3 Quest Modal
   Supports math, word, science, and world via getRandomQuest().
   ===================================================================== */

import { BIOMES } from '../data/catalog.js';
import { getRandomQuest } from '../data/curriculum.js';
import { getState, awardQuestWin, unlockBiome } from '../state/gameState.js';
import { playSound, speakText, stopSpeaking } from '../audio/sound.js';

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

export function initQuestModal(dialogEl, callbacks = {}) {
  const bodyEl = dialogEl?.querySelector('#quest-dialog-body') || dialogEl;

  let currentQuest = null;
  let context = {};
  let hintShown = false;
  let retryMsg = '';
  let rewardInfo = null;

  dialogEl?.addEventListener('close', () => {
    dialogEl.returnValue = '';
    stopSpeaking();
    callbacks.onClose?.();
  });

  function close() {
    stopSpeaking();
    if (dialogEl?.open) {
      dialogEl.close();
    }
  }

  function handleAnswer(chosen) {
    if (!currentQuest || rewardInfo) return;
    const isRight = String(chosen).trim().toLowerCase() === String(currentQuest.answer).trim().toLowerCase();

    if (!isRight) {
      playSound('retry');
      retryMsg = `Good try! ${currentQuest.hint || 'Try another answer!'}`;
      hintShown = true;
      render();
      return;
    }

    playSound('success');
    const gemsEarned = context.unlockItem ? 8 : 12;
    const xpEarned = 20;
    const targetItemId = context.unlockItem?.id || null;

    const win = awardQuestWin(currentQuest.subject, gemsEarned, xpEarned, targetItemId);

    const unlockedBiomeNames = [];
    if (context.biomeId) {
      const opened = unlockBiome(context.biomeId);
      if (opened) {
        const b = BIOMES.find((item) => item.id === context.biomeId);
        if (b) unlockedBiomeNames.push(`${b.emoji} ${b.name}`);
      }
    }
    for (const bid of win.newlyUnlockedBiomes || []) {
      const b = BIOMES.find((item) => item.id === bid);
      const label = b ? `${b.emoji} ${b.name}` : bid;
      if (!unlockedBiomeNames.includes(label)) {
        unlockedBiomeNames.push(label);
      }
    }

    if (win.leveledUp || win.unlockedItem || unlockedBiomeNames.length > 0) {
      playSound('levelup');
    }

    rewardInfo = {
      gemsEarned,
      xpEarned,
      why: currentQuest.why || 'Awesome thinking!',
      unlockedItem: win.unlockedItem ? context.unlockItem : null,
      unlockedBiomeNames,
      leveledUp: win.leveledUp,
      newBondLevel: win.newBondLevel,
      subject: currentQuest.subject,
    };

    render();
    callbacks.onQuestComplete?.(rewardInfo);
  }

  function renderReward() {
    const closeBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Close celebration',
      text: '✕',
    });
    closeBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });

    const header = el('div', { className: 'dialog-header' }, [
      el('h2', { id: 'quest-dialog-title', text: '🎉 Quest Complete!' }),
      closeBtn,
    ]);

    const rewardBadges = el('div', { className: 'hud-pill-row', style: { justifyContent: 'center' } }, [
      el('span', { className: 'hud-badge', text: `+${rewardInfo.gemsEarned} Gems ✨` }),
      el('span', { className: 'hud-badge', text: `+${rewardInfo.xpEarned} Bond XP 🌈` }),
    ]);

    const children = [
      header,
      el('div', {
        className: 'quest-story',
        style: { textAlign: 'center', fontWeight: '800', fontSize: '1.1rem' },
        text: rewardInfo.why,
      }),
      rewardBadges,
    ];

    if (rewardInfo.unlockedItem) {
      children.push(
        el('div', {
          className: 'parent-card',
          style: { borderColor: 'var(--accent-2)', textAlign: 'center', gap: '4px' },
        }, [
          el('div', { style: { fontSize: '1.5rem' }, text: `🎁 ${rewardInfo.unlockedItem.emoji}` }),
          el('div', {
            style: { fontWeight: '800', fontSize: '1.08rem' },
            text: `Unlocked ${rewardInfo.unlockedItem.name}!`,
          }),
          el('div', {
            style: { fontSize: '0.88rem', color: 'var(--ink-muted)' },
            text: 'Find it right inside your Island Wardrobe!',
          }),
        ])
      );
    }

    if (rewardInfo.unlockedBiomeNames.length > 0) {
      children.push(
        el('div', {
          className: 'parent-card',
          style: { borderColor: 'var(--accent-teal)', textAlign: 'center', gap: '4px' },
        }, [
          el('div', { style: { fontSize: '1.35rem' }, text: '🗺️ New Land Opened!' }),
          el('div', {
            style: { fontWeight: '800', fontSize: '1.08rem' },
            text: rewardInfo.unlockedBiomeNames.join(' & '),
          }),
        ])
      );
    }

    if (rewardInfo.leveledUp) {
      children.push(
        el('div', {
          className: 'quest-feedback',
          style: { borderColor: 'var(--accent)', textAlign: 'center' },
          text: `🌈 Bond Level Up! You reached Bond Lv ${rewardInfo.newBondLevel}!`,
        })
      );
    }

    const doneBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      style: { width: '100%', minHeight: '54px' },
      text: 'Yay! Back to Unicorn Island 🦄',
    });
    doneBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });

    children.push(doneBtn);
    return children;
  }

  function renderPuzzle() {
    const closeBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Close quest',
      text: '✕',
    });
    closeBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });

    const headingTitle = context.title || currentQuest.title || 'Crystal Quest';
    const header = el('div', { className: 'dialog-header' }, [
      el('div', { style: { display: 'grid', gap: '4px' } }, [
        el('span', { className: 'hud-badge', style: { width: 'fit-content', fontSize: '0.8rem' }, text: `${currentQuest.badge} · Grade ${currentQuest.grade}` }),
        el('h2', { id: 'quest-dialog-title', text: headingTitle }),
      ]),
      closeBtn,
    ]);

    const children = [header];

    if (context.unlockItem) {
      children.push(
        el('div', { className: 'hud-badge', style: { width: 'fit-content' }, text: `🎯 Unlocks: ${context.unlockItem.emoji} ${context.unlockItem.name}` })
      );
    }

    if (currentQuest.story) {
      children.push(el('div', { className: 'quest-story', text: currentQuest.story }));
    }

    children.push(el('p', { className: 'quest-prompt', text: currentQuest.prompt }));

    const readBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-teal ui-btn-sm',
      text: '🔊 Read to me',
    });
    readBtn.addEventListener('click', () => {
      playSound('tap');
      const fullText = [currentQuest.story, currentQuest.prompt, ...(currentQuest.options || [])]
        .filter(Boolean)
        .join(' ');
      speakText(fullText);
    });

    const hintBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      text: '💡 Hint',
    });
    hintBtn.addEventListener('click', () => {
      playSound('tap');
      hintShown = true;
      render();
    });

    children.push(el('div', { className: 'hud-pill-row' }, [readBtn, hintBtn]));

    if (hintShown && (retryMsg || currentQuest.hint)) {
      children.push(
        el('div', {
          className: 'quest-feedback',
          style: { borderColor: retryMsg ? 'var(--accent-gold)' : 'var(--accent)' },
          text: retryMsg || `💡 Hint: ${currentQuest.hint}`,
        })
      );
    }

    const optsGrid = el('div', { className: 'quest-options' });
    for (const opt of currentQuest.options || []) {
      const btn = el('button', {
        type: 'button',
        className: 'ui-btn',
        style: { minHeight: '56px', width: '100%', justifyContent: 'center', textAlign: 'center' },
        text: String(opt),
      });
      btn.addEventListener('click', () => handleAnswer(opt));
      optsGrid.appendChild(btn);
    }

    children.push(optsGrid);
    return children;
  }

  function render() {
    if (!bodyEl || !currentQuest) return;
    bodyEl.textContent = '';
    const inner = el('div', { className: 'dialog-inner' }, rewardInfo ? renderReward() : renderPuzzle());
    bodyEl.appendChild(inner);
  }

  function open(opts = {}) {
    const state = getState();
    context = opts || {};
    const subject = context.subject || context.unlockItem?.questSubject || 'math';
    currentQuest = getRandomQuest(subject, state.gradeMode);
    hintShown = false;
    retryMsg = '';
    rewardInfo = null;
    render();
    if (dialogEl && !dialogEl.open) {
      dialogEl.showModal();
    }
  }

  return { open, close };
}
