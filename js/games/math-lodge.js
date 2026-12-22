/* =====================================================================
   BC Winter Quest — Math Lodge (Calm Picker Hub → 1 Focused Game)
   Tappable choices (no typing needed!), Read-Aloud & round dots.
   ===================================================================== */
window.BCQuestMath = (function () {
  'use strict';

  const Q = window.BCQuest;

  let activeTab = null; // null = Picker Hub, or 'mental' | 'shop' | 'pattern' | 'bakery'
  let mentalState = null;
  let shopState = null;
  let patternState = null;
  let bakeryState = null;
  let roundWins = 0;

  function makeChoices(answer, step) {
    const s = step || 1;
    const set = new Set([answer]);
    const offsets = Q.shuffle([-3 * s, -2 * s, -s, s, 2 * s, 3 * s, 10, -10]);
    for (const off of offsets) {
      if (set.size >= 4) break;
      const cand = answer + off;
      if (cand >= 0 && cand !== answer) set.add(cand);
    }
    while (set.size < 4) set.add(answer + set.size);
    return Q.shuffle(Array.from(set));
  }

  function coinSVG(denom) {
    if (denom === 5) return '<svg role="img" aria-label="Nickel 5 cents" width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="#cbd5e1" stroke="#475569" stroke-width="2.5"/><text x="22" y="27" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">5¢</text></svg>';
    if (denom === 10) return '<svg role="img" aria-label="Dime 10 cents" width="38" height="38" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="#e2e8f0" stroke="#475569" stroke-width="2.5"/><text x="22" y="27" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">10¢</text></svg>';
    if (denom === 25) return '<svg role="img" aria-label="Quarter 25 cents" width="46" height="46" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/><text x="22" y="27" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">25¢</text></svg>';
    if (denom === 100) return '<svg role="img" aria-label="Loonie 1 dollar" width="48" height="48" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="#eab308" stroke="#854d0e" stroke-width="2.5"/><text x="22" y="27" text-anchor="middle" font-size="13" font-weight="900" fill="#422006">$1</text></svg>';
    if (denom === 200) return '<svg role="img" aria-label="Toonie 2 dollars" width="50" height="50" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/><circle cx="22" cy="22" r="11" fill="#eab308" stroke="#854d0e" stroke-width="1.5"/><text x="22" y="26" text-anchor="middle" font-size="12" font-weight="900" fill="#422006">$2</text></svg>';
    return '<svg role="img" aria-label="5 dollar bill" width="56" height="34" viewBox="0 0 56 34"><rect x="2" y="2" width="52" height="30" rx="5" fill="#93c5fd" stroke="#1e3a8a" stroke-width="2"/><text x="28" y="22" text-anchor="middle" font-size="14" font-weight="900" fill="#1e3a8a">$5</text></svg>';
  }

  function newMentalProblem() {
    const grade = Q.getState().gradeMode;
    if (grade === 2) {
      const a = 6 + Math.floor(Math.random() * 4);
      const b = 5 + Math.floor(Math.random() * 5);
      const need = 10 - a;
      const ans = a + b;
      mentalState = {
        type: 'tenframe',
        prompt: `${a} + ${b} = ?`,
        spoken: `What is ${a} plus ${b}?`,
        answer: ans,
        choices: makeChoices(ans, 1),
        trickTitle: 'Make a Friendly 10!',
        trickText: `Take ${need} from ${b} to make 10. Now ${b - need} is left, so 10 + ${b - need} = ${ans}!`,
        frames: Array.from({ length: 20 }, (_, i) => (i < a ? 'a' : i < a + b ? 'b' : '')),
        showTrick: false,
        solved: false,
        feedback: null
      };
    } else {
      const base = (1 + Math.floor(Math.random() * 6)) * 100 + 90 + (5 + Math.floor(Math.random() * 5));
      const add = 4 + Math.floor(Math.random() * 7);
      const ans = base + add;
      const toHundred = Math.ceil(base / 100) * 100 - base;
      mentalState = {
        type: 'base10',
        showNum: base,
        addNum: add,
        prompt: `${base} + ${add} = ?`,
        spoken: `What is ${base} plus ${add}?`,
        answer: ans,
        choices: makeChoices(ans, 1),
        trickTitle: 'Jump to the Friendly Hundred!',
        trickText: `${base} is only ${toHundred} away from ${base + toHundred}. Add ${toHundred}, then add ${add - toHundred} = ${ans}!`,
        showTrick: false,
        solved: false,
        feedback: null
      };
    }
  }

  function newShopOrder() {
    const grade = Q.getState().gradeMode;
    const customers = [
      { emoji: '🦄', name: 'Starlight', item: 'Rainbow Cocoa' },
      { emoji: '🍁', name: 'Maple', item: 'Starlight Apple' },
      { emoji: '🦉', name: 'Snowy Owl', item: 'Berry Scone' },
      { emoji: '🦦', name: 'Sea Otter', item: 'Maple Taffy' }
    ];
    const pick = customers[Math.floor(Math.random() * customers.length)];
    const price = grade === 2
      ? (2 + Math.floor(Math.random() * 14)) * 5
      : (3 + Math.floor(Math.random() * 16)) * 25;
    shopState = {
      customerEmoji: pick.emoji,
      customerName: pick.name,
      item: pick.item,
      price,
      tray: [],
      solved: false,
      feedback: null
    };
  }

  function newPatternProblem() {
    const grade = Q.getState().gradeMode;
    if (Math.random() < 0.55) {
      const steps = grade === 2 ? [2, 5, 10] : [3, 4, 25, 100];
      const step = steps[Math.floor(Math.random() * steps.length)];
      const start = grade === 2 ? 2 + Math.floor(Math.random() * 10) : 10 + Math.floor(Math.random() * 15);
      const seq = [start, start + step, start + step * 2, start + step * 3];
      const ans = start + step * 4;
      patternState = {
        kind: 'sequence',
        seq,
        answer: ans,
        choices: makeChoices(ans, step),
        spoken: `What comes next in the pattern? ${seq.join(', ')}.`,
        ruleText: `Add ${step} each hop!`,
        showRule: false,
        solved: false,
        feedback: null
      };
    } else if (grade === 2) {
      const a = 3 + Math.floor(Math.random() * 5);
      const b = 3 + Math.floor(Math.random() * 5);
      const leftVal = a + b;
      const isEqual = Math.random() < 0.5;
      const c = 2 + Math.floor(Math.random() * (leftVal - 3));
      const d = isEqual ? leftVal - c : leftVal - c + 1;
      patternState = {
        kind: 'equality',
        leftLabel: `${a} + ${b}`,
        rightLabel: `${c} + ${d}`,
        leftVal,
        rightVal: c + d,
        isEqual,
        spoken: `Is ${a} plus ${b} equal to ${c} plus ${d}?`,
        solved: false,
        feedback: null
      };
    } else {
      const mystery = 3 + Math.floor(Math.random() * 9);
      const addend = 3 + Math.floor(Math.random() * 8);
      const total = mystery + addend;
      patternState = {
        kind: 'mystery',
        addend,
        total,
        answer: mystery,
        choices: makeChoices(mystery, 1),
        spoken: `What mystery number plus ${addend} equals ${total}?`,
        solved: false,
        feedback: null
      };
    }
  }

  function newBakeryProblem(forceMode) {
    const grade = Q.getState().gradeMode;
    const mode = forceMode || (grade === 2 ? 'fraction' : 'array');
    if (mode === 'fraction') {
      const denoms = grade === 2 ? [2, 3, 4] : [3, 4, 6];
      const d = denoms[Math.floor(Math.random() * denoms.length)];
      const n = 1 + Math.floor(Math.random() * (d - 1));
      bakeryState = { mode: 'fraction', denom: d, numer: n, selected: Array(d).fill(false), solved: false, feedback: null };
    } else {
      const rows = 2 + Math.floor(Math.random() * 3);
      const cols = 2 + Math.floor(Math.random() * 4);
      bakeryState = { mode: 'array', rows, cols, cells: Array(36).fill(false), solved: false, feedback: null };
    }
  }

  function setTab(tab) {
    activeTab = tab || null;
  }

  function renderFeedback(fb) {
    if (!fb) return '';
    const cls = fb.ok ? 'feedback-success' : fb.info ? 'feedback-info' : 'feedback-retry';
    const icon = fb.ok ? '✓' : fb.info ? '💡' : '↻';
    return `<div class="feedback-box ${cls}"><span aria-hidden="true">${icon}</span><span>${Q.escapeHTML(fb.text)}</span></div>`;
  }

  function render(container) {
    if (!activeTab) {
      renderPicker(container);
      return;
    }
    if (activeTab === 'mental' && !mentalState) newMentalProblem();
    if (activeTab === 'shop' && !shopState) newShopOrder();
    if (activeTab === 'pattern' && !patternState) newPatternProblem();
    if (activeTab === 'bakery' && !bakeryState) newBakeryProblem();

    container.innerHTML = `
      <div class="focused-stage">
        <h1 id="main-content" tabindex="-1" class="visually-hidden">Math Lodge Game</h1>
        <div class="stage-topbar">
          <button type="button" id="math-back-picker" class="btn btn-sm btn-secondary">← Pick Another Math Game</button>
          ${Q.renderRoundDots()}
        </div>
        ${Q.getEggStatus().ready ? '<div class="feedback-box feedback-info" style="justify-content:space-between;align-items:center;"><span><strong>🥚 Your Mystery Unicorn Egg is ready!</strong></span><button type="button" class="btn btn-sm egg-btn-ready" id="math-hatch-now">Hatch Now! 🦄</button></div>' : ''}
        <section id="math-stage" class="card stack-md"></section>
      </div>
    `;

    const hatchNow = container.querySelector('#math-hatch-now');
    if (hatchNow) hatchNow.addEventListener('click', () => window.BCQuestApp.openHatchDialog());

    container.querySelector('#math-back-picker').addEventListener('click', () => {
      activeTab = null;
      Q.stopSpeaking();
      render(container);
    });

    const stage = container.querySelector('#math-stage');
    if (activeTab === 'mental') renderMental(stage);
    else if (activeTab === 'shop') renderShop(stage);
    else if (activeTab === 'pattern') renderPattern(stage);
    else renderBakery(stage);
  }

  function renderPicker(container) {
    container.innerHTML = `
      <div class="lodge-header">
        <h1 id="main-content" tabindex="-1">🔢 Math Lodge</h1>
        <p>Pick one fun game to play!</p>
      </div>
      <div class="game-picker-grid grid-even-4">
        <button type="button" class="game-pick-card" data-pick="mental">
          <span class="game-pick-icon" aria-hidden="true">🧠</span>
          <span class="game-pick-title">Number Magic</span>
          <span class="game-pick-desc">Friendly 10s &amp; snowballs</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="shop">
          <span class="game-pick-icon" aria-hidden="true">🪙</span>
          <span class="game-pick-title">Cocoa Shop</span>
          <span class="game-pick-desc">Pay with Canadian coins</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="pattern">
          <span class="game-pick-icon" aria-hidden="true">⚖️</span>
          <span class="game-pick-title">Patterns &amp; Scale</span>
          <span class="game-pick-desc">Hops &amp; equal balance</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="bakery">
          <span class="game-pick-icon" aria-hidden="true">🥧</span>
          <span class="game-pick-title">Pies &amp; Cookies</span>
          <span class="game-pick-desc">Slices &amp; baking arrays</span>
        </button>
      </div>
    `;
    container.querySelectorAll('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.pick;
        Q.playSound('tap');
        render(container);
      });
    });
  }

  function renderMental(stage) {
    const m = mentalState;
    let visualHTML = '';
    if (m.type === 'tenframe') {
      const renderFrame = (offset) => m.frames.slice(offset, offset + 10).map((val, idx) => {
        const cls = val === 'a' ? 'filled-a' : val === 'b' ? 'filled-b' : '';
        const dot = val === 'a' ? '❄️' : val === 'b' ? '🟠' : '';
        return `<button type="button" class="tf-cell ${cls}" data-tf="${offset + idx}" aria-label="Ten-frame square ${offset + idx + 1}">${dot}</button>`;
      }).join('');
      visualHTML = `<div class="tenframe-wrap"><div class="tenframe">${renderFrame(0)}</div><div class="tenframe">${renderFrame(10)}</div></div>`;
    } else {
      const h = Math.floor(m.showNum / 100);
      const t = Math.floor((m.showNum % 100) / 10);
      const o = m.showNum % 10;
      visualHTML = `
        <div class="base10-wrap">
          <div class="block-group"><div class="blocks-row">${Array.from({ length: h }, () => '<span class="b100">100</span>').join('')}</div><strong>${h} Hundreds</strong></div>
          <div class="block-group"><div class="blocks-row">${Array.from({ length: t }, () => '<span class="b10"></span>').join('')}</div><strong>${t} Tens</strong></div>
          <div class="block-group"><div class="blocks-row">${Array.from({ length: o }, () => '<span class="b1"></span>').join('')}</div><strong>${o} Ones</strong></div>
        </div>`;
    }

    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>🧠 Number Magic</h2>
        ${Q.renderSpeakButton(m.spoken)}
      </div>
      <div class="equation-banner">${Q.escapeHTML(m.prompt)}</div>
      ${visualHTML}
      <div class="choice-grid">
        ${m.choices.map((c) => `<button type="button" class="choice-btn" data-ans="${c}">${c}</button>`).join('')}
      </div>
      <div class="row-center">
        <button type="button" id="mental-trick-btn" class="btn btn-sm btn-secondary">💡 ${m.showTrick ? 'Hide' : 'Show'} Trick</button>
        <button type="button" id="mental-new-btn" class="btn btn-sm btn-cedar">Next Puzzle →</button>
      </div>
      ${m.showTrick ? `<div class="feedback-box feedback-info"><span aria-hidden="true">🪄</span><span><strong>${Q.escapeHTML(m.trickTitle)}</strong> ${Q.escapeHTML(m.trickText)}</span></div>` : ''}
      ${renderFeedback(m.feedback)}
    `;

    Q.bindSpeakButtons(stage);
    stage.querySelectorAll('.tf-cell').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.tf);
        m.frames[idx] = m.frames[idx] ? '' : 'a';
        Q.playSound('tap');
        renderMental(stage);
      });
    });
    stage.querySelectorAll('[data-ans]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.ans);
        if (val === m.answer) {
          if (!m.solved) {
            m.solved = true;
            roundWins += 1;
            Q.awardProgress('mathMental', 2, 'Yay! You got it!');
          }
          m.showTrick = true;
          m.feedback = { ok: true, text: `Yes! ${m.answer} is right! Tap Next Puzzle for more!` };
        } else {
          m.feedback = { ok: false, text: 'Almost! Tap "Show Trick" or count the snowballs.' };
          Q.resetStreak();
          Q.playSound('retry');
        }
        render(document.getElementById('app-main'));
      });
    });
    stage.querySelector('#mental-trick-btn').addEventListener('click', () => {
      m.showTrick = !m.showTrick;
      renderMental(stage);
    });
    stage.querySelector('#mental-new-btn').addEventListener('click', () => {
      newMentalProblem();
      renderMental(stage);
    });
  }

  function renderShop(stage) {
    const s = shopState;
    const total = s.tray.reduce((sum, v) => sum + v, 0);
    const denoms = Q.getState().gradeMode === 2 ? [5, 10, 25, 100] : [5, 10, 25, 100, 200, 500];
    const spoken = `${s.customerName} wants a ${s.item} for ${Q.formatCAD(s.price)}. Tap coins to pay!`;

    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>🪙 Cocoa Shop</h2>
        ${Q.renderSpeakButton(spoken)}
      </div>
      <div class="shop-order">
        <div><strong>${s.customerEmoji} ${Q.escapeHTML(s.customerName)}</strong> wants <strong>${Q.escapeHTML(s.item)}</strong></div>
        <div class="grade-badge">Pay: ${Q.formatCAD(s.price)}</div>
      </div>
      <div class="coin-bank">
        ${denoms.map((d) => `<button type="button" class="coin-btn" data-add-coin="${d}">${coinSVG(d)}<span>+${Q.formatCAD(d)}</span></button>`).join('')}
      </div>
      <p style="margin:0;text-align:center;"><strong>On your tray: ${Q.formatCAD(total)}</strong></p>
      <div class="coin-tray">
        ${s.tray.length === 0 ? '<span class="view-lead">Tap coins above to put them on the tray!</span>' : s.tray.map((v, i) => `<button type="button" class="tray-coin-btn" data-rm-coin="${i}" aria-label="Remove ${Q.formatCAD(v)}">${Q.formatCAD(v)} ✕</button>`).join('')}
      </div>
      <div class="row-center">
        <button type="button" id="shop-serve-btn" class="btn btn-primary">Serve Order ✓</button>
        <button type="button" id="shop-clear-btn" class="btn btn-sm btn-secondary">Clear</button>
        <button type="button" id="shop-next-btn" class="btn btn-sm btn-cedar">Next Customer →</button>
      </div>
      ${renderFeedback(s.feedback)}
    `;

    Q.bindSpeakButtons(stage);
    stage.querySelectorAll('[data-add-coin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        s.tray.push(Number(btn.dataset.addCoin));
        Q.playSound('coin');
        renderShop(stage);
      });
    });
    stage.querySelectorAll('[data-rm-coin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        s.tray.splice(Number(btn.dataset.rmCoin), 1);
        Q.playSound('tap');
        renderShop(stage);
      });
    });
    stage.querySelector('#shop-clear-btn').addEventListener('click', () => { s.tray = []; s.feedback = null; renderShop(stage); });
    stage.querySelector('#shop-next-btn').addEventListener('click', () => { newShopOrder(); renderShop(stage); });
    stage.querySelector('#shop-serve-btn').addEventListener('click', () => {
      if (total === s.price) {
        if (!s.solved) {
          s.solved = true;
          roundWins += 1;
          Q.awardProgress('mathCoins', 3, 'Order served!');
        }
        s.feedback = { ok: true, text: `Perfect! ${s.customerName} loves their ${s.item}!` };
      } else if (total < s.price) {
        s.feedback = { ok: false, text: `Add ${Q.formatCAD(s.price - total)} more!` };
        Q.playSound('retry');
      } else {
        s.feedback = { ok: false, text: `That is ${Q.formatCAD(total - s.price)} too much. Tap a coin on the tray to take it back!` };
        Q.playSound('retry');
      }
      renderShop(stage);
    });
  }

  function renderPattern(stage) {
    const p = patternState;
    let bodyHTML = '';
    if (p.kind === 'sequence') {
      bodyHTML = `
        <div class="pattern-row">${p.seq.map((n) => `<span class="pattern-tile">${n}</span>`).join('<span aria-hidden="true">→</span>')}<span aria-hidden="true">→</span><span class="pattern-tile mystery">?</span></div>
        <div class="choice-grid">${p.choices.map((c) => `<button type="button" class="choice-btn" data-pat-ans="${c}">${c}</button>`).join('')}</div>
        <div class="row-center">
          <button type="button" id="pat-rule-btn" class="btn btn-sm btn-secondary">💡 Show Hop Rule</button>
          <button type="button" id="pat-new-btn" class="btn btn-sm btn-cedar">Next Puzzle →</button>
        </div>
        ${p.showRule ? `<div class="feedback-box feedback-info"><span aria-hidden="true">🔍</span><span>${Q.escapeHTML(p.ruleText)}</span></div>` : ''}
      `;
    } else if (p.kind === 'equality') {
      const tilt = p.feedback ? (p.leftVal > p.rightVal ? -8 : p.leftVal < p.rightVal ? 8 : 0) : 0;
      bodyHTML = `
        <svg class="scale-svg" role="img" viewBox="0 0 520 170">
          <title>Scale comparing ${p.leftLabel} and ${p.rightLabel}</title>
          <polygon points="260,68 228,158 292,158" fill="#134e4a"/>
          <g transform="rotate(${tilt} 260 68)">
            <rect x="64" y="60" width="392" height="14" rx="7" fill="#9a4406"/>
            <rect x="64" y="14" width="128" height="44" rx="10" fill="#e0f2fe" stroke="#0369a1" stroke-width="3"/>
            <text x="128" y="43" text-anchor="middle" font-size="22" font-weight="900" fill="#0f172a">${p.leftLabel}</text>
            <rect x="328" y="14" width="128" height="44" rx="10" fill="#ffedd5" stroke="#9a4406" stroke-width="3"/>
            <text x="392" y="43" text-anchor="middle" font-size="22" font-weight="900" fill="#0f172a">${p.rightLabel}</text>
          </g>
        </svg>
        <div class="choice-grid">
          <button type="button" class="choice-btn" data-eq="true">= Same (Balanced)</button>
          <button type="button" class="choice-btn" data-eq="false">≠ Different (Tilts!)</button>
        </div>
        <div class="row-center"><button type="button" id="pat-new-btn" class="btn btn-sm btn-cedar">Next Puzzle →</button></div>
      `;
    } else {
      bodyHTML = `
        <div class="equation-banner">🎁 + ${p.addend} = ${p.total}</div>
        <div class="choice-grid">${p.choices.map((c) => `<button type="button" class="choice-btn" data-pat-ans="${c}">${c}</button>`).join('')}</div>
        <div class="row-center"><button type="button" id="pat-new-btn" class="btn btn-sm btn-cedar">Next Puzzle →</button></div>
      `;
    }

    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>⚖️ Patterns &amp; Scale</h2>
        ${Q.renderSpeakButton(p.spoken)}
      </div>
      ${bodyHTML}
      ${renderFeedback(p.feedback)}
    `;

    Q.bindSpeakButtons(stage);
    stage.querySelector('#pat-new-btn').addEventListener('click', () => { newPatternProblem(); renderPattern(stage); });
    const rb = stage.querySelector('#pat-rule-btn');
    if (rb) rb.addEventListener('click', () => { p.showRule = true; renderPattern(stage); });

    stage.querySelectorAll('[data-pat-ans]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (Number(btn.dataset.patAns) === p.answer) {
          if (!p.solved) {
            p.solved = true;
            roundWins += 1;
            Q.awardProgress('mathPattern', 2, 'Pattern solved!');
          }
          p.feedback = { ok: true, text: `Yes! ${p.answer} is right!` };
        } else {
          p.feedback = { ok: false, text: p.kind === 'sequence' ? 'Try tapping Show Hop Rule!' : `Try subtracting ${p.addend} from ${p.total}.` };
          Q.playSound('retry');
        }
        renderPattern(stage);
      });
    });

    stage.querySelectorAll('[data-eq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if ((btn.dataset.eq === 'true') === p.isEqual) {
          if (!p.solved) {
            p.solved = true;
            roundWins += 1;
            Q.awardProgress('mathPattern', 2, 'Scale balanced!');
          }
          p.feedback = { ok: true, text: `Nice! ${p.leftLabel} is ${p.leftVal} and ${p.rightLabel} is ${p.rightVal}.` };
        } else {
          p.feedback = { ok: false, text: `Count both sides: ${p.leftLabel} = ${p.leftVal}, ${p.rightLabel} = ${p.rightVal}.` };
          Q.playSound('retry');
        }
        renderPattern(stage);
      });
    });
  }

  function renderBakery(stage) {
    const b = bakeryState;
    let bodyHTML = '';
    let spoken = '';

    if (b.mode === 'fraction') {
      spoken = `Tap ${b.numer} out of ${b.denom} equal slices of berry pie!`;
      const cx = 120, cy = 120, r = 100;
      const slices = Array.from({ length: b.denom }, (_, i) => {
        const a1 = (i / b.denom) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 1) / b.denom) * Math.PI * 2 - Math.PI / 2;
        const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
        const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
        return `<path class="pie-slice" data-slice="${i}" d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${b.selected[i] ? '#9f1239' : '#fde68a'}"/>`;
      }).join('');
      const count = b.selected.filter(Boolean).length;
      bodyHTML = `
        <div class="equation-banner">Fill <strong>${b.numer}/${b.denom}</strong> of the pie!</div>
        <svg class="pie-svg" role="img" viewBox="0 0 240 240"><title>Berry pie with ${count} of ${b.denom} slices filled</title>${slices}</svg>
        <div class="row-center">
          <button type="button" id="bakery-check-btn" class="btn btn-primary">Serve Pie ✓</button>
          <button type="button" id="bakery-new-btn" class="btn btn-sm btn-cedar">New Pie →</button>
        </div>
      `;
    } else {
      spoken = `Tap the pan to place ${b.rows} rows of ${b.cols} cookies!`;
      const bakedCount = b.cells.filter(Boolean).length;
      bodyHTML = `
        <div class="equation-banner"><strong>${b.rows} rows × ${b.cols} cookies</strong></div>
        <p style="margin:0;text-align:center;">Cookies placed: <strong>${bakedCount}</strong></p>
        <div class="array-grid">${b.cells.map((on, i) => `<button type="button" class="array-cell ${on ? 'baked' : ''}" data-cell="${i}" aria-label="Cookie slot ${i + 1}">${on ? '🍪' : ''}</button>`).join('')}</div>
        <div class="row-center">
          <button type="button" id="bakery-check-btn" class="btn btn-primary">Check Cookies ✓</button>
          <button type="button" id="bakery-new-btn" class="btn btn-sm btn-cedar">New Order →</button>
        </div>
      `;
    }

    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>${b.mode === 'fraction' ? '🥧 Berry Pie' : '🍪 Cookie Arrays'}</h2>
        <div class="row-wrap">
          ${Q.renderSpeakButton(spoken)}
          <button type="button" id="bakery-swap-btn" class="btn btn-sm btn-secondary">${b.mode === 'fraction' ? 'Switch to Cookies 🍪' : 'Switch to Pies 🥧'}</button>
        </div>
      </div>
      ${bodyHTML}
      ${renderFeedback(b.feedback)}
    `;

    Q.bindSpeakButtons(stage);
    stage.querySelector('#bakery-swap-btn').addEventListener('click', () => { newBakeryProblem(b.mode === 'fraction' ? 'array' : 'fraction'); renderBakery(stage); });
    stage.querySelector('#bakery-new-btn').addEventListener('click', () => { newBakeryProblem(b.mode); renderBakery(stage); });
    stage.querySelectorAll('[data-slice]').forEach((el) => el.addEventListener('click', () => { b.selected[Number(el.dataset.slice)] = !b.selected[Number(el.dataset.slice)]; Q.playSound('tap'); renderBakery(stage); }));
    stage.querySelectorAll('[data-cell]').forEach((el) => el.addEventListener('click', () => { b.cells[Number(el.dataset.cell)] = !b.cells[Number(el.dataset.cell)]; Q.playSound('tap'); renderBakery(stage); }));
    stage.querySelector('#bakery-check-btn').addEventListener('click', () => {
      if (b.mode === 'fraction') {
        const count = b.selected.filter(Boolean).length;
        if (count === b.numer) {
          if (!b.solved) { b.solved = true; roundWins += 1; Q.awardProgress('mathFraction', 2, 'Berry Pie served!'); }
          b.feedback = { ok: true, text: `Yum! ${b.numer}/${b.denom} equal slices!` };
        } else {
          b.feedback = { ok: false, text: `You picked ${count}. Try exactly ${b.numer}!` };
          Q.playSound('retry');
        }
      } else {
        const count = b.cells.filter(Boolean).length;
        const target = b.rows * b.cols;
        if (count === target) {
          if (!b.solved) { b.solved = true; roundWins += 1; Q.awardProgress('mathFraction', 3, 'Cookies baked!'); }
          b.feedback = { ok: true, text: `Yum! ${b.rows} × ${b.cols} = ${target} cookies!` };
        } else {
          b.feedback = { ok: false, text: `You have ${count}. Try ${b.rows} rows of ${b.cols} = ${target}!` };
          Q.playSound('retry');
        }
      }
      renderBakery(stage);
    });
  }

  return { render, setTab };
})();
