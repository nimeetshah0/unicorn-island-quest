/* =====================================================================
   Vaani's Unicorn Island — Compact Island Scene & Cute Unicorn Portraits
   ===================================================================== */
window.BCQuestCabin = (function () {
  'use strict';

  function renderUnicornShape(u, hearts, opts) {
    const cx = (opts && opts.cx) || 0;
    const cy = (opts && opts.cy) || 0;
    const scale = (opts && opts.scale) || 1;
    const crown = hearts >= 5
      ? `<polygon points="-11,-33 -7,-41 -3,-35 0,-43 3,-35 7,-41 11,-33" fill="#facc15" stroke="#92400e" stroke-width="1.2"/>`
      : '';
    const wings = u.wings
      ? `<path d="M-8 -4 C-28 -28 -36 -8 -16 6 Z" fill="${u.body}" stroke="${u.mane2}" stroke-width="1.8" opacity="0.92"/>
         <path d="M-12 0 C-24 -14 -26 -2 -14 4" fill="none" stroke="${u.mane}" stroke-width="1.5"/>`
      : '';
    return `
      <g transform="translate(${cx},${cy}) scale(${scale})">
        <!-- Tail -->
        <path d="M-18 4 C-32 4 -34 22 -24 24 C-18 25 -16 14 -14 10 Z" fill="${u.mane2}" stroke="#334155" stroke-width="1.4"/>
        <path d="M-19 8 C-28 10 -29 20 -23 21" fill="none" stroke="${u.mane}" stroke-width="2.5" stroke-linecap="round"/>
        ${wings}
        <!-- Body -->
        <ellipse cx="-2" cy="8" rx="18" ry="12" fill="${u.body}" stroke="#334155" stroke-width="1.8"/>
        <!-- Legs -->
        <rect x="-13" y="15" width="5" height="14" rx="2.5" fill="${u.body}" stroke="#334155" stroke-width="1.4"/>
        <rect x="4" y="15" width="5" height="14" rx="2.5" fill="${u.body}" stroke="#334155" stroke-width="1.4"/>
        <rect x="-13" y="25" width="5" height="4" rx="1.5" fill="${u.horn}"/>
        <rect x="4" y="25" width="5" height="4" rx="1.5" fill="${u.horn}"/>
        <!-- Neck & Head -->
        <ellipse cx="10" cy="-6" rx="8" ry="12" fill="${u.body}" stroke="#334155" stroke-width="1.6" transform="rotate(-18 10 -6)"/>
        <ellipse cx="17" cy="-14" rx="12" ry="9" fill="${u.body}" stroke="#334155" stroke-width="1.8"/>
        <!-- Mane -->
        <path d="M9 -23 C1 -22 -2 -10 4 -2 C9 -8 10 -14 14 -20 Z" fill="${u.mane}" stroke="#334155" stroke-width="1.2"/>
        <path d="M6 -19 C2 -15 2 -9 6 -5" fill="none" stroke="${u.mane2}" stroke-width="2.2" stroke-linecap="round"/>
        <!-- Horn -->
        <polygon points="18,-22 25,-39 24,-20" fill="${u.horn}" stroke="#92400e" stroke-width="1.2"/>
        <!-- Ear, Eye, Blush & Smile -->
        <polygon points="10,-21 13,-29 17,-22" fill="${u.body}" stroke="#334155" stroke-width="1.4"/>
        <circle cx="20" cy="-15" r="2.2" fill="#0f172a"/>
        <circle cx="21" cy="-15.8" r="0.7" fill="#ffffff"/>
        <ellipse cx="22" cy="-10.5" rx="3" ry="1.8" fill="#fb7185" opacity="0.6"/>
        <g transform="translate(17,12)">${crown}</g>
      </g>
    `;
  }

  function renderUnicornMiniSVG(u, hearts) {
    return `
      <svg class="unicorn-mini-svg" role="img" viewBox="0 0 110 92">
        <title>${u.name} the ${u.title}</title>
        <circle cx="55" cy="48" r="38" fill="${u.mane2}" opacity="0.16"/>
        ${renderUnicornShape(u, hearts || 1, { cx: 56, cy: 52, scale: 1.08 })}
      </svg>
    `;
  }

  function renderCabinSVG(activeIds, isNight, explorerName, hatchedIds, heartsMap) {
    const active = new Set(activeIds || ['fireplace']);
    const hatchedSet = new Set(hatchedIds || ['starlight']);
    const hearts = heartsMap || { starlight: 1 };
    const safeName = (explorerName || 'Vaani').replace(/[<>&"]/g, '');

    const skyTop = isNight ? '#111834' : '#7ac7f0';
    const skyBot = isNight ? '#2e2459' : '#f7e6f7';
    const waterTop = isNight ? '#153a5e' : '#38bdf8';
    const waterBot = isNight ? '#0c233a' : '#0284c7';
    const mtnFar = isNight ? '#2d325a' : '#a7b6d6';
    const mtnNear = isNight ? '#37426b' : '#859cc2';
    const snowHill = isNight ? '#dbeafe' : '#ffffff';
    const treeDark = isNight ? '#113a34' : '#155e50';
    const treeLight = isNight ? '#1a5249' : '#1f7a66';

    const unicornsData = (window.BCQuestData && window.BCQuestData.UNICORNS) || [];
    const unicornSprites = unicornsData
      .filter((u) => hatchedSet.has(u.id))
      .map((u) => renderUnicornShape(u, hearts[u.id] || 1, { cx: u.islandX, cy: u.islandY, scale: u.scale }))
      .join('');

    const titleText = `${safeName}'s snowy Unicorn Island with ${hatchedSet.size} unicorn${hatchedSet.size === 1 ? '' : 's'}, rainbow sky, crystal fountain, and cozy sanctuary cabin.`;

    const rainbowSVG = `
      <g opacity="${isNight ? '0.45' : '0.68'}">
        <path d="M120 205 A280 185 0 0 1 680 205" fill="none" stroke="#f472b6" stroke-width="10"/>
        <path d="M130 205 A270 175 0 0 1 670 205" fill="none" stroke="#fbbf24" stroke-width="10"/>
        <path d="M140 205 A260 165 0 0 1 660 205" fill="none" stroke="#4ade80" stroke-width="10"/>
        <path d="M150 205 A250 155 0 0 1 650 205" fill="none" stroke="#38bdf8" stroke-width="10"/>
        <path d="M160 205 A240 145 0 0 1 640 205" fill="none" stroke="#a78bfa" stroke-width="10"/>
      </g>`;

    const auroraSVG = active.has('aurora') ? `
      <g opacity="${isNight ? '0.8' : '0.42'}">
        <path d="M30 68 Q180 8 340 58 T640 30 T780 68 L780 104 Q620 62 440 94 T30 98 Z" fill="url(#auroraGrad)"/>
      </g>` : '';

    const starsOrSun = isNight ? `
      <g fill="#fef9c3">
        <circle cx="80" cy="40" r="2.2"/><circle cx="170" cy="70" r="1.8"/>
        <circle cx="320" cy="42" r="2.4"/><circle cx="490" cy="34" r="2.2"/>
        <circle cx="620" cy="60" r="1.8"/><circle cx="745" cy="46" r="2.2"/>
      </g>
      <circle cx="705" cy="58" r="22" fill="#fef08a"/>
      <circle cx="715" cy="53" r="19" fill="${skyTop}"/>` : `
      <circle cx="705" cy="58" r="28" fill="#fde047"/>
      <circle cx="705" cy="58" r="38" fill="#fef08a" opacity="0.38"/>`;

    const smokeSVG = active.has('fireplace') ? `
      <g fill="#f8fafc" opacity="0.88">
        <circle cx="456" cy="108" r="8"/><circle cx="468" cy="92" r="11"/><circle cx="484" cy="76" r="13"/>
      </g>` : '';

    const lightsSVG = active.has('lights') ? `
      <g>
        <path d="M294 176 Q388 188 482 176" fill="none" stroke="#1e293b" stroke-width="2"/>
        <circle cx="312" cy="180" r="4.5" fill="#fb7185"/><circle cx="342" cy="183" r="4.5" fill="#fde047"/>
        <circle cx="372" cy="185" r="4.5" fill="#5eead4"/><circle cx="402" cy="185" r="4.5" fill="#a78bfa"/>
        <circle cx="432" cy="183" r="4.5" fill="#fb923c"/><circle cx="462" cy="180" r="4.5" fill="#4ade80"/>
      </g>` : '';

    const wreathSVG = active.has('wreath') ? `
      <g transform="translate(388,216)"><circle cx="0" cy="0" r="9" fill="none" stroke="#15803d" stroke-width="5"/><circle cx="0" cy="-7" r="3" fill="#e11d48"/></g>` : '';

    const snowmanSVG = active.has('snowman') ? `
      <g transform="translate(510,206) scale(0.75)">
        <circle cx="0" cy="30" r="20" fill="#fff" stroke="#64748b" stroke-width="2"/>
        <circle cx="0" cy="4" r="14" fill="#fff" stroke="#64748b" stroke-width="2"/>
        <circle cx="0" cy="-16" r="11" fill="#fff" stroke="#64748b" stroke-width="2"/>
        <polygon points="0,-16 9,-29 6,-14" fill="#facc15"/>
        <rect x="-12" y="-6" width="24" height="6" rx="3" fill="#ec4899"/>
      </g>` : '';

    const owlSVG = active.has('owl') ? `
      <g transform="translate(96,174) scale(0.85)">
        <ellipse cx="0" cy="0" rx="10" ry="13" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/>
        <circle cx="-3" cy="-5" r="2" fill="#f59e0b"/><circle cx="3" cy="-5" r="2" fill="#f59e0b"/>
      </g>` : '';

    const cocoaSVG = active.has('cocoa') ? `
      <g transform="translate(432,232) scale(0.85)">
        <rect x="-9" y="0" width="18" height="14" rx="4" fill="#be123c"/>
        <ellipse cx="0" cy="1" rx="7" ry="2.2" fill="#fff"/>
      </g>` : '';

    const sledSVG = active.has('sled') ? `
      <g transform="translate(248,248) scale(0.78)">
        <path d="M-24 0 L20 0 C28 0 30 -9 22 -12" fill="none" stroke="#92400e" stroke-width="5" stroke-linecap="round"/>
        <rect x="-22" y="-7" width="40" height="5" rx="2" fill="#b45309"/>
      </g>` : '';

    const canoeSVG = active.has('canoe') ? `
      <g transform="translate(150,284) scale(0.85)">
        <path d="M-40 -4 C-28 9 28 9 42 -5 L34 -9 C18 -2 -18 -2 -32 -9 Z" fill="#9a4406" stroke="#451a03" stroke-width="1.8"/>
      </g>` : '';

    const orcaSVG = active.has('orca') ? `
      <g transform="translate(650,290) scale(0.85)">
        <path d="M-22 5 Q-3 -16 18 5 Z" fill="#0f172a"/>
        <ellipse cx="-5" cy="-1" rx="5" ry="3" fill="#fff"/>
        <path d="M-2 -8 L5 -24 L10 -7 Z" fill="#0f172a"/>
      </g>` : '';

    const bearSVG = active.has('bear') ? `
      <g transform="translate(722,226) scale(0.78)">
        <ellipse cx="0" cy="12" rx="16" ry="11" fill="#fefce8" stroke="#94a3b8" stroke-width="1.5"/>
        <circle cx="-11" cy="2" r="9" fill="#fefce8" stroke="#94a3b8" stroke-width="1.5"/>
        <circle cx="-14" cy="1" r="1.6" fill="#0f172a"/>
      </g>` : '';

    const telescopeSVG = active.has('telescope') ? `
      <g transform="translate(476,250) scale(0.75)">
        <line x1="0" y1="0" x2="-10" y2="20" stroke="#334155" stroke-width="3"/>
        <line x1="0" y1="0" x2="10" y2="20" stroke="#334155" stroke-width="3"/>
        <g transform="rotate(-30)"><rect x="-15" y="-5" width="32" height="9" rx="3" fill="#0369a1"/></g>
      </g>` : '';

    return `
      <svg class="cabin-svg" role="img" viewBox="0 0 800 310">
        <title>${titleText}</title>
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${skyTop}"/>
            <stop offset="100%" stop-color="${skyBot}"/>
          </linearGradient>
          <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${waterTop}"/>
            <stop offset="100%" stop-color="${waterBot}"/>
          </linearGradient>
          <linearGradient id="auroraGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#34d399" stop-opacity="0.1"/>
            <stop offset="50%" stop-color="#2dd4bf" stop-opacity="0.82"/>
            <stop offset="100%" stop-color="#c084fc" stop-opacity="0.15"/>
          </linearGradient>
        </defs>

        <rect width="800" height="310" fill="url(#skyGrad)"/>
        ${starsOrSun}
        ${rainbowSVG}
        ${auroraSVG}

        <!-- Snowy Coast Mountains -->
        <polygon points="0,220 130,96 260,220" fill="${mtnFar}"/>
        <polygon points="130,96 164,130 136,125 118,136 96,126" fill="#ffffff"/>
        <polygon points="180,226 330,80 480,226" fill="${mtnNear}"/>
        <polygon points="330,80 368,120 338,114 316,126 294,116" fill="#ffffff"/>
        <polygon points="440,226 590,94 740,226" fill="${mtnFar}"/>
        <polygon points="590,94 624,128 598,124 578,134 556,124" fill="#ffffff"/>

        <!-- Island Evergreen Trees -->
        <polygon points="44,230 68,154 92,230" fill="${treeDark}"/>
        <polygon points="72,234 98,146 124,234" fill="${treeLight}"/>
        <polygon points="694,232 720,152 746,232" fill="${treeDark}"/>
        <polygon points="732,236 756,164 780,236" fill="${treeLight}"/>

        <!-- Snowy Unicorn Island Landmass -->
        <rect x="0" y="268" width="800" height="42" fill="url(#waterGrad)"/>
        <path d="M0 220 Q200 198 400 220 T800 214 L800 274 Q600 282 400 270 T0 274 Z" fill="${snowHill}"/>

        <!-- Magic Crystal Fountain -->
        <g transform="translate(260,214)">
          <ellipse cx="0" cy="14" rx="22" ry="6" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.5"/>
          <polygon points="-8,12 0,-12 8,12" fill="#e879f9" stroke="#701a75" stroke-width="1.2"/>
          <polygon points="-14,12 -8,-2 -2,12" fill="#38bdf8" stroke="#0369a1" stroke-width="1.2"/>
        </g>

        ${smokeSVG}

        <!-- Cozy Unicorn Sanctuary Cabin -->
        <g>
          <rect x="444" y="118" width="24" height="48" rx="3" fill="#64748b" stroke="#334155" stroke-width="2"/>
          <rect x="308" y="176" width="160" height="76" rx="4" fill="#9a5226" stroke="#451a03" stroke-width="2.2"/>
          <rect x="324" y="198" width="34" height="28" rx="4" fill="#fde68a" stroke="#451a03" stroke-width="2.5"/>
          <rect x="418" y="198" width="34" height="28" rx="4" fill="#fde68a" stroke="#451a03" stroke-width="2.5"/>
          <rect x="372" y="200" width="32" height="52" rx="4" fill="#7c2d12" stroke="#451a03" stroke-width="2.2"/>
          <polygon points="286,178 388,116 490,178" fill="#5b21b6" stroke="#1e1b4b" stroke-width="2.2"/>
          <path d="M280 178 L388 110 L496 178 Q466 186 436 176 Q408 186 380 176 Q350 186 320 176 Q300 184 280 178 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
        </g>

        ${lightsSVG}
        ${wreathSVG}
        ${cocoaSVG}
        ${owlSVG}
        ${sledSVG}
        ${snowmanSVG}
        ${bearSVG}
        ${telescopeSVG}
        ${canoeSVG}
        ${orcaSVG}

        <!-- Hatched Unicorns living on Unicorn Island! -->
        ${unicornSprites}
      </svg>
    `;
  }

  return { renderCabinSVG, renderUnicornMiniSVG };
})();
