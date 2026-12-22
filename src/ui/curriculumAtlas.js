/* =====================================================================
   Unicorn Island 3D — BC Grade 2 & 3 Curriculum Passport (31 Topics)
   Interactive topic atlas with mastery stars & direct unit launching.
   ===================================================================== */

import { CURRICULUM_PILLARS, CURRICULUM_TOPICS } from '../data/curriculum.js';
import { getState, setOption, getCurriculumProgress } from '../state/gameState.js';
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

export function initCurriculumAtlas(dialogEl, callbacks = {}) {
  const bodyEl = dialogEl?.querySelector('#atlas-dialog-body') || dialogEl;
  let activeSubject = 'all';

  dialogEl?.addEventListener('close', () => {
    dialogEl.returnValue = '';
    callbacks.onClose?.();
  });

  function close() {
    if (dialogEl?.open) dialogEl.close();
  }

  function render() {
    if (!bodyEl) return;
    const state = getState();
    const prog = getCurriculumProgress(CURRICULUM_TOPICS);
    const pct = prog.totalTopics > 0 ? Math.round((prog.masteredTopics / prog.totalTopics) * 100) : 0;

    const prevScroll = dialogEl ? dialogEl.scrollTop : 0;
    bodyEl.textContent = '';

    const closeBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Close BC Curriculum Passport',
      text: '✕',
    });
    closeBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });

    const header = el('div', { className: 'dialog-header' }, [
      el('div', { style: { display: 'grid', gap: '4px' } }, [
        el('h2', { id: 'atlas-dialog-title', text: '📚 BC Curriculum Passport' }),
        el('span', {
          style: { fontSize: '0.86rem', color: 'var(--ink-muted)', fontWeight: '700' },
          text: `${prog.masteredTopics} / ${prog.totalTopics} Units Mastered · ${prog.totalSolved} Questions Solved`,
        }),
      ]),
      closeBtn,
    ]);

    // Overall mastery progress + Grade 2 / Grade 3 quick switch
    const gradeRow = el('div', { className: 'hud-pill-row' }, [
      ...[2, 3].map((g) => {
        const b = el('button', {
          type: 'button',
          className: 'tab-btn',
          'aria-selected': String(state.gradeMode === g),
          text: g === 2 ? '🌟 Grade 2' : '🚀 Grade 3',
        });
        b.addEventListener('click', () => {
          playSound('tap');
          setOption('gradeMode', g);
          render();
        });
        return b;
      }),
    ]);

    const summaryBar = el('div', { className: 'parent-card', style: { gap: '8px' } }, [
      el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' } }, [
        el('span', { style: { fontWeight: '800', fontSize: '0.9rem' }, text: `Mastery Progress (${pct}%) · Solve 3 in any unit for +25 bonus Gems!` }),
        gradeRow,
      ]),
      el('div', {
        className: 'bond-track',
        role: 'progressbar',
        'aria-label': 'Overall BC curriculum mastery',
        'aria-valuemin': '0',
        'aria-valuemax': '100',
        'aria-valuenow': String(pct),
        style: { width: '100%' },
      }, [
        el('div', { className: 'bond-fill', style: { width: `${pct}%` } }),
      ]),
    ]);

    // Subject Filter Tabs
    const tabRow = el('div', { className: 'hud-pill-row', role: 'tablist', 'aria-label': 'Filter by BC subject' });
    const tabs = [{ id: 'all', emoji: '🌈', label: `All (${CURRICULUM_TOPICS.length})` }, ...CURRICULUM_PILLARS];
    for (const t of tabs) {
      const btn = el('button', {
        type: 'button',
        className: 'tab-btn',
        role: 'tab',
        'aria-selected': String(activeSubject === t.id),
        text: `${t.emoji} ${t.label}`,
      });
      btn.addEventListener('click', () => {
        playSound('tap');
        activeSubject = t.id;
        render();
      });
      tabRow.appendChild(btn);
    }

    // Topic Cards Grid
    const filtered = activeSubject === 'all'
      ? CURRICULUM_TOPICS
      : CURRICULUM_TOPICS.filter((t) => t.subject === activeSubject);

    const grid = el('div', { className: 'atlas-grid' });
    for (const topic of filtered) {
      const solved = state.topicStats?.[topic.id] || 0;
      const mastered = solved >= 3;
      const stars = `${'⭐'.repeat(Math.min(3, solved))}${'☆'.repeat(Math.max(0, 3 - solved))}`;
      const pillar = CURRICULUM_PILLARS.find((p) => p.id === topic.subject);

      const playBtn = el('button', {
        type: 'button',
        className: `ui-btn ui-btn-sm${mastered ? ' ui-btn-teal' : ' ui-btn-primary'}`,
        style: { width: '100%' },
        text: mastered ? 'Practice Again ↻' : 'Play ✨',
      });
      playBtn.addEventListener('click', () => {
        playSound('tap');
        close();
        callbacks.onLaunchTopic?.(topic);
      });

      grid.appendChild(
        el('div', {
          className: 'atlas-card',
          style: { borderColor: mastered ? 'var(--accent-teal)' : pillar?.color || 'var(--border)' },
        }, [
          el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' } }, [
            el('span', { style: { fontSize: '0.8rem', fontWeight: '800', color: 'var(--ink-muted)' }, text: `${pillar?.emoji || ''} ${pillar?.label || ''} · Gr ${topic.grades}` }),
            el('span', { style: { fontSize: '0.85rem' }, text: mastered ? `${stars} ✓` : `${stars} (${solved}/3)` }),
          ]),
          el('div', { style: { fontWeight: '800', fontSize: '0.98rem' }, text: `${topic.emoji} ${topic.name}` }),
          el('p', { style: { margin: '0', fontSize: '0.82rem', lineHeight: '1.35', color: 'var(--ink-muted)', flex: '1' }, text: topic.bigIdea }),
          playBtn,
        ])
      );
    }

    bodyEl.appendChild(el('div', { className: 'dialog-inner' }, [header, summaryBar, tabRow, grid]));
    if (dialogEl) dialogEl.scrollTop = prevScroll;
  }

  function open(subjectFilter = 'all') {
    activeSubject = subjectFilter || 'all';
    render();
    if (dialogEl && !dialogEl.open) dialogEl.showModal();
  }

  return { open, close, render };
}
