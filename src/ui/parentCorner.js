/* =====================================================================
   Unicorn Island 3D — Grown-Ups Corner & Island Map Modal
   Exports: initParentCorner(dialogEl, callbacks), initMapModal(dialogEl, callbacks)
   ===================================================================== */

import { BIOMES } from '../data/catalog.js';
import { MINI_GAME_CATALOG } from '../world/miniGames.js';
import { WORLD_TRAILS, INTERIOR_MOUNTAINS, getCoastRadius } from '../world/terrainAndSky.js';
import { PARENT_DATA, CURRICULUM_PILLARS, CURRICULUM_TOPICS } from '../data/curriculum.js';
import { getState, isBiomeUnlocked, hasClearedShrine, setOption, getCurriculumProgress } from '../state/gameState.js';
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

export function initParentCorner(dialogEl, callbacks = {}) {
  const bodyEl = dialogEl?.querySelector('#parent-dialog-body') || dialogEl;

  let routineFilter = 'all';
  let dinnerSparkIdx = 0;

  dialogEl?.addEventListener('close', () => {
    dialogEl.returnValue = '';
    callbacks.onClose?.();
  });

  function close() {
    if (dialogEl?.open) {
      dialogEl.close();
    }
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
      'aria-label': 'Close Grown-Ups corner',
      text: '✕',
    });
    closeBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });

    const header = el('div', { className: 'dialog-header' }, [
      el('h2', { id: 'parent-dialog-title', text: '☕ Grown-Ups Corner' }),
      closeBtn,
    ]);

    // ── App Settings ───────────────────────────────────────────────────
    const gradeRow = el('div', { className: 'hud-pill-row', role: 'group', 'aria-label': 'Grade level' });
    for (const g of [2, 3]) {
      const btn = el('button', {
        type: 'button',
        className: 'tab-btn',
        'aria-selected': String(Number(state.gradeMode) === g),
        text: `Grade ${g}`,
      });
      btn.addEventListener('click', () => {
        playSound('tap');
        setOption('gradeMode', g);
        render();
      });
      gradeRow.appendChild(btn);
    }

    const skyRow = el('div', { className: 'hud-pill-row', role: 'group', 'aria-label': 'Sky mood' });
    const skies = [
      { id: 'day', label: '☀️ Alpine Day' },
      { id: 'aurora', label: '🌌 Magical Twilight' },
    ];
    for (const sky of skies) {
      const active = (state.skyMode || 'day') === sky.id;
      const btn = el('button', {
        type: 'button',
        className: 'tab-btn',
        'aria-selected': String(active),
        text: sky.label,
      });
      btn.addEventListener('click', () => {
        playSound('tap');
        setOption('skyMode', sky.id);
        callbacks.onSkyChange?.(sky.id);
        render();
      });
      skyRow.appendChild(btn);
    }

    const seasonRow = el('div', { className: 'hud-pill-row', role: 'group', 'aria-label': 'World season' });
    const seasons = [
      { id: 'winter', label: '❄️ Winter Wonderland' },
      { id: 'sunny', label: '☀️ Sunny World' },
    ];
    for (const season of seasons) {
      const active = (state.worldSeason || 'winter') === season.id;
      const btn = el('button', {
        type: 'button',
        className: 'tab-btn',
        'aria-selected': String(active),
        text: season.label,
      });
      btn.addEventListener('click', () => {
        playSound('tap');
        setOption('worldSeason', season.id);
        if (season.id === 'sunny' && (state.skyMode || 'day') !== 'day') {
          setOption('skyMode', 'day');
          callbacks.onSkyChange?.('day');
        }
        callbacks.onSeasonChange?.(season.id);
        render();
      });
      seasonRow.appendChild(btn);
    }

    const replayBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      text: '🎨 Replay Kid Welcome Studio',
    });
    replayBtn.addEventListener('click', () => {
      playSound('tap');
      close();
      callbacks.onReplayOnboarding?.();
    });

    const replayTutBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm ui-btn-teal',
      text: '🎓 Replay Tutorial',
    });
    replayTutBtn.addEventListener('click', () => {
      playSound('tap');
      close();
      callbacks.onReplayTutorial?.();
    });

    const resetBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-danger ui-btn-sm',
      text: 'Reset Progress',
    });
    resetBtn.addEventListener('click', () => {
      playSound('tap');
      callbacks.onOpenReset?.();
    });

    const pNameInput = el('input', {
      id: 'parent-player-name',
      className: 'field-input',
      type: 'text',
      maxlength: '24',
      value: state.playerName || '',
      placeholder: 'Ridiculous Raccoon',
      style: { flex: '1', minWidth: '0', minHeight: '44px' },
    });
    pNameInput.addEventListener('input', () => {
      const clean = pNameInput.value.trim();
      if (!clean) return;
      setOption('playerName', clean);
      callbacks.onNameChange?.();
    });
    const rollPBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Pick a random fun explorer name',
      style: { minWidth: '48px', minHeight: '44px', flexShrink: '0' },
      text: '🎲',
    });
    rollPBtn.addEventListener('click', () => {
      playSound('tap');
      const next = getNextExplorerName(pNameInput.value);
      pNameInput.value = next;
      setOption('playerName', next);
      callbacks.onNameChange?.();
    });

    const uNameInput = el('input', {
      id: 'parent-unicorn-name',
      className: 'field-input',
      type: 'text',
      maxlength: '24',
      value: state.unicornName || 'Starlight',
      placeholder: 'Starlight',
      style: { flex: '1', minWidth: '0', minHeight: '44px' },
    });
    uNameInput.addEventListener('input', () => {
      const clean = uNameInput.value.trim();
      if (!clean) return;
      setOption('unicornName', clean);
      callbacks.onNameChange?.();
    });
    const rollUBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Pick a random unicorn name',
      style: { minWidth: '48px', minHeight: '44px', flexShrink: '0' },
      text: '🎲',
    });
    rollUBtn.addEventListener('click', () => {
      playSound('tap');
      const next = getNextUnicornName(uNameInput.value);
      uNameInput.value = next;
      setOption('unicornName', next);
      callbacks.onNameChange?.();
    });

    const settingsCard = el('section', { className: 'parent-card', style: { gap: '10px' } }, [
      el('h3', { style: { margin: '0' }, text: 'App Settings' }),
      el('div', { style: { display: 'grid', gap: '6px' } }, [
        el('label', { className: 'field-label', for: 'parent-player-name', text: 'Explorer Name' }),
        el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, [pNameInput, rollPBtn]),
      ]),
      el('div', { style: { display: 'grid', gap: '6px' } }, [
        el('label', { className: 'field-label', for: 'parent-unicorn-name', text: 'Unicorn Name' }),
        el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, [uNameInput, rollUBtn]),
      ]),
      el('div', { style: { display: 'grid', gap: '4px' } }, [
        el('span', { style: { fontWeight: '700', fontSize: '0.88rem', color: 'var(--ink-muted)' }, text: 'BC Curriculum Level' }),
        gradeRow,
      ]),
      el('div', { style: { display: 'grid', gap: '4px' } }, [
        el('span', { style: { fontWeight: '700', fontSize: '0.88rem', color: 'var(--ink-muted)' }, text: 'Island Sky' }),
        skyRow,
      ]),
      el('div', { style: { display: 'grid', gap: '4px' } }, [
        el('span', { style: { fontWeight: '700', fontSize: '0.88rem', color: 'var(--ink-muted)' }, text: 'World Season' }),
        seasonRow,
      ]),
      el('div', { className: 'hud-pill-row' }, [replayBtn, replayTutBtn, resetBtn]),
    ]);

    // ── Tonight's Dinner Spark ─────────────────────────────────────────
    const prompts = PARENT_DATA.conversationPrompts;
    const spark = prompts[dinnerSparkIdx % prompts.length];

    const nextSparkBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm ui-btn-teal',
      text: 'Another Spark ↻',
    });
    nextSparkBtn.addEventListener('click', () => {
      playSound('tap');
      dinnerSparkIdx = (dinnerSparkIdx + 1) % prompts.length;
      render();
    });

    const sparkCard = el('section', { className: 'quest-story', style: { display: 'grid', gap: '8px' } }, [
      el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } }, [
        el('h3', { style: { margin: '0' }, text: '✨ Tonight’s Dinner Spark' }),
        nextSparkBtn,
      ]),
      el('p', { style: { margin: '0', fontWeight: '800', fontSize: '1.02rem' }, text: spark.sayThis }),
      el('p', {
        style: { margin: '0', fontSize: '0.86rem', color: 'var(--ink-muted)' },
        text: `${spark.routineLabel} · Grade ${spark.grade} ${spark.subject} — ${spark.hiddenSkill}`,
      }),
    ]);

    // ── Filterable Conversation Deck ───────────────────────────────────
    const routineOptions = [
      { id: 'all', label: 'All Moments' },
      { id: 'car', label: '🚗 Car Ride' },
      { id: 'grocery', label: '🛒 Grocery' },
      { id: 'kitchen', label: '🍪 Kitchen' },
      { id: 'walk', label: '🌲 Walk' },
      { id: 'bedtime', label: '🌙 Bedtime' },
      { id: 'play', label: '🎲 Play' },
    ];

    const filterRow = el('div', { className: 'hud-pill-row', role: 'group', 'aria-label': 'Filter conversation prompts' });
    for (const r of routineOptions) {
      const btn = el('button', {
        type: 'button',
        className: 'tab-btn',
        style: { minHeight: '40px', fontSize: '0.8rem', padding: '0 12px' },
        'aria-selected': String(routineFilter === r.id),
        text: r.label,
      });
      btn.addEventListener('click', () => {
        playSound('tap');
        routineFilter = r.id;
        render();
      });
      filterRow.appendChild(btn);
    }

    const filteredPrompts = prompts.filter((p) => routineFilter === 'all' || p.routine === routineFilter);
    const promptList = el('div', { className: 'parent-grid' });
    for (const p of filteredPrompts) {
      promptList.appendChild(
        el('div', { className: 'parent-card' }, [
          el('div', { style: { fontSize: '0.78rem', fontWeight: '800', color: 'var(--accent)' }, text: `${p.routineLabel} · Gr ${p.grade} ${p.subject}` }),
          el('div', { style: { fontWeight: '800', fontSize: '0.94rem' }, text: p.sayThis }),
          el('div', { style: { fontSize: '0.82rem', color: 'var(--ink-muted)' }, text: `Skill: ${p.hiddenSkill}. ${p.followUp}` }),
        ])
      );
    }

    const deckSection = el('section', { style: { display: 'grid', gap: '8px' } }, [
      el('h3', { style: { margin: '0' }, text: 'Conversation Deck' }),
      filterRow,
      promptList,
    ]);

    // ── BC 4-Point Proficiency Scale ───────────────────────────────────
    const scaleGrid = el('div', { className: 'parent-grid' });
    for (const s of PARENT_DATA.proficiencyScale) {
      scaleGrid.appendChild(
        el('div', { className: 'parent-card' }, [
          el('div', { style: { fontWeight: '800' }, text: `${s.icon} ${s.level}` }),
          el('div', { style: { fontSize: '0.86rem' }, text: s.meaning }),
          el('div', { style: { fontSize: '0.82rem', color: 'var(--ink-muted)', fontStyle: 'italic' }, text: s.sayAtHome }),
        ])
      );
    }

    const scaleSection = el('section', { style: { display: 'grid', gap: '8px' } }, [
      el('h3', { style: { margin: '0' }, text: 'BC 4-Point Proficiency Scale' }),
      scaleGrid,
    ]);

    // ── Grade 2 -> 3 Curriculum Roadmap (<details> text-only <summary>) ─
    const roadmapList = el('div', { className: 'parent-grid' });
    for (const row of PARENT_DATA.curriculumMap) {
      const gr2Items = el('ul', { style: { margin: '4px 0', paddingLeft: '18px', fontSize: '0.86rem' } },
        row.gr2.map((t) => el('li', { text: t }))
      );
      const gr3Items = el('ul', { style: { margin: '4px 0', paddingLeft: '18px', fontSize: '0.86rem' } },
        row.gr3.map((t) => el('li', { text: t }))
      );

      roadmapList.appendChild(
        el('details', { className: 'parent-card' }, [
          el('summary', { style: { cursor: 'pointer', fontWeight: '800', minHeight: '32px' }, text: row.subject }),
          el('div', { style: { display: 'grid', gap: '6px', marginTop: '8px' } }, [
            el('div', { style: { fontWeight: '800', fontSize: '0.84rem', color: 'var(--accent-teal)' }, text: 'Grade 2' }),
            gr2Items,
            el('div', { style: { fontWeight: '800', fontSize: '0.84rem', color: 'var(--accent)' }, text: 'Grade 3' }),
            gr3Items,
          ]),
        ])
      );
    }

    const roadmapSection = el('section', { style: { display: 'grid', gap: '8px' } }, [
      el('h3', { style: { margin: '0' }, text: 'Grade 2 → 3 Curriculum Roadmap' }),
      roadmapList,
    ]);

    // ── Print Fridge Cheat Sheet ───────────────────────────────────────
    const printBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-primary',
      style: { width: '100%' },
      text: '🖨️ Print Fridge Cheat Sheet',
    });
    printBtn.addEventListener('click', () => {
      playSound('tap');
      window.print();
    });

    const prog = getCurriculumProgress(CURRICULUM_TOPICS);
    const masteryRows = CURRICULUM_PILLARS.map((p) => {
      const info = prog.bySubject[p.id] || { total: 1, mastered: 0, solved: 0 };
      const pPct = Math.round((info.mastered / Math.max(1, info.total)) * 100);
      return el('div', { style: { display: 'grid', gridTemplateColumns: '115px 1fr 68px', gap: '8px', alignItems: 'center', fontSize: '0.84rem', fontWeight: '700' } }, [
        el('span', { text: `${p.emoji} ${p.label}` }),
        el('div', { className: 'care-track' }, [
          el('div', { className: 'care-fill', style: { width: `${pPct}%`, background: p.color } }),
        ]),
        el('span', { style: { textAlign: 'right' }, text: `${info.mastered}/${info.total} ★` }),
      ]);
    });
    const openAtlasBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-teal ui-btn-sm',
      text: '📚 Open Full 31-Topic Passport',
    });
    openAtlasBtn.addEventListener('click', () => {
      playSound('tap');
      close();
      callbacks.onOpenAtlas?.('all');
    });
    const masteryCard = el('section', { className: 'parent-card', style: { gap: '8px' } }, [
      el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' } }, [
        el('h3', { style: { margin: '0' }, text: `📊 ${state.playerName || 'Explorer'}’s BC Mastery (${prog.masteredTopics}/${prog.totalTopics})` }),
        openAtlasBtn,
      ]),
      ...masteryRows,
    ]);

    const inner = el('div', { className: 'dialog-inner' }, [
      header,
      masteryCard,
      settingsCard,
      sparkCard,
      deckSection,
      scaleSection,
      roadmapSection,
      printBtn,
    ]);
    bodyEl.appendChild(inner);

    if (dialogEl) dialogEl.scrollTop = prevDialogScrollTop;
    bodyEl.scrollTop = prevBodyScrollTop;
    inner.scrollTop = prevInnerScrollTop;
  }

  function open() {
    render();
    if (dialogEl && !dialogEl.open) {
      dialogEl.showModal();
    }
  }

  return { open, close };
}

