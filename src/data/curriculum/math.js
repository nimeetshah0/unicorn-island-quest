/* =====================================================================
   BC Grade 2 & Grade 3 Mathematics — 8 Full Curriculum Units
   Procedural generators: Canadian spelling, metric units, NO 1¢ penny!
   ===================================================================== */

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickLeastRecent(items, getKey, recentRankMap = null) {
  if (!Array.isArray(items) || items.length === 0) return null;
  if (!recentRankMap || recentRankMap.size === 0) return pick(items);
  const unseen = items.filter((it) => !recentRankMap.has(getKey(it)));
  if (unseen.length > 0) return pick(unseen);
  const sorted = [...items].sort(
    (a, b) => (recentRankMap.get(getKey(a)) ?? -1) - (recentRankMap.get(getKey(b)) ?? -1)
  );
  const poolSize = Math.max(1, Math.min(2, Math.ceil(sorted.length * 0.25)));
  return sorted[Math.floor(Math.random() * poolSize)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeNumericOptions(correct, spread = 5, minVal = 0) {
  const set = new Set([correct]);
  let guard = 0;
  while (set.size < 4 && guard < 80) {
    guard++;
    const delta = randInt(-spread, spread);
    if (delta === 0) continue;
    const candidate = correct + delta;
    if (candidate >= minVal) set.add(candidate);
  }
  let fallback = correct + 1;
  while (set.size < 4) {
    if (fallback >= minVal) set.add(fallback);
    fallback++;
  }
  return shuffle([...set]);
}

function makeCoinOptions(correctCents) {
  const set = new Set([correctCents]);
  const deltas = [-25, -15, -10, -5, 5, 10, 15, 20, 25, 30];
  let guard = 0;
  while (set.size < 4 && guard < 80) {
    guard++;
    const candidate = correctCents + pick(deltas);
    if (candidate >= 5 && candidate % 5 === 0) set.add(candidate);
  }
  return shuffle([...set]).map((c) => `${c}¢`);
}

export const MATH_TOPICS = [
  { id: 'math_place_value', subject: 'math', emoji: '🧱', name: 'Place Value & Numbers', grades: '2–3', bigIdea: 'Numbers to 100 (Gr 2) and 1,000 (Gr 3): hundreds, tens, ones, comparing & rounding.' },
  { id: 'math_operations', subject: 'math', emoji: '➕', name: 'Addition, Subtraction & Estimation', grades: '2–3', bigIdea: 'Make-10, Doubles ± 1, add/subtract to 100 (Gr 2) and 1,000 with estimation (Gr 3).' },
  { id: 'math_mult_div', subject: 'math', emoji: '✖️', name: 'Skip-Counting, Groups & Arrays', grades: '2–3', bigIdea: 'Skip-counting (2s/5s/10s & 3s/4s/25s/100s), equal groups, arrays, multiplication & division.' },
  { id: 'math_patterns_eq', subject: 'math', emoji: '⚖️', name: 'Patterns & Balance Equations', grades: '2–3', bigIdea: 'Repeating, increasing & decreasing patterns, = vs ≠, and mystery-box equations.' },
  { id: 'math_money', subject: 'math', emoji: '🪙', name: 'Canadian Money & Saving', grades: '2–3', bigIdea: 'Nickels, dimes, quarters, loonies & toonies (no penny!), making change & smart saving.' },
  { id: 'math_fractions', subject: 'math', emoji: '🥧', name: 'Fractions & Fair Shares', grades: '2–3', bigIdea: 'Equal halves, thirds & quarters, equivalent fractions & fractions of a set.' },
  { id: 'math_time_measure', subject: 'math', emoji: '⏰', name: 'Time, Length, Mass & Capacity', grades: '2–3', bigIdea: 'Clocks, calendars, cm/m/km, perimeter, grams/kg & millilitres/litres.' },
  { id: 'math_shapes_data', subject: 'math', emoji: '📐', name: 'Shapes, 3D Solids & Data', grades: '2–3', bigIdea: 'Polygons, faces/edges/vertices of 3D solids, pictographs, bar graphs & likelihood.' },
];

export const MATH_BANKS = {
  canadianCoins: [
    { name: 'Nickel', value: 5, emoji: '🪙', desc: 'Beaver — 5¢' },
    { name: 'Dime', value: 10, emoji: '🪙', desc: 'Bluenose schooner — 10¢' },
    { name: 'Quarter', value: 25, emoji: '🪙', desc: 'Caribou — 25¢' },
    { name: 'Loonie', value: 100, emoji: '🟡', desc: 'Loon — $1 (100¢)' },
    { name: 'Toonie', value: 200, emoji: '⚪', desc: 'Polar bear — $2 (200¢)' },
  ],
};

function genPlaceValue(g) {
  if (g === 3) {
    const mode = pick(['decompose', 'expanded', 'compare', 'round']);
    if (mode === 'expanded') {
      const h = randInt(1, 8);
      const t = randInt(1, 9);
      const o = randInt(1, 9);
      const total = h * 100 + t * 10 + o;
      const pvOpts = [...new Set([String(total), String(h * 100 + o * 10 + t), String(t * 100 + h * 10 + o), String(total + 10), String(total - 10), String(total + 1)])].slice(0, 4);
      return {
        subject: 'math', topicId: 'math_place_value', grade: 3,
        badge: '🧱 Place Value', title: 'Expanded Gem Code',
        prompt: `What number is ${h * 100} + ${t * 10} + ${o}?`,
        options: shuffle(pvOpts),
        answer: String(total),
        hint: 'Line up the hundreds, then tens, then ones!',
        why: `${h * 100} + ${t * 10} + ${o} = ${total}.`,
      };
    }
    if (mode === 'compare') {
      const a = randInt(120, 890);
      let b = a + pick([-120, -45, -10, 10, 45, 120]);
      if (b < 100) b = a + 30;
      const ans = a > b ? '>' : a < b ? '<' : '=';
      return {
        subject: 'math', topicId: 'math_place_value', grade: 3,
        badge: '🧱 Compare Numbers', title: 'Hungry Alligator Gate',
        prompt: `Which symbol belongs between ${a} ___ ${b}?`,
        options: ['<', '>', '=', '≠'],
        answer: ans,
        hint: 'The alligator mouth always opens toward the BIGGER number!',
        why: `${a} ${ans} ${b} because ${Math.max(a, b)} is larger than ${Math.min(a, b)}.`,
      };
    }
    if (mode === 'round') {
      const base = randInt(2, 8) * 100;
      const offset = pick([12, 18, 24, 37, 68, 74, 83, 91]);
      const n = base + offset;
      const ans = offset < 50 ? base : base + 100;
      return {
        subject: 'math', topicId: 'math_place_value', grade: 3,
        badge: '🧱 Rounding', title: 'Nearest Hundred Peak',
        prompt: `Which hundred is ${n} closest to?`,
        options: shuffle([String(base), String(base + 100), String(base - 100), String(base + 200)]),
        answer: String(ans),
        hint: `Look at the tens digit: ${offset < 50 ? 'below 50 rounds down' : '50 or above rounds up'}!`,
        why: `${n} rounds to ${ans} when rounding to the nearest hundred.`,
      };
    }
    const h = randInt(2, 9);
    const t = randInt(0, 9);
    const o = randInt(1, 9);
    const num = h * 100 + t * 10 + o;
    return {
      subject: 'math', topicId: 'math_place_value', grade: 3,
      badge: '🧱 Place Value', title: 'Hundreds, Tens & Ones',
      prompt: `In the number ${num}, what is the VALUE of the digit ${h}?`,
      options: shuffle([String(h * 100), String(h * 10), String(h), String(h * 1000)]),
      answer: String(h * 100),
      hint: `Count which place ${h} sits in from the right: ones, tens, hundreds!`,
      why: `The ${h} is in the hundreds place, so its value is ${h * 100}!`,
    };
  }

  // Grade 2
  const mode = pick(['tens', 'oddeven', 'compare']);
  if (mode === 'oddeven') {
    const n = randInt(11, 89);
    const ans = n % 2 === 0 ? 'Even' : 'Odd';
    return {
      subject: 'math', topicId: 'math_place_value', grade: 2,
      badge: '🧱 Odd or Even', title: 'Unicorn Pairs Check',
      prompt: `Can ${n} snowflakes be paired up with none left over? Is ${n} Even or Odd?`,
      options: ['Even', 'Odd', 'Zero', 'Both'],
      answer: ans,
      hint: 'Check the ones digit! 0, 2, 4, 6, 8 are even; 1, 3, 5, 7, 9 are odd.',
      why: `${n} ends in ${n % 10}, so ${n} is ${ans}!`,
    };
  }
  if (mode === 'compare') {
    const a = randInt(18, 95);
    let b = a + pick([-21, -12, -5, 5, 12, 21]);
    if (b < 10) b = a + 11;
    const ans = a > b ? String(a) : String(b);
    return {
      subject: 'math', topicId: 'math_place_value', grade: 2,
      badge: '🧱 Comparing', title: 'Bigger Crystal Pile',
      prompt: `Which number is GREATER: ${a} or ${b}?`,
      options: shuffle([String(a), String(b), String(Math.min(a, b) - 3), 'They are equal']),
      answer: ans,
      hint: 'Compare the tens digit first!',
      why: `${ans} has the bigger value!`,
    };
  }
  const tens = randInt(2, 9);
  const ones = randInt(1, 9);
  const num = tens * 10 + ones;
  const pv2Opts = [...new Set([String(num), String(ones * 10 + tens), String(num + 10), String(tens + ones), String(num - 10), String(num + 1)])].slice(0, 4);
  return {
    subject: 'math', topicId: 'math_place_value', grade: 2,
    badge: '🧱 Tens & Ones', title: 'Starlight Bundles',
    prompt: `${tens} bundles of 10 acorns + ${ones} single acorns = ?`,
    options: shuffle(pv2Opts),
    answer: String(num),
    hint: `Count ${tens} tens (${tens * 10}), then add ${ones} more!`,
    why: `${tens} tens and ${ones} ones make ${num}!`,
  };
}

function genOperations(g) {
  if (g === 3) {
    const mode = pick(['add', 'sub', 'est']);
    if (mode === 'est') {
      const a = randInt(18, 49) * 10 + randInt(1, 4);
      const b = randInt(18, 45) * 10 + randInt(6, 9);
      const ans = Math.round(a / 10) * 10 + Math.round(b / 10) * 10;
      return {
        subject: 'math', topicId: 'math_operations', grade: 3,
        badge: '➕ Estimation', title: 'Quick Trail Estimate',
        prompt: `Round each number to the nearest 10 to estimate: ${a} + ${b} ≈ ?`,
        options: makeNumericOptions(ans, 30, 10).map(String),
        answer: String(ans),
        hint: `${a} ≈ ${Math.round(a / 10) * 10} and ${b} ≈ ${Math.round(b / 10) * 10}. Now add!`,
        why: `${Math.round(a / 10) * 10} + ${Math.round(b / 10) * 10} = ${ans}!`,
      };
    }
    if (mode === 'sub') {
      const a = randInt(240, 680);
      const b = randInt(40, 190);
      const ans = a - b;
      return {
        subject: 'math', topicId: 'math_operations', grade: 3,
        badge: '➖ Mental Math', title: 'Cloud Gem Subtraction',
        prompt: `The sanctuary had ${a} sparkles and used ${b} to light the bridge. How many are left?`,
        options: makeNumericOptions(ans, 20, 0).map(String),
        answer: String(ans),
        hint: 'Subtract the hundreds, then tens, then ones!',
        why: `${a} − ${b} = ${ans}.`,
      };
    }
    const noun = pick(['sapphires', 'snowflakes', 'stars', 'pinecones', 'acorns', 'petals', 'berries', 'shells']);
    const who1 = pick(['Starlight', 'Aurora', 'Maple', 'Sprinkle', 'Comet']);
    const who2 = pick(['Vaani', 'Maya', 'Leo', 'Sam', 'Nina']);
    const a = randInt(125, 460);
    const b = randInt(110, 320);
    const ans = a + b;
    return {
      subject: 'math', topicId: 'math_operations', grade: 3,
      badge: '➕ Mental Math', title: 'Island Gem Counter',
      prompt: `${who1} found ${a} ${noun} and ${who2} found ${b} ${noun}. How many in total?`,
      options: makeNumericOptions(ans, 20, 1).map(String),
      answer: String(ans),
      hint: 'Break into hundreds, tens, and ones to add easily!',
      why: `${a} + ${b} = ${ans}.`,
    };
  }

  // Grade 2
  const mode = pick(['add', 'sub', 'doubles']);
  if (mode === 'doubles') {
    const a = randInt(4, 9);
    const b = a + pick([1, -1]);
    const ans = a + b;
    return {
      subject: 'math', topicId: 'math_operations', grade: 2,
      badge: '➕ Near Doubles', title: 'Twin Sparkle Shortcut',
      prompt: `Use your Doubles ± 1 trick! What is ${a} + ${b}?`,
      options: makeNumericOptions(ans, 4, 1).map(String),
      answer: String(ans),
      hint: `Double ${a} is ${a + a} — then adjust by 1!`,
      why: `${a} + ${b} = ${ans}! Near-doubles make mental math super fast.`,
    };
  }
  if (mode === 'sub') {
    const noun = pick(['glowing snowflakes', 'red apples', 'rainbow blossoms', 'sapphire crystals', 'cocoa marshmallows', 'pinecones']);
    const a = randInt(28, 82);
    const b = randInt(8, 24);
    const ans = a - b;
    return {
      subject: 'math', topicId: 'math_operations', grade: 2,
      badge: '➖ Number Magic', title: 'Snowball Countdown',
      prompt: `There were ${a} ${noun}. ${b} were used for a spell. How many are left?`,
      options: makeNumericOptions(ans, 6, 0).map(String),
      answer: String(ans),
      hint: 'Jump back by tens first, then ones!',
      why: `${a} − ${b} = ${ans}.`,
    };
  }
  const noun = pick(['stars', 'apples', 'sapphires', 'petals', 'shells', 'acorns', 'snowflakes']);
  const who1 = pick(['Starlight', 'Aurora', 'Maple', 'Sprinkle']);
  const who2 = pick(['Vaani', 'Maya', 'Leo', 'Sam']);
  const a = randInt(14, 49);
  const b = randInt(7, 29);
  const ans = a + b;
  return {
    subject: 'math', topicId: 'math_operations', grade: 2,
    badge: '➕ Make-10 Math', title: 'Rainbow Star Sum',
    prompt: `${who1} collected ${a} ${noun} and ${who2} collected ${b} ${noun}. How many together?`,
    options: makeNumericOptions(ans, 6, 1).map(String),
    answer: String(ans),
    hint: 'Bridge to the next friendly ten first!',
    why: `${a} + ${b} = ${ans}.`,
  };
}

function genMultDiv(g) {
  if (g === 3) {
    const mode = pick(['mult', 'div', 'skip3']);
    if (mode === 'skip3') {
      const step = pick([3, 4, 25, 100]);
      const start = step * randInt(1, 5);
      const seq = [start, start + step, start + step * 2, start + step * 3];
      const ans = start + step * 4;
      return {
        subject: 'math', topicId: 'math_mult_div', grade: 3,
        badge: '✖️ Skip-Counting', title: 'Glacier Stepping Stones',
        prompt: `What comes next when skip-counting by ${step}s? ${seq.join(', ')}, ___`,
        options: makeNumericOptions(ans, step * 2, 0).map(String),
        answer: String(ans),
        hint: `Add ${step} to ${seq[3]}!`,
        why: `${seq[3]} + ${step} = ${ans}!`,
      };
    }
    if (mode === 'div') {
      const groups = randInt(2, 6);
      const perGroup = randInt(3, 8);
      const total = groups * perGroup;
      return {
        subject: 'math', topicId: 'math_mult_div', grade: 3,
        badge: '➗ Equal Sharing', title: 'Berry Muffin Basket',
        prompt: `${total} berry muffins are shared equally among ${groups} friends. How many does each friend get?`,
        options: makeNumericOptions(perGroup, 3, 1).map(String),
        answer: String(perGroup),
        hint: `Think: ${groups} × ? = ${total}`,
        why: `${total} ÷ ${groups} = ${perGroup} muffins each!`,
      };
    }
    const a = randInt(2, 7);
    const b = randInt(3, 8);
    const ans = a * b;
    return {
      subject: 'math', topicId: 'math_mult_div', grade: 3,
      badge: '✖️ Arrays & Groups', title: 'Starlight Apple Crates',
      prompt: `${a} rows with ${b} apples in each row (${a} × ${b}). How many apples altogether?`,
      options: makeNumericOptions(ans, 6, 1).map(String),
      answer: String(ans),
      hint: `Skip-count by ${b}s, ${a} times!`,
      why: `${a} × ${b} = ${ans}!`,
    };
  }

  // Grade 2
  const mode = pick(['skip', 'backskip', 'groups']);
  if (mode === 'backskip') {
    const step = pick([2, 5, 10]);
    const start = step * randInt(6, 10);
    const seq = [start, start - step, start - step * 2, start - step * 3];
    const ans = start - step * 4;
    return {
      subject: 'math', topicId: 'math_mult_div', grade: 2,
      badge: '🔢 Backward Skip-Count', title: 'Countdown Hoofprints',
      prompt: `Count backwards! What comes next? ${seq.join(', ')}, ___`,
      options: makeNumericOptions(ans, step * 2, 0).map(String),
      answer: String(ans),
      hint: `Subtract ${step} from ${seq[3]}!`,
      why: `${seq[3]} − ${step} = ${ans}.`,
    };
  }
  if (mode === 'groups') {
    const groups = randInt(2, 4);
    const size = pick([2, 5]);
    const ans = groups * size;
    return {
      subject: 'math', topicId: 'math_mult_div', grade: 2,
      badge: '🔢 Equal Groups', title: 'Cozy Unicorn Hooves',
      prompt: `${groups} baskets each hold ${size} shiny apples. How many apples in all?`,
      options: makeNumericOptions(ans, 4, 2).map(String),
      answer: String(ans),
      hint: `Add ${Array(groups).fill(size).join(' + ')}!`,
      why: `${groups} equal groups of ${size} make ${ans}!`,
    };
  }
  const step = pick([2, 5, 10]);
  const start = step * randInt(2, 6);
  const seq = [start, start + step, start + step * 2, start + step * 3];
  const ans = start + step * 4;
  return {
    subject: 'math', topicId: 'math_mult_div', grade: 2,
    badge: '🔢 Skip-Counting', title: 'Glowing Hoofprints',
    prompt: `Follow the pattern! What comes next? ${seq.join(', ')}, ___`,
    options: makeNumericOptions(ans, step * 2, 0).map(String),
    answer: String(ans),
    hint: `Count forward by ${step}s!`,
    why: `Adding ${step} each time gives ${ans}.`,
  };
}

function genPatternsEq(g) {
  const mode = pick(g === 3 ? ['dec', 'eq_add', 'eq_sub', 'repeat'] : ['eq_add', 'ineq', 'repeat']);
  if (mode === 'dec') {
    const step = pick([3, 4, 5, 10]);
    const start = step * randInt(7, 12);
    const seq = [start, start - step, start - step * 2, start - step * 3];
    const ans = start - step * 4;
    return {
      subject: 'math', topicId: 'math_patterns_eq', grade: 3,
      badge: '⚖️ Decreasing Pattern', title: 'Melting Snow Ladder',
      prompt: `This pattern SHRINKS by the same amount! What is next? ${seq.join(', ')}, ___`,
      options: makeNumericOptions(ans, step * 2, 0).map(String),
      answer: String(ans),
      hint: `Check how much is subtracted between ${seq[0]} and ${seq[1]}!`,
      why: `The rule is −${step} each time, so ${seq[3]} − ${step} = ${ans}!`,
    };
  }
  if (mode === 'repeat') {
    const palettes = [
      ['⭐', '🌙', '☀️', '🌈'],
      ['🔺', '🔵', '🟡', '🟢'],
      ['🦄', '🌸', '🍎', '🦋'],
      ['❄️', '💎', '🔥', '🌲'],
      ['🎵', '🥁', '🎸', '🎹'],
      ['🐚', '🌊', '🐟', '🦅'],
      ['💜', '🩵', '💛', '🩷'],
      ['🍁', '🍄', '🌰', '🌿'],
    ];
    const pal = shuffle(pick(palettes));
    const [A, B, C] = pal;
    const ruleRoll = Math.random();
    if (ruleRoll < 0.25) {
      const step = pick([2, 3, 4, 5, 6, 10]);
      const start = randInt(1, 15);
      const seq = [start, start + step, start + step * 2, start + step * 3, start + step * 4];
      const dSteps = makeNumericOptions(step, 3, 1);
      const opts = dSteps.map((s) => `Add ${s} each time`);
      return {
        subject: 'math', topicId: 'math_patterns_eq', grade: g,
        badge: '⚖️ Pattern Rule', title: 'Aurora Ribbon Rule',
        prompt: `What is the rule for ${seq.join(', ')}?`,
        options: shuffle(opts), answer: `Add ${step} each time`,
        hint: `Check how much you jump from ${seq[0]} to ${seq[1]}!`,
        why: `Every step jumps up by +${step}!`,
      };
    }
    const core = pick([[A, B], [A, A, B], [A, B, B], [A, B, C]]);
    const seq = [];
    for (let i = 0; i < core.length * 2 + 2; i++) seq.push(core[i % core.length]);
    const askBlank = Math.random() < 0.45;
    if (askBlank) {
      const blankIdx = randInt(core.length, seq.length - 2);
      const ans = seq[blankIdx];
      const shown = seq.map((sym, idx) => (idx === blankIdx ? '___' : sym));
      return {
        subject: 'math', topicId: 'math_patterns_eq', grade: g,
        badge: '⚖️ Patterns', title: 'Missing Pattern Charm',
        prompt: `Which symbol fills the blank? ${shown.join(' ')}`,
        options: shuffle(pal), answer: ans,
        hint: `Find the repeating core (${core.join(' ')}) that starts over!`,
        why: `The pattern core repeats ${core.join(' ')}, so the missing charm is ${ans}!`,
      };
    }
    const nextAns = seq[seq.length - 1];
    const shown = [...seq.slice(0, -1), '___'];
    return {
      subject: 'math', topicId: 'math_patterns_eq', grade: g,
      badge: '⚖️ Patterns', title: 'Aurora Ribbon Rule',
      prompt: `What comes next in the repeating pattern? ${shown.join(' ')}`,
      options: shuffle(pal), answer: nextAns,
      hint: `Find the repeating core (${core.join(' ')}) that starts over!`,
      why: `The core repeats ${core.join(' ')}, so ${nextAns} comes next!`,
    };
  }
  if (mode === 'ineq') {
    const a = randInt(4, 10);
    const b = randInt(3, 9);
    const same = pick([true, false]);
    const right = same ? a + b : a + b + pick([1, 2, -1]);
    return {
      subject: 'math', topicId: 'math_patterns_eq', grade: 2,
      badge: '⚖️ Equal or Not?', title: 'Scale Balance Check',
      prompt: `Are both sides balanced?  ${a} + ${b}  ___  ${right}`,
      options: ['=', '≠'],
      answer: same ? '=' : '≠',
      hint: `First solve ${a} + ${b} = ${a + b}, then compare with ${right}.`,
      why: `${a} + ${b} is ${a + b}, so ${a} + ${b} ${same ? '=' : '≠'} ${right}!`,
    };
  }
  if (mode === 'eq_sub') {
    const sub = randInt(3, 9);
    const ans = randInt(6, 18);
    const start = ans + sub;
    return {
      subject: 'math', topicId: 'math_patterns_eq', grade: 3,
      badge: '⚖️ Balance Scale', title: 'Missing Gem Equation',
      prompt: `What number hides in the box?  ${start} − □ = ${ans}`,
      options: makeNumericOptions(sub, 4, 1).map(String),
      answer: String(sub),
      hint: `Think: ${start} − ${ans} = ?`,
      why: `${start} − ${sub} = ${ans}!`,
    };
  }
  const ans = randInt(3, g === 3 ? 14 : 9);
  const add = randInt(4, g === 3 ? 16 : 10);
  const sum = ans + add;
  return {
    subject: 'math', topicId: 'math_patterns_eq', grade: g,
    badge: '⚖️ Balance Scale', title: 'Crystal Mystery Box',
    prompt: `What number hides in the box?  □ + ${add} = ${sum}`,
    options: makeNumericOptions(ans, 4, 1).map(String),
    answer: String(ans),
    hint: `Think: ${sum} − ${add} = ?`,
    why: `${ans} + ${add} = ${sum}! Both sides balance.`,
  };
}

function genMoney(g, recentRankMap = null) {
  const roll = Math.random();
  const mode = roll < 0.55 ? 'coins' : roll < 0.80 ? 'round_cash' : 'fin_lit';
  if (mode === 'fin_lit') {
    const items = [
      { prompt: 'You earn 50¢ a week and want a $1 (100¢) unicorn sticker. How many weeks of saving?', opts: ['2 weeks', '1 week', '5 weeks', '10 weeks'], ans: '2 weeks', why: '50¢ + 50¢ = 100¢ ($1)!' },
      { prompt: 'Which is the SMARTEST financial choice if you only have $5 for a snowy day?', opts: ['Compare prices & save leftover coins', 'Spend it all before checking prices', 'Lose coins in the snow', 'Buy two broken toys'], ans: 'Compare prices & save leftover coins', why: 'BC financial literacy teaches comparing needs, wants, and saving!' },
      { prompt: 'Which Canadian coin shows a polar bear and is worth $2 (200¢)?', opts: ['Toonie', 'Loonie', 'Quarter', 'Nickel'], ans: 'Toonie', why: 'Loonie = $1 (loon), Toonie = $2 (polar bear)!' },
      { prompt: 'Which Canadian coin shows a caribou and is worth 25¢?', opts: ['Quarter', 'Dime', 'Nickel', 'Loonie'], ans: 'Quarter', why: '4 quarters = 100¢ ($1)!' },
      { prompt: 'Which Canadian coin shows a beaver and is worth 5¢?', opts: ['Nickel', 'Dime', 'Quarter', 'Toonie'], ans: 'Nickel', why: 'A nickel shows a Canadian beaver and equals 5¢!' },
      { prompt: 'Which Canadian coin shows the Bluenose schooner sailboat and is worth 10¢?', opts: ['Dime', 'Nickel', 'Quarter', 'Loonie'], ans: 'Dime', why: 'A dime is our smallest coin, worth 10¢!' },
      { prompt: 'How many quarters (25¢) make exactly $1 (100¢)?', opts: ['4 quarters', '2 quarters', '5 quarters', '10 quarters'], ans: '4 quarters', why: '25¢ + 25¢ + 25¢ + 25¢ = 100¢ ($1)!' },
      { prompt: 'Which item is a NEED rather than a WANT on a chilly BC winter day?', opts: ['A warm winter coat', 'Sparkly unicorn stickers', 'A giant plush dragon', 'Rainbow lip gloss'], ans: 'A warm winter coat', why: 'Needs keep us safe and healthy; wants are fun extras!' },
      { prompt: 'You save 25¢ every day for 4 days. How much have you saved altogether?', opts: ['$1.00 (100¢)', '50¢', '75¢', '$2.00 (200¢)'], ans: '$1.00 (100¢)', why: '4 quarters equal 100¢, which is one loonie ($1)!' },
    ];
    const it = pickLeastRecent(items, (x) => x.prompt, recentRankMap);
    return {
      subject: 'math', topicId: 'math_money', grade: g,
      badge: '🪙 Money Smarts', title: 'Island Cocoa Shop',
      prompt: it.prompt, options: shuffle(it.opts), answer: it.ans,
      hint: 'Think about real Canadian coins and smart saving!',
      why: it.why,
    };
  }
  if (mode === 'round_cash') {
    const dollars = randInt(1, 5);
    const lastDigit = pick([1, 2, 3, 4, 6, 7, 8, 9]);
    const tens = randInt(0, 9);
    const cents = tens * 10 + lastDigit;
    const totalCents = dollars * 100 + cents;
    const roundedCents = Math.round(totalCents / 5) * 5;
    const fmt = (c) => `$${(c / 100).toFixed(2)}`;
    const ans = fmt(roundedCents);
    const optSet = new Set([ans, fmt(totalCents)]);
    const deltas = [-10, -5, 5, 10, 15];
    let guard = 0;
    while (optSet.size < 4 && guard < 40) {
      guard++;
      const cand = roundedCents + pick(deltas);
      if (cand >= 50) optSet.add(fmt(cand));
    }
    return {
      subject: 'math', topicId: 'math_money', grade: g,
      badge: '🪙 Cash Rounding', title: 'No Penny in Canada!',
      prompt: `Canada has no 1¢ penny! Paying CASH, what does ${fmt(totalCents)} round to?`,
      options: shuffle([...optSet]), answer: ans,
      hint: 'Prices ending in 1–2 or 6–7 round down to 0/5; 3–4 or 8–9 round up!',
      why: `${fmt(totalCents)} rounds to the nearest 5¢: ${ans}!`,
    };
  }
  // Procedural Canadian coins (always multiples of 5¢!)
  const quarters = randInt(0, g === 3 ? 3 : 2);
  const dimes = randInt(1, g === 3 ? 4 : 3);
  const nickels = randInt(1, 3);
  const loonies = g === 3 ? pick([0, 1]) : 0;
  const total = loonies * 100 + quarters * 25 + dimes * 10 + nickels * 5;
  const parts = [];
  if (loonies) parts.push(`${loonies} loonie ($1)`);
  if (quarters) parts.push(`${quarters} quarter${quarters > 1 ? 's' : ''} (25¢)`);
  if (dimes) parts.push(`${dimes} dime${dimes > 1 ? 's' : ''} (10¢)`);
  parts.push(`${nickels} nickel${nickels > 1 ? 's' : ''} (5¢)`);
  return {
    subject: 'math', topicId: 'math_money', grade: g,
    badge: '🪙 Canadian Coins', title: 'Cocoa Stand Register',
    prompt: `Count the Canadian coins: ${parts.join(' + ')} = ?`,
    options: makeCoinOptions(total),
    answer: `${total}¢`,
    hint: 'Start counting with the biggest coin first!',
    why: `Total is ${total}¢${total >= 100 ? ` ($${(total / 100).toFixed(2)})` : ''}.`,
  };
}

function genFractions(g, recentRankMap = null) {
  const treats = ['berry pie', 'rainbow cake', 'apple tart', 'cedar waffle', 'snowflake pizza', 'blueberry galette'];
  const itemsNoun = ['apples', 'sapphires', 'stars', 'snowflakes', 'blossoms', 'acorns'];
  const names = ['Vaani', 'Maya', 'Leo', 'Sam', 'Starlight', 'Aurora'];
  const mode = pick(['set_fraction', 'slices_left', 'bank']);
  if (mode === 'set_fraction') {
    const denom = pick(g === 3 ? [2, 3, 4] : [2, 4]);
    const each = randInt(2, g === 3 ? 6 : 4);
    const total = denom * each;
    const noun = pick(itemsNoun);
    return {
      subject: 'math', topicId: 'math_fractions', grade: g,
      badge: '🥧 Fractions of a Set', title: 'Fair Share Basket',
      prompt: `There are ${total} ${noun} in a basket. What is 1/${denom} of the ${noun}?`,
      options: makeNumericOptions(each, 3, 1).map((n) => `${n} ${noun}`),
      answer: `${each} ${noun}`,
      hint: `Share ${total} equally into ${denom} equal groups!`,
      why: `${total} ÷ ${denom} = ${each} ${noun} in each group!`,
    };
  }
  if (mode === 'slices_left') {
    const denom = pick(g === 3 ? [3, 4, 6, 8] : [2, 3, 4]);
    const eaten = randInt(1, denom - 1);
    const left = denom - eaten;
    const treat = pick(treats);
    const who = pick(names);
    const ans = `${left}/${denom}`;
    const optSet = new Set([ans, `${eaten}/${denom}`]);
    for (const cand of [`1/${denom + 1}`, `${Math.min(denom, left + 1)}/${denom + 2}`, `1/${denom}`, `2/${denom + 1}`]) {
      if (optSet.size < 4 && cand !== ans) optSet.add(cand);
    }
    return {
      subject: 'math', topicId: 'math_fractions', grade: g,
      badge: '🥧 Fractions', title: 'Fair Share Bakery',
      prompt: `A ${treat} is cut into ${denom} equal slices. ${who} eats ${eaten}. What fraction is LEFT?`,
      options: shuffle([...optSet]), answer: ans,
      hint: `${denom} slices minus ${eaten} slices leaves ${left} out of ${denom}!`,
      why: `${left} out of ${denom} equal slices left = ${ans}!`,
    };
  }
  const bank = [
    { g: 2, prompt: 'A berry pie is cut into 4 equal quarters. Vaani eats 1 slice. What fraction did she eat?', options: ['1/4', '1/2', '3/4', '1/3'], answer: '1/4', hint: '1 slice out of 4 equal slices!', why: '1 out of 4 equal pieces is one quarter (1/4).' },
    { g: 2, prompt: 'A unicorn toast is cut into 2 equal halves. What fraction is 1 piece?', options: ['1/2', '1/4', '1/3', '2/4'], answer: '1/2', hint: '1 piece out of 2 equal pieces.', why: 'Two equal parts are called halves (1/2 each)!' },
    { g: 2, prompt: 'A rainbow ribbon is split into 3 equal pieces. What fraction is 1 piece?', options: ['1/3', '1/2', '1/4', '2/3'], answer: '1/3', hint: 'Three equal parts = thirds!', why: 'One of three equal pieces is one third (1/3).' },
    { g: 2, prompt: 'Which fraction is EQUAL to 1/2 of the same pie?', options: ['2/4', '1/4', '3/4', '1/3'], answer: '2/4', hint: 'Picture a pie cut into 4 quarters — how many make half?', why: 'Two quarters (2/4) cover the exact same space as one half (1/2)!' },
    { g: 2, prompt: 'If you fold a square paper into 4 equal parts, each part is called a:', options: ['Quarter (1/4)', 'Half (1/2)', 'Third (1/3)', 'Whole'], answer: 'Quarter (1/4)', hint: 'Four equal parts = quarters (or fourths)!', why: 'Each of 4 equal shares is one quarter (1/4).' },
    { g: 2, prompt: 'Two halves (1/2 + 1/2) put back together make:', options: ['1 whole', '2 quarters', '1 third', 'Zero'], answer: '1 whole', hint: 'Both halves complete the entire pie!', why: 'Two equal halves always make 1 whole!' },
    { g: 3, prompt: 'Which slice is BIGGER: 1/2 of a cookie or 1/4 of the same cookie?', options: ['1/2', '1/4', 'Both are equal', 'Neither'], answer: '1/2', hint: 'Fewer equal cuts means BIGGER slices!', why: 'Sharing with 2 gives larger pieces (1/2) than sharing with 4 (1/4).' },
    { g: 3, prompt: 'Which slice is SMALLER: 1/3 of a cake or 1/6 of the same cake?', options: ['1/6', '1/3', 'Both are equal', 'Neither'], answer: '1/6', hint: 'Cutting into more equal pieces makes each slice smaller!', why: '1/6 is smaller than 1/3 because the cake is shared among 6 instead of 3.' },
    { g: 3, prompt: 'Which fraction is equivalent (equal) to 1/2?', options: ['3/6', '2/6', '1/3', '4/6'], answer: '3/6', hint: '3 is exactly half of 6!', why: '3 out of 6 equals 1 half (1/2)!' },
    { g: 3, prompt: 'A pizza is shared equally among 4 friends. How many quarters make the whole pizza?', options: ['4/4', '2/4', '3/4', '1/4'], answer: '4/4', hint: 'All 4 slices together!', why: 'When top and bottom match (4/4), you have 1 whole!' },
  ];
  const pool = bank.filter((b) => b.g <= g);
  const f = pickLeastRecent(pool.length ? pool : bank, (x) => x.prompt, recentRankMap);
  return {
    subject: 'math', topicId: 'math_fractions', grade: f.g,
    badge: '🥧 Fractions', title: 'Fair Share Bakery',
    prompt: f.prompt, options: shuffle(f.options), answer: f.answer, hint: f.hint, why: f.why,
  };
}

function genTimeMeasure(g, recentRankMap = null) {
  const mode = pick(g === 3 ? ['clock_read', 'perimeter', 'elapsed', 'weeks', 'bank'] : ['clock_read', 'weeks', 'bank']);
  if (mode === 'clock_read') {
    const hr = randInt(1, 11);
    const min = pick(g === 3 ? [0, 15, 30, 45] : [0, 30]);
    const minStr = min === 0 ? '00' : String(min);
    const handMap = { 0: '12', 15: '3', 30: '6', 45: '9' };
    const ans = `${hr}:${minStr}`;
    const opts = new Set([ans, `${hr + 1}:${minStr}`]);
    opts.add(`${hr}:${min === 30 ? '00' : '30'}`);
    opts.add(`${hr === 12 ? 1 : (min === 15 ? 3 : min === 45 ? 9 : 6)}:${min === 0 ? '30' : '15'}`);
    const optArr = [...opts].slice(0, 4);
    while (optArr.length < 4) optArr.push(`${randInt(1, 12)}:00`);
    return {
      subject: 'math', topicId: 'math_time_measure', grade: g,
      badge: '⏰ Reading Clocks', title: 'Cabin Clock Tower',
      prompt: `The minute hand points straight at ${handMap[min]} and the hour hand is ${min === 0 ? `right on ${hr}` : `past ${hr}`}. What time is it?`,
      options: shuffle([...new Set(optArr)].slice(0, 4)), answer: ans,
      hint: 'Each big number on the clock counts 5 minutes!',
      why: `Minute hand at ${handMap[min]} means :${minStr}, so the time is ${ans}!`,
    };
  }
  if (mode === 'weeks') {
    const wks = randInt(2, 6);
    const ans = wks * 7;
    return {
      subject: 'math', topicId: 'math_time_measure', grade: g,
      badge: '⏰ Calendars', title: 'Island Calendar Count',
      prompt: `How many days are in ${wks} full weeks?`,
      options: makeNumericOptions(ans, 7, 7).map((d) => `${d} days`),
      answer: `${ans} days`,
      hint: `1 week has 7 days — count by 7s, ${wks} times!`,
      why: `${wks} × 7 = ${ans} days!`,
    };
  }
  if (mode === 'perimeter') {
    const w = randInt(3, 12);
    const h = randInt(3, 10);
    const per = 2 * (w + h);
    const shape = w === h ? `square` : `rectangle`;
    const desc = w === h ? `sides that are ${w} m long` : `length ${w} m and width ${h} m`;
    return {
      subject: 'math', topicId: 'math_time_measure', grade: 3,
      badge: '📏 Perimeter', title: 'Stable Fence Builder',
      prompt: `A ${shape} garden has ${desc}. What is its PERIMETER (all 4 sides around)?`,
      options: makeNumericOptions(per, 6, 4).map((m) => `${m} m`),
      answer: `${per} m`,
      hint: w === h ? `Add all 4 sides: ${w} + ${w} + ${w} + ${w}!` : `Add all 4 sides: ${w} + ${h} + ${w} + ${h}!`,
      why: `Perimeter = ${per} m!`,
    };
  }
  if (mode === 'elapsed') {
    const hr = randInt(1, 9);
    const startMin = pick([0, 15, 30]);
    const dur = pick([15, 30, 45]);
    const endTotal = hr * 60 + startMin + dur;
    const endHr = Math.floor(endTotal / 60);
    const endMin = endTotal % 60;
    const fmt = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
    const ans = fmt(endHr, endMin);
    const wrongSet = new Set([ans]);
    for (const off of [15, -15, 30, 60]) {
      const t = endTotal + off;
      wrongSet.add(fmt(Math.floor(t / 60), t % 60));
    }
    return {
      subject: 'math', topicId: 'math_time_measure', grade: 3,
      badge: '⏰ Elapsed Time', title: 'Quest Timer Check',
      prompt: `Reading time starts at ${fmt(hr, startMin)} and lasts ${dur} minutes. When does it end?`,
      options: shuffle([...wrongSet].slice(0, 4)), answer: ans,
      hint: `Add ${dur} minutes to :${String(startMin).padStart(2, '0')}!`,
      why: `${fmt(hr, startMin)} + ${dur} min = ${ans}!`,
    };
  }
  const bank = [
    { g: 2, prompt: 'Which metric unit is BEST to measure the length of a pencil?', options: ['centimetres (cm)', 'kilometres (km)', 'litres (L)', 'kilograms (kg)'], answer: 'centimetres (cm)', hint: 'A pencil is smaller than a metre stick!', why: 'Small lengths use centimetres (cm).' },
    { g: 2, prompt: 'Which metric unit measures how tall a cedar cabin door is?', options: ['metres (m)', 'grams (g)', 'millilitres (mL)', 'minutes'], answer: 'metres (m)', hint: 'Doors are taller than 100 cm!', why: 'A typical door is about 2 metres (m) tall.' },
    { g: 2, prompt: 'How many months are in 1 full year?', options: ['12 months', '10 months', '7 months', '24 months'], answer: '12 months', hint: 'Count from January to December!', why: 'Every year has 12 months!' },
    { g: 2, prompt: 'How many centimetres (cm) make 1 full metre (m)?', options: ['100 cm', '10 cm', '50 cm', '1,000 cm'], answer: '100 cm', hint: '"Cent" means 100 (like 100 cents in a dollar)!', why: '1 m = 100 cm!' },
    { g: 3, prompt: 'Which metric unit is BEST to measure a bottle of hot cocoa?', options: ['millilitres (mL) or litres (L)', 'metres (m)', 'grams (g)', 'minutes'], answer: 'millilitres (mL) or litres (L)', hint: 'Liquids are measured in capacity units!', why: 'Capacity uses mL and L (1,000 mL = 1 L).' },
    { g: 3, prompt: 'Which unit measures the mass of a heavy winter backpack?', options: ['kilograms (kg)', 'centimetres (cm)', 'litres (L)', 'hours'], answer: 'kilograms (kg)', hint: 'Heavy masses use kg (1,000 g = 1 kg)!', why: 'Mass uses grams (g) and kilograms (kg).' },
    { g: 3, prompt: 'Which metric unit measures a long ferry trip between Vancouver and Victoria?', options: ['kilometres (km)', 'centimetres (cm)', 'grams (g)', 'millilitres (mL)'], answer: 'kilometres (km)', hint: 'Long travel distances use km!', why: '1,000 metres = 1 kilometre (km).' },
    { g: 3, prompt: 'How many grams (g) make 1 kilogram (kg)?', options: ['1,000 g', '100 g', '10 g', '500 g'], answer: '1,000 g', hint: '"Kilo" always means one thousand!', why: '1 kg = 1,000 g!' },
  ];
  const pool = bank.filter((b) => b.g <= g);
  const q = pickLeastRecent(pool.length ? pool : bank, (x) => x.prompt, recentRankMap);
  return {
    subject: 'math', topicId: 'math_time_measure', grade: q.g,
    badge: '⏰ Time & Metric', title: 'Cabin Ruler & Clock',
    prompt: q.prompt, options: shuffle(q.options), answer: q.answer, hint: q.hint, why: q.why,
  };
}

function genShapesData(g, recentRankMap = null) {
  const mode = pick(['pictograph', 'bar_graph', 'probability', 'bank']);
  if (mode === 'pictograph') {
    const scale = pick(g === 3 ? [2, 5, 10] : [2, 5]);
    const count = randInt(2, 6);
    const ans = count * scale;
    const sym = pick(['⭐', '🍎', '🌸', '💎']);
    const who = pick(['Vaani', 'Maya', 'Leo', 'Starlight']);
    const itemWord = pick(['books', 'apples', 'flowers', 'sapphires']);
    return {
      subject: 'math', topicId: 'math_shapes_data', grade: g,
      badge: '📊 Pictographs', title: 'Crystal Chart Reader',
      prompt: `A pictograph shows 1 ${sym} = ${scale} ${itemWord}. If ${who} has ${sym.repeat(count)}, how many ${itemWord} altogether?`,
      options: makeNumericOptions(ans, scale * 2, scale).map((n) => `${n} ${itemWord}`),
      answer: `${ans} ${itemWord}`,
      hint: `Skip-count by ${scale}s, ${count} times!`,
      why: `${count} × ${scale} = ${ans} ${itemWord}!`,
    };
  }
  if (mode === 'bar_graph') {
    const subjects = shuffle(['Math', 'Science', 'Art', 'Reading', 'Music', 'Sports']).slice(0, 3);
    const v1 = randInt(6, 15);
    const v2 = randInt(2, v1 - 1);
    const v3 = randInt(3, 12);
    const diff = v1 - v2;
    return {
      subject: 'math', topicId: 'math_shapes_data', grade: g,
      badge: '📊 Bar Graphs', title: 'Island Survey Graph',
      prompt: `On a bar graph, ${subjects[0]} = ${v1} votes, ${subjects[1]} = ${v2} votes, ${subjects[2]} = ${v3} votes. How many MORE votes for ${subjects[0]} than ${subjects[1]}?`,
      options: makeNumericOptions(diff, 4, 1).map((n) => `${n} more`),
      answer: `${diff} more`,
      hint: `Subtract ${subjects[1]} (${v2}) from ${subjects[0]} (${v1})!`,
      why: `${v1} − ${v2} = ${diff} more votes for ${subjects[0]}!`,
    };
  }
  if (mode === 'probability') {
    const colA = pick(['pink', 'blue', 'purple', 'gold']);
    const colB = pick(['red', 'green', 'silver', 'teal'].filter((c) => c !== colA));
    const scenario = pick(['impossible', 'certain', 'likely', 'equal']);
    if (scenario === 'impossible') {
      const n = randInt(5, 10);
      return {
        subject: 'math', topicId: 'math_shapes_data', grade: g,
        badge: '🎲 Likelihood', title: 'Magic Marble Bag',
        prompt: `A bag has ${n} ${colA} marbles and 0 ${colB} marbles. Picking a ${colB} marble is:`,
        options: ['Impossible', 'Certain', 'Likely', 'Equally likely'],
        answer: 'Impossible',
        hint: `Are there ANY ${colB} marbles in the bag?`,
        why: `With 0 ${colB} marbles, picking ${colB} is IMPOSSIBLE!`,
      };
    }
    if (scenario === 'certain') {
      const n = randInt(4, 9);
      return {
        subject: 'math', topicId: 'math_shapes_data', grade: g,
        badge: '🎲 Likelihood', title: 'Magic Marble Bag',
        prompt: `A bag has ${n} ${colA} gems and NOTHING else. Picking a ${colA} gem is:`,
        options: ['Certain', 'Impossible', 'Unlikely', 'Equally likely'],
        answer: 'Certain',
        hint: 'Every single gem inside is the same colour!',
        why: `Because 100% of the gems are ${colA}, picking ${colA} is CERTAIN!`,
      };
    }
    if (scenario === 'equal') {
      const n = randInt(3, 6);
      return {
        subject: 'math', topicId: 'math_shapes_data', grade: g,
        badge: '🎲 Likelihood', title: 'Magic Marble Bag',
        prompt: `A bag has ${n} ${colA} stars and ${n} ${colB} stars. Picking ${colA} or ${colB} is:`,
        options: ['Equally likely', 'Impossible', 'Certain', 'Never possible'],
        answer: 'Equally likely',
        hint: 'Compare the counts — are they the exact same?',
        why: `With ${n} of each, both colours are EQUALLY LIKELY!`,
      };
    }
    const big = randInt(7, 12);
    return {
      subject: 'math', topicId: 'math_shapes_data', grade: g,
      badge: '🎲 Likelihood', title: 'Magic Marble Bag',
      prompt: `A jar has ${big} ${colA} gems and 1 ${colB} gem. Pulling a ${colA} gem is:`,
      options: ['More likely', 'Impossible', 'Less likely', 'Equally likely'],
      answer: 'More likely',
      hint: `There are way more ${colA} gems than ${colB} gems!`,
      why: `${big} out of ${big + 1} are ${colA}, so ${colA} is MORE likely!`,
    };
  }
  const bank = [
    { g: 2, prompt: 'How many sides and vertices (corners) does a hexagon have?', options: ['6 sides & 6 corners', '5 sides & 5 corners', '8 sides & 8 corners', '4 sides & 4 corners'], answer: '6 sides & 6 corners', hint: 'Think of a honeycomb cell — "hex" means 6!', why: 'A hexagon has 6 sides and 6 vertices!' },
    { g: 2, prompt: 'How many sides does a pentagon have?', options: ['5 sides', '4 sides', '6 sides', '8 sides'], answer: '5 sides', hint: 'A pentagon has one more side than a square!', why: 'Pentagons have 5 straight sides and 5 vertices!' },
    { g: 2, prompt: 'How many sides does an octagon (like a STOP sign) have?', options: ['8 sides', '6 sides', '5 sides', '10 sides'], answer: '8 sides', hint: '"Octo" means 8 (like an octopus)!', why: 'Every octagon has 8 sides and 8 corners!' },
    { g: 2, prompt: 'Which 3D solid rolls easily AND has 2 flat circular faces?', options: ['Cylinder', 'Cube', 'Pyramid', 'Cone'], answer: 'Cylinder', hint: 'Think of a soup can!', why: 'A cylinder has 2 round flat ends and a curved side.' },
    { g: 2, prompt: 'Which 3D solid has 1 flat circular base and 1 pointy tip (like a party hat)?', options: ['Cone', 'Cube', 'Sphere', 'Cylinder'], answer: 'Cone', hint: 'Picture an ice-cream cone!', why: 'A cone has 1 flat circle base and 1 curved face meeting at an apex.' },
    { g: 3, prompt: 'How many flat faces does a cube have?', options: ['6 faces', '4 faces', '8 faces', '12 faces'], answer: '6 faces', hint: 'Picture a board-game die numbered 1 to 6!', why: 'Every cube has 6 square faces, 12 edges, and 8 vertices.' },
    { g: 3, prompt: 'How many edges does a cube have?', options: ['12 edges', '6 edges', '8 edges', '4 edges'], answer: '12 edges', hint: '4 on top, 4 on bottom, and 4 standing straight up!', why: 'A cube has 6 faces, 8 vertices, and 12 edges.' },
    { g: 3, prompt: 'How many vertices (corners) does a cube have?', options: ['8 vertices', '6 vertices', '12 vertices', '4 vertices'], answer: '8 vertices', hint: '4 corners on the top face + 4 on the bottom!', why: 'A cube has 8 corners (vertices)!' },
    { g: 3, prompt: 'A square-based pyramid has how many triangular sides?', options: ['4 triangles', '3 triangles', '5 triangles', '6 triangles'], answer: '4 triangles', hint: 'One triangle rises from each edge of the square base!', why: 'A square has 4 edges, so 4 triangle faces meet at the tip!' },
    { g: 3, prompt: 'A triangle-based prism (like a camping tent) has how many flat faces total?', options: ['5 faces', '3 faces', '6 faces', '4 faces'], answer: '5 faces', hint: '2 triangle ends + 3 rectangle sides!', why: '2 + 3 = 5 flat faces on a triangular prism!' },
  ];
  const pool = bank.filter((b) => b.g <= g);
  const q = pickLeastRecent(pool.length ? pool : bank, (x) => x.prompt, recentRankMap);
  return {
    subject: 'math', topicId: 'math_shapes_data', grade: q.g,
    badge: '📐 Shapes & Data', title: 'Crystal Geometry Lab',
    prompt: q.prompt, options: shuffle(q.options), answer: q.answer, hint: q.hint, why: q.why,
  };
}

export const MATH_GENERATORS = {
  math_place_value: genPlaceValue,
  math_operations: genOperations,
  math_mult_div: genMultDiv,
  math_patterns_eq: genPatternsEq,
  math_money: genMoney,
  math_fractions: genFractions,
  math_time_measure: genTimeMeasure,
  math_shapes_data: genShapesData,
};
