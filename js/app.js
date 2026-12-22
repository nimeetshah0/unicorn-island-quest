/* =====================================================================
   Vaani's Unicorn Island Quest — Onboarding, Home, Stables, Hatch & Router
   ===================================================================== */
window.BCQuestApp = (function () {
  'use strict';

  const Q = window.BCQuest;
  const Data = window.BCQuestData;

  let currentView = 'home';
  let onboardStep = 1;
  let onboardAvatar = 'starlight';
  let onboardName = 'Vaani';
  let onboardGrade = 2;

  const VIEW_TITLES = {
    onboarding: 'Welcome to Unicorn Island! | BC Quest',
    home: 'Unicorn Island | BC Grade 2 & 3 Quest',
    math: 'Math Lodge | Unicorn Island Quest',
    word: 'Story Cabin | Unicorn Island Quest',
    science: 'Science Lab | Unicorn Island Quest',
    world: 'World & Inventor | Unicorn Island Quest',
    parent: 'Grown-Ups Corner | Unicorn Island Quest'
  };

  function initSnowflakes() {
    const layer = document.getElementById('snow-layer');
    if (!layer) return;
    const symbols = ['❄', '✨', '•', '❅'];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 18; i++) {
      const span = document.createElement('span');
      span.className = 'snowflake';
      span.textContent = symbols[i % symbols.length];
      span.style.setProperty('--flake-x', `${(i * 5.6 + (i % 3) * 1.4).toFixed(1)}%`);
      span.style.setProperty('--flake-size', `${(0.65 + (i % 3) * 0.22).toFixed(2)}rem`);
      span.style.setProperty('--flake-dur', `${12 + (i % 6) * 2.5}s`);
      span.style.setProperty('--flake-delay', `-${(i * 1.9) % 12}s`);
      frag.appendChild(span);
    }
    layer.appendChild(frag);
  }

  function applyTheme() {
    const state = Q.getState();
    const root = document.documentElement;
    if (state.theme === 'dark') root.setAttribute('data-theme', 'dark');
    else if (state.theme === 'light') root.setAttribute('data-theme', 'light');
    else root.removeAttribute('data-theme');
  }

  function applySnowState() {
    const state = Q.getState();
    const layer = document.getElementById('snow-layer');
    if (layer) layer.classList.toggle('snow-paused', Boolean(state.snowPaused));
    document.getElementById('snow-icon').textContent = state.snowPaused ? '▶️' : '⏸️';
    document.getElementById('snow-label').textContent = state.snowPaused ? 'Play Snow' : 'Pause Snow';
  }

  function applySoundState() {
    const state = Q.getState();
    const btn = document.getElementById('toggle-sound-btn');
    btn.setAttribute('aria-pressed', String(Boolean(state.soundEnabled)));
    document.getElementById('sound-icon').textContent = state.soundEnabled ? '🔊' : '🔇';
  }

  function updateHeader() {
    const state = Q.getState();
    const lvl = Q.getLevelInfo();
    document.body.classList.toggle('onboarding-active', currentView === 'onboarding');

    const profileBtn = document.getElementById('open-profile-btn');
    const backBtn = document.getElementById('nav-back-btn');
    const backLabel = document.getElementById('nav-back-label');

    if (currentView === 'home') {
      profileBtn.hidden = false;
      backBtn.hidden = true;
    } else {
      profileBtn.hidden = true;
      backBtn.hidden = false;
      backLabel.textContent = currentView === 'parent' ? 'Back to Kid View' : 'Back to Island';
    }

    document.getElementById('header-avatar').textContent = Q.getAvatarEmoji();
    document.getElementById('header-name').textContent = state.explorerName;
    document.getElementById('header-stars').textContent = String(state.stars);
    document.getElementById('header-level').textContent = `Lv ${lvl.level}`;
    document.getElementById('header-unicorn-count').textContent = `${state.hatchedUnicorns.length}/${Data.UNICORNS.length}`;
    document.getElementById('header-badge-count').textContent = `${state.unlockedBadges.length}/${Data.BADGES.length}`;
    applyTheme();
    applySnowState();
    applySoundState();
  }

  function startOnboarding() {
    const state = Q.getState();
    state.onboardingComplete = false;
    Q.saveState();
    onboardStep = 1;
    onboardAvatar = state.avatarId || 'starlight';
    onboardName = state.explorerName || 'Vaani';
    onboardGrade = state.gradeMode || 2;
    navigate('onboarding');
  }

  function navigate(view, subtab) {
    Q.stopSpeaking();
    currentView = view;
    document.title = VIEW_TITLES[view] || VIEW_TITLES.home;

    if (view === 'math') window.BCQuestMath.setTab(subtab || null);
    if (view === 'word') window.BCQuestWord.setTab(subtab || null);
    if (view === 'science') window.BCQuestScience.setTab(subtab || null);
    if (view === 'world') window.BCQuestWorld.setTab(subtab || null);

    updateHeader();
    renderCurrentView();
    const heading = document.getElementById('main-content');
    if (heading) heading.focus();
  }

  function renderCurrentView() {
    const main = document.getElementById('app-main');
    if (currentView === 'onboarding') renderOnboarding(main);
    else if (currentView === 'home') renderHome(main);
    else if (currentView === 'math') window.BCQuestMath.render(main);
    else if (currentView === 'word') window.BCQuestWord.render(main);
    else if (currentView === 'science') window.BCQuestScience.render(main);
    else if (currentView === 'world') window.BCQuestWorld.render(main);
    else window.BCQuestParent.render(main);
  }

  function renderOnboarding(container) {
    const dots = [1, 2, 3].map((s) => `<span class="step-dot ${s === onboardStep ? 'active' : ''}" aria-hidden="true"></span>`).join('');
    const chosen = Data.AVATARS.find((a) => a.id === onboardAvatar) || Data.AVATARS[0];
    const displayName = onboardName.trim() || 'Vaani';

    let bodyHTML = '';
    if (onboardStep === 1) {
      const spoken = 'Welcome to Unicorn Island! Pick your favourite unicorn or animal buddy to explore with you!';
      bodyHTML = `
        <div class="buddy-emoji" aria-hidden="true">🦄🌈</div>
        <h1 id="main-content" tabindex="-1">Welcome to Unicorn Island!</h1>
        <p class="onboarding-lead">Pick your favourite magical buddy to explore with you!</p>
        ${Q.renderSpeakButton(spoken)}
        <div class="buddy-big-grid" role="group" aria-label="Choose your buddy">
          ${Data.AVATARS.map((a) => `
            <button type="button" class="buddy-card" data-ob-av="${a.id}" aria-pressed="${a.id === onboardAvatar}">
              <span class="buddy-emoji" aria-hidden="true">${a.emoji}</span>
              <span>${Q.escapeHTML(a.name)}</span>
            </button>
          `).join('')}
        </div>
        <button type="button" id="ob-next-1" class="btn btn-lg btn-primary">Next →</button>
      `;
    } else if (onboardStep === 2) {
      const spoken = `Hi! I am ${chosen.name}. What should I call you? Then pick Grade 2 or Grade 3.`;
      bodyHTML = `
        <div class="buddy-emoji" aria-hidden="true">${chosen.emoji}</div>
        <h1 id="main-content" tabindex="-1">What Should I Call You?</h1>
        <p class="onboarding-lead">Enter your name and pick your grade!</p>
        ${Q.renderSpeakButton(spoken)}
        <label for="ob-name-input" class="visually-hidden">Your first name</label>
        <input id="ob-name-input" class="text-input name-input-big" type="text" maxlength="24" value="${Q.escapeHTML(onboardName)}" placeholder="Vaani">
        <div class="onboarding-grade-row" role="group" aria-label="Choose grade level">
          <button type="button" class="grade-pick-card" data-ob-gr="2" aria-pressed="${onboardGrade === 2}">
            <span style="font-size:1.6rem;" aria-hidden="true">🌲</span><span>Grade 2</span>
          </button>
          <button type="button" class="grade-pick-card" data-ob-gr="3" aria-pressed="${onboardGrade === 3}">
            <span style="font-size:1.6rem;" aria-hidden="true">⛰️</span><span>Grade 3</span>
          </button>
        </div>
        <div class="row-center">
          <button type="button" id="ob-back-2" class="btn btn-secondary">← Back</button>
          <button type="button" id="ob-next-2" class="btn btn-lg btn-primary">Next →</button>
        </div>
      `;
    } else {
      const spoken = `Yay, ${displayName}! Look at your snowy Unicorn Island! Every 3 games you win hatches a brand-new unicorn egg! Use Magic Gems to feed your unicorns treats!`;
      bodyHTML = `
        <h1 id="main-content" tabindex="-1">Yay, ${Q.escapeHTML(displayName)}! Unicorn Island Awaits!</h1>
        <div style="width:100%;">
          ${window.BCQuestCabin.renderCabinSVG(Q.getState().activeDecorations, Q.isNightTheme(), displayName, Q.getState().hatchedUnicorns, Q.getState().unicornHearts)}
        </div>
        <div class="feedback-box feedback-info" style="text-align:left;width:100%;">
          <span style="font-size:2rem;" aria-hidden="true">🥚</span>
          <span>Every <strong>3 wins</strong> hatches a <strong>new Unicorn Egg</strong>! Earn <strong>✨ Magic Gems</strong> to feed apples, carrots &amp; rainbow cupcakes to your unicorns!</span>
        </div>
        ${Q.renderSpeakButton(spoken)}
        <div class="row-center">
          <button type="button" id="ob-back-3" class="btn btn-secondary">← Back</button>
          <button type="button" id="ob-finish-btn" class="btn btn-lg egg-btn-ready">Let’s Play! 🦄</button>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="onboarding-shell">
        <div class="onboarding-topbar">
          <div class="step-dots" aria-label="Step ${onboardStep} of 3">${dots}</div>
          <button type="button" id="ob-grownups-btn" class="pill-btn grownups-btn">☕ Grown-Ups</button>
        </div>
        <section class="onboarding-card">${bodyHTML}</section>
      </div>
    `;

    Q.bindSpeakButtons(container);
    container.querySelector('#ob-grownups-btn').addEventListener('click', () => navigate('parent'));

    if (onboardStep === 1) {
      container.querySelectorAll('[data-ob-av]').forEach((btn) => btn.addEventListener('click', () => { onboardAvatar = btn.dataset.obAv; Q.playSound('coin'); renderOnboarding(container); }));
      container.querySelector('#ob-next-1').addEventListener('click', () => { onboardStep = 2; Q.playSound('tap'); renderOnboarding(container); });
    } else if (onboardStep === 2) {
      container.querySelector('#ob-name-input').addEventListener('input', (e) => { onboardName = e.target.value; });
      container.querySelectorAll('[data-ob-gr]').forEach((btn) => btn.addEventListener('click', () => { onboardGrade = Number(btn.dataset.obGr); Q.playSound('tap'); renderOnboarding(container); }));
      container.querySelector('#ob-back-2').addEventListener('click', () => { onboardStep = 1; renderOnboarding(container); });
      container.querySelector('#ob-next-2').addEventListener('click', () => { onboardStep = 3; Q.playSound('success'); renderOnboarding(container); });
    } else {
      container.querySelector('#ob-back-3').addEventListener('click', () => { onboardStep = 2; renderOnboarding(container); });
      container.querySelector('#ob-finish-btn').addEventListener('click', () => {
        const state = Q.getState();
        state.avatarId = onboardAvatar;
        state.explorerName = onboardName.trim() || 'Vaani';
        state.gradeMode = onboardGrade;
        state.onboardingComplete = true;
        Q.saveState();
        Q.playSound('hatch');
        Q.spawnSparkles();
        navigate('home');
      });
    }
  }

  function isDayComplete(dayObj, state) {
    return dayObj.tasks.every((t) => (state.stats[t.metricKey] || 0) >= t.targetCount) && state.completedOffscreen.includes(dayObj.day);
  }

  function renderHome(container) {
    const state = Q.getState();
    const egg = Q.getEggStatus();
    const lvl = Q.getLevelInfo();
    const next = Q.getNextRecommendedQuest();
    const buddy = Q.getAvatarEmoji();

    const eggActionHTML = egg.ready
      ? `<button type="button" id="home-hatch-btn" class="btn egg-btn-ready"><span class="egg-wobble" aria-hidden="true">🥚</span><span>Hatch New Unicorn!</span></button>`
      : `<button type="button" id="play-next-btn" class="btn btn-cedar">▶ Play Next!</button>`;

    const guideMsg = egg.ready
      ? `Your Mystery Egg is ready! Tap to hatch a new unicorn friend!`
      : egg.allHatched
      ? `All 8 unicorns live on your island! Try: ${next.label}`
      : `Mystery Egg: ${egg.progress}/3 wins! Next: ${next.label}`;

    container.innerHTML = `
      <div class="home-stack">
        <h1 id="main-content" tabindex="-1" class="visually-hidden">Vaani's Unicorn Island</h1>

        <section class="cabin-frame">
          ${window.BCQuestCabin.renderCabinSVG(state.activeDecorations, Q.isNightTheme(), state.explorerName, state.hatchedUnicorns, state.unicornHearts)}
          <div class="cabin-toolbar">
            <div class="row-wrap">
              <button type="button" id="home-stables-btn" class="btn btn-sm unicorn-pill-btn">🦄 My Unicorns (${state.hatchedUnicorns.length}/${Data.UNICORNS.length})</button>
              <button type="button" id="open-cabin-decor-btn" class="btn btn-sm btn-primary">🎨 Decorate (${state.unlockedDecorations.length}/${Data.DECORATIONS.length})</button>
              <button type="button" id="open-calendar-btn" class="btn btn-sm btn-secondary">🗓️ 14-Day Map</button>
            </div>
            <div class="level-bar-wrap" aria-label="Level ${lvl.level}: ${lvl.title}">
              <span>Lv ${lvl.level}: ${Q.escapeHTML(lvl.title)}</span>
              <progress class="level-progress" value="${lvl.pct}" max="100"></progress>
            </div>
          </div>
        </section>

        <section class="buddy-guide-bar">
          <div class="buddy-guide-left">
            <span class="buddy-guide-emoji" aria-hidden="true">${egg.ready ? '🥚' : buddy}</span>
            <div>
              <p class="buddy-guide-title">${egg.ready ? 'Surprise Time!' : `Hi ${Q.escapeHTML(state.explorerName)}!`}</p>
              <p class="buddy-guide-msg">${Q.escapeHTML(guideMsg)}</p>
            </div>
          </div>
          <div class="row-wrap">
            ${Q.renderSpeakButton(guideMsg, 'Read')}
            ${eggActionHTML}
          </div>
        </section>

        <section aria-label="Choose a snowy lodge">
          <div class="lodge-doors-grid">
            <button type="button" class="lodge-door" data-portal="math">
              <span class="lodge-door-icon" aria-hidden="true">🔢</span>
              <span>
                <span class="lodge-door-title">Math Lodge</span>
                <span class="lodge-door-desc">Coins, pies &amp; number magic</span>
              </span>
            </button>
            <button type="button" class="lodge-door" data-portal="word">
              <span class="lodge-door-icon" aria-hidden="true">📖</span>
              <span>
                <span class="lodge-door-title">Story Cabin</span>
                <span class="lodge-door-desc">Unicorn stories &amp; word fun</span>
              </span>
            </button>
            <button type="button" class="lodge-door" data-portal="science">
              <span class="lodge-door-icon" aria-hidden="true">🔬</span>
              <span>
                <span class="lodge-door-title">Science Lab</span>
                <span class="lodge-door-desc">Animals, ice &amp; sled forces</span>
              </span>
            </button>
            <button type="button" class="lodge-door" data-portal="world">
              <span class="lodge-door-icon" aria-hidden="true">🧭</span>
              <span>
                <span class="lodge-door-title">World &amp; Inventor</span>
                <span class="lodge-door-desc">Canada, canoes &amp; inventions</span>
              </span>
            </button>
          </div>
        </section>
      </div>
    `;

    Q.bindSpeakButtons(container);
    container.querySelector('#home-stables-btn').addEventListener('click', openStablesDialog);
    container.querySelector('#open-cabin-decor-btn').addEventListener('click', openCabinDialog);
    container.querySelector('#open-calendar-btn').addEventListener('click', openCalendarDialog);
    const hatchBtn = container.querySelector('#home-hatch-btn');
    if (hatchBtn) hatchBtn.addEventListener('click', openHatchDialog);
    const playBtn = container.querySelector('#play-next-btn');
    if (playBtn) playBtn.addEventListener('click', () => navigate(next.lodge, next.subtab));
    container.querySelectorAll('[data-portal]').forEach((btn) => btn.addEventListener('click', () => navigate(btn.dataset.portal)));
  }

  function openStablesDialog() {
    const state = Q.getState();
    const dlg = document.getElementById('stables-dialog');
    const body = document.getElementById('stables-dialog-body');

    const draw = (msg) => {
      body.innerHTML = `
        <p class="dialog-intro">Magic Gems: <strong>✨ ${state.stars}</strong> — Feed treats to fill Friendship Hearts! (5 hearts gives a golden crown!)</p>
        ${msg ? `<div class="feedback-box feedback-success"><span aria-hidden="true">💖</span><span>${Q.escapeHTML(msg)}</span></div>` : ''}
        <div class="unicorn-grid">
          ${Data.UNICORNS.map((u) => {
            const hatched = state.hatchedUnicorns.includes(u.id);
            const hearts = state.unicornHearts[u.id] || 1;
            if (!hatched) {
              return `
                <div class="unicorn-card locked">
                  <span style="font-size:3rem;" aria-hidden="true">🥚</span>
                  <strong>Mystery Egg</strong>
                  <span style="font-size:0.84rem;color:var(--text-muted);">Win 3 games to hatch!</span>
                </div>
              `;
            }
            const heartsStr = '♥'.repeat(hearts) + '♡'.repeat(Math.max(0, 5 - hearts));
            return `
              <div class="unicorn-card hatched">
                ${window.BCQuestCabin.renderUnicornMiniSVG(u, hearts)}
                <strong>${Q.escapeHTML(u.name)}</strong>
                <span style="font-size:0.82rem;color:var(--text-muted);">${Q.escapeHTML(u.title)}</span>
                <div class="hearts-row" aria-label="${hearts} of 5 hearts">${heartsStr}</div>
                <div class="row-center">
                  ${Data.TREATS.map((tr) => `
                    <button type="button" class="btn btn-sm btn-secondary" data-feed-u="${u.id}" data-feed-t="${tr.id}" aria-label="Feed ${u.name} ${tr.name} for ${tr.cost} gems" ${state.stars < tr.cost || hearts >= 5 ? 'disabled' : ''}>
                      ${tr.emoji} ${tr.cost}✨
                    </button>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <form method="dialog" class="dialog-actions">
          <button type="submit" value="close" class="btn btn-primary">Back to Island</button>
        </form>
      `;

      body.querySelectorAll('[data-feed-u]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = Q.feedUnicorn(btn.dataset.feedU, btn.dataset.feedT);
          if (res.ok) {
            const u = Data.UNICORNS.find((x) => x.id === btn.dataset.feedU);
            draw(`Yum! ${u.name} loved the ${res.treat.name}! (${res.hearts}/5 hearts)`);
            if (currentView === 'home') renderCurrentView();
          }
        });
      });
    };

    draw('');
    dlg.showModal();
    dlg.scrollTop = 0;
  }

  function openHatchDialog() {
    const dlg = document.getElementById('hatch-dialog');
    const body = document.getElementById('hatch-dialog-body');
    const egg = Q.getEggStatus();

    if (!egg.ready) {
      body.innerHTML = `
        <div class="hatch-stage">
          <span style="font-size:4rem;" aria-hidden="true">🥚</span>
          <p><strong>Egg Progress: ${egg.progress}/3 wins!</strong></p>
          <p>Play a few more games to warm up your Mystery Egg.</p>
          <form method="dialog"><button type="submit" class="btn btn-primary">Keep Playing!</button></form>
        </div>
      `;
      dlg.showModal();
      return;
    }

    body.innerHTML = `
      <div class="hatch-stage">
        <p class="onboarding-lead">Your Mystery Unicorn Egg is glowing! Tap it to hatch!</p>
        <button type="button" id="crack-egg-btn" class="big-egg-btn" aria-label="Tap to hatch Mystery Unicorn Egg">
          <span class="egg-wobble" aria-hidden="true">🥚</span>
        </button>
      </div>
    `;

    body.querySelector('#crack-egg-btn').addEventListener('click', () => {
      const hatched = Q.hatchNextUnicorn();
      if (!hatched) { dlg.close(); return; }
      body.innerHTML = `
        <div class="hatch-stage">
          ${window.BCQuestCabin.renderUnicornMiniSVG(hatched, 1)}
          <h2>🎉 Meet ${Q.escapeHTML(hatched.name)}!</h2>
          <span class="tag tag-cedar">${Q.escapeHTML(hatched.title)}</span>
          <p>${Q.escapeHTML(hatched.power)}</p>
          <p><strong>Bonus: +5 ✨ Magic Gems!</strong></p>
          <form method="dialog" class="dialog-actions">
            <button type="submit" class="btn btn-lg egg-btn-ready" autofocus>Welcome to Unicorn Island! 🦄</button>
          </form>
        </div>
      `;
      if (currentView === 'home') renderCurrentView();
    });

    dlg.showModal();
  }

  function showLevelUp(lvlInfo) {
    const dlg = document.getElementById('levelup-dialog');
    const body = document.getElementById('levelup-dialog-body');
    Q.playSound('levelup');
    body.innerHTML = `
      <div class="hatch-stage">
        <span style="font-size:4rem;" aria-hidden="true">👑</span>
        <h2>Level ${lvlInfo.level}: ${Q.escapeHTML(lvlInfo.title)}!</h2>
        <p>You are becoming an amazing Unicorn Island Keeper!</p>
        <form method="dialog"><button type="submit" class="btn btn-lg btn-primary" autofocus>Yay! Keep Going!</button></form>
      </div>
    `;
    dlg.showModal();
  }

  function openCalendarDialog() {
    const state = Q.getState();
    const dlg = document.getElementById('calendar-dialog');
    const body = document.getElementById('calendar-dialog-body');

    const draw = () => {
      const selected = Data.DAILY_QUESTS.find((d) => d.day === state.selectedDay) || Data.DAILY_QUESTS[0];
      body.innerHTML = `
        <div class="calendar-grid" role="group" aria-label="14 day winter map">
          ${Data.DAILY_QUESTS.map((d) => {
            const done = isDayComplete(d, state);
            return `<button type="button" class="day-btn ${done ? 'day-complete' : ''}" data-day="${d.day}" aria-pressed="${d.day === selected.day}"><span>Day ${d.day}</span><span>${done ? '✓' : '✨'}</span></button>`;
          }).join('')}
        </div>
        <article class="card card-warm stack-sm">
          <h3>Day ${selected.day}: ${Q.escapeHTML(selected.title)}</h3>
          <ul class="quest-list">
            ${selected.tasks.map((t) => {
              const done = (state.stats[t.metricKey] || 0) >= t.targetCount;
              return `<li class="quest-item ${done ? 'done' : ''}"><span><strong>${done ? '✓' : '○'} ${Q.escapeHTML(t.label)}</strong></span><button type="button" class="btn btn-sm ${done ? 'btn-secondary' : 'btn-primary'}" data-jump-lodge="${t.lodge}" data-jump-subtab="${t.subtab}">${done ? 'Replay' : 'Play →'}</button></li>`;
            }).join('')}
          </ul>
          <div class="offscreen-box">
            <label class="check-label">
              <input type="checkbox" id="dlg-offscreen-chk" ${state.completedOffscreen.includes(selected.day) ? 'checked' : ''}>
              <span>Real-World Challenge: ${Q.escapeHTML(selected.offscreen.title)} (+5 ✨)</span>
            </label>
            <p style="margin:4px 0 0;">${Q.escapeHTML(selected.offscreen.prompt)}</p>
          </div>
        </article>
        <form method="dialog" class="dialog-actions"><button type="submit" value="close" class="btn btn-primary">Close Map</button></form>
      `;
      body.querySelectorAll('[data-day]').forEach((btn) => btn.addEventListener('click', () => { state.selectedDay = Number(btn.dataset.day); Q.saveState(); draw(); }));
      body.querySelectorAll('[data-jump-lodge]').forEach((btn) => btn.addEventListener('click', () => { dlg.close(); navigate(btn.dataset.jumpLodge, btn.dataset.jumpSubtab); }));
      body.querySelector('#dlg-offscreen-chk').addEventListener('change', (e) => { Q.toggleOffscreenDay(selected.day, e.target.checked); draw(); if (currentView === 'home') renderCurrentView(); });
    };
    draw();
    dlg.showModal();
  }

  function openProfileDialog() {
    const state = Q.getState();
    const dlg = document.getElementById('profile-dialog');
    const nameInput = document.getElementById('explorer-name-input');
    const grid = document.getElementById('avatar-picker-grid');
    let pendingAvatar = state.avatarId;
    nameInput.value = state.explorerName;

    const drawAvatars = () => {
      grid.innerHTML = Data.AVATARS.map((a) => `
        <button type="button" class="avatar-option" data-av="${a.id}" aria-pressed="${a.id === pendingAvatar}">
          <span style="font-size:1.8rem;" aria-hidden="true">${a.emoji}</span>
          <span>${Q.escapeHTML(a.name)}</span>
        </button>
      `).join('');
      grid.querySelectorAll('[data-av]').forEach((btn) => btn.addEventListener('click', () => { pendingAvatar = btn.dataset.av; drawAvatars(); }));
    };
    drawAvatars();

    document.getElementById('profile-form').onsubmit = (e) => {
      if (e.submitter && e.submitter.value === 'save') {
        state.explorerName = nameInput.value.trim() || 'Vaani';
        state.avatarId = pendingAvatar;
        Q.saveState();
        updateHeader();
        if (currentView === 'home') renderCurrentView();
        Q.showToast(`Hi, ${state.explorerName}!`);
      }
    };
    dlg.showModal();
  }

  function openCabinDialog() {
    const state = Q.getState();
    const dlg = document.getElementById('cabin-dialog');
    const grid = document.getElementById('cabin-decor-grid');

    const drawDecor = () => {
      grid.innerHTML = Data.DECORATIONS.map((d) => {
        const unlocked = state.unlockedDecorations.includes(d.id);
        const active = state.activeDecorations.includes(d.id);
        return `
          <div class="decor-card ${unlocked ? (active ? 'active' : '') : 'locked'}">
            <span style="font-size:2rem;" aria-hidden="true">${d.icon}</span>
            <strong>${Q.escapeHTML(d.name)}</strong>
            <p style="margin:0;font-size:0.84rem;">${Q.escapeHTML(unlocked ? d.desc : '🔒 ' + d.unlockLabel)}</p>
            ${unlocked ? `<button type="button" class="btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}" data-toggle-dec="${d.id}">${active ? '✓ Showing' : 'Put on Island'}</button>` : ''}
          </div>
        `;
      }).join('');
      grid.querySelectorAll('[data-toggle-dec]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.toggleDec;
          const idx = state.activeDecorations.indexOf(id);
          if (idx === -1) state.activeDecorations.push(id);
          else state.activeDecorations.splice(idx, 1);
          Q.saveState();
          Q.playSound('tap');
          drawDecor();
          if (currentView === 'home') renderCurrentView();
        });
      });
    };
    drawDecor();
    dlg.showModal();
  }

  function openBadgesDialog() {
    const state = Q.getState();
    const dlg = document.getElementById('badges-dialog');
    const grid = document.getElementById('badges-grid');
    document.getElementById('badges-summary').textContent = `You earned ${state.unlockedBadges.length} of ${Data.BADGES.length} Unicorn Island badges!`;
    grid.innerHTML = Data.BADGES.map((b) => {
      const earned = state.unlockedBadges.includes(b.id);
      return `
        <div class="badge-card ${earned ? 'earned' : 'locked'}">
          <span style="font-size:2rem;" aria-hidden="true">${earned ? b.icon : '🔒'}</span>
          <strong>${Q.escapeHTML(b.name)}</strong>
          <p style="margin:0;font-size:0.84rem;">${Q.escapeHTML(b.desc)}</p>
          <span class="tag ${earned ? 'tag-cedar' : ''}">${earned ? '✓ Earned!' : 'Keep playing!'}</span>
        </div>
      `;
    }).join('');
    dlg.showModal();
  }

  function refreshAll() {
    const state = Q.getState();
    if (!state.onboardingComplete) startOnboarding();
    else navigate('home');
  }

  function init() {
    initSnowflakes();
    Q.setupDialogFallbacks();

    document.getElementById('open-profile-btn').addEventListener('click', openProfileDialog);
    document.getElementById('open-stables-btn').addEventListener('click', openStablesDialog);
    document.getElementById('nav-back-btn').addEventListener('click', () => {
      navigate(Q.getState().onboardingComplete ? 'home' : 'onboarding');
    });
    document.getElementById('open-badges-btn').addEventListener('click', openBadgesDialog);
    document.getElementById('open-grownups-btn').addEventListener('click', () => navigate('parent'));

    document.getElementById('toggle-sound-btn').addEventListener('click', () => {
      const st = Q.getState();
      st.soundEnabled = !st.soundEnabled;
      Q.saveState();
      applySoundState();
      if (st.soundEnabled) Q.playSound('coin');
    });

    document.getElementById('toggle-snow-btn').addEventListener('click', () => {
      const st = Q.getState();
      st.snowPaused = !st.snowPaused;
      Q.saveState();
      applySnowState();
    });

    if (Q.getState().onboardingComplete) {
      navigate('home');
    } else {
      onboardAvatar = Q.getState().avatarId || 'starlight';
      onboardName = Q.getState().explorerName || 'Vaani';
      onboardGrade = Q.getState().gradeMode || 2;
      navigate('onboarding');
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return { updateHeader, navigate, startOnboarding, refreshAll, openHatchDialog, openStablesDialog, showLevelUp };
})();
