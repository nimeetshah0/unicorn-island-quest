/* =====================================================================
   Unicorn Island 3D — Mini-Games Arcade Dialog & Live HUD
   Exports: initMiniGamesModal, initMiniGameHud
   ===================================================================== */

import { MINI_GAME_CATALOG } from '../world/miniGames.js';
import { STORY_CHAPTERS } from '../data/story.js';
import { getState } from '../state/gameState.js';
import { playSound } from '../audio/sound.js';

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

function formatBest(gameId, mg) {
  if (!mg) return 'Ready to play!';
  if (gameId === 'race') {
    return mg.raceBestSec !== null ? `🏆 Best: ${mg.raceBestSec}s · ${mg.raceWins} wins` : '🏁 Set your first record!';
  }
  if (gameId === 'hoops') {
    return mg.hoopsBest > 0 ? `🏆 Best: ${mg.hoopsBest}/8 hoops` : '🌈 Jump through hoops!';
  }
  if (gameId === 'stars') {
    return mg.starsBest > 0 ? `🏆 Best: ${mg.starsBest} pts` : '⭐ Catch falling stars!';
  }
  if (gameId === 'melody') {
    return mg.melodyBestRound > 0 ? `🏆 Best: Round ${mg.melodyBestRound}/3` : '🎵 Jam & play songs!';
  }
  return 'Ready to play!';
}

export function initMiniGamesModal(dialogEl, callbacks = {}) {
  const bodyEl = dialogEl?.querySelector('#minigames-dialog-body') || dialogEl;

  dialogEl?.addEventListener('close', () => {
    dialogEl.returnValue = '';
    callbacks.onClose?.();
  });

  function close() {
    if (dialogEl?.open) dialogEl.close();
  }

  function render() {
    if (!bodyEl) return;
    bodyEl.textContent = '';

    const closeBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Close mini-games',
      text: '✕',
    });
    closeBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });

    const header = el('div', { className: 'dialog-header' }, [
      el('h2', { id: 'minigames-dialog-title', text: '🎮 Island Mini-Games' }),
      closeBtn,
    ]);

    const intro = el('p', {
      style: { margin: '0', fontSize: '0.92rem', color: 'var(--ink-muted)', fontWeight: '700' },
      text: 'Pick a magical game to jump right in and earn bonus Gems with Starlight!',
    });

    const fullState = getState();
    const mgState = fullState.miniGames;
    const doneChapters = new Set(fullState.story?.completedChapters || []);
    const grid = el('div', { className: 'minigame-grid' });

    for (const game of MINI_GAME_CATALOG) {
      const storyCh = STORY_CHAPTERS.find(
        (ch) => !doneChapters.has(ch.id) && ch.target?.kind === 'minigame' && ch.target.gameId === game.id
      );
      const playBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-primary',
        style: { width: '100%', marginTop: 'auto' },
        text: '▶ Play Now!',
      });
      playBtn.addEventListener('click', () => {
        playSound('tap');
        close();
        callbacks.onPlayGame?.(game.id);
      });

      const metaPills = [
        el('span', { className: 'mg-pill', text: formatBest(game.id, mgState) }),
        el('span', { className: 'mg-pill', text: `✨ ${game.rewardLabel}` }),
      ];
      if (storyCh) {
        metaPills.push(
          el('span', {
            className: 'mg-pill',
            text: `💎 Story: ${storyCh.shardEmoji} ${storyCh.shardName} (+${storyCh.rewardGems} ✨)`,
          })
        );
      }

      grid.appendChild(
        el('article', { className: 'minigame-card', style: { borderColor: game.color } }, [
          el('div', { className: 'minigame-card-title', text: `${game.emoji} ${game.name}` }),
          el('p', { className: 'minigame-card-desc', text: game.desc }),
          el('div', { className: 'minigame-card-meta' }, metaPills),
          playBtn,
        ])
      );
    }

    bodyEl.appendChild(el('div', { className: 'dialog-inner' }, [header, intro, grid]));
  }

  function open() {
    render();
    if (dialogEl && !dialogEl.open) dialogEl.showModal();
  }

  return { open, close, render };
}

