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
  UNICORN_TATTOOS,
} from '../data/catalog.js';
import {
  getState,
  isItemUnlocked,
  setAppearance,
  setOption,
  unlockItem,
} from '../state/gameState.js';
import { getNextExplorerName, getNextUnicornName } from '../data/names.js';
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
  { key: 'tattoo', label: 'Magic Tattoo ✨', items: UNICORN_TATTOOS },
];

export function getFocusKey(target, fieldKey, itemId) {
  if (target === 'avatar') {
    if (fieldKey === 'skinTone') return 'avatar_face';
    if (fieldKey === 'hairStyle' || fieldKey === 'hairColor') return 'avatar_hair';
    if (fieldKey === 'outfit') return 'avatar_outfit';
    if (fieldKey === 'accessory') {
      if (itemId === 'crystalCape' || itemId === 'fairyWings') return 'avatar_back';
      if (itemId === 'coolSunglasses') return 'avatar_face';
      if (
        itemId === 'knitBeanie' ||
        itemId === 'starlightCrown' ||
        itemId === 'flowerGarland' ||
        itemId === 'strawSunHat' ||
        itemId === 'rainbowVisor'
      ) return 'avatar_headwear';
    }
    return 'avatar_overview';
  }
  if (fieldKey === 'coat') return 'unicorn_overview';
  if (fieldKey === 'mane') return 'unicorn_mane';
  if (fieldKey === 'horn') return 'unicorn_horn';
  if (fieldKey === 'tattoo') return 'unicorn_tattoo';
  if (fieldKey === 'accessory') {
    if (itemId === 'cozyScarf') return 'unicorn_neck';
    if (itemId === 'pegasusWings') return 'unicorn_wings';
    if (itemId === 'rainbowSaddle') return 'unicorn_saddle';
    if (itemId === 'flowerCrown' || itemId === 'royalTiara') return 'unicorn_horn';
    if (itemId === 'starlightAnklets') return 'unicorn_hooves';
  }
  return 'unicorn_overview';
}

