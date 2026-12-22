/* =====================================================================
   Unicorn Island 3D — Avatar & Unicorn Customizer Side-Drawer Dialog
   Native <dialog id="customizer-dialog" closedby="any">.
   ===================================================================== */

import {
  SKIN_TONES,
  HAIR_STYLES,
  HAIR_COLORS,
  OUTFITS,
  AVATAR_ACCESSORIES,
  UNICORN_COATS,
  UNICORN_MANES,
  UNICORN_HORNS,
  UNICORN_ACCESSORIES,
} from '../data/catalog.js';
import {
  getState,
  isItemUnlocked,
  setAppearance,
  unlockItem,
} from '../state/gameState.js';
import { playSound } from '../audio/sound.js';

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

const AVATAR_SECTIONS = [
  { key: 'skinTone', label: 'Skin Tone', items: SKIN_TONES },
  { key: 'hairStyle', label: 'Hair Style', items: HAIR_STYLES },
  { key: 'hairColor', label: 'Hair Colour', items: HAIR_COLORS },
  { key: 'outfit', label: 'Outfit', items: OUTFITS },
  { key: 'accessory', label: 'Accessory', items: AVATAR_ACCESSORIES },
];

const UNICORN_SECTIONS = [
  { key: 'coat', label: 'Coat', items: UNICORN_COATS },
  { key: 'mane', label: 'Mane', items: UNICORN_MANES },
  { key: 'horn', label: 'Horn', items: UNICORN_HORNS },
  { key: 'accessory', label: 'Accessory', items: UNICORN_ACCESSORIES },
];

