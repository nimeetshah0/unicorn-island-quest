/* =====================================================================
   BC Winter Quest — Story Cabin (Calm Picker Hub → 1 Focused Game)
   ===================================================================== */
window.BCQuestWord = (function () {
  'use strict';

  const Q = window.BCQuest;
  const Data = window.BCQuestData.ELA_DATA;

  let activeTab = null; // null | 'builder' | 'forge' | 'detective'
  let builder = { charIdx: 0, settingIdx: 0, compIdx: 0, probIdx: 0, solIdx: 0, endIdx: 0, title: '' };
  let forgeIdx = 0;
  let forgeFeedback = null;
  let detIdx = 0;
  let detShowClue = false;
  let detFeedback = null;
  let roundWins = 0;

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
        <h1 id="main-content" tabindex="-1" class="visually-hidden">Story Cabin Game</h1>
        <div class="stage-topbar">
          <button type="button" id="word-back-picker" class="btn btn-sm btn-secondary">← Pick Another Story Game</button>
          ${Q.renderRoundDots()}
        </div>
        ${Q.getEggStatus().ready ? '<div class="feedback-box feedback-info" style="justify-content:space-between;align-items:center;"><span><strong>🥚 Your Mystery Unicorn Egg is ready!</strong></span><button type="button" class="btn btn-sm egg-btn-ready" id="word-hatch-now">Hatch Now! 🦄</button></div>' : ''}
        <section id="word-stage" class="card stack-md"></section>
      </div>
    `;

    const hatchNow = container.querySelector('#word-hatch-now');
    if (hatchNow) hatchNow.addEventListener('click', () => window.BCQuestApp.openHatchDialog());

    container.querySelector('#word-back-picker').addEventListener('click', () => {
      activeTab = null;
      Q.stopSpeaking();
      render(container);
    });

    const stage = container.querySelector('#word-stage');
    if (activeTab === 'builder') renderBuilder(stage);
    else if (activeTab === 'forge') renderForge(stage);
    else renderDetective(stage);
  }

  function renderPicker(container) {
    container.innerHTML = `
      <div class="lodge-header">
        <h1 id="main-content" tabindex="-1">📖 Story Cabin</h1>
        <p>Pick a cozy reading or story game!</p>
      </div>
      <div class="game-picker-grid">
        <button type="button" class="game-pick-card" data-pick="builder">
          <span class="game-pick-icon" aria-hidden="true">✍️</span>
          <span class="game-pick-title">Story Maker</span>
          <span class="game-pick-desc">Create &amp; hear your story</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="forge">
          <span class="game-pick-icon" aria-hidden="true">❄️</span>
          <span class="game-pick-title">Word Snowflakes</span>
          <span class="game-pick-desc">Pick the best word tile</span>
        </button>
        <button type="button" class="game-pick-card" data-pick="detective">
          <span class="game-pick-icon" aria-hidden="true">🕵️</span>
          <span class="game-pick-title">Story Detective</span>
          <span class="game-pick-desc">Spot clues in mini-stories</span>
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

  function renderBuilder(stage) {
    const t = Data.storyTemplates;
    const ch = t.characters[builder.charIdx];
    const comp = t.companions[builder.compIdx];
    const storyText = `One snowy morning ${t.settings[builder.settingIdx]}, ${ch.label} met ${comp.label}. Together, they ${t.problems[builder.probIdx]}. So they ${t.solutions[builder.solIdx]}. At last, they ${t.endings[builder.endIdx]}`;
    const storyTitle = builder.title.trim() || `Adventure ${t.settings[builder.settingIdx].split(' ').slice(-2).join(' ')}`;
    const saved = Q.getState().savedStories;

    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>✍️ Story Maker</h2>
        ${Q.renderSpeakButton(`${storyTitle}. ${storyText}`, 'Read my story')}
      </div>

      <div class="grid-2">
        <div class="field-group">
          <label for="sb-title">Story Title</label>
          <input id="sb-title" class="text-input" type="text" maxlength="40" value="${Q.escapeHTML(builder.title)}" placeholder="e.g. Cocoa Adventure">
        </div>
        <div class="field-group">
          <label for="sb-char">Hero</label>
          <select id="sb-char" class="select-input">${t.characters.map((c, i) => `<option value="${i}" ${i === builder.charIdx ? 'selected' : ''}>${Q.escapeHTML(c.label)}</option>`).join('')}</select>
        </div>
        <div class="field-group">
          <label for="sb-setting">Place in BC</label>
          <select id="sb-setting" class="select-input">${t.settings.map((s, i) => `<option value="${i}" ${i === builder.settingIdx ? 'selected' : ''}>${Q.escapeHTML(s)}</option>`).join('')}</select>
        </div>
        <div class="field-group">
          <label for="sb-comp">Friend</label>
          <select id="sb-comp" class="select-input">${t.companions.map((c, i) => `<option value="${i}" ${i === builder.compIdx ? 'selected' : ''}>${Q.escapeHTML(c.label)}</option>`).join('')}</select>
        </div>
      </div>

      <article class="storybook-card">
        <h3>📖 ${Q.escapeHTML(storyTitle)}</h3>
        <p>${Q.escapeHTML(storyText)}</p>
      </article>

      <div class="row-center">
        <button type="button" id="sb-random-btn" class="btn btn-cedar">🎲 Mix It Up!</button>
        <button type="button" id="sb-save-btn" class="btn btn-primary">💾 Save Story (+3 ⭐)</button>
      </div>

      <details class="curriculum-accordion">
        <summary>My Saved Bookshelf (${saved.length})</summary>
        <div class="stack-sm" style="padding:14px;">
          ${saved.length === 0 ? '<p class="view-lead">Tap Save Story above to keep your favourite stories!</p>' : saved.map((st, idx) => `
            <div class="card card-warm">
              <div class="row-wrap" style="justify-content:space-between;">
                <strong>📕 ${Q.escapeHTML(st.title)}</strong>
                <button type="button" class="btn btn-sm btn-secondary" data-del-story="${idx}">Remove</button>
              </div>
              <p>${Q.escapeHTML(st.text)}</p>
            </div>
          `).join('')}
        </div>
      </details>
    `;

    Q.bindSpeakButtons(stage);
    stage.querySelector('#sb-title').addEventListener('input', (e) => { builder.title = e.target.value; });
    ['#sb-char', '#sb-setting', '#sb-comp'].forEach((id, i) => {
      const keys = ['charIdx', 'settingIdx', 'compIdx'];
      stage.querySelector(id).addEventListener('change', (e) => { builder[keys[i]] = Number(e.target.value); renderBuilder(stage); });
    });
    stage.querySelector('#sb-random-btn').addEventListener('click', () => {
      builder.charIdx = Math.floor(Math.random() * t.characters.length);
      builder.settingIdx = Math.floor(Math.random() * t.settings.length);
      builder.compIdx = Math.floor(Math.random() * t.companions.length);
      builder.probIdx = Math.floor(Math.random() * t.problems.length);
      builder.solIdx = Math.floor(Math.random() * t.solutions.length);
      builder.endIdx = Math.floor(Math.random() * t.endings.length);
      Q.playSound('tap');
      renderBuilder(stage);
    });
    stage.querySelector('#sb-save-btn').addEventListener('click', () => {
      const state = Q.getState();
      state.savedStories.unshift({ title: storyTitle, text: storyText });
      if (state.savedStories.length > 10) state.savedStories.pop();
      roundWins += 1;
      Q.awardProgress('wordStory', 3, 'Story saved!');
      renderBuilder(stage);
    });
    stage.querySelectorAll('[data-del-story]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Q.getState().savedStories.splice(Number(btn.dataset.delStory), 1);
        Q.saveState();
        renderBuilder(stage);
      });
    });
  }

  function renderForge(stage) {
    const grade = Q.getState().gradeMode;
    const pool = grade === 2 ? Data.wordFamiliesGr2 : Data.wordAffixesGr3;
    const item = pool[forgeIdx % pool.length];

    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>❄️ Word Snowflakes</h2>
        ${Q.renderSpeakButton(item.prompt)}
      </div>
      <div class="equation-banner" style="font-size:1.3rem;">${Q.escapeHTML(item.prompt)}</div>
      <div class="word-tile-row">
        ${item.options.map((opt) => `<button type="button" class="word-tile" data-opt="${Q.escapeHTML(opt)}">${Q.escapeHTML(opt)}</button>`).join('')}
      </div>
      <div class="row-center">
        <button type="button" id="forge-hint-btn" class="btn btn-sm btn-secondary">💡 Hint</button>
        <button type="button" id="forge-next-btn" class="btn btn-sm btn-cedar">Next Word →</button>
      </div>
      ${forgeFeedback ? `<div class="feedback-box ${forgeFeedback.ok ? 'feedback-success' : forgeFeedback.info ? 'feedback-info' : 'feedback-retry'}"><span aria-hidden="true">${forgeFeedback.ok ? '✓' : forgeFeedback.info ? '💡' : '↻'}</span><span>${Q.escapeHTML(forgeFeedback.text)}</span></div>` : ''}
    `;

    Q.bindSpeakButtons(stage);
    stage.querySelectorAll('[data-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.opt === item.answer) {
          forgeFeedback = { ok: true, text: `Awesome! "${item.answer}" fits!` };
          roundWins += 1;
          Q.awardProgress('wordForge', 2, 'Word solved!');
        } else {
          forgeFeedback = { ok: false, text: `Try again! Hint: ${item.hint}` };
          Q.playSound('retry');
        }
        renderForge(stage);
      });
    });
    stage.querySelector('#forge-hint-btn').addEventListener('click', () => { forgeFeedback = { info: true, text: item.hint }; renderForge(stage); });
    stage.querySelector('#forge-next-btn').addEventListener('click', () => { forgeIdx = (forgeIdx + 1) % pool.length; forgeFeedback = null; renderForge(stage); });
  }

  function renderDetective(stage) {
    const grade = Q.getState().gradeMode;
    const pool = Data.microStories.filter((s) => s.grade === grade);
    const story = pool[detIdx % pool.length];
    const escapedText = Q.escapeHTML(story.text);
    const escapedClue = Q.escapeHTML(story.clue);
    const displayText = detShowClue
      ? escapedText.replace(escapedClue, `<mark class="clue-highlight">${escapedClue}</mark>`)
      : escapedText;

    stage.innerHTML = `
      <div class="stage-topbar">
        <h2>🕵️ Story Detective</h2>
        ${Q.renderSpeakButton(`${story.title}. ${story.text} Question: ${story.question}`)}
      </div>
      <article class="storybook-card">
        <h3>${Q.escapeHTML(story.title)}</h3>
        <p>${displayText}</p>
      </article>
      <div class="row-center">
        <button type="button" id="det-clue-btn" class="btn btn-sm btn-secondary">🔦 ${detShowClue ? 'Hide Clue' : 'Show Clue'}</button>
        <button type="button" id="det-next-btn" class="btn btn-sm btn-cedar">Next Story →</button>
      </div>
      <h3 style="text-align:center;">${Q.escapeHTML(story.question)}</h3>
      <div class="choice-grid">
        ${story.options.map((opt) => `<button type="button" class="choice-btn choice-btn-text" data-det="${Q.escapeHTML(opt)}">${Q.escapeHTML(opt)}</button>`).join('')}
      </div>
      ${detFeedback ? `<div class="feedback-box ${detFeedback.ok ? 'feedback-success' : 'feedback-retry'}"><span aria-hidden="true">${detFeedback.ok ? '✓' : '↻'}</span><span>${Q.escapeHTML(detFeedback.text)}</span></div>` : ''}
    `;

    Q.bindSpeakButtons(stage);
    stage.querySelector('#det-clue-btn').addEventListener('click', () => { detShowClue = !detShowClue; renderDetective(stage); });
    stage.querySelector('#det-next-btn').addEventListener('click', () => { detIdx = (detIdx + 1) % pool.length; detShowClue = false; detFeedback = null; renderDetective(stage); });
    stage.querySelectorAll('[data-det]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.det === story.answer) {
          detFeedback = { ok: true, text: `Case cracked! ${story.why}` };
          roundWins += 1;
          Q.awardProgress('wordDetective', 2, 'Mystery solved!');
        } else {
          detFeedback = { ok: false, text: 'Tap "Show Clue" to see the bright yellow hint!' };
          Q.playSound('retry');
        }
        renderDetective(stage);
      });
    });
  }

  return { render, setTab };
})();
