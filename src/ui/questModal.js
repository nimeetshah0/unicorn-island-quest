/* =====================================================================
   Unicorn Island 3D — 1-Puzzle-at-a-Time BC Grade 2 & 3 Quest Modal
   Supports math, word, science, and world via getRandomQuest().
   ===================================================================== */

import { BIOMES } from '../data/catalog.js';
import { getRandomQuest } from '../data/curriculum.js';
import { getState, awardQuestWin, completeBondMission, unlockBiome, getBondLevel } from '../state/gameState.js';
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
  let stepFeedback = null; // Intermediate Bond Mission step win message
  let missionSubjects = [];
  let missionTopicIds = [];
  let missionStepIdx = 0;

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
    if (!currentQuest || rewardInfo || stepFeedback) return;
    const isRight = String(chosen).trim().toLowerCase() === String(currentQuest.answer).trim().toLowerCase();

    if (!isRight) {
      playSound('retry');
      retryMsg = `Good try! ${currentQuest.hint || 'Try another answer!'}`;
      hintShown = true;
      render();
      return;
    }

    // ── Bond Mission multi-step mode ──────────────────────────────────
    if (context.mode === 'bondMission') {
      if (currentQuest.topicId) missionTopicIds.push(currentQuest.topicId);
      const isLast = missionStepIdx >= missionSubjects.length - 1;
      if (!isLast) {
        playSound('success');
        stepFeedback = {
          why: currentQuest.why || 'Awesome BC thinking!',
          stepDone: missionStepIdx + 1,
          totalSteps: missionSubjects.length,
        };
        render();
        return;
      }

      playSound('levelup');
      const gemsEarned = 20;
      const win = completeBondMission(missionSubjects, gemsEarned, missionTopicIds);
      const unlockedBiomeNames = (win.newlyUnlockedBiomes || []).map((bid) => {
        const b = BIOMES.find((item) => item.id === bid);
        return b ? `${b.emoji} ${b.name}` : bid;
      });

      rewardInfo = {
        isBondMission: true,
        gemsEarned: gemsEarned + (win.bonusGems || 0),
        xpEarned: 0,
        bonusGems: win.bonusGems || 0,
        masteredTopicId: win.masteredTopics?.[0] || null,
        why: currentQuest.why || 'You passed the BC Bond Mission!',
        perk: context.perk || '',
        unlockedItem: null,
        unlockedBiomeNames,
        leveledUp: win.leveledUp,
        newBondLevel: win.newBondLevel,
        subject: currentQuest.subject,
        topicName: currentQuest.topicName,
      };

      render();
      callbacks.onQuestComplete?.(rewardInfo);
      return;
    }

    // ── Regular single BC Curriculum quest ─────────────────────────────
    playSound('success');
    const gemsEarned = context.unlockItem ? 8 : 12;
    const targetItemId = context.unlockItem?.id || null;

    const win = awardQuestWin(currentQuest.subject, gemsEarned, 0, targetItemId, currentQuest.topicId || null);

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

    if (win.unlockedItem || unlockedBiomeNames.length > 0 || win.masteredTopicId) {
      playSound('levelup');
    }

    rewardInfo = {
      isBondMission: false,
      gemsEarned: gemsEarned + (win.bonusGems || 0),
      bonusGems: win.bonusGems || 0,
      masteredTopicId: win.masteredTopicId || null,
      xpEarned: 0,
      why: currentQuest.why || 'Awesome thinking!',
      unlockedItem: win.unlockedItem ? context.unlockItem : null,
      unlockedBiomeNames,
      leveledUp: false,
      newBondLevel: win.newBondLevel,
      subject: currentQuest.subject,
      topicName: currentQuest.topicName,
    };

    render();
    callbacks.onQuestComplete?.(rewardInfo);
  }

  function renderStepFeedback() {
    const header = el('div', { className: 'dialog-header' }, [
      el('h2', { id: 'quest-dialog-title', text: `✅ Step ${stepFeedback.stepDone} of ${stepFeedback.totalSteps} Complete!` }),
    ]);

    const nextBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      style: { width: '100%', minHeight: '54px' },
      text: `Next Question (${stepFeedback.stepDone + 1} of ${stepFeedback.totalSteps}) →`,
    });
    nextBtn.addEventListener('click', () => {
      playSound('tap');
      missionStepIdx += 1;
      const state = getState();
      currentQuest = getRandomQuest(missionSubjects[missionStepIdx], state.gradeMode, null, state.topicStats);
      stepFeedback = null;
      hintShown = false;
      retryMsg = '';
      render();
    });

    return [
      header,
      el('div', {
        className: 'quest-story',
        style: { textAlign: 'center', fontWeight: '800', fontSize: '1.08rem' },
        text: stepFeedback.why,
      }),
      nextBtn,
    ];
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
      el('h2', {
        id: 'quest-dialog-title',
        text: rewardInfo.isBondMission ? `🌈 Bond Lv ${rewardInfo.newBondLevel} Unlocked!` : '🎉 Quest Complete!',
      }),
      closeBtn,
    ]);

    const bondNow = getBondLevel();
    const rewardBadges = el('div', { className: 'hud-pill-row', style: { justifyContent: 'center' } }, [
      el('span', { className: 'hud-badge', text: `+${rewardInfo.gemsEarned} Gems ✨` }),
      rewardInfo.isBondMission
        ? el('span', { className: 'hud-badge', text: `🌈 Bond Lv ${rewardInfo.newBondLevel}` })
        : el('span', { className: 'hud-badge', text: '✅ BC Quest Solved' }),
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

    if (rewardInfo.isBondMission && rewardInfo.perk) {
      children.push(
        el('div', {
          className: 'quest-feedback',
          style: { borderColor: 'var(--accent)', textAlign: 'center' },
          text: `🎁 New Superpower: ${rewardInfo.perk}`,
        })
      );
    } else if (!rewardInfo.isBondMission && bondNow.nextLevel && bondNow.careReady) {
      children.push(
        el('div', {
          className: 'quest-feedback',
          style: { borderColor: 'var(--accent)', textAlign: 'center' },
          text: `🌈 Ready to level up? Tap "Bond Up!" to try your ${bondNow.nextLevel.missionTitle}!`,
        })
      );
    }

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

    if (rewardInfo.masteredTopicId) {
      children.push(
        el('div', {
          className: 'quest-feedback',
          style: { borderColor: 'var(--accent-gold)', textAlign: 'center' },
          text: `🌟 BC Unit Mastered: ${rewardInfo.topicName || 'Unit'}! +${rewardInfo.bonusGems} Bonus Gems!`,
        })
      );
    }

    const btnRow = el('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } });
    if (!rewardInfo.isBondMission && !rewardInfo.unlockedItem) {
      const nextBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-teal',
        style: { flex: '1', minHeight: '52px' },
        text: 'Next Question ✨',
      });
      nextBtn.addEventListener('click', () => {
        playSound('tap');
        const state = getState();
        currentQuest = getRandomQuest(
          context.subject || rewardInfo.subject || 'math',
          state.gradeMode,
          context.topicId || null,
          state.topicStats
        );
        hintShown = false;
        retryMsg = '';
        rewardInfo = null;
        render();
      });
      btnRow.appendChild(nextBtn);
    }

    const doneBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      style: { flex: '1', minHeight: '52px' },
      text: 'Back to Island 🦄',
    });
    doneBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });
    btnRow.appendChild(doneBtn);

    children.push(btnRow);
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
    const badgeLabel = context.mode === 'bondMission'
      ? `🌈 Bond Mission · Q${missionStepIdx + 1}/${missionSubjects.length} · ${currentQuest.badge} Gr ${currentQuest.grade}`
      : `${currentQuest.badge} · Grade ${currentQuest.grade}`;
    const header = el('div', { className: 'dialog-header' }, [
      el('div', { style: { display: 'grid', gap: '4px' } }, [
        el('span', { className: 'hud-badge', style: { width: 'fit-content', fontSize: '0.8rem' }, text: badgeLabel }),
        el('h2', { id: 'quest-dialog-title', text: headingTitle }),
      ]),
      closeBtn,
    ]);

    const children = [header];

    if (context.mode === 'bondMission' && context.perk) {
      children.push(
        el('div', { className: 'hud-badge', style: { width: 'fit-content' }, text: `🎯 Unlocks Lv ${context.targetLevel}: ${context.perk}` })
      );
    } else if (context.unlockItem) {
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
    const inner = el(
      'div',
      { className: 'dialog-inner' },
      rewardInfo ? renderReward() : stepFeedback ? renderStepFeedback() : renderPuzzle()
    );
    bodyEl.appendChild(inner);
  }

  function open(opts = {}) {
    const state = getState();
    context = opts || {};
    stepFeedback = null;
    hintShown = false;
    retryMsg = '';
    rewardInfo = null;

    if (context.mode === 'bondMission') {
      missionSubjects = Array.isArray(context.subjects) && context.subjects.length
        ? [...context.subjects]
        : ['math', 'word'];
      missionTopicIds = [];
      missionStepIdx = 0;
      currentQuest = getRandomQuest(missionSubjects[0], state.gradeMode, null, state.topicStats);
    } else {
      missionSubjects = [];
      missionTopicIds = [];
      missionStepIdx = 0;
      const subject = context.subject || context.unlockItem?.questSubject || 'math';
      currentQuest = getRandomQuest(subject, state.gradeMode, context.topicId || null, state.topicStats);
    }

    render();
    if (dialogEl && !dialogEl.open) {
      dialogEl.showModal();
    }
  }

  return { open, close };
}