export function initCustomizerModal(dialogEl, callbacks = {}) {
  let activeTab = 'avatar';
  let selectedLockedItem = null;
  let previewOverrides = { avatar: {}, unicorn: {} };
  let feedbackMsg = '';
  let feedbackEl = null;
  let lockedPanelEl = null;

  const bodyEl = dialogEl?.querySelector('#customizer-dialog-body') || dialogEl;

  dialogEl?.addEventListener('close', () => {
    dialogEl.returnValue = '';
    selectedLockedItem = null;
    previewOverrides = { avatar: {}, unicorn: {} };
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
    delete previewOverrides[target][fieldKey];
    setAppearance(target, { [fieldKey]: item.id });
    playSound('coin');
    feedbackMsg = `Equipped ${item.emoji} ${item.name}!`;
    updateFeedbackNode();
    if (selectedLockedItem && selectedLockedItem.target === target && selectedLockedItem.fieldKey === fieldKey) {
      selectedLockedItem = null;
      if (lockedPanelEl) {
        lockedPanelEl.remove();
        lockedPanelEl = null;
      }
    }
    for (const sibling of grid.querySelectorAll('button.swatch-btn')) {
      const isSelected = sibling === activeBtn;
      sibling.setAttribute('aria-pressed', String(isSelected));
      sibling.classList.remove('is-previewing');
      const existingBadge = sibling.querySelector('[data-wearing-badge="true"]');
      if (isSelected && !existingBadge) {
        sibling.appendChild(createWearingBadge());
      } else if (!isSelected && existingBadge) {
        existingBadge.remove();
      }
      const prevBadge = sibling.querySelector('[data-preview-badge="true"]');
      if (prevBadge) prevBadge.remove();
    }
    callbacks.onPreviewAppearance?.(previewOverrides);
    callbacks.onFocusChange?.(getFocusKey(target, fieldKey, item.id));
    callbacks.onAppearanceChange?.();
  }

  function applyItem(target, fieldKey, item) {
    delete previewOverrides[target][fieldKey];
    setAppearance(target, { [fieldKey]: item.id });
    playSound('coin');
    feedbackMsg = `Equipped ${item.emoji} ${item.name}!`;
    selectedLockedItem = null;
    callbacks.onPreviewAppearance?.(previewOverrides);
    callbacks.onFocusChange?.(getFocusKey(target, fieldKey, item.id));
    callbacks.onAppearanceChange?.();
    render();
  }

  function renderLockedPanel(target, fieldKey, item, state) {
    const canAfford = state.gems >= item.unlockCost;
    const buyBtn = el('button', {
      type: 'button',
      className: canAfford ? 'ui-btn ui-btn-primary ui-btn-sm' : 'ui-btn ui-btn-sm',
      disabled: !canAfford,
      style: canAfford ? { minHeight: '40px', padding: '0 12px', fontSize: '0.82rem' } : { opacity: '0.65', minHeight: '40px', padding: '0 12px', fontSize: '0.82rem' },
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
      className: 'ui-btn ui-btn-teal ui-btn-sm',
      style: { minHeight: '40px', padding: '0 12px', fontSize: '0.82rem' },
      text: '🎯 Solve 1 Quest!',
    });
    questBtn.addEventListener('click', () => {
      playSound('tap');
      const itemToUnlock = item;
      close();
      callbacks.onLaunchUnlockQuest?.(itemToUnlock);
    });

    const clearBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minHeight: '40px', padding: '0 10px', fontSize: '0.8rem' },
      text: '↺ Clear',
    });
    clearBtn.addEventListener('click', () => {
      playSound('tap');
      delete previewOverrides[target][fieldKey];
      selectedLockedItem = null;
      feedbackMsg = '';
      callbacks.onPreviewAppearance?.(previewOverrides);
      render();
    });

    return el('div', { className: 'customizer-preview-card' }, [
      el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, [
        el('span', {
          className: 'swatch-dot',
          style: { backgroundColor: item.color, width: '24px', height: '24px', flexShrink: '0' },
          'aria-hidden': 'true',
        }),
        el('div', { style: { flex: '1', minWidth: '0' } }, [
          el('div', { style: { fontWeight: '800', fontSize: '0.9rem', lineHeight: '1.2' }, text: `👀 Previewing 🔒 ${item.emoji} ${item.name}` }),
          el('div', { style: { fontSize: '0.75rem', color: 'var(--ink-muted)', lineHeight: '1.2' }, text: item.desc }),
        ]),
      ]),
      el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } }, [buyBtn, questBtn, clearBtn]),
    ]);
  }

  function renderSection(target, section, state) {
    const currentId = state.appearance[target][section.key];
    const grid = el('div', { className: 'swatch-grid', role: 'group', 'aria-label': section.label });

    for (const item of section.items) {
      const unlocked = isItemUnlocked(item.id);
      const equipped = item.id === currentId;
      const isPreviewing = previewOverrides[target]?.[section.key] === item.id;
      const btn = el(
        'button',
        {
          type: 'button',
          className: `swatch-btn${isPreviewing ? ' is-previewing' : ''}`,
          'aria-pressed': String(equipped),
          style: unlocked ? undefined : { opacity: isPreviewing ? '1' : '0.88', borderStyle: 'dashed' },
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
            : isPreviewing
              ? el('span', {
                  dataset: { previewBadge: 'true' },
                  style: { fontSize: '0.72rem', color: 'var(--accent-2)', fontWeight: '800' },
                  text: '👀 Preview',
                })
              : el('span', { style: { fontSize: '0.72rem', color: 'var(--accent-gold)' }, text: `🔒 ${item.unlockCost} ✨` }),
        ]
      );
      btn.addEventListener('click', () => {
        if (unlocked) {
          applyItemInPlace(target, section.key, item, grid, btn);
        } else {
          playSound('tap');
          selectedLockedItem = { target, fieldKey: section.key, item };
          previewOverrides[target][section.key] = item.id;
          feedbackMsg = '';
          callbacks.onPreviewAppearance?.(previewOverrides);
          callbacks.onFocusChange?.(getFocusKey(target, section.key, item.id));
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
    const prevScrollZone = bodyEl.querySelector('.customizer-scroll-zone');
    const prevScrollTop = prevScrollZone ? prevScrollZone.scrollTop : 0;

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

    const turnBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minHeight: '40px', padding: '0 10px', fontSize: '0.82rem' },
      title: 'Turn around to see all angles',
      'aria-label': 'Turn around to see all angles',
      text: '🔄 Turn',
    });
    turnBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onRotateSubject?.();
    });

    const header = el('div', { className: 'dialog-header' }, [
      el('h2', { id: 'customizer-dialog-title', text: '🎨 Island Wardrobe' }),
      el('div', { className: 'hud-pill-row' }, [
        turnBtn,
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
      callbacks.onFocusChange?.('avatar_overview');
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
      callbacks.onFocusChange?.('unicorn_overview');
      render();
    });

    const tabRow = el('div', { className: 'tab-row', role: 'tablist', 'aria-label': 'Wardrobe tabs' }, [
      avatarTabBtn,
      unicornTabBtn,
    ]);

    const sections = activeTab === 'avatar' ? AVATAR_SECTIONS : UNICORN_SECTIONS;

    feedbackEl = el('div', {
      className: 'quest-feedback',
      role: 'status',
      'aria-live': 'polite',
      hidden: !feedbackMsg,
      style: { borderColor: 'var(--accent-teal)' },
      text: feedbackMsg,
    });

    lockedPanelEl = null;
    const headerChildren = [header, tabRow, feedbackEl];
    if (selectedLockedItem && selectedLockedItem.target === activeTab) {
      lockedPanelEl = renderLockedPanel(
        selectedLockedItem.target,
        selectedLockedItem.fieldKey,
        selectedLockedItem.item,
        state
      );
      headerChildren.push(lockedPanelEl);
    }
    const headerZone = el('div', { className: 'customizer-header-zone' }, headerChildren);

    const scrollChildren = [];
    const isUnicornTab = activeTab === 'unicorn';
    const nameInputId = isUnicornTab ? 'wardrobe-unicorn-name' : 'wardrobe-player-name';
    const nameInput = el('input', {
      id: nameInputId,
      className: 'field-input',
      type: 'text',
      maxlength: '24',
      value: isUnicornTab ? (state.unicornName || 'Starlight') : (state.playerName || ''),
      placeholder: isUnicornTab ? 'Starlight' : 'Ridiculous Raccoon',
      style: { flex: '1', minWidth: '0', minHeight: '44px' },
    });
    nameInput.addEventListener('input', () => {
      const clean = nameInput.value.trim();
      if (!clean) return;
      setOption(isUnicornTab ? 'unicornName' : 'playerName', clean);
      callbacks.onNameChange?.();
    });

    const rollBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': isUnicornTab ? 'Pick a random unicorn name' : 'Pick a random fun explorer name',
      title: isUnicornTab ? 'Pick a random unicorn name' : 'Pick a random fun explorer name',
      style: { minWidth: '48px', minHeight: '44px', flexShrink: '0' },
      text: '🎲',
    });
    rollBtn.addEventListener('click', () => {
      playSound('tap');
      const next = isUnicornTab
        ? getNextUnicornName(nameInput.value)
        : getNextExplorerName(nameInput.value);
      nameInput.value = next;
      setOption(isUnicornTab ? 'unicornName' : 'playerName', next);
      feedbackMsg = isUnicornTab ? `Renamed unicorn to ${next}!` : `Renamed explorer to ${next}!`;
      updateFeedbackNode();
      callbacks.onNameChange?.();
    });

    scrollChildren.push(
      el('div', { style: { display: 'grid', gap: '6px' } }, [
        el('label', {
          className: 'field-label',
          for: nameInputId,
          text: isUnicornTab ? 'Your Unicorn’s Name' : 'Your Explorer Name',
        }),
        el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, [nameInput, rollBtn]),
      ])
    );

    for (const sec of sections) {
      scrollChildren.push(renderSection(activeTab, sec, state));
    }
    const scrollZone = el('div', { className: 'customizer-scroll-zone' }, scrollChildren);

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
    const footerZone = el('div', { className: 'customizer-footer-zone' }, [doneBtn]);

    bodyEl.appendChild(headerZone);
    bodyEl.appendChild(scrollZone);
    bodyEl.appendChild(footerZone);

    scrollZone.scrollTop = prevScrollTop;
  }

  function open(tab = 'avatar', opts = {}) {
    activeTab = tab === 'unicorn' ? 'unicorn' : 'avatar';
    selectedLockedItem = null;
    previewOverrides = { avatar: {}, unicorn: {} };
    feedbackMsg = '';
    callbacks.onFocusChange?.(activeTab === 'unicorn' ? 'unicorn_overview' : 'avatar_overview');
    render();
    if (dialogEl && !dialogEl.open) {
      dialogEl.showModal();
    }
    if (opts?.focusName) {
      const targetId = activeTab === 'unicorn' ? 'wardrobe-unicorn-name' : 'wardrobe-player-name';
      const inputEl = bodyEl?.querySelector(`#${targetId}`);
      if (inputEl && typeof inputEl.focus === 'function') {
        inputEl.focus();
        inputEl.select?.();
      }
    }
  }

  return { open, close };
}
