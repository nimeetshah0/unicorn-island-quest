/* =====================================================================
   Vaani's Unicorn Island Quest — State, Gems, Eggs, Unicorns & Audio
   ===================================================================== */
window.BCQuest = (function () {
  'use strict';

  const STORAGE_KEY = 'bc_winter_quest_v1';
  const Data = window.BCQuestData;

  function createDefaultState() {
    return {
      onboardingComplete: false,
      explorerName: 'Vaani',
      avatarId: 'starlight',
      gradeMode: 2,
      theme: 'auto',
      soundEnabled: true,
      snowPaused: false,
      stars: 0, // Current spendable Magic Gems ✨
      lifetimeGems: 0, // Total Magic Gems ever earned (powers Keeper Level so feeding never de-levels!)
      streak: 0,
      bestStreak: 0,
      eggProgress: 0, // 0..3 wins to hatch next unicorn
      hatchedUnicorns: ['starlight'],
      unicornHearts: { starlight: 1 },
      selectedDay: 1,
      stats: {
        mathMental: 0, mathCoins: 0, mathPattern: 0, mathFraction: 0,
        wordStory: 0, wordForge: 0, wordDetective: 0,
        sciLifecycle: 0, sciMatter: 0, sciWater: 0, sciForces: 0,
        worldRegions: 0, worldIndigenous: 0, worldAdst: 0
      },
      completedOffscreen: [],
      savedStories: [],
      unlockedBadges: [],
      unlockedDecorations: ['fireplace'],
      activeDecorations: ['fireplace']
    };
  }

  let state = loadState();
  let audioCtx = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const base = createDefaultState();
      const hatched = Array.isArray(parsed.hatchedUnicorns) && parsed.hatchedUnicorns.length
        ? Array.from(new Set(['starlight', ...parsed.hatchedUnicorns]))
        : ['starlight'];
      return {
        ...base,
        ...parsed,
        onboardingComplete: Boolean(parsed.onboardingComplete),
        lifetimeGems: typeof parsed.lifetimeGems === 'number' ? Math.max(parsed.lifetimeGems, parsed.stars || 0) : (parsed.stars || 0),
        hatchedUnicorns: hatched,
        unicornHearts: { ...base.unicornHearts, ...(parsed.unicornHearts || {}) },
        stats: { ...base.stats, ...(parsed.stats || {}) },
        completedOffscreen: Array.isArray(parsed.completedOffscreen) ? parsed.completedOffscreen : [],
        savedStories: Array.isArray(parsed.savedStories) ? parsed.savedStories : [],
        unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
        unlockedDecorations: Array.isArray(parsed.unlockedDecorations) ? Array.from(new Set(['fireplace', ...parsed.unlockedDecorations])) : ['fireplace'],
        activeDecorations: Array.isArray(parsed.activeDecorations) ? parsed.activeDecorations : ['fireplace']
      };
    } catch (e) {
      return createDefaultState();
    }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* noop */ }
  }

  function getState() { return state; }

  function resetState() {
    state = createDefaultState();
    saveState();
  }

  function announce(msg) {
    const el = document.getElementById('sr-announcer');
    if (!el) return;
    el.textContent = '';
    setTimeout(() => { el.textContent = msg; }, 40);
  }

  function showToast(message) {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    while (stack.children.length >= 2) stack.firstElementChild.remove();
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    stack.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 2800);
  }

  function spawnSparkles() {
    const layer = document.getElementById('sparkle-burst-layer');
    if (!layer) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const emojis = ['✨', '🌈', '🦄', '💖', '⭐'];
    for (let i = 0; i < 10; i++) {
      const s = document.createElement('span');
      s.className = 'burst-sparkle';
      s.textContent = emojis[i % emojis.length];
      s.style.setProperty('--bx', `${22 + Math.random() * 56}%`);
      s.style.setProperty('--by', `${28 + Math.random() * 28}%`);
      s.style.setProperty('--bd', `${(Math.random() * 0.18).toFixed(2)}s`);
      layer.appendChild(s);
      setTimeout(() => s.remove(), 1100);
    }
  }

  function playSound(type) {
    if (!state.soundEnabled) return;
    try {
      const AudioContextRef = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextRef) return;
      if (!audioCtx) audioCtx = new AudioContextRef();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const playTone = (freq, start, dur, vol, wave) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(0.001, now + start);
        gain.gain.exponentialRampToValueAtTime(vol || 0.08, now + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      };

      if (type === 'success') {
        playTone(523.25, 0, 0.14, 0.07, 'triangle');
        playTone(659.25, 0.09, 0.16, 0.07, 'triangle');
        playTone(783.99, 0.18, 0.24, 0.08, 'triangle');
      } else if (type === 'hatch' || type === 'levelup') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          playTone(f, idx * 0.08, 0.28, 0.08, 'triangle');
        });
      } else if (type === 'coin') {
        playTone(987.77, 0, 0.09, 0.06, 'sine');
        playTone(1318.5, 0.06, 0.16, 0.06, 'sine');
      } else if (type === 'retry') {
        playTone(293.66, 0, 0.18, 0.05, 'sine');
        playTone(246.94, 0.12, 0.22, 0.05, 'sine');
      } else {
        playTone(587.33, 0, 0.08, 0.04, 'sine');
      }
    } catch (e) { /* noop */ }
  }

  function speakText(text) {
    if (!('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text));
      utter.lang = 'en-CA';
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    } catch (e) { /* noop */ }
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) { /* noop */ }
    }
  }

  function canSpeak() { return 'speechSynthesis' in window; }

  function getLevelInfo(gemsOverride) {
    const gems = typeof gemsOverride === 'number' ? gemsOverride : (state.lifetimeGems || state.stars || 0);
    let current = Data.LEVELS[0];
    let next = Data.LEVELS[1] || null;
    for (let i = 0; i < Data.LEVELS.length; i++) {
      if (gems >= Data.LEVELS[i].minGems) {
        current = Data.LEVELS[i];
        next = Data.LEVELS[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, Math.round(((gems - current.minGems) / (next.minGems - current.minGems)) * 100)) : 100;
    return { ...current, next, pct, gems };
  }

  function getEggStatus() {
    const nextUnicorn = Data.UNICORNS.find((u) => !state.hatchedUnicorns.includes(u.id)) || null;
    const progress = Math.min(3, state.eggProgress || 0);
    return {
      progress,
      goal: 3,
      ready: Boolean(nextUnicorn && progress >= 3),
      allHatched: !nextUnicorn,
      nextUnicorn
    };
  }

  function hatchNextUnicorn() {
    const status = getEggStatus();
    if (!status.ready || !status.nextUnicorn) return null;
    const u = status.nextUnicorn;
    state.hatchedUnicorns.push(u.id);
    state.unicornHearts[u.id] = 1;
    state.eggProgress = 0;
    state.stars += 5;
    state.lifetimeGems = (state.lifetimeGems || 0) + 5;
    playSound('hatch');
    spawnSparkles();
    checkUnlocks();
    saveState();
    announce(`Hooray! ${u.name} the ${u.title} hatched on Unicorn Island!`);
    if (window.BCQuestApp && typeof window.BCQuestApp.updateHeader === 'function') {
      window.BCQuestApp.updateHeader();
    }
    return u;
  }

  function feedUnicorn(unicornId, treatId) {
    const treat = Data.TREATS.find((t) => t.id === treatId);
    if (!treat || !state.hatchedUnicorns.includes(unicornId)) return { ok: false, reason: 'missing' };
    if (state.stars < treat.cost) return { ok: false, reason: 'gems' };
    state.stars -= treat.cost;
    const cur = state.unicornHearts[unicornId] || 1;
    state.unicornHearts[unicornId] = Math.min(5, cur + treat.hearts);
    playSound('coin');
    spawnSparkles();
    checkUnlocks();
    saveState();
    if (window.BCQuestApp && typeof window.BCQuestApp.updateHeader === 'function') {
      window.BCQuestApp.updateHeader();
    }
    return { ok: true, hearts: state.unicornHearts[unicornId], treat };
  }

  function resetStreak() {
    state.streak = 0;
    saveState();
  }

  function checkUnlocks() {
    const newBadges = [];
    const newDecor = [];
    Data.BADGES.forEach((b) => {
      if (!state.unlockedBadges.includes(b.id) && b.check(state)) {
        state.unlockedBadges.push(b.id);
        newBadges.push(b);
      }
    });
    Data.DECORATIONS.forEach((d) => {
      if (state.unlockedDecorations.includes(d.id)) return;
      let earned = false;
      if (d.unlockType === 'free') earned = true;
      if (d.unlockType === 'stars' && state.stars >= d.unlockValue) earned = true;
      if (d.unlockType === 'stat' && (state.stats[d.statKey] || 0) >= d.unlockValue) earned = true;
      if (earned) {
        state.unlockedDecorations.push(d.id);
        if (!state.activeDecorations.includes(d.id)) state.activeDecorations.push(d.id);
        newDecor.push(d);
      }
    });
    if (newBadges.length > 0) showToast(`🏅 Badge: ${newBadges[0].icon} ${newBadges[0].name}!`);
    if (newDecor.length > 0) showToast(`🎁 Island Gift: ${newDecor[0].icon} ${newDecor[0].name}!`);
  }

  function awardProgress(metricKey, baseGems, label) {
    const prevLevel = getLevelInfo().level;
    if (metricKey && Object.prototype.hasOwnProperty.call(state.stats, metricKey)) {
      state.stats[metricKey] = (state.stats[metricKey] || 0) + 1;
    }

    state.streak = (state.streak || 0) + 1;
    if (state.streak > (state.bestStreak || 0)) state.bestStreak = state.streak;
    const bonus = state.streak >= 3 ? 2 : state.streak === 2 ? 1 : 0;
    const totalGems = (typeof baseGems === 'number' ? baseGems : 3) + bonus;
    state.stars += totalGems;
    state.lifetimeGems = (state.lifetimeGems || 0) + totalGems;

    const egg = getEggStatus();
    if (!egg.allHatched && state.eggProgress < 3) {
      state.eggProgress += 1;
    }

    const nextLevel = getLevelInfo();
    playSound(state.eggProgress >= 3 && !egg.allHatched ? 'hatch' : 'success');
    spawnSparkles();

    const streakNote = state.streak >= 3 ? ' 🌈 Streak!' : state.streak === 2 ? ' 🔥 2x!' : '';
    const msg = `${label || 'Yay!'} (+${totalGems} ✨)${streakNote}`;
    showToast(msg);
    announce(msg);

    checkUnlocks();
    saveState();

    if (window.BCQuestApp && typeof window.BCQuestApp.updateHeader === 'function') {
      window.BCQuestApp.updateHeader();
    }
    if (nextLevel.level > prevLevel && window.BCQuestApp && typeof window.BCQuestApp.showLevelUp === 'function') {
      setTimeout(() => window.BCQuestApp.showLevelUp(nextLevel), 320);
    }
  }

  function toggleOffscreenDay(dayNum, checked) {
    const idx = state.completedOffscreen.indexOf(dayNum);
    if (checked && idx === -1) {
      state.completedOffscreen.push(dayNum);
      state.stars += 5;
      state.lifetimeGems = (state.lifetimeGems || 0) + 5;
      playSound('hatch');
      spawnSparkles();
      showToast(`Day ${dayNum} complete! (+5 ✨)`);
      checkUnlocks();
    } else if (!checked && idx !== -1) {
      state.completedOffscreen.splice(idx, 1);
      state.stars = Math.max(0, state.stars - 5);
    }
    saveState();
    if (window.BCQuestApp && typeof window.BCQuestApp.updateHeader === 'function') {
      window.BCQuestApp.updateHeader();
    }
  }

  function getNextRecommendedQuest() {
    for (const dayObj of Data.DAILY_QUESTS) {
      for (const task of dayObj.tasks) {
        if ((state.stats[task.metricKey] || 0) < task.targetCount) {
          return { day: dayObj.day, ...task };
        }
      }
    }
    return { day: 14, label: 'Play any favourite game!', lodge: 'math', subtab: 'mental' };
  }

  function getAvatarEmoji() {
    const found = Data.AVATARS.find((a) => a.id === state.avatarId);
    return found ? found.emoji : '🦄';
  }

  function isNightTheme() {
    if (state.theme === 'dark') return true;
    if (state.theme === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function formatCAD(cents) {
    return cents < 100 ? `${cents}¢` : `$${(cents / 100).toFixed(2)}`;
  }

  function escapeHTML(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy;
  }

  function renderSpeakButton(text, label) {
    if (!canSpeak()) return '';
    return `<button type="button" class="speak-btn" data-speak="${escapeHTML(text)}"><span aria-hidden="true">🔊</span><span>${escapeHTML(label || 'Read to me')}</span></button>`;
  }

  function bindSpeakButtons(root) {
    root.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => speakText(btn.dataset.speak));
    });
  }

  function renderRoundDots() {
    const egg = getEggStatus();
    if (egg.allHatched) {
      return `<div class="round-dots" aria-label="All unicorns hatched"><span aria-hidden="true">🌈 All 8 Unicorns Hatched!</span></div>`;
    }
    const streakHTML = state.streak >= 2 ? `<span class="streak-pill">${state.streak >= 3 ? '🌈' : '🔥'} ${state.streak}</span>` : '';
    return `
      <div class="row-wrap">
        ${streakHTML}
        <div class="round-dots" aria-label="Mystery egg charge ${egg.progress} of 3">
          <span aria-hidden="true">🥚</span>
          ${Array.from({ length: 3 }, (_, i) => `<span class="round-dot ${i < egg.progress ? 'lit' : ''}" aria-hidden="true">${i < egg.progress ? '★' : '○'}</span>`).join('')}
        </div>
      </div>
    `;
  }

  function setupDialogFallbacks() {
    document.querySelectorAll('dialog').forEach((dialog) => {
      dialog.addEventListener('close', () => {
        if (dialog.id === 'confirm-reset-dialog' && dialog.returnValue === 'reset') {
          resetState();
          showToast('Fresh Unicorn Island started!');
          if (window.BCQuestApp && typeof window.BCQuestApp.refreshAll === 'function') window.BCQuestApp.refreshAll();
        }
        dialog.returnValue = '';
      });
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => { if (pressedOutside && isOutside(e, dialog)) dialog.close(); pressedOutside = false; });
      });
    }
  }

  return {
    getState, saveState, resetState, announce, showToast, spawnSparkles,
    playSound, speakText, stopSpeaking, canSpeak,
    getLevelInfo, getEggStatus, hatchNextUnicorn, feedUnicorn, resetStreak,
    awardProgress, toggleOffscreenDay, getNextRecommendedQuest,
    getAvatarEmoji, isNightTheme, formatCAD, escapeHTML, shuffle,
    renderSpeakButton, bindSpeakButtons, renderRoundDots, setupDialogFallbacks
  };
})();
