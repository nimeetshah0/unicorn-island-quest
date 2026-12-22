/* =====================================================================
   Unicorn Island 3D — Story Journal, Chapter Intro & Shard Celebration
   Native <dialog id="story-dialog" closedby="any">.
   Exports: initStoryModal(dialogEl, callbacks)
   ===================================================================== */

import { STORY_CHAPTERS, formatStoryText, getActiveChapter } from '../data/story.js';
import { getState } from '../state/gameState.js';
import { playSound, playVoiceClip, stopSpeaking } from '../audio/sound.js';

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === undefined || val === null || val === false) continue;
    if (key === 'className') node.className = val;
    else if (key === 'style' && typeof val === 'object') Object.assign(node.style, val);
    else if (key === 'text') node.textContent = val;
    else node.setAttribute(key, val === true ? '' : String(val));
  }
  for (const child of children) {
    if (child == null || child === false) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

export function initStoryModal(dialogEl, callbacks = {}) {
  const bodyEl = dialogEl?.querySelector('#story-dialog-body') || dialogEl;
  let lastViewKind = 'journal';

  dialogEl?.addEventListener('close', () => {
    dialogEl.returnValue = '';
    stopSpeaking();
    const closedKind = lastViewKind;
    lastViewKind = 'journal';
    callbacks.onClose?.(closedKind);
  });

  function close() {
    if (dialogEl?.open) dialogEl.close();
  }

  function renderRainbowBar(completedIds) {
    const doneSet = new Set(completedIds || []);
    const row = el('div', {
      className: 'story-rainbow-bar',
      role: 'list',
      'aria-label': `Aurora Rainbow Sapphires: ${doneSet.size} of 8 recovered`,
    });
    for (const ch of STORY_CHAPTERS) {
      const lit = doneSet.has(ch.id);
      row.appendChild(
        el(
          'div',
          {
            className: `story-shard${lit ? ' is-lit' : ''}`,
            role: 'listitem',
            title: lit ? `✓ ${ch.shardName}` : `${ch.shardName} (Ch ${ch.num})`,
            style: lit ? { background: ch.shardColor, borderColor: '#fde047' } : undefined,
          },
          [
            el('span', { className: 'story-shard-emoji', 'aria-hidden': 'true', text: lit ? ch.shardEmoji : '◇' }),
            el('span', { className: 'story-shard-num', text: String(ch.num) }),
          ]
        )
      );
    }
    return row;
  }

  function makeHeader(titleText) {
    const closeBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Close story',
      text: '✕',
    });
    closeBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });
    return el('div', { className: 'dialog-header' }, [
      el('h2', { id: 'story-dialog-title', text: titleText }),
      closeBtn,
    ]);
  }

  function openJournal() {
    if (!bodyEl) return;
    lastViewKind = 'journal';
    const state = getState();
    const doneIds = state?.story?.completedChapters || [];
    const doneSet = new Set(doneIds);
    const active = getActiveChapter(state);

    bodyEl.textContent = '';
    const children = [
      makeHeader(`📖 Aurora Story (${doneSet.size}/8)`),
      renderRainbowBar(doneIds),
      el('p', {
        style: { margin: '0', fontSize: '0.84rem', color: 'var(--ink-muted)', fontWeight: '700', lineHeight: '1.35' },
        text: 'Start chapters here (or from the top 📖 Story card) to recover Sapphires! Free-roam quests & games earn Gems without changing your Story.',
      }),
    ];

    if (active) {
      const text = formatStoryText(active.introText, state);
      const readBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-teal ui-btn-sm',
        text: '🔊 Read Aloud',
      });
      readBtn.addEventListener('click', () => {
        playSound('tap');
        playVoiceClip(active.introVoiceId, `${active.title}. ${active.speaker} says: ${text}`);
      });

      const playBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-primary',
        text: active.target.kind === 'minigame' ? '🎮 Play Chapter!' : '✨ Follow Pip!',
      });
      playBtn.addEventListener('click', () => {
        playSound('tap');
        close();
        callbacks.onStartChapterAction?.(active);
      });

      const watchIntroBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-sm',
        text: '🎬 Watch Intro',
      });
      watchIntroBtn.addEventListener('click', () => {
        playSound('tap');
        close();
        callbacks.onWatchIntro?.();
      });

      children.push(
        el('div', { className: 'story-speaker-card' }, [
          el('div', { className: 'story-speaker-head' }, [
            el('span', { className: 'story-speaker-avatar', 'aria-hidden': 'true', text: active.speakerEmoji }),
            el('div', {}, [
              el('div', { className: 'story-chapter-kicker', text: active.title }),
              el('div', { className: 'story-speaker-name', text: active.speaker }),
            ]),
          ]),
          el('p', { className: 'story-dialogue', text }),
          el('div', { className: 'story-meta-row' }, [
            el('span', { className: 'mg-pill', text: `🎯 ${active.goalLabel}` }),
            el('span', { className: 'mg-pill', text: `✨ +${active.rewardGems} Gems` }),
          ]),
          el('div', { className: 'story-actions-row' }, [readBtn, watchIntroBtn, playBtn]),
        ])
      );
    } else {
      children.push(
        el('div', { className: 'story-speaker-card' }, [
          el('div', { className: 'story-speaker-head' }, [
            el('span', { className: 'story-speaker-avatar', 'aria-hidden': 'true', text: '👑' }),
            el('div', {}, [
              el('div', { className: 'story-chapter-kicker', text: 'Grand Aurora Restored!' }),
              el('div', { className: 'story-speaker-name', text: 'Unicorn Island Hero' }),
            ]),
          ]),
          el('p', {
            className: 'story-dialogue',
            text: formatStoryText(
              'You did it, {playerName} & {unicornName}! All 8 Aurora Sapphires shine across the sky. Keep exploring BC quests, mini-games & new styles anytime!',
              state
            ),
          }),
        ])
      );
    }

    const list = el('div', { className: 'story-chapter-list' });
    for (const ch of STORY_CHAPTERS) {
      const done = doneSet.has(ch.id);
      const isCurrent = active?.id === ch.id;
      const badgeText = done ? '✓ Recovered' : isCurrent ? '✨ Active' : '◇ Unfinished';
      const watchRowBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-sm',
        style: { minHeight: '36px', padding: '0 8px', fontSize: '0.85rem' },
        title: `Watch ${ch.title} cutscene`,
        'aria-label': `Watch ${ch.title} cutscene`,
        text: '🎬',
      });
      watchRowBtn.addEventListener('click', () => {
        playSound('tap');
        close();
        callbacks.onWatchChapter?.(ch);
      });

      const rowActions = [watchRowBtn];
      if (!done) {
        const playRowBtn = el('button', {
          type: 'button',
          className: `ui-btn ui-btn-sm${isCurrent ? ' ui-btn-primary' : ''}`,
          style: { minHeight: '36px', padding: '0 10px', fontSize: '0.82rem' },
          'aria-label': `Play ${ch.title}`,
          text: '▶ Play',
        });
        playRowBtn.addEventListener('click', () => {
          playSound('tap');
          close();
          callbacks.onStartChapterAction?.(ch);
        });
        rowActions.push(playRowBtn);
      }

      list.appendChild(
        el('div', { className: `story-chapter-row${done ? ' is-done' : isCurrent ? ' is-current' : ''}` }, [
          el('span', { style: { fontSize: '1.25rem' }, 'aria-hidden': 'true', text: ch.shardEmoji }),
          el('div', { style: { flex: '1', minWidth: '0' } }, [
            el('div', { style: { fontWeight: '800', fontSize: '0.9rem' }, text: ch.title }),
            el('div', { style: { fontSize: '0.78rem', color: 'var(--ink-muted)' }, text: ch.goalLabel }),
          ]),
          ...rowActions,
          el('span', { className: 'mg-pill', style: { fontSize: '0.76rem' }, text: badgeText }),
        ])
      );
    }
    children.push(list);

    bodyEl.appendChild(el('div', { className: 'dialog-inner' }, children));
    if (dialogEl && !dialogEl.open) dialogEl.showModal();
  }

  function openChapterIntro(chapter) {
    if (!bodyEl || !chapter) return;
    lastViewKind = 'intro';
    const state = getState();
    const text = formatStoryText(chapter.introText, state);

    bodyEl.textContent = '';

    const readBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-teal',
      text: '🔊 Read Aloud',
    });
    readBtn.addEventListener('click', () => {
      playSound('tap');
      playVoiceClip(chapter.introVoiceId, `${chapter.title}. ${chapter.speaker} says: ${text}`);
    });

    const goBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      text: chapter.num === 1 ? '✨ Let’s Go!' : chapter.target.kind === 'minigame' ? '🎮 Play Chapter!' : '✨ Let’s Go!',
    });
    goBtn.addEventListener('click', () => {
      playSound('go');
      close();
      callbacks.onStartChapterAction?.(chapter);
    });

    bodyEl.appendChild(
      el('div', { className: 'dialog-inner' }, [
        makeHeader(`🌈 ${chapter.title}`),
        renderRainbowBar(state?.story?.completedChapters || []),
        el('div', { className: 'story-speaker-card' }, [
          el('div', { className: 'story-speaker-head' }, [
            el('span', { className: 'story-speaker-avatar', 'aria-hidden': 'true', text: chapter.speakerEmoji }),
            el('div', {}, [
              el('div', { className: 'story-chapter-kicker', text: `${chapter.shardEmoji} ${chapter.shardName}` }),
              el('div', { className: 'story-speaker-name', text: chapter.speaker }),
            ]),
          ]),
          el('p', { className: 'story-dialogue', text }),
          el('div', { className: 'story-meta-row' }, [
            el('span', { className: 'mg-pill', text: `🎯 ${chapter.goalLabel}` }),
            el('span', { className: 'mg-pill', text: `✨ +${chapter.rewardGems} Gems` }),
          ]),
          el('div', { className: 'story-actions-row' }, [readBtn, goBtn]),
        ]),
      ])
    );

    if (dialogEl && !dialogEl.open) dialogEl.showModal();
  }

  function openChapterComplete(chapter, rewardInfo, nextChapter) {
    if (!bodyEl || !chapter) return;
    lastViewKind = 'complete';
    const state = getState();
    const outro = formatStoryText(chapter.outroText, state);

    bodyEl.textContent = '';

    const readBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-teal',
      text: '🔊 Read Aloud',
    });
    readBtn.addEventListener('click', () => {
      playSound('tap');
      playVoiceClip(chapter.outroVoiceId, `${chapter.shardName} recovered! ${outro}`);
    });

    const nextBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      text: nextChapter ? `Next: ${nextChapter.title} →` : '🎉 Celebrate on the Island!',
    });
    nextBtn.addEventListener('click', () => {
      playSound('levelup');
      if (nextChapter) {
        openChapterIntro(nextChapter);
      } else {
        close();
      }
    });

    const pills = [
      el('span', { className: 'mg-pill', text: `💎 Recovered ${chapter.shardEmoji} ${chapter.shardName}!` }),
      rewardInfo?.gemsEarned ? el('span', { className: 'mg-pill', text: `✨ +${rewardInfo.gemsEarned} Gems!` }) : null,
      rewardInfo?.unlockedItemId === 'auroraButterfly'
        ? el('span', { className: 'mg-pill', text: '🦋 Aurora Butterfly Tattoo!' })
        : null,
    ].filter(Boolean);

    bodyEl.appendChild(
      el('div', { className: 'dialog-inner' }, [
        makeHeader(`${chapter.shardEmoji} Sapphire Recovered!`),
        renderRainbowBar(state?.story?.completedChapters || []),
        el('div', { className: 'story-speaker-card', style: { borderColor: '#fbbf24' } }, [
          el('div', { className: 'story-speaker-head' }, [
            el('span', { className: 'story-speaker-avatar', 'aria-hidden': 'true', text: chapter.speakerEmoji }),
            el('div', {}, [
              el('div', { className: 'story-chapter-kicker', text: `${chapter.title} Complete!` }),
              el('div', { className: 'story-speaker-name', text: chapter.speaker }),
            ]),
          ]),
          el('p', { className: 'story-dialogue', text: outro }),
          el('div', { className: 'story-meta-row' }, pills),
          el('div', { className: 'story-actions-row' }, [readBtn, nextBtn]),
        ]),
      ])
    );

    if (dialogEl && !dialogEl.open) dialogEl.showModal();
  }

  return { openJournal, openChapterIntro, openChapterComplete, close };
}
