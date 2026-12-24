/* =====================================================================
   Unicorn Island 3D — Dress-to-Impress Runway Dressing Room Drawer
   Mounts in sibling #runway-closet-root. Lets players style their rider
   & unicorn for the active theme with Free Show Loans (never mutates
   locked items in saved appearance) + live theme star scoring!
   ===================================================================== */

import {
  OUTFITS,
  AVATAR_ACCESSORIES,
  HAIR_COLORS,
  HAIR_STYLES,
  UNICORN_COATS,
  UNICORN_MANES,
  UNICORN_HORNS,
  UNICORN_ACCESSORIES,
  UNICORN_TATTOOS,
} from '../data/catalog.js';
import { scoreOutfitForTheme } from '../data/coopPresets.js';
import { isItemUnlocked } from '../state/gameState.js';
import { playSound } from '../audio/sound.js';

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const ch of children) {
    if (ch == null || ch === false) continue;
    node.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
  }
  return node;
}

const RIDER_SECTIONS = [
  { key: 'outfit', label: 'Outfit', items: OUTFITS, focus: 'avatar_outfit' },
  { key: 'accessory', label: 'Accessory', items: AVATAR_ACCESSORIES, focus: 'avatar_headwear' },
  { key: 'hairColor', label: 'Hair Colour', items: HAIR_COLORS, focus: 'avatar_hair' },
  { key: 'hairStyle', label: 'Hair Style', items: HAIR_STYLES, focus: 'avatar_hair' },
];

const UNICORN_SECTIONS = [
  { key: 'coat', label: 'Coat', items: UNICORN_COATS, focus: 'unicorn_overview' },
  { key: 'mane', label: 'Mane', items: UNICORN_MANES, focus: 'unicorn_mane' },
  { key: 'horn', label: 'Horn', items: UNICORN_HORNS, focus: 'unicorn_horn' },
  { key: 'accessory', label: 'Accessory', items: UNICORN_ACCESSORIES, focus: 'unicorn_saddle' },
  { key: 'tattoo', label: 'Magic Tattoo', items: UNICORN_TATTOOS, focus: 'unicorn_tattoo' },
];

function formatStars(stars) {
  const full = Math.floor(stars);
  const half = stars - full >= 0.4 ? '½' : '';
  return `${'⭐'.repeat(full)}${half ? '✨' : ''} ${stars.toFixed(1)}/5`;
}

