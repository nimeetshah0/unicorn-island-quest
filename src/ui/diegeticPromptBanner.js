/* =====================================================================
   Unicorn Island 3D — Non-Blocking Top Diegetic Prompt Banner
   Mounts in sibling #diegetic-banner-root so hud.js re-renders never
   destroy it. Capped <= 20% viewport height on 9.7"-10.2" iPads.
   ===================================================================== */

import { CURRICULUM_PILLARS } from '../data/curriculum.js';

const PILLAR_MAP = new Map(CURRICULUM_PILLARS.map((p) => [p.id, p]));
const BADGES = ['A', 'B', 'C', 'D'];
const BADGE_CLASSES = ['badge-a', 'badge-b', 'badge-c', 'badge-d'];

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const ch of children) {
    if (ch == null || ch === false) continue;
    node.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
  }
  return node;
}

export function initDiegeticPromptBanner(hostEl, { onExit, onSpeak, isNarrationMuted } = {}) {
  let currentQuest = null;
  let currentRunway = null;
  let currentMode = 'kinetic';
  let currentHint = '';
  let currentStory = '';

  function render() {
    if (!hostEl) return;
    hostEl.textContent = '';
    if (!currentQuest && !currentRunway) {
      hostEl.hidden = true;
      return;
    }

    if (currentRunway && !currentQuest) {
      const { theme, hitCount = 0, total = 3, nextCue = 'Trot, Jump & Pose!' } = currentRunway;
      const themePill = el('span', {
        className: 'diegetic-subj-pill',
        text: `${theme?.emoji || '✨'} ${theme?.label || 'Runway Show'}`,
      });
      const beatPill = el('span', {
        className: 'diegetic-mode-pill',
        text: `Beats ${hitCount}/${total}`,
      });
      const exitBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-sm diegetic-action-btn',
        'aria-label': 'Exit runway show',
        text: '✕ Exit',
      });
      exitBtn.addEventListener('click', () => {
        clear();
        onExit?.();
      });
      const headerRow = el('div', { className: 'diegetic-header' }, [
        themePill,
        beatPill,
        el('div', { className: 'diegetic-prompt-text', text: nextCue }),
        el('div', { className: 'diegetic-controls' }, [exitBtn]),
      ]);
      const card = el(
        'div',
        { className: 'diegetic-banner-card', role: 'region', 'aria-label': 'Runway Finale' },
        [headerRow]
      );
      hostEl.appendChild(card);
      hostEl.hidden = false;
      return;
    }

    const pillar = PILLAR_MAP.get(currentQuest.subject);
    const subjBadge = el('span', {
      className: 'diegetic-subj-pill',
      text: `${pillar?.emoji || '✨'} ${pillar?.label || 'BC Quest'}`,
    });

    const modeBadge = el('span', {
      className: 'diegetic-mode-pill',
      text: currentMode === 'pedestal' ? 'Step on Pad' : 'Ride Through Arch',
    });

    const speakMuted = Boolean(isNarrationMuted?.());
    const speakBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm diegetic-action-btn',
      'aria-label': speakMuted ? 'Narration muted' : 'Read prompt aloud',
      title: speakMuted ? 'Voice Off (unmute to read aloud)' : 'Read aloud',
      disabled: speakMuted ? true : false,
      text: speakMuted ? '🔇' : '🗣️',
    });
    speakBtn.addEventListener('click', () => {
      if (isNarrationMuted?.()) return;
      const parts = [currentStory, currentQuest.prompt].filter(Boolean);
      onSpeak?.(parts.join(' '));
    });

    const exitBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm diegetic-action-btn',
      'aria-label': 'Exit challenge',
      text: '✕ Exit',
    });
    exitBtn.addEventListener('click', () => {
      clear();
      onExit?.();
    });

    const headerRow = el('div', { className: 'diegetic-header' }, [
      subjBadge,
      modeBadge,
      el('div', { className: 'diegetic-prompt-text', text: currentQuest.prompt || '' }),
      el('div', { className: 'diegetic-controls' }, [speakBtn, exitBtn]),
    ]);

    const cardChildren = [headerRow];

    if (currentStory) {
      cardChildren.push(
        el('div', { className: 'diegetic-story-line', text: currentStory })
      );
    }

    const opts = Array.isArray(currentQuest.displayOptions)
      ? currentQuest.displayOptions
      : (currentQuest.options || []);
    if (opts.length > 0 && (currentMode === 'pedestal' || opts.some((o) => String(o ?? '').length > 10))) {
      const legendRow = el(
        'div',
        { className: 'diegetic-choices-row' },
        opts.slice(0, 4).map((opt, idx) =>
          el('span', { className: `diegetic-choice-chip ${BADGE_CLASSES[idx] || ''}` }, [
            el('strong', { text: `${BADGES[idx] || idx + 1}: ` }),
            String(opt ?? ''),
          ])
        )
      );
      cardChildren.push(legendRow);
    }

    if (currentHint) {
      cardChildren.push(
        el('div', { className: 'diegetic-hint-line', role: 'status', text: `💡 ${currentHint}` })
      );
    }

    const card = el('div', { className: 'diegetic-banner-card', role: 'region', 'aria-label': 'Active BC Quest' }, cardChildren);
    hostEl.appendChild(card);
    hostEl.hidden = false;
  }

  function show(quest, { mode = 'kinetic', hintText = '', storyText = '' } = {}) {
    currentRunway = null;
    currentQuest = quest || null;
    currentMode = mode || quest?.mode || 'kinetic';
    currentHint = hintText || '';
    currentStory = storyText || quest?.story || '';
    render();
  }

  function showRunwayStatus({ theme, hitCount = 0, total = 3, nextCue = 'Trot, Jump & Pose!' } = {}) {
    currentQuest = null;
    currentHint = '';
    currentStory = '';
    currentRunway = { theme, hitCount, total, nextCue };
    render();
  }

  function showHint(text) {
    if (!currentQuest) return;
    currentHint = String(text || '');
    render();
  }

  function refreshMuteState() {
    if (currentQuest || currentRunway) render();
  }

  function clear() {
    currentQuest = null;
    currentRunway = null;
    currentHint = '';
    currentStory = '';
    if (hostEl) {
      hostEl.textContent = '';
      hostEl.hidden = true;
    }
  }

  return {
    show,
    showRunwayStatus,
    showHint,
    refreshMuteState,
    clear,
    isVisible: () => Boolean((currentQuest || currentRunway) && hostEl && !hostEl.hidden),
  };
}
