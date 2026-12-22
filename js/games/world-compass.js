/* =====================================================================
   BC Winter Quest — World & Inventor (Calm Picker Hub → 1 Focused Game)
   Cards and Quiz are cleanly separated so the screen stays uncluttered.
   ===================================================================== */
window.BCQuestWorld = (function () {
  'use strict';

  const Q = window.BCQuest;
  const Data = window.BCQuestData.WORLD_DATA;

  let activeTab = null; // null | 'regions' | 'indigenous' | 'adst'
  let roundWins = 0;

  let regMode = 'explore'; // 'explore' | 'quiz'
  let selectedRegionId = 'bc';
  let regQuizIdx = 0;
  let regFeedback = null;

  let indigMode = 'explore'; // 'explore' | 'quiz'
  let selectedIndigId = 'canoe';
  let indigQuizIdx = 0;
  let indigFeedback = null;

  let adstIdx = 0;
  let adstChoice = null;

  function setTab(tab) {
    activeTab = tab || null;
  }

  function render(container) {
    if (!activeTab) {
      renderPicker(container);
      return;
    }

    container.innerHTML = `
      <div class="focused-stage">
        <h1 id="main-content" tabindex="-1" class="visually-hidden">World and Inventor Game</h1>
        <div class="stage-topbar">
          <button type="button" id="world-back-picker" class="btn btn-sm btn-secondary">← Pick Another Game</button>
          ${Q.renderRoundDots()}
        </div>
        ${Q.getEggStatus().ready ? '<div class="feedback-box feedback-info" style="justify-content:space-between;align-items:center;"><span><strong>🥚 Your Mystery Unicorn Egg is ready!</strong></span><button type="button" class="btn btn-sm egg-btn-ready" id="world-hatch-now">Hatch Now! 🦄</button></div>' : ''}
        <section id="world-stage" class="card stack-md"></section>
      </div>
    `;

    const hatchNow = container.querySelector('#world-hatch-now');
    if (hatchNow) hatchNow.addEventListener('click', () => window.BCQuestApp.openHatchDialog());

    container.querySelector('#world-back-picker').addEventListener('click', () => {
      activeTab = null;
      Q.stopSpeaking();
      render(container);
    });

    const stage = container.querySelector('#world-stage');
    if (activeTab === 'regions') renderRegions(stage);
    else if (activeTab === 'indigenous') renderIndigenous(stage);
    else renderAdst(stage);
  }

  function renderPicker(container) {
    container.innerHTML = `
      <div class="lodge-header">
        <h1 id="main-content" tabindex="-1">🧭 World &amp; Inventor</h1>
        <p>Explore Canada, awesome inventions, and winter builds!</p>
      </div>
      <div class="game-picker-grid">
        <button type="button" class="game-pick-card" data-pick="regions">
          <span class="game-pick-icon" aria-hidden="true">🗺️</span>
          <span class="game-pick-title">Canada Postcards</span>
          <span class="game-pick-desc">Mountains, Arctic &amp; ocean coasts</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="indigenous">
          <span class="game-pick-icon" aria-hidden="true">🛶</span>
          <span class="game-pick-title">Indigenous Innovations</span>
          <span class="game-pick-desc">Canoes, snowshoes &amp; cedar boxes</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="adst">
          <span class="game-pick-icon" aria-hidden="true">🛠️</span>
          <span class="game-pick-title">Winter Inventor</span>
          <span class="game-pick-desc">Build &amp; test clever gear</span>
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

  function renderRegions(stage) {
    if (regMode === 'explore') {
      const active = Data.canadaRegions.find((r) => r.id === selectedRegionId) || Data.canadaRegions[0];
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>🗺️ Canada Postcards</h2>
          <button type="button" id="reg-swap-btn" class="btn btn-sm btn-cedar">Play Quiz →</button>
        </div>
        <div class="grid-3">
          ${Data.canadaRegions.map((r) => `
            <button type="button" class="postcard" data-region="${r.id}" aria-pressed="${r.id === selectedRegionId}">
              <span style="font-size:2rem;" aria-hidden="true">${r.icon}</span>
              <strong>${Q.escapeHTML(r.name)}</strong>
            </button>
          `).join('')}
        </div>
        <div class="card card-warm stack-sm">
          <div class="stage-topbar">
            <h3>${active.icon} ${Q.escapeHTML(active.name)}</h3>
            ${Q.renderSpeakButton(`${active.name}. Weather: ${active.climate}. Wildlife: ${active.wildlife}.`)}
          </div>
          <p style="margin:0;"><strong>Weather:</strong> ${Q.escapeHTML(active.climate)}</p>
          <p style="margin:0;"><strong>Wildlife:</strong> ${Q.escapeHTML(active.wildlife)}</p>
          <p style="margin:0;"><strong>Land:</strong> ${Q.escapeHTML(active.landforms)}</p>
        </div>
      `;
      Q.bindSpeakButtons(stage);
      stage.querySelector('#reg-swap-btn').addEventListener('click', () => { regMode = 'quiz'; renderRegions(stage); });
      stage.querySelectorAll('[data-region]').forEach((btn) => btn.addEventListener('click', () => { selectedRegionId = btn.dataset.region; Q.playSound('tap'); renderRegions(stage); }));
    } else {
      const rq = Data.regionQuiz[regQuizIdx % Data.regionQuiz.length];
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>🗺️ Where in Canada?</h2>
          <div class="row-wrap">
            ${Q.renderSpeakButton(rq.q)}
            <button type="button" id="reg-swap-btn" class="btn btn-sm btn-secondary">← Postcards</button>
          </div>
        </div>
        <div class="equation-banner" style="font-size:1.25rem;">${Q.escapeHTML(rq.q)}</div>
        <div class="choice-grid">
          ${rq.opts.map((opt) => `<button type="button" class="choice-btn choice-btn-text" data-rq="${Q.escapeHTML(opt)}">${Q.escapeHTML(opt)}</button>`).join('')}
        </div>
        <div class="row-center"><button type="button" id="rq-next-btn" class="btn btn-sm btn-cedar">Next Question →</button></div>
        ${regFeedback ? `<div class="feedback-box ${regFeedback.ok ? 'feedback-success' : 'feedback-retry'}"><span aria-hidden="true">${regFeedback.ok ? '✓' : '↻'}</span><span>${Q.escapeHTML(regFeedback.text)}</span></div>` : ''}
      `;
      Q.bindSpeakButtons(stage);
      stage.querySelector('#reg-swap-btn').addEventListener('click', () => { regMode = 'explore'; renderRegions(stage); });
      stage.querySelectorAll('[data-rq]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.rq === rq.ans) {
            regFeedback = { ok: true, text: `Yes! ${rq.ans}!` };
            roundWins += 1;
            Q.awardProgress('worldRegions', 2, 'Region found!');
          } else {
            regFeedback = { ok: false, text: 'Tap Postcards to peek for a clue!' };
            Q.playSound('retry');
          }
          renderRegions(stage);
        });
      });
      stage.querySelector('#rq-next-btn').addEventListener('click', () => { regQuizIdx = (regQuizIdx + 1) % Data.regionQuiz.length; regFeedback = null; renderRegions(stage); });
    }
  }

  function renderIndigenous(stage) {
    if (indigMode === 'explore') {
      const active = Data.indigenousInnovations.find((x) => x.id === selectedIndigId) || Data.indigenousInnovations[0];
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>🛶 Indigenous Innovations</h2>
          <button type="button" id="indig-swap-btn" class="btn btn-sm btn-cedar">Play Quiz →</button>
        </div>
        <div class="grid-3">
          ${Data.indigenousInnovations.map((item) => `
            <button type="button" class="postcard" data-indig="${item.id}" aria-pressed="${item.id === selectedIndigId}">
              <span style="font-size:2rem;" aria-hidden="true">${item.icon}</span>
              <strong>${Q.escapeHTML(item.name)}</strong>
            </button>
          `).join('')}
        </div>
        <div class="card card-warm stack-sm">
          <div class="stage-topbar">
            <h3>${active.icon} ${Q.escapeHTML(active.name)}</h3>
            ${Q.renderSpeakButton(`${active.name}. ${active.how} ${active.connection}`)}
          </div>
          <p style="margin:0;"><strong>How it works:</strong> ${Q.escapeHTML(active.how)}</p>
          <p style="margin:0;"><strong>Why it matters:</strong> ${Q.escapeHTML(active.connection)}</p>
        </div>
      `;
      Q.bindSpeakButtons(stage);
      stage.querySelector('#indig-swap-btn').addEventListener('click', () => { indigMode = 'quiz'; renderIndigenous(stage); });
      stage.querySelectorAll('[data-indig]').forEach((btn) => btn.addEventListener('click', () => { selectedIndigId = btn.dataset.indig; Q.playSound('tap'); renderIndigenous(stage); }));
    } else {
      const iq = Data.indigenousQuiz[indigQuizIdx % Data.indigenousQuiz.length];
      stage.innerHTML = `
        <div class="stage-topbar">
          <h2>🛶 Innovation Match</h2>
          <div class="row-wrap">
            ${Q.renderSpeakButton(iq.q)}
            <button type="button" id="indig-swap-btn" class="btn btn-sm btn-secondary">← Cards</button>
          </div>
        </div>
        <div class="equation-banner" style="font-size:1.25rem;">${Q.escapeHTML(iq.q)}</div>
        <div class="choice-grid">
          ${iq.opts.map((opt) => `<button type="button" class="choice-btn choice-btn-text" data-iq="${Q.escapeHTML(opt)}">${Q.escapeHTML(opt)}</button>`).join('')}
        </div>
        <div class="row-center"><button type="button" id="iq-next-btn" class="btn btn-sm btn-cedar">Next Question →</button></div>
        ${indigFeedback ? `<div class="feedback-box ${indigFeedback.ok ? 'feedback-success' : 'feedback-retry'}"><span aria-hidden="true">${indigFeedback.ok ? '✓' : '↻'}</span><span>${Q.escapeHTML(indigFeedback.text)}</span></div>` : ''}
      `;
      Q.bindSpeakButtons(stage);
      stage.querySelector('#indig-swap-btn').addEventListener('click', () => { indigMode = 'explore'; renderIndigenous(stage); });
      stage.querySelectorAll('[data-iq]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.iq === iq.ans) {
            indigFeedback = { ok: true, text: `Wonderful! ${iq.ans} is right!` };
            roundWins += 1;
            Q.awardProgress('worldIndigenous', 3, 'Innovation matched!');
          } else {
            indigFeedback = { ok: false, text: 'Tap Cards to check how each invention works!' };
            Q.playSound('retry');
          }
          renderIndigenous(stage);
        });
      });
      stage.querySelector('#iq-next-btn').addEventListener('click', () => { indigQuizIdx = (indigQuizIdx + 1) % Data.indigenousQuiz.length; indigFeedback = null; renderIndigenous(stage); });
    }
  }

  function renderAdst(stage) {
    const ch = Data.adstChallenges[adstIdx % Data.adstChallenges.length];
    const picked = adstChoice !== null ? ch.options[adstChoice] : null;

    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>🛠️ Winter Inventor</h2>
        ${Q.renderSpeakButton(`${ch.title}. ${ch.goal}`)}
      </div>
      <div class="row-center">
        ${Data.adstChallenges.map((c, i) => `<button type="button" class="btn btn-sm ${i === adstIdx ? 'btn-primary' : 'btn-secondary'}" data-adst-ch="${i}">${c.icon} ${Q.escapeHTML(c.title.split(' ')[0])}</button>`).join('')}
      </div>
      <div class="adst-steps">
        <span class="step-chip active">1. Idea</span>
        <span class="step-chip ${picked ? 'active' : ''}">2. Test</span>
        <span class="step-chip ${picked && picked.good ? 'active' : ''}">3. Reflect!</span>
      </div>
      <div class="equation-banner" style="font-size:1.25rem;">${ch.icon} ${Q.escapeHTML(ch.goal)}</div>
      <div class="choice-grid">
        ${ch.options.map((opt, idx) => `<button type="button" class="choice-btn choice-btn-text" data-adst-opt="${idx}">${Q.escapeHTML(opt.label)}</button>`).join('')}
      </div>
      ${picked ? `<div class="feedback-box ${picked.good ? 'feedback-success' : 'feedback-retry'}"><span aria-hidden="true">${picked.good ? '✓' : '↻'}</span><span>${Q.escapeHTML(picked.result)}</span></div>` : ''}
    `;

    Q.bindSpeakButtons(stage);
    stage.querySelectorAll('[data-adst-ch]').forEach((btn) => btn.addEventListener('click', () => { adstIdx = Number(btn.dataset.adstCh); adstChoice = null; renderAdst(stage); }));
    stage.querySelectorAll('[data-adst-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        adstChoice = Number(btn.dataset.adstOpt);
        if (ch.options[adstChoice].good) {
          roundWins += 1;
          Q.awardProgress('worldAdst', 3, `Built: ${ch.title}!`);
        } else {
          Q.playSound('retry');
        }
        renderAdst(stage);
      });
    });
  }

  return { render, setTab };
})();