export function initCustomizerModal(dialogEl, callbacks = {}) {
  let activeTab = 'avatar';
  let selectedLockedItem = null;
  let feedbackMsg = '';
  let feedbackEl = null;
  let lockedPanelEl = null;

  const bodyEl = dialogEl?.querySelector('#customizer-dialog-body') || dialogEl;

  dialogEl?.addEventListener('close', () => {
    dialogEl.returnValue = '';
    selectedLockedItem = null;
    feedbackMsg = '';
    feedbackEl = null;
    lockedPanelEl = null;
    callbacks.onClose?.();
  });

  function close() {
    if (dialogEl?.open) {
      dialogEl.close();
    }
  }

  function updateFeedbackNode() {
    if (!feedbackEl) return;
    feedbackEl.textContent = feedbackMsg;
    feedbackEl.hidden = !feedbackMsg;
  }

  function createWearingBadge() {
    return el('span', {
      dataset: { wearingBadge: 'true' },
      style: { fontSize: '0.72rem', color: 'var(--accent-2)' },
      text: '✓ Wearing',
    });
  }

  function applyItemInPlace(target, fieldKey, item, grid, activeBtn) {
    setAppearance(target, { [fieldKey]: item.id });
    playSound('coin');
    feedbackMsg = `Equipped ${item.emoji} ${item.name}!`;
    updateFeedbackNode();
    if (selectedLockedItem) {
      selectedLockedItem = null;
      if (lockedPanelEl) {
        lockedPanelEl.remove();
        lockedPanelEl = null;
      }
    }
    for (const sibling of grid.querySelectorAll('button.swatch-btn')) {
      const isSelected = sibling === activeBtn;
      sibling.setAttribute('aria-pressed', String(isSelected));
      const existingBadge = sibling.querySelector('[data-wearing-badge="true"]');
      if (isSelected && !existingBadge) {
        sibling.appendChild(createWearingBadge());
      } else if (!isSelected && existingBadge) {
        existingBadge.remove();
      }
    }
    callbacks.onAppearanceChange?.();
  }

  function applyItem(target, fieldKey, item) {
    setAppearance(target, { [fieldKey]: item.id });
    playSound('coin');
    feedbackMsg = `Equipped ${item.emoji} ${item.name}!`;
    selectedLockedItem = null;
    callbacks.onAppearanceChange?.();
    render();
  }

  function renderLockedPanel(target, fieldKey, item, state) {
    const canAfford = state.gems >= item.unlockCost;
    const buyBtn = el('button', {
      type: 'button',
      className: canAfford ? 'ui-btn ui-btn-primary' : 'ui-btn',
      disabled: !canAfford,
      style: canAfford ? undefined : { opacity: '0.65' },
      text: canAfford
        ? `🔓 Buy (${item.unlockCost} ✨)`
        : `Need ${item.unlockCost - state.gems} more ✨`,
    });
    buyBtn.addEventListener('click', () => {
      const res = unlockItem(item.id);
      if (res.ok) {
        applyItem(target, fieldKey, item);
      } else {
        playSound('retry');
        feedbackMsg = `You need ${res.needed} more ✨ Gems — or solve 1 Quest!`;
        render();
      }
    });

    const questBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-teal',
      text: '🎯 Solve 1 Quest to Unlock!',
    });
    questBtn.addEventListener('click', () => {
      playSound('tap');
      const itemToUnlock = item;
      close();
      callbacks.onLaunchUnlockQuest?.(itemToUnlock);
    });

    return el('div', { className: 'parent-card', style: { borderColor: 'var(--accent-2)', gap: '10px' } }, [
      el('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, [
        el('span', {
          className: 'swatch-dot',
          style: { backgroundColor: item.color, width: '32px', height: '32px' },
          'aria-hidden': 'true',
        }),
        el('div', {}, [
          el('div', { style: { fontWeight: '800', fontSize: '1rem' }, text: `🔒 ${item.emoji} ${item.name}` }),
          el('div', { style: { fontSize: '0.84rem', color: 'var(--ink-muted)' }, text: item.desc }),
        ]),
      ]),
      el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } }, [buyBtn, questBtn]),
    ]);
  }

  function renderSection(target, section, state) {
    const currentId = state.appearance[target][section.key];
    const grid = el('div', { className: 'swatch-grid', role: 'group', 'aria-label': section.label });

    for (const item of section.items) {
      const unlocked = isItemUnlocked(item.id);
      const equipped = item.id === currentId;
      const btn = el(
        'button',
        {
          type: 'button',
          className: 'swatch-btn',
          'aria-pressed': String(equipped),
          style: unlocked ? undefined : { opacity: '0.88', borderStyle: 'dashed' },
        },
        [
          el('span', {
            className: 'swatch-dot',
            style: { backgroundColor: item.color },
            'aria-hidden': 'true',
          }),
          el('span', { text: `${item.emoji} ${item.name}` }),
          unlocked
            ? equipped
              ? createWearingBadge()
              : null
            : el('span', { style: { fontSize: '0.72rem', color: 'var(--accent-gold)' }, text: `🔒 ${item.unlockCost} ✨` }),
        ]
      );
      btn.addEventListener('click', () => {
        if (unlocked) {
          applyItemInPlace(target, section.key, item, grid, btn);
        } else {
          playSound('tap');
          selectedLockedItem = { target, fieldKey: section.key, item };
          feedbackMsg = '';
          render();
        }
      });
      grid.appendChild(btn);
    }

    return el('div', { style: { display: 'grid', gap: '8px' } }, [
      el('h3', { style: { margin: '0', fontSize: '0.96rem' }, text: section.label }),
      grid,
    ]);
  }

  function render() {
    if (!bodyEl) return;
    const prevDialogScrollTop = dialogEl ? dialogEl.scrollTop : 0;
    const prevBodyScrollTop = bodyEl.scrollTop;
    const prevInner = bodyEl.querySelector('.dialog-inner');
    const prevInnerScrollTop = prevInner ? prevInner.scrollTop : 0;

    const state = getState();
    bodyEl.textContent = '';

    const closeBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Close wardrobe',
      text: '✕',
    });
    closeBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });

    const header = el('div', { className: 'dialog-header' }, [
      el('h2', { id: 'customizer-dialog-title', text: '🎨 Island Wardrobe' }),
      el('div', { className: 'hud-pill-row' }, [
        el('span', { className: 'hud-badge', text: `✨ ${state.gems}` }),
        closeBtn,
      ]),
    ]);

    const avatarTabBtn = el('button', {
      type: 'button',
      role: 'tab',
      className: 'tab-btn',
      'aria-selected': String(activeTab === 'avatar'),
      text: '👧 My Avatar',
    });
    avatarTabBtn.addEventListener('click', () => {
      playSound('tap');
      activeTab = 'avatar';
      selectedLockedItem = null;
      render();
    });

    const unicornTabBtn = el('button', {
      type: 'button',
      role: 'tab',
      className: 'tab-btn',
      'aria-selected': String(activeTab === 'unicorn'),
      text: '🦄 My Unicorn',
    });
    unicornTabBtn.addEventListener('click', () => {
      playSound('tap');
      activeTab = 'unicorn';
      selectedLockedItem = null;
      render();
    });

    const tabRow = el('div', { className: 'tab-row', role: 'tablist', 'aria-label': 'Wardrobe tabs' }, [
      avatarTabBtn,
      unicornTabBtn,
    ]);

    const sections = activeTab === 'avatar' ? AVATAR_SECTIONS : UNICORN_SECTIONS;

    const innerChildren = [header, tabRow];

    feedbackEl = el('div', {
      className: 'quest-feedback',
      role: 'status',
      'aria-live': 'polite',
      hidden: !feedbackMsg,
      style: { borderColor: 'var(--accent-teal)' },
      text: feedbackMsg,
    });
    innerChildren.push(feedbackEl);

    lockedPanelEl = null;
    if (selectedLockedItem && selectedLockedItem.target === activeTab) {
      lockedPanelEl = renderLockedPanel(
        selectedLockedItem.target,
        selectedLockedItem.fieldKey,
        selectedLockedItem.item,
        state
      );
      innerChildren.push(lockedPanelEl);
    }

    for (const sec of sections) {
      innerChildren.push(renderSection(activeTab, sec, state));
    }

    const doneBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      style: { width: '100%' },
      text: 'Done ✨',
    });
    doneBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });
    innerChildren.push(doneBtn);

    const inner = el('div', { className: 'dialog-inner' }, innerChildren);
    bodyEl.appendChild(inner);

    if (dialogEl) dialogEl.scrollTop = prevDialogScrollTop;
    bodyEl.scrollTop = prevBodyScrollTop;
    inner.scrollTop = prevInnerScrollTop;
  }

  function open(tab = 'avatar') {
    activeTab = tab === 'unicorn' ? 'unicorn' : 'avatar';
    selectedLockedItem = null;
    feedbackMsg = '';
    render();
    if (dialogEl && !dialogEl.open) {
      dialogEl.showModal();
    }
  }

  return { open, close };
}
