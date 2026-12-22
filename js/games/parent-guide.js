/* =====================================================================
   BC Winter Quest — Grown-Ups Corner (Settings + BC Curriculum Guide)
   ===================================================================== */
window.BCQuestParent = (function () {
  'use strict';

  const Q = window.BCQuest;
  const P = window.BCQuestData.PARENT_DATA;

  let sparkIdx = 0;
  let routineFilter = 'all';
  let gradeFilter = 'all';

  function render(container) {
    const state = Q.getState();
    const isNight = Q.isNightTheme();
    const spark = P.conversationPrompts[sparkIdx % P.conversationPrompts.length];
    const filtered = P.conversationPrompts.filter((item) => {
      const okRoutine = routineFilter === 'all' || item.routine === routineFilter;
      const okGrade = gradeFilter === 'all' || item.grade === Number(gradeFilter);
      return okRoutine && okGrade;
    });
    const totalActivities = Object.values(state.stats).reduce((sum, n) => sum + n, 0);

    container.innerHTML = `
      <div class="view-header">
        <div>
          <h1 id="main-content" tabindex="-1">☕ Grown-Ups Corner</h1>
          <p class="view-lead">App settings, BC Grade 2 &amp; 3 curriculum roadmap, and everyday conversation starters.</p>
        </div>
        <button type="button" id="print-cheat-btn" class="btn btn-primary no-print">🖨️ Print Cheat Sheet</button>
      </div>

      <section class="card stack-md no-print">
        <h2>Kid &amp; App Settings</h2>
        <div class="grid-2">
          <div class="stack-sm">
            <strong>Grade Level Mode</strong>
            <div class="row-wrap" role="group" aria-label="Grade level mode">
              <button type="button" id="pg-grade-2" class="btn btn-sm ${state.gradeMode === 2 ? 'btn-primary' : 'btn-secondary'}" aria-pressed="${state.gradeMode === 2}">🌲 Grade 2 Trail</button>
              <button type="button" id="pg-grade-3" class="btn btn-sm ${state.gradeMode === 3 ? 'btn-primary' : 'btn-secondary'}" aria-pressed="${state.gradeMode === 3}">⛰️ Grade 3 Summit</button>
            </div>
          </div>
          <div class="stack-sm">
            <strong>Screen Theme</strong>
            <div class="row-wrap">
              <button type="button" id="pg-theme-btn" class="btn btn-sm btn-secondary">${isNight ? '☀️ Switch to Snowy Day' : '🌙 Switch to Cozy Night'}</button>
              <button type="button" id="pg-replay-onboard" class="btn btn-sm btn-cedar">👋 Replay Kid Welcome</button>
            </div>
          </div>
        </div>
        <div class="row-wrap">
          <button type="button" id="open-reset-btn" class="btn btn-sm btn-danger">Reset Progress</button>
        </div>
      </section>

      <section class="spark-card stack-sm" style="margin-top:16px;">
        <div class="row-wrap" style="justify-content:space-between;">
          <span class="tag tag-cedar">Tonight’s Dinner Spark • ${Q.escapeHTML(spark.routineLabel)} • Gr ${spark.grade} ${Q.escapeHTML(spark.subject)}</span>
          <button type="button" id="next-spark-btn" class="btn btn-sm btn-cedar no-print">Another Spark ↻</button>
        </div>
        <p class="spark-quote">${Q.escapeHTML(spark.sayThis)}</p>
        <p style="margin:0;"><strong>Hidden BC skill:</strong> ${Q.escapeHTML(spark.hiddenSkill)}</p>
        <p style="margin:0;"><strong>Follow-up:</strong> ${Q.escapeHTML(spark.followUp)}</p>
      </section>

      <section class="card stack-md" style="margin-top:16px;">
        <h2>Progress Snapshot</h2>
        <div class="grid-3">
          <div class="prompt-card"><strong>⭐ Stars</strong><span style="font-size:1.5rem;font-weight:900;">${state.stars}</span></div>
          <div class="prompt-card"><strong>🎯 Lodge Wins</strong><span style="font-size:1.5rem;font-weight:900;">${totalActivities}</span></div>
          <div class="prompt-card"><strong>🥾 Off-Screen Quests</strong><span style="font-size:1.5rem;font-weight:900;">${state.completedOffscreen.length} / 14</span></div>
          <div class="prompt-card"><strong>📚 Saved Stories</strong><span style="font-size:1.5rem;font-weight:900;">${state.savedStories.length}</span></div>
          <div class="prompt-card"><strong>🏅 Badges</strong><span style="font-size:1.5rem;font-weight:900;">${state.unlockedBadges.length} / 16</span></div>
          <div class="prompt-card"><strong>🏡 Cabin Gifts</strong><span style="font-size:1.5rem;font-weight:900;">${state.unlockedDecorations.length} / 12</span></div>
        </div>
      </section>

      <section class="card stack-md" style="margin-top:16px;">
        <h2>Everyday Conversation Deck</h2>
        <div class="row-wrap no-print" role="group" aria-label="Filter by routine">
          ${[['all', 'All'], ['car', '🚗 Car'], ['grocery', '🛒 Grocery'], ['kitchen', '🍪 Kitchen'], ['walk', '🌲 Walk'], ['bedtime', '🌙 Bedtime'], ['play', '🎲 Play']].map(([k, l]) => `<button type="button" class="btn btn-sm ${routineFilter === k ? 'btn-primary' : 'btn-secondary'}" data-rf="${k}">${l}</button>`).join('')}
        </div>
        <div class="row-wrap no-print" role="group" aria-label="Filter by grade">
          ${[['all', 'Both Grades'], ['2', 'Grade 2'], ['3', 'Grade 3']].map(([k, l]) => `<button type="button" class="btn btn-sm ${gradeFilter === k ? 'btn-primary' : 'btn-secondary'}" data-gf="${k}">${l}</button>`).join('')}
        </div>
        <div class="grid-2">
          ${filtered.map((item) => `
            <article class="prompt-card">
              <div class="prompt-meta"><span class="tag">${Q.escapeHTML(item.routineLabel)}</span><span class="tag tag-cedar">Gr ${item.grade} • ${Q.escapeHTML(item.subject)}</span></div>
              <p style="margin:0;"><strong>Ask:</strong> ${Q.escapeHTML(item.sayThis)}</p>
              <p style="margin:0;"><strong>Skill:</strong> ${Q.escapeHTML(item.hiddenSkill)}</p>
              <p class="view-lead"><em>Follow-up:</em> ${Q.escapeHTML(item.followUp)}</p>
            </article>
          `).join('')}
        </div>
      </section>

      <section class="card stack-md" style="margin-top:16px;">
        <h2>BC 4-Point Proficiency Scale</h2>
        <div class="grid-2">
          ${P.proficiencyScale.map((lvl) => `
            <article class="prompt-card">
              <div class="prompt-meta"><span class="tag ${lvl.color}">${lvl.icon} ${Q.escapeHTML(lvl.level)}</span></div>
              <p style="margin:0;">${Q.escapeHTML(lvl.meaning)}</p>
              <p style="margin:0;"><em>Try saying:</em> ${Q.escapeHTML(lvl.sayAtHome)}</p>
            </article>
          `).join('')}
        </div>
      </section>

      <section class="card stack-sm" style="margin-top:16px;">
        <h2>BC Grade 2 → Grade 3 Curriculum Roadmap</h2>
        ${P.curriculumMap.map((sec, idx) => `
          <details class="curriculum-accordion" ${idx === 0 ? 'open' : ''}>
            <summary>${Q.escapeHTML(sec.subject)}</summary>
            <div class="accordion-body">
              <div><h3>🌲 Grade 2 Focus</h3><ul>${sec.gr2.map((x) => `<li>${Q.escapeHTML(x)}</li>`).join('')}</ul></div>
              <div><h3>⛰️ Grade 3 Bridge</h3><ul>${sec.gr3.map((x) => `<li>${Q.escapeHTML(x)}</li>`).join('')}</ul></div>
            </div>
          </details>
        `).join('')}
      </section>
    `;

    container.querySelector('#pg-grade-2').addEventListener('click', () => {
      state.gradeMode = 2;
      Q.saveState();
      Q.showToast('Grade 2 Trail active!');
      render(container);
    });
    container.querySelector('#pg-grade-3').addEventListener('click', () => {
      state.gradeMode = 3;
      Q.saveState();
      Q.showToast('Grade 3 Summit active!');
      render(container);
    });
    container.querySelector('#pg-theme-btn').addEventListener('click', () => {
      state.theme = Q.isNightTheme() ? 'light' : 'dark';
      Q.saveState();
      window.BCQuestApp.updateHeader();
      render(container);
    });
    container.querySelector('#pg-replay-onboard').addEventListener('click', () => {
      window.BCQuestApp.startOnboarding();
    });
    container.querySelector('#open-reset-btn').addEventListener('click', () => {
      document.getElementById('confirm-reset-dialog').showModal();
    });
    container.querySelector('#next-spark-btn').addEventListener('click', () => {
      sparkIdx = (sparkIdx + 1) % P.conversationPrompts.length;
      render(container);
    });
    container.querySelector('#print-cheat-btn').addEventListener('click', () => window.print());
    container.querySelectorAll('[data-rf]').forEach((btn) => btn.addEventListener('click', () => { routineFilter = btn.dataset.rf; render(container); }));
    container.querySelectorAll('[data-gf]').forEach((btn) => btn.addEventListener('click', () => { gradeFilter = btn.dataset.gf; render(container); }));
  }

  return { render };
})();
