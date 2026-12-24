/* =====================================================================
   Unicorn Island 3D — Adult Helper Docked Drawer (Private Rooms Only)
   Mounts inside sibling #helper-pad-root. Zero free-text inputs; all
   actions send allowlisted preset IDs from src/data/coopPresets.js.
   ===================================================================== */

import { THEME_DEFS, VOTE_STICKERS } from '../data/coopPresets.js';
import { playSound } from '../audio/sound.js';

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

export function initHelperPad(hostEl, { onSelectTheme, onSendPing, onSendVote, getTargetCoords } = {}) {
  let visible = false;
  let collapsed = false;
  let activeThemeId = null;

  function emitPing(targetKind, laneIdx = null) {
    playSound('coin');
    const coords = getTargetCoords?.(targetKind, laneIdx);
    if (!coords) return;
    onSendPing?.({
      targetKind,
      x: coords.x,
      z: coords.z,
      laneIdx: laneIdx ?? coords.laneIdx ?? null,
    });
  }

  function render() {
    if (!hostEl) return;
    hostEl.textContent = '';
    if (!visible) {
      hostEl.hidden = true;
      return;
    }

    const toggleBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm helper-toggle-btn',
      'aria-expanded': String(!collapsed),
      text: collapsed ? '🧭 Helper Pad' : '🧭 Helper Pad ▾',
    });
    toggleBtn.addEventListener('click', () => {
      playSound('tap');
      collapsed = !collapsed;
      render();
    });

    if (collapsed) {
      hostEl.appendChild(el('div', { className: 'helper-pad-card is-collapsed' }, [toggleBtn]));
      hostEl.hidden = false;
      return;
    }

    // 1. Preset Themes (Slice 1 displays badge in HUD)
    const themeBtns = THEME_DEFS.map((t) => {
      const btn = el('button', {
        type: 'button',
        className: `helper-chip${activeThemeId === t.id ? ' is-active' : ''}`,
        'aria-pressed': String(activeThemeId === t.id),
        text: `${t.emoji} ${t.label}`,
      });
      btn.addEventListener('click', () => {
        playSound('tap');
        activeThemeId = t.id;
        onSelectTheme?.(t.id);
        render();
      });
      return btn;
    });

    // 2. Scout Beacons (station, lanes A/B/C, and runway)
    const pingBtns = [
      { label: '📍 Here', kind: 'station', lane: null },
      { label: '🅰️ Lane A', kind: 'gate', lane: 0 },
      { label: '🅱️ Lane B', kind: 'gate', lane: 1 },
      { label: '🅲 Lane C', kind: 'gate', lane: 2 },
      { label: '✨ Runway', kind: 'runway', lane: null },
    ].map((p) => {
      const btn = el('button', {
        type: 'button',
        className: 'helper-chip',
        text: p.label,
      });
      btn.addEventListener('click', () => emitPing(p.kind, p.lane));
      return btn;
    });

    // 3. Preset Judge Stickers (ephemeral peer_vote)
    const voteBtns = Object.values(VOTE_STICKERS).map((v) => {
      const btn = el('button', {
        type: 'button',
        className: 'helper-sticker-btn',
        'aria-label': `Send ${v.label} sticker`,
        text: `${v.emoji} ${v.label}`,
      });
      btn.addEventListener('click', () => {
        playSound('coin');
        onSendVote?.(v.id);
      });
      return btn;
    });

    const card = el('div', { className: 'helper-pad-card', role: 'region', 'aria-label': 'Adult Helper Controls' }, [
      el('div', { className: 'helper-pad-head' }, [toggleBtn]),
      el('div', { className: 'helper-section-label', text: 'Theme Call' }),
      el('div', { className: 'helper-grid-2' }, themeBtns),
      el('div', { className: 'helper-section-label', text: 'Scout Beacon (30s)' }),
      el('div', { className: 'helper-grid-2' }, pingBtns),
      el('div', { className: 'helper-section-label', text: 'Judge Stickers' }),
      el('div', { className: 'helper-row-3' }, voteBtns),
    ]);

    hostEl.appendChild(card);
    hostEl.hidden = false;
  }

  function setVisible(nextVisible) {
    visible = Boolean(nextVisible);
    render();
  }

  function setActiveTheme(themeId) {
    activeThemeId = themeId || null;
    if (visible) render();
  }

  return {
    setVisible,
    setActiveTheme,
  };
}
