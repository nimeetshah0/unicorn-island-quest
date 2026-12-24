/* =====================================================================
   Unicorn Island 3D — 3-Step Kid-First Onboarding Studio
   Floating side-card keeping the live 3D Kid Avatar & Unicorn visible.
   ===================================================================== */

import {
  SKIN_TONES,
  HAIR_STYLES,
  HAIR_COLORS,
  OUTFITS,
  UNICORN_COATS,
  UNICORN_MANES,
} from '../data/catalog.js';
import { getState, setAppearance, setOption } from '../state/gameState.js';
import { getNextExplorerName, getNextUnicornName } from '../data/names.js';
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

export function initOnboardingStudio(rootEl, callbacks = {}) {
  let step = 1;
  let lastRenderedStep = null;

  function renderSwatchGroup(labelText, items, currentId, onSelect) {
    const grid = el('div', { className: 'swatch-grid', role: 'group', 'aria-label': labelText });
    for (const item of items) {
      const btn = el(
        'button',
        {
          type: 'button',
          className: 'swatch-btn',
          'aria-pressed': String(item.id === currentId),
        },
        [
          el('span', {
            className: 'swatch-dot',
            style: { backgroundColor: item.color },
            'aria-hidden': 'true',
          }),
          el('span', { text: `${item.emoji} ${item.name}` }),
        ]
      );
      btn.addEventListener('click', () => {
        playSound('tap');
        for (const sibling of grid.querySelectorAll('button.swatch-btn')) {
          sibling.setAttribute('aria-pressed', String(sibling === btn));
        }
        onSelect(item);
      });
      grid.appendChild(btn);
    }
    return el('div', { style: { display: 'grid', gap: '6px' } }, [
      el('span', { className: 'field-label', text: labelText }),
      grid,
    ]);
  }

  function renderStepIndicator() {
    const labels = ['1. You', '2. Unicorn', '3. Ready!'];
    const row = el('div', {
      className: 'hud-pill-row',
      style: { justifyContent: 'space-between' },
      'aria-label': `Step ${step} of 3`,
    });
    labels.forEach((lbl, idx) => {
      const s = idx + 1;
      const pill = el('span', {
        className: 'hud-badge',
        style:
          s === step
            ? {
                background: 'var(--accent)',
                color: 'var(--on-accent)',
                borderColor: 'transparent',
              }
            : s < step
              ? { borderColor: 'var(--accent-teal)', color: 'var(--accent-teal)' }
              : { opacity: '0.68' },
        text: s < step ? `✓ ${lbl}` : lbl,
      });
      row.appendChild(pill);
    });
    return row;
  }

  function renderStep1(state) {
    const nameInput = el('input', {
      id: 'onboarding-player-name',
      className: 'field-input',
      type: 'text',
      maxlength: '24',
      value: state.playerName || getNextExplorerName(),
      placeholder: 'Ridiculous Raccoon',
      autocomplete: 'nickname',
      style: { flex: '1', minWidth: '0' },
    });
    nameInput.addEventListener('input', () => {
      const val = nameInput.value.trim();
      if (val) setOption('playerName', val);
    });

    const rollNameBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Pick a random fun explorer name',
      title: 'Pick another fun random name',
      style: { minWidth: '48px', minHeight: '48px', flexShrink: '0' },
      text: '🎲',
    });
    rollNameBtn.addEventListener('click', () => {
      playSound('tap');
      const next = getNextExplorerName(nameInput.value);
      nameInput.value = next;
      setOption('playerName', next);
    });

    const nameField = el('div', { style: { display: 'grid', gap: '6px' } }, [
      el('label', { className: 'field-label', for: 'onboarding-player-name', text: 'Your Explorer Name' }),
      el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, [nameInput, rollNameBtn]),
    ]);

    const gradeRow = el('div', {
      style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' },
      role: 'group',
      'aria-label': 'Choose your grade',
    });
    for (const g of [2, 3]) {
      const active = Number(state.gradeMode) === g;
      const btn = el(
        'button',
        {
          type: 'button',
          className: `swatch-btn`,
          'aria-pressed': String(active),
          style: { minHeight: '60px' },
        },
        [
          el('span', { style: { fontSize: '1.1rem' }, text: g === 2 ? '🌟 Grade 2' : '🚀 Grade 3' }),
          el('span', {
            style: { color: 'var(--ink-muted)', fontWeight: '700' },
            text: g === 2 ? 'BC Grade 2 Quests' : 'BC Grade 3 Quests',
          }),
        ]
      );
      btn.addEventListener('click', () => {
        playSound('tap');
        setOption('gradeMode', g);
        for (const sibling of gradeRow.querySelectorAll('button.swatch-btn')) {
          sibling.setAttribute('aria-pressed', String(sibling === btn));
        }
      });
      gradeRow.appendChild(btn);
    }

    const gradeField = el('div', { style: { display: 'grid', gap: '6px' } }, [
      el('span', { className: 'field-label', text: 'Choose Your Grade' }),
      gradeRow,
    ]);

    const skins = renderSwatchGroup(
      'Skin Tone',
      SKIN_TONES,
      state.appearance.avatar.skinTone,
      (item) => {
        setAppearance('avatar', { skinTone: item.id });
        callbacks.onFocusChange?.('avatar_face');
        callbacks.onAppearanceChange?.();
      }
    );

    const starterHairs = HAIR_STYLES.filter((h) => h.unlockedByDefault);
    const hairStyles = renderSwatchGroup(
      'Starter Hair Style',
      starterHairs,
      state.appearance.avatar.hairStyle,
      (item) => {
        setAppearance('avatar', { hairStyle: item.id });
        callbacks.onFocusChange?.('avatar_hair');
        callbacks.onAppearanceChange?.();
      }
    );

    const starterHairColors = HAIR_COLORS.filter((c) => c.unlockedByDefault);
    const hairColors = renderSwatchGroup(
      'Hair Colour',
      starterHairColors,
      state.appearance.avatar.hairColor,
      (item) => {
        setAppearance('avatar', { hairColor: item.id });
        callbacks.onFocusChange?.('avatar_hair');
        callbacks.onAppearanceChange?.();
      }
    );

    const starterOutfits = OUTFITS.filter((o) => o.unlockedByDefault);
    const outfits = renderSwatchGroup(
      'Starter Outfit',
      starterOutfits,
      state.appearance.avatar.outfit,
      (item) => {
        setAppearance('avatar', { outfit: item.id });
        callbacks.onFocusChange?.('avatar_outfit');
        callbacks.onAppearanceChange?.();
      }
    );

    const nextBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      style: { width: '100%' },
      text: 'Next: Meet Your Unicorn! →',
    });
    nextBtn.addEventListener('click', () => {
      playSound('success');
      step = 2;
      callbacks.onFocusChange?.('unicorn_overview');
      render();
    });

    const turnBtn1 = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minHeight: '40px', padding: '0 10px', fontSize: '0.82rem', flexShrink: '0' },
      title: 'Turn around to see all angles',
      'aria-label': 'Turn around to see all angles',
      text: '🔄 Turn',
    });
    turnBtn1.addEventListener('click', () => {
      playSound('tap');
      callbacks.onRotateSubject?.();
    });

    return [
      el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } }, [
        el('h1', { tabindex: '-1', text: '✨ Create You!' }),
        turnBtn1,
      ]),
      el('p', {
        style: { margin: '0', color: 'var(--ink-muted)', fontSize: '0.94rem', lineHeight: '1.4' },
        text: 'Design your island explorer! Watch your 3D avatar update right beside you.',
      }),
      nameField,
      gradeField,
      skins,
      hairStyles,
      hairColors,
      outfits,
      nextBtn,
    ];
  }

  function renderStep2(state) {
    const unicornInput = el('input', {
      id: 'onboarding-unicorn-name',
      className: 'field-input',
      type: 'text',
      maxlength: '24',
      value: state.unicornName || 'Starlight',
      placeholder: 'Starlight',
      style: { flex: '1', minWidth: '0' },
    });
    unicornInput.addEventListener('input', () => {
      const val = unicornInput.value.trim();
      if (val) setOption('unicornName', val);
    });

    const rollUnicornBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Pick a random unicorn name',
      title: 'Pick another magical unicorn name',
      style: { minWidth: '48px', minHeight: '48px', flexShrink: '0' },
      text: '🎲',
    });
    rollUnicornBtn.addEventListener('click', () => {
      playSound('tap');
      const next = getNextUnicornName(unicornInput.value);
      unicornInput.value = next;
      setOption('unicornName', next);
    });

    const unicornNameField = el('div', { style: { display: 'grid', gap: '6px' } }, [
      el('label', { className: 'field-label', for: 'onboarding-unicorn-name', text: 'Your Unicorn’s Name' }),
      el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, [unicornInput, rollUnicornBtn]),
    ]);

    const starterCoats = UNICORN_COATS.filter((c) => c.unlockedByDefault);
    const coats = renderSwatchGroup(
      'Starter Coat',
      starterCoats,
      state.appearance.unicorn.coat,
      (item) => {
        setAppearance('unicorn', { coat: item.id });
        callbacks.onFocusChange?.('unicorn_overview');
        callbacks.onAppearanceChange?.();
      }
    );

    const starterManes = UNICORN_MANES.filter((m) => m.unlockedByDefault);
    const manes = renderSwatchGroup(
      'Starter Mane',
      starterManes,
      state.appearance.unicorn.mane,
      (item) => {
        setAppearance('unicorn', { mane: item.id });
        callbacks.onFocusChange?.('unicorn_mane');
        callbacks.onAppearanceChange?.();
      }
    );

    const backBtn = el('button', {
      type: 'button',
      className: 'ui-btn',
      text: '← Back',
    });
    backBtn.addEventListener('click', () => {
      playSound('tap');
      step = 1;
      callbacks.onFocusChange?.('avatar_overview');
      render();
    });

    const turnBtn2 = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { minHeight: '40px', padding: '0 10px', fontSize: '0.82rem', flexShrink: '0' },
      title: 'Turn around to see all angles',
      'aria-label': 'Turn around to see all angles',
      text: '🔄 Turn',
    });
    turnBtn2.addEventListener('click', () => {
      playSound('tap');
      callbacks.onRotateSubject?.();
    });

    const nextBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      style: { flex: '1' },
      text: 'Next: Ready! →',
    });
    nextBtn.addEventListener('click', () => {
      playSound('success');
      step = 3;
      callbacks.onFocusChange?.('default');
      render();
    });

    return [
      el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } }, [
        el('h1', { tabindex: '-1', text: '🦄 Meet Your Unicorn!' }),
        turnBtn2,
      ]),
      el('p', {
        style: { margin: '0', color: 'var(--ink-muted)', fontSize: '0.94rem', lineHeight: '1.4' },
        text: 'Pick a magical starter look — you can unlock deluxe Wings, Rainbow Manes & Tiaras as you play!',
      }),
      unicornNameField,
      coats,
      manes,
      el('div', { style: { display: 'flex', gap: '8px' } }, [backBtn, nextBtn]),
    ];
  }

  function renderStep3(state) {
    const pName = state.playerName || 'Explorer';
    const uName = state.unicornName || 'Starlight';
    const speechMsg = `Hi ${pName}! I’m ${uName}. Use the left thumbstick (or WASD) to walk and run, and drag the screen to look around in 3rd-person view! Tap Ride anytime to hop on my back and Jump to leap. Solve BC puzzles at glowing crystals to unlock Wings, deluxe outfits, and secret lands!`;

    const readBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-teal',
      text: '🔊 Read to me',
    });
    readBtn.addEventListener('click', () => {
      playSound('tap');
      speakText(speechMsg);
    });

    const tipsList = el('ul', {
      style: {
        margin: '0',
        paddingLeft: '18px',
        display: 'grid',
        gap: '6px',
        fontSize: '0.94rem',
        lineHeight: '1.45',
      },
    }, [
      el('li', { text: 'Use the left thumbstick (or WASD) to move; drag the screen to look around.' }),
      el('li', { text: 'Tap 🦄 Ride anytime to ride your unicorn & ↑ Jump to leap (pinch to zoom on iPad!).' }),
      el('li', { text: 'Tap glowing crystals to solve BC Grade 2/3 puzzles & unlock deluxe gear!' }),
    ]);

    const speechCard = el('div', { className: 'quest-story', style: { display: 'grid', gap: '10px' } }, [
      el('p', { style: { margin: '0', fontWeight: '700' }, text: speechMsg }),
      tipsList,
      el('div', {}, [readBtn]),
    ]);

    const backBtn = el('button', {
      type: 'button',
      className: 'ui-btn',
      text: '← Back',
    });
    backBtn.addEventListener('click', () => {
      playSound('tap');
      stopSpeaking();
      step = 2;
      callbacks.onFocusChange?.('unicorn_overview');
      render();
    });

    const enterBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      style: {
        width: '100%',
        minHeight: '56px',
        fontSize: '1.08rem',
        boxShadow: '0 8px 24px rgba(109, 40, 217, 0.38)',
      },
      text: 'Enter Unicorn Island! 🦄',
    });
    enterBtn.addEventListener('click', () => {
      playSound('levelup');
      stopSpeaking();
      setOption('onboardingComplete', true);
      hide();
      callbacks.onFinish?.();
    });

    return [
      el('h1', { tabindex: '-1', text: '🌈 Ready for Unicorn Island!' }),
      speechCard,
      enterBtn,
      el('div', { style: { display: 'flex', justifyContent: 'flex-start' } }, [backBtn]),
    ];
  }

  function render(resetScroll = false) {
    if (!rootEl) return;
    const shouldReset = resetScroll || lastRenderedStep !== step;
    const prevCard = rootEl.querySelector('.onboarding-card');
    const prevCardScrollTop = !shouldReset && prevCard ? prevCard.scrollTop : 0;
    const prevRootScrollTop = !shouldReset ? rootEl.scrollTop : 0;

    const state = getState();
    rootEl.textContent = '';

    const parentBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      style: { alignSelf: 'center', fontSize: '0.82rem' },
      text: '☕ Grown-Ups',
    });
    parentBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenParent?.();
    });

    const topRow = el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } }, [
      el('span', { className: 'hud-badge', text: '🦄 Unicorn Academy' }),
      parentBtn,
    ]);

    const bodyNodes =
      step === 1 ? renderStep1(state) : step === 2 ? renderStep2(state) : renderStep3(state);

    const card = el('section', { className: 'onboarding-card', 'aria-label': 'Unicorn Island welcome studio' }, [
      topRow,
      renderStepIndicator(),
      ...bodyNodes,
    ]);

    rootEl.appendChild(card);
    lastRenderedStep = step;

    if (shouldReset) {
      card.scrollTop = 0;
      rootEl.scrollTop = 0;
    } else {
      card.scrollTop = prevCardScrollTop;
      rootEl.scrollTop = prevRootScrollTop;
    }
  }

  function show() {
    step = 1;
    rootEl.hidden = false;
    render(true);
  }

  function hide() {
    stopSpeaking();
    rootEl.hidden = true;
  }

  return { show, hide, render };
}
