/* =====================================================================
   Unicorn Island 3D — Multiplayer Friends & Room Modal
   Exports: initMultiplayerModal(dialogEl, callbacks)
   ===================================================================== */

import { getState } from '../state/gameState.js';
import { playSound } from '../audio/sound.js';

const FUN_CODES = ['STAR', 'PONY', 'MOON', 'LILY', 'RUBY', 'GOLD', 'ROSE', 'SNOW', 'WAVE', 'DAWN'];

function randomRoomCode() {
  const word = FUN_CODES[Math.floor(Math.random() * FUN_CODES.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${word}${num}`;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'text') node.textContent = v;
    else if (k === 'value') node.value = v;
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const ch of children) {
    if (ch == null || ch === false) continue;
    node.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
  }
  return node;
}

export function initMultiplayerModal(dialogEl, callbacks = {}) {
  const bodyEl = dialogEl?.querySelector('#multiplayer-dialog-body') || dialogEl;
  let draftCode = '';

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

    const status = callbacks.getStatus?.() || { state: 'offline', room: null, peerCount: 0, peers: [] };
    const peers = callbacks.getRemotePeers?.() || [];
    const appState = getState();
    const myName = appState.playerName || 'Explorer';
    const myUnicorn = appState.unicornName || 'Starlight';

    const closeBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Close friends menu',
      text: '✕',
    });
    closeBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });

    const header = el('div', { className: 'dialog-header' }, [
      el('h2', { id: 'multiplayer-dialog-title', text: '👥 Play Together on the Same Map' }),
      closeBtn,
    ]);

    const content = [header];

    if (status.state === 'offline') {
      content.push(
        el('p', {
          style: { margin: '0', fontSize: '0.94rem', color: 'var(--ink-muted)', fontWeight: '700', lineHeight: '1.4' },
          text: 'Explore Unicorn Island together! See your friends and their unicorns live right beside you.',
        })
      );

      const publicBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-primary',
        style: { width: '100%', minHeight: '54px', fontSize: '1.02rem' },
        text: '🌈 Join Public Island',
      });
      publicBtn.addEventListener('click', () => {
        playSound('go');
        callbacks.onJoinRoom?.('ISLAND');
        render();
      });
      content.push(publicBtn);

      const codeInput = el('input', {
        type: 'text',
        className: 'ui-input',
        placeholder: 'e.g. STAR or OTTER',
        maxlength: '16',
        'aria-label': 'Private room code',
        value: draftCode,
        style: { flex: '1', textTransform: 'uppercase', minHeight: '48px' },
      });
      codeInput.addEventListener('input', () => {
        draftCode = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
        codeInput.value = draftCode;
      });

      const randomBtn = el('button', {
        type: 'button',
        className: 'ui-btn',
        style: { minHeight: '48px', padding: '0 14px' },
        text: '🎲 New Code',
      });
      randomBtn.addEventListener('click', () => {
        playSound('tap');
        draftCode = randomRoomCode();
        codeInput.value = draftCode;
      });

      const joinPrivateBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-teal',
        style: { width: '100%', minHeight: '48px' },
        text: '✨ Join Private Family Room',
      });
      joinPrivateBtn.addEventListener('click', () => {
        playSound('go');
        const chosen = (codeInput.value || draftCode || randomRoomCode()).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
        draftCode = chosen;
        callbacks.onJoinRoom?.(chosen);
        render();
      });

      content.push(
        el('div', { className: 'parent-card', style: { gap: '10px' } }, [
          el('div', { style: { fontWeight: '800', fontSize: '0.96rem' }, text: '🔒 Private Family Room' }),
          el('div', { className: 'mp-room-row' }, [codeInput, randomBtn]),
          joinPrivateBtn,
        ])
      );
    } else {
      const totalCount = peers.length + 1;
      const roomLabel = status.room === 'ISLAND' ? 'Public Island' : `Room: ${status.room}`;
      const statusText = status.state === 'connecting'
        ? `🟡 Connecting to ${roomLabel}…`
        : `🟢 Live in ${roomLabel} · ${totalCount} ${totalCount === 1 ? 'Explorer' : 'Explorers'} Here`;

      const copyBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-teal',
        style: { minHeight: '48px', width: '100%' },
        text: '🔗 Copy Invite Link',
      });
      copyBtn.addEventListener('click', async () => {
        playSound('tap');
        const shareUrl = `https://unicorns.nimhq.com/?room=${encodeURIComponent(status.room || 'ISLAND')}`;
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(shareUrl);
          }
          callbacks.onNotify?.(`🔗 Invite link copied! Share room ${status.room || 'ISLAND'}`);
        } catch {
          callbacks.onNotify?.(`Share this room code: ${status.room || 'ISLAND'}`);
        }
      });

      const peerRows = [
        el('div', { className: 'mp-peer-row' }, [
          el('span', { style: { fontWeight: '800' }, text: `👧 ${myName} & ${myUnicorn} (You)` }),
          el('span', { className: 'hud-badge', style: { fontSize: '0.76rem', padding: '4px 8px' }, text: `Lv ${appState.bondLevel || 1}` }),
        ]),
      ];

      for (const peer of peers) {
        const tpBtn = el('button', {
          type: 'button',
          className: 'ui-btn ui-btn-sm ui-btn-primary',
          style: { minHeight: '40px', padding: '0 12px', fontSize: '0.82rem' },
          text: '✨ Teleport',
        });
        tpBtn.addEventListener('click', () => {
          playSound('coin');
          close();
          callbacks.onTeleportToPeer?.(peer);
        });
        peerRows.push(
          el('div', { className: 'mp-peer-row' }, [
            el('span', { style: { fontWeight: '800' }, text: `👧 ${peer.name} & ${peer.unicornName}` }),
            tpBtn,
          ])
        );
      }

      if (peers.length === 0) {
        peerRows.push(
          el('p', {
            style: { margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)', fontWeight: '700' },
            text: 'Waiting for friends to join! Copy the invite link or open Unicorn Island on another iPad/device with the same room code.',
          })
        );
      }

      const emotes = [
        { emoji: '👋', text: 'Hi!' },
        { emoji: '🦄', text: 'Follow me!' },
        { emoji: '🌸', text: 'Pick flowers!' },
        { emoji: '🏁', text: 'Race me!' },
        { emoji: '✨', text: 'Magic!' },
      ];
      const emoteRow = el('div', { className: 'hud-pill-row', style: { gap: '8px' } }, emotes.map((em) => {
        const b = el('button', {
          type: 'button',
          className: 'ui-btn ui-btn-sm',
          style: { minHeight: '44px', padding: '0 12px', fontSize: '0.86rem' },
          text: `${em.emoji} ${em.text}`,
        });
        b.addEventListener('click', () => {
          playSound('coin');
          callbacks.onSendEmote?.(em.emoji, em.text);
        });
        return b;
      }));

      const leaveBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-danger',
        style: { width: '100%', minHeight: '48px' },
        text: '🚪 Leave & Play Solo',
      });
      leaveBtn.addEventListener('click', () => {
        playSound('tap');
        callbacks.onLeaveRoom?.();
        render();
      });

      content.push(
        el('div', { className: 'hud-badge mp-status-banner', text: statusText }),
        copyBtn,
        el('div', { className: 'parent-card', style: { gap: '8px' } }, [
          el('div', { style: { fontWeight: '800', fontSize: '0.94rem' }, text: 'Explorers on This Island' }),
          el('div', { className: 'mp-peer-list' }, peerRows),
        ]),
        el('div', { className: 'parent-card', style: { gap: '8px' } }, [
          el('div', { style: { fontWeight: '800', fontSize: '0.94rem' }, text: 'Quick Waves & Emotes' }),
          emoteRow,
        ]),
        leaveBtn
      );
    }

    bodyEl.appendChild(el('div', { className: 'dialog-inner' }, content));
  }

  function open() {
    render();
    if (dialogEl && !dialogEl.open) dialogEl.showModal();
  }

  return { open, close, render };
}
