/* =====================================================================
   BC Winter Quest — Science Lab (5 Calm Single-Focus Games)
   1. Animal Life Cycles    2. Kitchen Change Lab
   3. Ice-to-Steam Lab      4. Water & Mountains
   5. Sled Forces Lab
   ===================================================================== */
window.BCQuestScience = (function () {
  'use strict';

  const Q = window.BCQuest;
  const Data = window.BCQuestData.SCIENCE_DATA;

  let activeTab = null; // null | 'lifecycle' | 'matter' | 'heat' | 'water' | 'forces'
  let roundWins = 0;

  let lcIndex = 0;
  let lcOrder = [];
  let lcScrambled = [];
  let lcFeedback = null;
  let lcTypeDone = false;

  let matIndex = 0;
  let matFeedback = null;

  let heatMode = 'slider'; // 'slider' | 'quiz'
  let tempValue = 20;
  let thermalIdx = 0;
  let thermalFeedback = null;

  let waterMode = 'explore'; // 'explore' | 'quiz'
  let selectedStation = 'sun';
  let waterQuizIdx = 0;
  let waterFeedback = null;

  let forceMode = 'sled'; // 'sled' | 'quiz'
  let forceIdx = 0;
  let forceFeedback = null;
  let leftDogs = 2;
  let rightDogs = 2;

  function initLifeCycle(idx) {
    lcIndex = idx;
    lcOrder = [];
    lcScrambled = Q.shuffle(Data.lifeCycles[lcIndex].stages.map((st, i) => ({ ...st, correctIdx: i })));
    lcFeedback = null;
    lcTypeDone = false;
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
    if (lcScrambled.length === 0) initLifeCycle(0);
    if (!activeTab) {
      renderPicker(container);
      return;
    }

    container.innerHTML = `
      <div class="focused-stage">
        <h1 id="main-content" tabindex="-1" class="visually-hidden">Science Lab Game</h1>
        <div class="stage-topbar">
          <button type="button" id="sci-back-picker" class="btn btn-sm btn-secondary">← Pick Another Science Game</button>
          ${Q.renderRoundDots()}
        </div>
        ${Q.getEggStatus().ready ? '<div class="feedback-box feedback-info" style="justify-content:space-between;align-items:center;"><span><strong>🥚 Your Mystery Unicorn Egg is ready!</strong></span><button type="button" class="btn btn-sm egg-btn-ready" id="sci-hatch-now">Hatch Now! 🦄</button></div>' : ''}
        <section id="sci-stage" class="card stack-md"></section>
      </div>
    `;

    const hatchNow = container.querySelector('#sci-hatch-now');
    if (hatchNow) hatchNow.addEventListener('click', () => window.BCQuestApp.openHatchDialog());

    container.querySelector('#sci-back-picker').addEventListener('click', () => {
      activeTab = null;
      Q.stopSpeaking();
      render(container);
    });

    const stage = container.querySelector('#sci-stage');
    if (activeTab === 'lifecycle') renderLifeCycle(stage);
    else if (activeTab === 'matter') renderKitchen(stage);
    else if (activeTab === 'heat') renderHeat(stage);
    else if (activeTab === 'water') renderWater(stage);
    else renderForces(stage);
  }

  function renderPicker(container) {
    container.innerHTML = `
      <div class="lodge-header">
        <h1 id="main-content" tabindex="-1">🔬 Science Lab</h1>
        <p>Pick one cool science game to explore!</p>
      </div>
      <div class="game-picker-grid">
        <button type="button" class="game-pick-card" data-pick="lifecycle">
          <span class="game-pick-icon" aria-hidden="true">🐟</span>
          <span class="game-pick-title">Animal Life Cycles</span>
          <span class="game-pick-desc">Salmon, frogs, bears &amp; butterflies</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="matter">
          <span class="game-pick-icon" aria-hidden="true">🧪</span>
          <span class="game-pick-title">Kitchen Changes</span>
          <span class="game-pick-desc">Melting vs baking fun</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="heat">
          <span class="game-pick-icon" aria-hidden="true">🌡️</span>
          <span class="game-pick-title">Ice to Steam</span>
          <span class="game-pick-desc">Slide the water thermometer</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="water">
          <span class="game-pick-icon" aria-hidden="true">💧</span>
          <span class="game-pick-title">Water Cycle</span>
          <span class="game-pick-desc">Tap clouds, sun &amp; mountains</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="forces">
          <span class="game-pick-icon" aria-hidden="true">🛷</span>
          <span class="game-pick-title">Sled Forces</span>
          <span class="game-pick-desc">Husky tug-of-war &amp; magnets</span>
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

  function renderLifeCycle(stage) {
    const org = Data.lifeCycles[lcIndex];
    const doneOrder = lcOrder.length === org.stages.length;
    const spoken = `Tap the ${org.name} stages in order from 1 to ${org.stages.length}.`;

    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>${org.icon} ${Q.escapeHTML(org.name)}</h2>
        ${Q.renderSpeakButton(spoken)}
      </div>
      <div class="row-center">
        ${Data.lifeCycles.map((o, i) => `<button type="button" class="btn btn-sm ${i === lcIndex ? 'btn-primary' : 'btn-secondary'}" data-org="${i}">${o.icon} ${Q.escapeHTML(o.name.split(' ').slice(-1)[0])}</button>`).join('')}
      </div>
      <div class="lifecycle-slots">
        ${org.stages.map((_, i) => {
          const picked = lcOrder[i];
          return `<div class="stage-slot ${picked ? 'filled' : ''}">${picked ? `<span style="font-size:1.7rem;">${picked.icon}</span><span>${i + 1}. ${Q.escapeHTML(picked.label)}</span>` : `<span>Step ${i + 1}</span>`}</div>`;
        }).join('')}
      </div>
      ${!doneOrder ? `
        <p style="margin:0;text-align:center;"><strong>Tap Step ${lcOrder.length + 1}:</strong></p>
        <div class="choice-grid">
          ${lcScrambled.filter((st) => !lcOrder.some((p) => p.label === st.label)).map((st) => `<button type="button" class="choice-btn choice-btn-text" data-pick-stage="${st.correctIdx}">${st.icon} ${Q.escapeHTML(st.label)}</button>`).join('')}
        </div>
      ` : !lcTypeDone ? `
        <div class="feedback-box feedback-info"><span aria-hidden="true">🤔</span><span>Does the baby <strong>completely change shape</strong> (metamorphic) or <strong>just grow bigger</strong> (non-metamorphic)?</span></div>
        <div class="choice-grid">
          <button type="button" class="choice-btn choice-btn-text" data-lctype="metamorphic">🦋 Metamorphic</button>
          <button type="button" class="choice-btn choice-btn-text" data-lctype="non-metamorphic">🐻 Non-Metamorphic</button>
        </div>
      ` : `
        <div class="feedback-box feedback-success"><span aria-hidden="true">✓</span><span><strong>${Q.escapeHTML(org.explanation)}</strong></span></div>
        <div class="row-center"><button type="button" id="lc-next-btn" class="btn btn-cedar">Try Another Animal →</button></div>
      `}
      ${renderFeedback(lcFeedback)}
    `;

    Q.bindSpeakButtons(stage);
    stage.querySelectorAll('[data-org]').forEach((btn) => btn.addEventListener('click', () => { initLifeCycle(Number(btn.dataset.org)); renderLifeCycle(stage); }));
    stage.querySelectorAll('[data-pick-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wanted = lcOrder.length;
        const picked = Number(btn.dataset.pickStage);
        if (picked === wanted) {
          lcOrder.push({ ...org.stages[picked], correctIdx: picked });
          lcFeedback = lcOrder.length === org.stages.length ? null : { ok: true, text: `Great! Step ${wanted + 1}: ${org.stages[picked].label}!` };
          Q.playSound('coin');
        } else {
          lcFeedback = { ok: false, text: 'Try another one! What comes next?' };
          Q.playSound('retry');
        }
        renderLifeCycle(stage);
      });
    });
    stage.querySelectorAll('[data-lctype]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.lctype === org.type) {
          lcTypeDone = true;
          lcFeedback = null;
          roundWins += 1;
          Q.awardProgress('sciLifecycle', 3, 'Life cycle mastered!');
        } else {
          lcFeedback = { ok: false, text: 'Ask yourself: does it turn from one totally different body into another?' };
          Q.playSound('retry');
        }
        renderLifeCycle(stage);
      });
    });
    const nb = stage.querySelector('#lc-next-btn');
    if (nb) nb.addEventListener('click', () => { initLifeCycle((lcIndex + 1) % Data.lifeCycles.length); renderLifeCycle(stage); });
  }

  function renderKitchen(stage) {
    const item = Data.materialChanges[matIndex % Data.materialChanges.length];
    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>🧪 Kitchen Changes</h2>
        ${Q.renderSpeakButton(`${item.item}. Is this a physical change or a chemical change?`)}
      </div>
      <div class="equation-banner" style="font-size:1.45rem;">${item.icon} ${Q.escapeHTML(item.item)}</div>
      <div class="choice-grid">
        <button type="button" class="choice-btn choice-btn-text" data-mat="physical">🧊 Physical Change<br><small>Still the same stuff!</small></button>
        <button type="button" class="choice-btn choice-btn-text" data-mat="chemical">🔥 Chemical Change<br><small>Makes something new!</small></button>
      </div>
      <div class="row-center"><button type="button" id="mat-next-btn" class="btn btn-sm btn-cedar">Next Experiment →</button></div>
      ${renderFeedback(matFeedback)}
    `;
    Q.bindSpeakButtons(stage);
    stage.querySelectorAll('[data-mat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.mat === item.answer) {
          matFeedback = { ok: true, text: `Yes! ${item.why}` };
          roundWins += 1;
          Q.awardProgress('sciMatter', 2, 'Kitchen change sorted!');
        } else {
          matFeedback = { ok: false, text: `Almost! ${item.why}` };
          Q.playSound('retry');
        }
        renderKitchen(stage);
      });
    });
    stage.querySelector('#mat-next-btn').addEventListener('click', () => { matIndex = (matIndex + 1) % Data.materialChanges.length; matFeedback = null; renderKitchen(stage); });
  }

  function getParticleView(temp) {
    const phase = temp <= 0 ? 'Solid Ice 🧊' : temp < 100 ? 'Liquid Water 💧' : 'Water Vapour Gas ☁️';
    const note = temp <= 0
      ? 'Frozen solid! Tiny water particles hold tight together.'
      : temp < 100
      ? 'Warm liquid! Particles slide smoothly around each other.'
      : 'Boiling steam! Particles zoom fast and spread far apart!';
    const svgInner = temp <= 0
      ? Array.from({ length: 12 }, (_, i) => `<circle cx="${80 + (i % 4) * 34}" cy="${34 + Math.floor(i / 4) * 34}" r="11" fill="#0369a1" stroke="#0f172a" stroke-width="2"/>`).join('')
      : temp < 100
      ? '<circle cx="70" cy="108" r="11" fill="#0284c7" stroke="#0f172a" stroke-width="2"/><circle cx="105" cy="96" r="11" fill="#0284c7" stroke="#0f172a" stroke-width="2"/><circle cx="142" cy="108" r="11" fill="#0284c7" stroke="#0f172a" stroke-width="2"/><circle cx="176" cy="92" r="11" fill="#0284c7" stroke="#0f172a" stroke-width="2"/><circle cx="212" cy="106" r="11" fill="#0284c7" stroke="#0f172a" stroke-width="2"/><circle cx="122" cy="72" r="11" fill="#38bdf8" stroke="#0f172a" stroke-width="2"/><circle cx="160" cy="70" r="11" fill="#38bdf8" stroke="#0f172a" stroke-width="2"/>'
      : '<circle cx="48" cy="30" r="10" fill="#7dd3fc" stroke="#0f172a" stroke-width="2"/><circle cx="130" cy="22" r="10" fill="#7dd3fc" stroke="#0f172a" stroke-width="2"/><circle cx="220" cy="38" r="10" fill="#7dd3fc" stroke="#0f172a" stroke-width="2"/><circle cx="88" cy="76" r="10" fill="#7dd3fc" stroke="#0f172a" stroke-width="2"/><circle cx="190" cy="84" r="10" fill="#7dd3fc" stroke="#0f172a" stroke-width="2"/><circle cx="240" cy="108" r="10" fill="#7dd3fc" stroke="#0f172a" stroke-width="2"/>';
    return { phase, note, svgInner };
  }

  function renderHeat(stage) {
    if (heatMode === 'slider') {
      const pv = getParticleView(tempValue);
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>🌡️ Ice to Steam</h2>
          <button type="button" id="heat-swap-btn" class="btn btn-sm btn-cedar">Play Heat Quiz →</button>
        </div>
        <label for="temp-range" style="text-align:center;font-size:1.2rem;font-weight:900;" id="temp-label">${tempValue}°C — ${pv.phase}</label>
        <input id="temp-range" class="temp-slider" type="range" min="-15" max="115" value="${tempValue}">
        <div class="particle-box">
          <svg role="img" id="particle-svg" width="280" height="140" viewBox="0 0 280 140">
            <title>Water particles at ${tempValue} degrees Celsius</title>
            ${pv.svgInner}
          </svg>
        </div>
        <p id="particle-note" style="margin:0;text-align:center;font-weight:700;">${Q.escapeHTML(pv.note)}</p>
      `;
      stage.querySelector('#heat-swap-btn').addEventListener('click', () => { heatMode = 'quiz'; renderHeat(stage); });
      // Update DOM in place so the range input keeps focus & smooth dragging
      stage.querySelector('#temp-range').addEventListener('input', (e) => {
        tempValue = Number(e.target.value);
        const next = getParticleView(tempValue);
        stage.querySelector('#temp-label').textContent = `${tempValue}°C — ${next.phase}`;
        stage.querySelector('#particle-note').textContent = next.note;
        stage.querySelector('#particle-svg').innerHTML = `<title>Water particles at ${tempValue} degrees Celsius</title>${next.svgInner}`;
      });
    } else {
      const tItem = Data.thermalChallenges[thermalIdx % Data.thermalChallenges.length];
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>🔥 Heat Quiz</h2>
          <div class="row-wrap">
            ${Q.renderSpeakButton(tItem.q)}
            <button type="button" id="heat-swap-btn" class="btn btn-sm btn-secondary">← Thermometer</button>
          </div>
        </div>
        <div class="equation-banner" style="font-size:1.22rem;">${Q.escapeHTML(tItem.q)}</div>
        <div class="choice-grid">
          ${tItem.opts.map((opt) => `<button type="button" class="choice-btn choice-btn-text" data-therm="${Q.escapeHTML(opt)}">${Q.escapeHTML(opt)}</button>`).join('')}
        </div>
        <div class="row-center"><button type="button" id="therm-next-btn" class="btn btn-sm btn-cedar">Next Question →</button></div>
        ${renderFeedback(thermalFeedback)}
      `;
      Q.bindSpeakButtons(stage);
      stage.querySelector('#heat-swap-btn').addEventListener('click', () => { heatMode = 'slider'; renderHeat(stage); });
      stage.querySelectorAll('[data-therm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.therm === tItem.ans) {
            thermalFeedback = { ok: true, text: `Woohoo! ${tItem.why}` };
            roundWins += 1;
            Q.awardProgress('sciMatter', 2, 'Heat quiz solved!');
          } else {
            thermalFeedback = { ok: false, text: `Good guess! ${tItem.why}` };
            Q.playSound('retry');
          }
          renderHeat(stage);
        });
      });
      stage.querySelector('#therm-next-btn').addEventListener('click', () => { thermalIdx = (thermalIdx + 1) % Data.thermalChallenges.length; thermalFeedback = null; renderHeat(stage); });
    }
  }

  function renderWater(stage) {
    if (waterMode === 'explore') {
      const station = Data.waterCycleStations.find((s) => s.id === selectedStation) || Data.waterCycleStations[0];
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>💧 Water Cycle</h2>
          <button type="button" id="water-swap-btn" class="btn btn-sm btn-cedar">Play Quiz →</button>
        </div>
        <svg class="water-svg" role="img" viewBox="0 0 700 230">
          <title>British Columbia mountain-to-ocean water cycle diagram</title>
          <rect width="700" height="230" fill="#bae6fd"/>
          <circle cx="90" cy="58" r="36" fill="#fde047"/>
          <ellipse cx="320" cy="54" rx="54" ry="22" fill="#ffffff"/>
          <ellipse cx="520" cy="62" rx="58" ry="24" fill="#cbd5e1"/>
          <polygon points="400,194 540,86 680,194" fill="#64748b"/>
          <polygon points="540,86 574,112 542,109 516,119 496,112" fill="#ffffff"/>
          <path d="M510 124 Q470 169 380 192 L20 194 L20 230 L700 230 L700 194 Z" fill="#0284c7"/>
          <path d="M180 184 Q190 124 250 92" fill="none" stroke="#ffffff" stroke-width="4" stroke-dasharray="6 6"/>
          <path d="M500 90 L490 116 M524 90 L514 120 M546 88 L538 118" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
        </svg>
        <div class="row-center">
          ${Data.waterCycleStations.map((st) => `<button type="button" class="btn btn-sm ${st.id === selectedStation ? 'btn-primary' : 'btn-secondary'}" data-station="${st.id}">${st.icon} ${Q.escapeHTML(st.title.split(' ').slice(1).join(' '))}</button>`).join('')}
        </div>
        <div class="feedback-box feedback-info"><span aria-hidden="true">${station.icon}</span><span><strong>${Q.escapeHTML(station.title)}:</strong> ${Q.escapeHTML(station.info)}</span></div>
      `;
      stage.querySelector('#water-swap-btn').addEventListener('click', () => { waterMode = 'quiz'; renderWater(stage); });
      stage.querySelectorAll('[data-station]').forEach((btn) => btn.addEventListener('click', () => { selectedStation = btn.dataset.station; Q.playSound('tap'); renderWater(stage); }));
    } else {
      const wq = Data.waterQuiz[waterQuizIdx % Data.waterQuiz.length];
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>💧 Water Quiz</h2>
          <div class="row-wrap">
            ${Q.renderSpeakButton(wq.q)}
            <button type="button" id="water-swap-btn" class="btn btn-sm btn-secondary">← Map</button>
          </div>
        </div>
        <div class="equation-banner" style="font-size:1.25rem;">${Q.escapeHTML(wq.q)}</div>
        <div class="choice-grid">
          ${wq.opts.map((opt) => `<button type="button" class="choice-btn choice-btn-text" data-wq="${Q.escapeHTML(opt)}">${Q.escapeHTML(opt)}</button>`).join('')}
        </div>
        <div class="row-center"><button type="button" id="wq-next-btn" class="btn btn-sm btn-cedar">Next Question →</button></div>
        ${renderFeedback(waterFeedback)}
      `;
      Q.bindSpeakButtons(stage);
      stage.querySelector('#water-swap-btn').addEventListener('click', () => { waterMode = 'explore'; renderWater(stage); });
      stage.querySelectorAll('[data-wq]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.wq === wq.ans) {
            waterFeedback = { ok: true, text: `Splash-tastic! ${wq.why}` };
            roundWins += 1;
            Q.awardProgress('sciWater', 2, 'Water quiz solved!');
          } else {
            waterFeedback = { ok: false, text: `Hint: ${wq.why}` };
            Q.playSound('retry');
          }
          renderWater(stage);
        });
      });
      stage.querySelector('#wq-next-btn').addEventListener('click', () => { waterQuizIdx = (waterQuizIdx + 1) % Data.waterQuiz.length; waterFeedback = null; renderWater(stage); });
    }
  }

  function renderForces(stage) {
    if (forceMode === 'sled') {
      const diff = rightDogs - leftDogs;
      const sledOffset = Math.max(-120, Math.min(120, diff * 48));
      const msg = diff === 0
        ? '⚖️ Balanced! Same pull both ways — the sled stays still!'
        : diff > 0
        ? `➡️ Unbalanced! Pulling harder RIGHT (${rightDogs} vs ${leftDogs})!`
        : `⬅️ Unbalanced! Pulling harder LEFT (${leftDogs} vs ${rightDogs})!`;
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>🛷 Sled Tug-of-War</h2>
          <button type="button" id="force-swap-btn" class="btn btn-sm btn-cedar">Play Forces Quiz →</button>
        </div>
        <div class="sled-track" aria-live="polite"><div class="sled-runner" style="--sled-offset:${sledOffset}px;">🛷</div></div>
        <div class="row-wrap" style="justify-content:space-between;">
          <div class="row-wrap"><strong>⬅️ Left (${leftDogs})</strong><button type="button" class="btn btn-sm btn-secondary" id="ld-minus">−</button><button type="button" class="btn btn-sm btn-secondary" id="ld-plus">+</button></div>
          <div class="row-wrap"><strong>Right (${rightDogs}) ➡️</strong><button type="button" class="btn btn-sm btn-secondary" id="rd-minus">−</button><button type="button" class="btn btn-sm btn-secondary" id="rd-plus">+</button></div>
        </div>
        <div class="feedback-box feedback-info"><span aria-hidden="true">🛷</span><span>${msg}</span></div>
      `;
      stage.querySelector('#force-swap-btn').addEventListener('click', () => { forceMode = 'quiz'; renderForces(stage); });
      stage.querySelector('#ld-minus').addEventListener('click', () => { leftDogs = Math.max(0, leftDogs - 1); renderForces(stage); });
      stage.querySelector('#ld-plus').addEventListener('click', () => { leftDogs = Math.min(4, leftDogs + 1); renderForces(stage); });
      stage.querySelector('#rd-minus').addEventListener('click', () => { rightDogs = Math.max(0, rightDogs - 1); renderForces(stage); });
      stage.querySelector('#rd-plus').addEventListener('click', () => { rightDogs = Math.min(4, rightDogs + 1); renderForces(stage); });
    } else {
      const f = Data.forcesChallenges[forceIdx % Data.forcesChallenges.length];
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>🧲 Touch or No-Touch?</h2>
          <div class="row-wrap">
            ${Q.renderSpeakButton(`${f.item}. Is that a contact force or an at-a-distance force?`)}
            <button type="button" id="force-swap-btn" class="btn btn-sm btn-secondary">← Sled</button>
          </div>
        </div>
        <div class="equation-banner" style="font-size:1.35rem;">${f.icon} ${Q.escapeHTML(f.item)}</div>
        <div class="choice-grid">
          <button type="button" class="choice-btn choice-btn-text" data-force="contact">✋ Contact<br><small>Touching!</small></button>
          <button type="button" class="choice-btn choice-btn-text" data-force="distance">🧲 At-a-Distance<br><small>No touch!</small></button>
        </div>
        <div class="row-center"><button type="button" id="force-next-btn" class="btn btn-sm btn-cedar">Next Force →</button></div>
        ${renderFeedback(forceFeedback)}
      `;
      Q.bindSpeakButtons(stage);
      stage.querySelector('#force-swap-btn').addEventListener('click', () => { forceMode = 'sled'; renderForces(stage); });
      stage.querySelectorAll('[data-force]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.force === f.answer) {
            forceFeedback = { ok: true, text: `Zoom! ${f.why}` };
            roundWins += 1;
            Q.awardProgress('sciForces', 2, 'Force sorted!');
          } else {
            forceFeedback = { ok: false, text: `Try again! ${f.why}` };
            Q.playSound('retry');
          }
          renderForces(stage);
        });
      });
      stage.querySelector('#force-next-btn').addEventListener('click', () => { forceIdx = (forceIdx + 1) % Data.forcesChallenges.length; forceFeedback = null; renderForces(stage); });
    }
  }

  return { render, setTab };
})();
