/* =====================================================================
   Unicorn Island 3D — Interactive 4-Step BC Curriculum Tutorial Overlay
   Compact top-center coach card with Read-Aloud & pulsing UI highlights.
   Never blocks the thumbstick, Jump/Ride buttons, or 3D viewport center.
   Exports: initTutorialOverlay(rootEl, callbacks)
   ===================================================================== */

import { getState, setOption } from '../state/gameState.js';
import { playSound, speakText, stopSpeaking } from '../audio/sound.js';

const STEPS = [
  {
    id: 'move',
    title: 'Step 1 of 4 · Move Around! 👣',
    body: 'Push the glowing circle on the bottom-left (or WASD) to walk around the snowy yard!',
    targetSelector: '.roblox-stick-zone',
  },
  {
    id: 'ride',
    title: 'Step 2 of 4 · Ride Your Unicorn! 🦄',
    body: 'Tap the glowing 🦄 Ride button on the bottom-right to hop on Starlight!',
    targetSelector: '.roblox-ride-btn',
  },
  {
    id: 'care',
    title: 'Step 3 of 4 · Keep Starlight Ready! 🍎',
    body: 'Tap Feed, Brush, or Pet! Caring keeps Starlight energized for BC Bond Missions.',
    targetSelector: '.hud-care-btn',
  },
  {
    id: 'quest',
    title: 'Step 4 of 4 · First BC Learning Quest! ✨',
    body: 'Follow the glowing 🧚 Fairy to the ✨ BC Quest Crystal ahead — or tap Start Quest to solve your first Grade 2/3 puzzle!',
    targetSelector: null,
  },
];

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

export function initTutorialOverlay(rootEl, callbacks = {}) {
  let active = false;
  let stepIdx = 0;
  let movedAccum = 0;
  let highlightedEls = [];

  function clearHighlights() {
    for (const node of highlightedEls) {
      node.classList.remove('tutorial-highlight');
    }
    highlightedEls = [];
  }

  function applyHighlight(selector) {
    clearHighlights();
    if (!selector || !active) return;
    const nodes = document.querySelectorAll(selector);
    nodes.forEach((n) => {
      n.classList.add('tutorial-highlight');
      highlightedEls.push(n);
    });
  }

  function finish(completed = true) {
    active = false;
    clearHighlights();
    stopSpeaking();
    if (rootEl) {
      rootEl.hidden = true;
      rootEl.textContent = '';
    }
    setOption('tutorialComplete', true);
    if (completed) {
      callbacks.onComplete?.();
    }
  }

  function render() {
    if (!rootEl || !active) return;
    const step = STEPS[stepIdx];
    if (!step) {
      finish(true);
      return;
    }

    rootEl.hidden = false;
    rootEl.textContent = '';

    const readBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-teal ui-btn-sm',
      'aria-label': 'Read step aloud',
      text: '🔊',
    });
    readBtn.addEventListener('click', () => {
      playSound('tap');
      speakText(`${step.title}. ${step.body}`);
    });

    const skipBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      text: 'Skip',
    });
    skipBtn.addEventListener('click', () => {
      playSound('tap');
      finish(false);
    });

    const actions = [readBtn, skipBtn];
    if (step.id === 'quest') {
      const startBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-primary ui-btn-sm',
        text: '✨ Start Quest!',
      });
      startBtn.addEventListener('click', () => {
        playSound('tap');
        callbacks.onStartFirstQuest?.();
      });
      actions.unshift(startBtn);
    }

    const card = el('div', { className: 'tutorial-card', role: 'status', 'aria-live': 'polite' }, [
      el('div', { className: 'tutorial-card-copy' }, [
        el('div', { className: 'tutorial-title', text: step.title }),
        el('p', { className: 'tutorial-body', text: step.body }),
      ]),
      el('div', { className: 'tutorial-actions' }, actions),
    ]);

    rootEl.appendChild(card);
    // Defer highlight slightly so HUD buttons exist in DOM
    requestAnimationFrame(() => applyHighlight(step.targetSelector));
  }

  function advanceTo(nextIdx) {
    if (!active) return;
    if (nextIdx >= STEPS.length) {
      finish(true);
      return;
    }
    stepIdx = nextIdx;
    playSound('success');
    render();
    callbacks.onStepChange?.(STEPS[stepIdx].id, stepIdx);
  }

  function start() {
    if (getState().tutorialComplete) return;
    active = true;
    stepIdx = 0;
    movedAccum = 0;
    render();
    callbacks.onStepChange?.(STEPS[0].id, 0);
  }

  function restart() {
    setOption('tutorialComplete', false);
    active = true;
    stepIdx = 0;
    movedAccum = 0;
    render();
    callbacks.onStepChange?.(STEPS[0].id, 0);
  }

  function stop() {
    active = false;
    clearHighlights();
    stopSpeaking();
    if (rootEl) {
      rootEl.hidden = true;
      rootEl.textContent = '';
    }
  }

  function notifyMove(delta = 0) {
    if (!active || STEPS[stepIdx]?.id !== 'move') return;
    movedAccum += Math.max(0, delta);
    if (movedAccum >= 1.6) {
      advanceTo(1);
    }
  }

  function notifyRide() {
    if (!active || STEPS[stepIdx]?.id !== 'ride') return;
    advanceTo(2);
  }

  function notifyCare() {
    if (!active || STEPS[stepIdx]?.id !== 'care') return;
    advanceTo(3);
  }

  function notifyQuestComplete() {
    if (!active) return;
    finish(true);
  }

  function refreshHighlights() {
    if (active && STEPS[stepIdx]) {
      applyHighlight(STEPS[stepIdx].targetSelector);
    }
  }

  return {
    start,
    restart,
    stop,
    refreshHighlights,
    isActive: () => active,
    getStep: () => (active ? STEPS[stepIdx]?.id || null : null),
    notifyMove,
    notifyRide,
    notifyCare,
    notifyQuestComplete,
  };
}