export function initMapModal(dialogEl, callbacks = {}) {
  const bodyEl = dialogEl?.querySelector('#map-dialog-body') || dialogEl;

  dialogEl?.addEventListener('close', () => {
    dialogEl.returnValue = '';
    callbacks.onClose?.();
  });

  function close() {
    if (dialogEl?.open) {
      dialogEl.close();
    }
  }

  function render() {
    if (!bodyEl) return;
    bodyEl.textContent = '';

    const closeBtn = el('button', {
      type: 'button',
      className: 'ui-btn ui-btn-sm',
      'aria-label': 'Close island map',
      text: '✕',
    });
    closeBtn.addEventListener('click', () => {
      playSound('tap');
      close();
    });

    const header = el('div', { className: 'dialog-header' }, [
      el('h2', { id: 'map-dialog-title', text: '🗺️ Unicorn Island Map' }),
      closeBtn,
    ]);

    // ── Live SVG Island Trail & Mountain Map ──────────────────────────
    const svgNS = 'http://www.w3.org/2000/svg';
    const sEl = (tag, attrs = {}) => {
      const n = document.createElementNS(svgNS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
      return n;
    };
    const svgMap = sEl('svg', {
      viewBox: '-122 -118 244 236',
      class: 'island-trail-map-svg',
      role: 'img',
      'aria-label': 'Unicorn Island valley and mountain trail map',
    });
    const coastPts = [];
    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2;
      const cr = getCoastRadius(ang);
      coastPts.push(`${(Math.cos(ang) * cr).toFixed(1)},${(Math.sin(ang) * cr).toFixed(1)}`);
    }
    svgMap.appendChild(sEl('polygon', {
      points: coastPts.join(' '),
      fill: '#e2eef8',
      stroke: '#38bdf8',
      'stroke-width': '2.8',
    }));
    // Interior mountain peak triangles
    for (const m of INTERIOR_MOUNTAINS) {
      svgMap.appendChild(sEl('polygon', {
        points: `${m.x},${m.z - 8} ${m.x - 8},${m.z + 6} ${m.x + 8},${m.z + 6}`,
        fill: '#94a3b8',
        opacity: '0.58',
      }));
    }
    // Winding trails
    for (const tr of WORLD_TRAILS) {
      const d = tr.points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.z}`).join(' ');
      svgMap.appendChild(sEl('path', {
        d,
        fill: 'none',
        stroke: '#b45309',
        'stroke-width': '2.2',
        'stroke-dasharray': '4 3',
        opacity: '0.78',
      }));
    }
    // Biome markers
    for (const biome of BIOMES) {
      const unlocked = isBiomeUnlocked(biome.id);
      svgMap.appendChild(sEl('circle', {
        cx: biome.x,
        cy: biome.z,
        r: biome.id === 'sanctuary' ? 7 : 6,
        fill: unlocked ? biome.color : '#64748b',
        stroke: '#ffffff',
        'stroke-width': '1.8',
      }));
      const lbl = sEl('text', {
        x: biome.x,
        y: biome.z + 14,
        'text-anchor': 'middle',
        'font-size': '7.4',
        'font-weight': '800',
        fill: '#1e1b4b',
      });
      lbl.textContent = biome.name.split(' ')[0];
      svgMap.appendChild(lbl);
    }
    // Live player marker
    const pPos = callbacks.getPlayerPos?.() || { x: 0, z: 6.5 };
    svgMap.appendChild(sEl('circle', {
      cx: pPos.x,
      cy: pPos.z,
      r: 5.5,
      fill: '#db2777',
      stroke: '#fde047',
      'stroke-width': '2',
    }));
    // Live multiplayer friend markers
    const remotePeers = callbacks.getRemotePeers?.() || [];
    for (const fp of remotePeers) {
      svgMap.appendChild(sEl('circle', {
        cx: fp.x,
        cy: fp.z,
        r: 5.0,
        fill: '#14b8a6',
        stroke: '#ffffff',
        'stroke-width': '1.8',
      }));
      const fLbl = sEl('text', {
        x: fp.x,
        y: fp.z - 8,
        'text-anchor': 'middle',
        'font-size': '7.2',
        'font-weight': '900',
        fill: '#0f766e',
      });
      fLbl.textContent = String(fp.name || 'Friend').slice(0, 10);
      svgMap.appendChild(fLbl);
    }
    const mapWrap = el('div', { className: 'island-trail-map-wrap' }, [
      svgMap,
      el('div', {
        style: { fontSize: '0.8rem', fontWeight: '800', color: 'var(--ink-muted)', textAlign: 'center' },
        text: remotePeers.length > 0
          ? '▲ Peaks  ·  ● Pink = You  ·  ● Teal = Friends'
          : '▲ Mountain Peaks  ·  - - Winding Trails  ·  ● Pink Dot = You',
      }),
    ]);

    const grid = el('div', { className: 'biome-grid' });

    for (const biome of BIOMES) {
      const unlocked = isBiomeUnlocked(biome.id);
      const canFastTravel = biome.id === 'sanctuary' || hasClearedShrine(biome.id);
      const statusBadge = el('span', {
        className: 'hud-badge',
        style: {
          width: 'fit-content',
          fontSize: '0.78rem',
          borderColor: unlocked ? 'var(--accent-teal)' : 'var(--accent-gold)',
        },
        text: unlocked ? '✓ Unlocked' : `🔒 Bond Lv ${biome.unlockRule.bondLevel} or 1 Quest`,
      });

      const actionWrap = el('div', { style: { display: 'grid', gap: '6px' } });
      if (unlocked) {
        if (biome.id === 'sanctuary') {
          const homeBtn = el('button', {
            type: 'button',
            className: 'ui-btn ui-btn-teal',
            style: { width: '100%' },
            text: '🏠 Warp Home',
          });
          homeBtn.addEventListener('click', () => {
            playSound('tap');
            close();
            callbacks.onTravel?.(biome);
          });
          actionWrap.appendChild(homeBtn);
        } else {
          const rideBtn = el('button', {
            type: 'button',
            className: 'ui-btn ui-btn-teal',
            style: { width: '100%' },
            text: '🧭 Ride Trail!',
          });
          rideBtn.addEventListener('click', () => {
            playSound('tap');
            close();
            callbacks.onFollowTrail?.(biome);
          });
          actionWrap.appendChild(rideBtn);

          if (canFastTravel) {
            const warpBtn = el('button', {
              type: 'button',
              className: 'ui-btn ui-btn-sm',
              style: { width: '100%' },
              text: '⚡ Fast Travel',
            });
            warpBtn.addEventListener('click', () => {
              playSound('tap');
              close();
              callbacks.onTravel?.(biome);
            });
            actionWrap.appendChild(warpBtn);
          }
        }
      } else {
        const unlockBtn = el('button', {
          type: 'button',
          className: 'ui-btn ui-btn-primary',
          style: { width: '100%' },
          text: '🔓 Unlock Gate!',
        });
        unlockBtn.addEventListener('click', () => {
          playSound('tap');
          close();
          callbacks.onLaunchBiomeQuest?.(biome);
        });
        actionWrap.appendChild(unlockBtn);
      }

      grid.appendChild(
        el('div', { className: 'biome-card', style: { borderColor: unlocked ? biome.color : 'var(--border)' } }, [
          el('div', { style: { fontWeight: '800', fontSize: '1.05rem' }, text: `${biome.emoji} ${biome.name}` }),
          statusBadge,
          el('p', { style: { margin: '0', fontSize: '0.86rem', color: 'var(--ink-muted)', lineHeight: '1.4' }, text: biome.desc }),
          actionWrap,
        ])
      );
    }

    const gamesHeading = el('h3', {
      style: { margin: '10px 0 0', fontSize: '1.08rem', fontWeight: '900', color: '#6d28d9' },
      text: '🎮 Island Mini-Games',
    });
    const gamesGrid = el('div', { className: 'biome-grid' });
    for (const game of MINI_GAME_CATALOG) {
      const playGameBtn = el('button', {
        type: 'button',
        className: 'ui-btn ui-btn-primary',
        style: { width: '100%' },
        text: '▶ Play Now!',
      });
      playGameBtn.addEventListener('click', () => {
        playSound('tap');
        close();
        callbacks.onPlayMiniGame?.(game.id);
      });
      gamesGrid.appendChild(
        el('div', { className: 'biome-card', style: { borderColor: game.color } }, [
          el('div', { style: { fontWeight: '800', fontSize: '1.05rem' }, text: `${game.emoji} ${game.name}` }),
          el('span', { className: 'hud-badge', style: { width: 'fit-content', fontSize: '0.78rem', borderColor: game.color }, text: `✨ ${game.rewardLabel}` }),
          el('p', { style: { margin: '0', fontSize: '0.86rem', color: 'var(--ink-muted)', lineHeight: '1.4' }, text: game.desc }),
          playGameBtn,
        ])
      );
    }

    bodyEl.appendChild(el('div', { className: 'dialog-inner' }, [header, mapWrap, grid, gamesHeading, gamesGrid]));
  }

  function open() {
    render();
    if (dialogEl && !dialogEl.open) {
      dialogEl.showModal();
    }
  }

  return { open, close };
}