export function initMiniGameHud(rootEl, callbacks = {}) {
  let lastKey = '';
  let flashText = '';
  let flashTimer = null;
  let victoryState = null;

  function renderView(snapshot) {
    if (!rootEl) return;

    if (victoryState) {
      const chId = victoryState.storyChapterCleared?.chapter?.id || '';
      const key = `victory|${victoryState.gameId}|${victoryState.title}|${victoryState.gemsEarned}|${victoryState.isNewBest}|${chId}`;
      if (key === lastKey) return;
      lastKey = key;
      rootEl.hidden = false;
      rootEl.textContent = '';

      const againBtn = el('button', {
        type: 'button',
        className: victoryState.storyChapterCleared ? 'ui-btn' : 'ui-btn ui-btn-primary',
        text: '↻ Play Again!',
      });
      againBtn.addEventListener('click', () => {
        playSound('tap');
        const gid = victoryState.gameId;
        victoryState = null;
        lastKey = '';
        callbacks.onPlayAgain?.(gid);
      });

      const actionButtons = [againBtn];
      if (victoryState.storyChapterCleared) {
        const storyNextBtn = el('button', {
          type: 'button',
          className: 'ui-btn ui-btn-primary',
          text: '📖 Next Story Chapter →',
        });
        storyNextBtn.addEventListener('click', () => {
          playSound('levelup');
          victoryState = null;
          lastKey = '';
          rootEl.hidden = true;
          rootEl.textContent = '';
          callbacks.onClaimStoryChapter?.();
        });
        actionButtons.unshift(storyNextBtn);
      } else {
        const doneBtn = el('button', {
          type: 'button',
          className: 'ui-btn ui-btn-teal',
          text: '✨ Keep Exploring',
        });
        doneBtn.addEventListener('click', () => {
          playSound('tap');
          victoryState = null;
          lastKey = '';
          rootEl.hidden = true;
          rootEl.textContent = '';
          callbacks.onDone?.();
        });
        actionButtons.push(doneBtn);
      }

      const pills = [
        el('span', { className: 'mg-pill', text: `✨ +${victoryState.gemsEarned} Gems!` }),
        victoryState.isNewBest ? el('span', { className: 'mg-pill', text: '🏆 New Best!' }) : null,
        victoryState.storyChapterCleared
          ? el('span', {
              className: 'mg-pill',
              text: `💎 Recovered ${victoryState.storyChapterCleared.chapter.shardEmoji} ${victoryState.storyChapterCleared.chapter.shardName}!`,
            })
          : null,
      ].filter(Boolean);

      rootEl.appendChild(
        el('div', { className: 'mg-victory-card' }, [
          el('h3', { className: 'mg-victory-title', text: victoryState.title }),
          el('p', { className: 'mg-victory-sub', text: victoryState.summary }),
          el('div', { className: 'mg-stats', style: { justifyContent: 'center' } }, pills),
          el('div', { className: 'mg-victory-actions' }, actionButtons),
        ])
      );
      return;
    }

    if (!snapshot) {
      if (lastKey !== '') {
        lastKey = '';
        rootEl.hidden = true;
        rootEl.textContent = '';
      }
      return;
    }

    const key = `${snapshot.gameId}|${snapshot.statA}|${snapshot.statB}|${snapshot.statC}|${snapshot.showReplay}|${flashText}`;
    if (key === lastKey) return;
    lastKey = key;
    rootEl.hidden = false;
    rootEl.textContent = '';

    const statsChildren = [
      el('span', { className: 'mg-pill', text: snapshot.statA }),
      el('span', { className: 'mg-pill', text: snapshot.statB }),
      el('span', { className: 'mg-pill', text: snapshot.statC }),
    ];

    if (snapshot.showReplay) {
      const replayBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-teal ui-btn-sm',
        style: { minHeight: '38px', padding: '0 10px' },
        text: '🔊 Replay',
      });
      replayBtn.addEventListener('click', () => {
        playSound('tap');
        callbacks.onReplayMelody?.();
      });
      statsChildren.push(replayBtn);
    }

    const quitBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minHeight: '38px', padding: '0 10px' },
      text: '✕ Exit',
    });
    quitBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onQuit?.();
    });
    statsChildren.push(quitBtn);

    rootEl.appendChild(
      el('div', { className: 'mg-bar' }, [
        el('span', { className: 'mg-title', text: `${snapshot.emoji} ${snapshot.title}` }),
        el('div', { className: 'mg-stats' }, statsChildren),
      ])
    );

    if (flashText) {
      rootEl.appendChild(el('div', { className: 'mg-flash', text: flashText }));
    }
  }

  function showFlash(text) {
    flashText = text || '';
    lastKey = '';
    if (flashTimer) window.clearTimeout(flashTimer);
    if (flashText) {
      flashTimer = window.setTimeout(() => {
        flashText = '';
        lastKey = '';
      }, 1450);
    }
  }

  function showVictory(result) {
    victoryState = result;
    flashText = '';
    lastKey = '';
    renderView(null);
  }

  function clear() {
    victoryState = null;
    flashText = '';
    lastKey = '';
    if (rootEl) {
      rootEl.hidden = true;
      rootEl.textContent = '';
    }
  }

  return { update: renderView, showFlash, showVictory, clear };
}