export function initRunwayDressUp(
  hostEl,
  { onPreviewAppearance, onEquipOwned, onFocusChange, onRotateSubject, onWalkRunway, onCancel } = {}
) {
  let openFlag = false;
  let activeTheme = null;
  let activeTab = 'avatar';
  let showLook = { avatar: {}, unicorn: {} };
  let prepSeconds = 45;
  let timerHandle = null;
  let timerNode = null;

  function stopTimer() {
    if (timerHandle) {
      window.clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  function startTimer() {
    stopTimer();
    prepSeconds = 45;
    timerHandle = window.setInterval(() => {
      if (!openFlag) {
        stopTimer();
        return;
      }
      prepSeconds = Math.max(0, prepSeconds - 1);
      if (timerNode) {
        timerNode.textContent = prepSeconds > 0 ? `⏱ ${prepSeconds}s` : '✨ Ready to shine!';
      }
      if (prepSeconds === 0) stopTimer();
    }, 1000);
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function surpriseLook() {
    if (!activeTheme) return;
    const matchSet = new Set(activeTheme.matchingItems || []);
    const pickMatching = (items) => {
      const matched = items.filter((it) => matchSet.has(it.id));
      return matched.length ? pickRandom(matched) : pickRandom(items);
    };
    const nextAvatar = {
      ...showLook.avatar,
      outfit: pickMatching(OUTFITS).id,
      accessory: pickMatching(AVATAR_ACCESSORIES).id,
      hairColor: pickMatching(HAIR_COLORS).id,
    };
    const nextUnicorn = {
      ...showLook.unicorn,
      coat: pickMatching(UNICORN_COATS).id,
      mane: pickMatching(UNICORN_MANES).id,
      horn: pickMatching(UNICORN_HORNS).id,
      accessory: pickMatching(UNICORN_ACCESSORIES).id,
      tattoo: pickMatching(UNICORN_TATTOOS).id,
    };
    showLook = { avatar: nextAvatar, unicorn: nextUnicorn };
    onPreviewAppearance?.(showLook);
    playSound('levelup');
    render();
  }

  function render() {
    if (!hostEl) return;
    hostEl.textContent = '';
    if (!openFlag || !activeTheme) {
      hostEl.hidden = true;
      return;
    }

    const matchSet = new Set(activeTheme.matchingItems || []);
    const score = scoreOutfitForTheme(activeTheme.id, showLook);

    const cancelBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Cancel Runway Show',
      text: '✕',
    });
    cancelBtn.addEventListener('click', () => {
      playSound('tap');
      close();
      onCancel?.();
    });

    timerNode = el('span', {
      className: 'runway-timer-pill',
      text: prepSeconds > 0 ? `⏱ ${prepSeconds}s` : '✨ Ready to shine!',
    });

    const header = el('div', { className: 'runway-closet-head' }, [
      el('div', { style: { display: 'grid', gap: '2px' } }, [
        el('div', { className: 'runway-theme-title', text: `${activeTheme.emoji} ${activeTheme.label}` }),
        el('div', { className: 'runway-theme-tip', text: activeTheme.tip || 'Style your best runway look!' }),
      ]),
      el('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, [timerNode, cancelBtn]),
    ]);

    const starBar = el('div', { className: 'runway-star-meter' }, [
      el('div', { style: { fontWeight: '900', fontSize: '0.92rem' }, text: formatStars(score.stars) }),
      el('div', {
        style: { fontSize: '0.78rem', fontWeight: '800', color: 'var(--ink-muted)' },
        text: `${score.matchCount} theme match${score.matchCount === 1 ? '' : 'es'} · ${score.praise} (+${score.bonusGems} ✨)`,
      }),
    ]);

    const tabRider = el('button', {
      type: 'button',
      className: `ui-btn ui-btn-sm${activeTab === 'avatar' ? ' ui-btn-primary' : ''}`,
      text: '👧 Rider Closet',
    });
    tabRider.addEventListener('click', () => {
      playSound('tap');
      activeTab = 'avatar';
      onFocusChange?.('avatar_outfit');
      render();
    });

    const tabUnicorn = el('button', {
      type: 'button',
      className: `ui-btn ui-btn-sm${activeTab === 'unicorn' ? ' ui-btn-primary' : ''}`,
      text: '🦄 Unicorn Closet',
    });
    tabUnicorn.addEventListener('click', () => {
      playSound('tap');
      activeTab = 'unicorn';
      onFocusChange?.('unicorn_overview');
      render();
    });

    const surpriseBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      title: 'Pick a fun theme-matched outfit!',
      text: '🎲 Surprise',
    });
    surpriseBtn.addEventListener('click', surpriseLook);

    const turnBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      title: 'Rotate view',
      text: '🔄 Turn',
    });
    turnBtn.addEventListener('click', () => {
      playSound('tap');
      onRotateSubject?.();
    });

    const tabRow = el('div', { className: 'runway-tab-row' }, [tabRider, tabUnicorn, surpriseBtn, turnBtn]);

    const sections = activeTab === 'avatar' ? RIDER_SECTIONS : UNICORN_SECTIONS;
    const scrollArea = el('div', { className: 'runway-closet-scroll' });

    for (const sec of sections) {
      const secTitle = el('div', { className: 'runway-sec-title', text: sec.label });
      const grid = el('div', { className: 'runway-swatch-grid' });
      const currentVal = showLook[activeTab]?.[sec.key];

      for (const item of sec.items) {
        const unlocked = isItemUnlocked(item.id);
        const isMatch = matchSet.has(item.id);
        const isSelected = currentVal === item.id;

        const btn = el(
          'button',
          {
            type: 'button',
            className: `runway-item-btn${isSelected ? ' is-selected' : ''}${isMatch ? ' is-match' : ''}`,
            'aria-pressed': String(isSelected),
            title: `${item.name}${unlocked ? '' : ' (Free Show Loan!)'}`,
          },
          [
            el('span', { className: 'runway-item-swatch', style: { background: item.color || '#a855f7' } }),
            el('span', { className: 'runway-item-name', text: `${item.emoji} ${item.name}` }),
            el('span', {
              className: 'runway-item-badges',
              text: [isMatch ? '✨ Match' : '', !unlocked ? 'Loan' : ''].filter(Boolean).join(' · ') || (isSelected ? '✓ On' : ''),
            }),
          ]
        );
        btn.addEventListener('click', () => {
          playSound('coin');
          showLook = {
            ...showLook,
            [activeTab]: {
              ...showLook[activeTab],
              [sec.key]: item.id,
            },
          };
          if (unlocked) {
            onEquipOwned?.(activeTab, { [sec.key]: item.id });
          }
          onPreviewAppearance?.(showLook);
          onFocusChange?.(sec.focus);
          render();
        });
        grid.appendChild(btn);
      }

      scrollArea.append(secTitle, grid);
    }

    const walkBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary runway-walk-btn',
      text: '✨ Walk the Runway! →',
    });
    walkBtn.addEventListener('click', () => {
      const chosenLook = {
        avatar: { ...showLook.avatar },
        unicorn: { ...showLook.unicorn },
      };
      const finalTheme = activeTheme;
      const finalScore = scoreOutfitForTheme(finalTheme.id, chosenLook);
      playSound('go');
      close();
      onWalkRunway?.({ theme: finalTheme, showLook: chosenLook, score: finalScore });
    });

    const card = el('div', { className: 'runway-closet-card', role: 'region', 'aria-label': 'Dress-to-Impress Closet' }, [
      header,
      starBar,
      tabRow,
      scrollArea,
      el('div', { className: 'runway-closet-footer' }, [walkBtn]),
    ]);

    hostEl.appendChild(card);
    hostEl.hidden = false;
  }

  function open({ theme, savedAppearance } = {}) {
    activeTheme = theme || null;
    activeTab = 'avatar';
    showLook = {
      avatar: { ...(savedAppearance?.avatar || {}) },
      unicorn: { ...(savedAppearance?.unicorn || {}) },
    };
    openFlag = Boolean(activeTheme);
    if (openFlag) {
      startTimer();
      onFocusChange?.('default');
      render();
    }
  }

  function close() {
    openFlag = false;
    stopTimer();
    timerNode = null;
    if (hostEl) {
      hostEl.textContent = '';
      hostEl.hidden = true;
    }
  }

  return {
    open,
    close,
    isOpen: () => openFlag,
    getActiveLook: () => ({
      avatar: { ...showLook.avatar },
      unicorn: { ...showLook.unicorn },
    }),
  };
}
