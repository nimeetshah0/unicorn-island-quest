/* =====================================================================
   BC Grade 2 & Grade 3 Mathematics — 8 Full Curriculum Units
   Procedural generators: Canadian spelling, metric units, NO 1¢ penny!
   ===================================================================== */

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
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
      return {
        subject: 'math', topicId: 'math_place_value', grade: 3,
        badge: '🧱 Place Value', title: 'Expanded Gem Code',
        prompt: `What number is ${h * 100} + ${t * 10} + ${o}?`,
        options: shuffle([String(total), String(h * 100 + o * 10 + t), String(t * 100 + h * 10 + o), String(total + 10)]),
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
  return {
    subject: 'math', topicId: 'math_place_value', grade: 2,
    badge: '🧱 Tens & Ones', title: 'Starlight Bundles',
    prompt: `${tens} bundles of 10 acorns + ${ones} single acorns = ?`,
    options: shuffle([String(num), String(ones * 10 + tens), String(num + 10), String(tens + ones)]),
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
    const a = randInt(125, 460);
    const b = randInt(110, 320);
    const ans = a + b;
    return {
      subject: 'math', topicId: 'math_operations', grade: 3,
      badge: '➕ Mental Math', title: 'Island Gem Counter',
      prompt: `You found ${a} gems in Meadow and ${b} gems near the waterfall. How many in total?`,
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
    const a = randInt(28, 82);
    const b = randInt(8, 24);
    const ans = a - b;
    return {
      subject: 'math', topicId: 'math_operations', grade: 2,
      badge: '➖ Number Magic', title: 'Snowball Countdown',
      prompt: `There were ${a} glowing snowflakes. ${b} melted in the sunbeam. How many are left?`,
      options: makeNumericOptions(ans, 6, 0).map(String),
      answer: String(ans),
      hint: 'Jump back by tens first, then ones!',
      why: `${a} − ${b} = ${ans}.`,
    };
  }
  const a = randInt(14, 49);
  const b = randInt(7, 29);
  const ans = a + b;
  return {
    subject: 'math', topicId: 'math_operations', grade: 2,
    badge: '➕ Make-10 Math', title: 'Rainbow Star Sum',
    prompt: `Starlight collected ${a} stars and Vaani collected ${b} stars. How many together?`,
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
    const bank = [
      { prompt: 'What comes next in the repeating pattern? ⭐ 🌙 🌙 ⭐ 🌙 🌙 ⭐ ___', opts: ['🌙', '⭐', '☀️', '🌈'], ans: '🌙', why: 'The core repeats: Star, Moon, Moon!' },
      { prompt: 'Which shape fills the blank? 🔺 🔵 🟡 🔺 🔵 ___ 🔺 🔵 🟡', opts: ['🟡', '🔺', '🔵', '🟢'], ans: '🟡', why: 'The pattern core is Triangle, Blue Circle, Yellow Circle.' },
      { prompt: 'What is the rule for 4, 8, 12, 16, 20?', opts: ['Add 4 each time', 'Add 2 each time', 'Subtract 4', 'Add 5 each time'], ans: 'Add 4 each time', why: 'Every step jumps up by +4!' },
    ];
    const it = pick(bank);
    return {
      subject: 'math', topicId: 'math_patterns_eq', grade: g,
      badge: '⚖️ Patterns', title: 'Aurora Ribbon Rule',
      prompt: it.prompt, options: shuffle(it.opts), answer: it.ans,
      hint: 'Find the repeating part (the core) that starts over!',
      why: it.why,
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

function genMoney(g) {
  const mode = pick(['coins', 'fin_lit', 'round_cash']);
  if (mode === 'fin_lit') {
    const items = [
      { prompt: 'You earn 50¢ a week and want a $1 (100¢) unicorn sticker. How many weeks of saving?', opts: ['2 weeks', '1 week', '5 weeks', '10 weeks'], ans: '2 weeks', why: '50¢ + 50¢ = 100¢ ($1)!' },
      { prompt: 'Which is the SMARTEST financial choice if you only have $5 for a snowy day?', opts: ['Compare prices & save leftover coins', 'Spend it all before checking prices', 'Lose coins in the snow', 'Buy two broken toys'], ans: 'Compare prices & save leftover coins', why: 'BC financial literacy teaches comparing needs, wants, and saving!' },
      { prompt: 'Which Canadian coin shows a polar bear and is worth $2 (200¢)?', opts: ['Toonie', 'Loonie', 'Quarter', 'Nickel'], ans: 'Toonie', why: 'Loonie = $1 (loon), Toonie = $2 (polar bear)!' },
      { prompt: 'Which Canadian coin shows a caribou and is worth 25¢?', opts: ['Quarter', 'Dime', 'Nickel', 'Loonie'], ans: 'Quarter', why: '4 quarters = 100¢ ($1)!' },
    ];
    const it = pick(items);
    return {
      subject: 'math', topicId: 'math_money', grade: g,
      badge: '🪙 Money Smarts', title: 'Island Cocoa Shop',
      prompt: it.prompt, options: shuffle(it.opts), answer: it.ans,
      hint: 'Think about real Canadian coins and smart saving!',
      why: it.why,
    };
  }
  if (mode === 'round_cash') {
    const cases = [
      { p: 'Canada has no 1¢ penny! Paying CASH, what does $1.02 round to?', ans: '$1.00', opts: ['$1.00', '$1.05', '$1.10', '$1.02'], why: 'Prices ending in 1¢ or 2¢ round down to the nearest 5¢ ($1.00).' },
      { p: 'Paying CASH in Canada, what does $1.03 round to?', ans: '$1.05', opts: ['$1.05', '$1.00', '$1.10', '$1.03'], why: 'Prices ending in 3¢ or 4¢ round up to the nearest 5¢ ($1.05)!' },
      { p: 'Paying CASH in Canada, what does $2.98 round to?', ans: '$3.00', opts: ['$3.00', '$2.95', '$2.90', '$2.98'], why: 'Prices ending in 8¢ or 9¢ round up to the next 10¢ ($3.00)!' },
    ];
    const c = pick(cases);
    return {
      subject: 'math', topicId: 'math_money', grade: g,
      badge: '🪙 Cash Rounding', title: 'No Penny in Canada!',
      prompt: c.p, options: shuffle(c.opts), answer: c.ans,
      hint: 'Canada rounds cash totals to the nearest 5¢ (nickel)!',
      why: c.why,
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

function genFractions(g) {
  const bank = [
    { g: 2, prompt: 'A berry pie is cut into 4 equal quarters. Vaani eats 1 slice. What fraction did she eat?', options: ['1/4', '1/2', '3/4', '1/3'], answer: '1/4', hint: '1 slice out of 4 equal slices!', why: '1 out of 4 equal pieces is one quarter (1/4).' },
    { g: 2, prompt: 'A unicorn toast is cut into 2 equal halves. What fraction is 1 piece?', options: ['1/2', '1/4', '1/3', '2/4'], answer: '1/2', hint: '1 piece out of 2 equal pieces.', why: 'Two equal parts are called halves (1/2 each)!' },
    { g: 2, prompt: 'A rainbow ribbon is split into 3 equal pieces. What fraction is 1 piece?', options: ['1/3', '1/2', '1/4', '2/3'], answer: '1/3', hint: 'Three equal parts = thirds!', why: 'One of three equal pieces is one third (1/3).' },
    { g: 2, prompt: 'Which fraction is EQUAL to 1/2 of the same pie?', options: ['2/4', '1/4', '3/4', '1/3'], answer: '2/4', hint: 'Picture a pie cut into 4 quarters — how many make half?', why: 'Two quarters (2/4) cover the exact same space as one half (1/2)!' },
    { g: 3, prompt: 'Which slice is BIGGER: 1/2 of a cookie or 1/4 of the same cookie?', options: ['1/2', '1/4', 'Both are equal', 'Neither'], answer: '1/2', hint: 'Fewer equal cuts means BIGGER slices!', why: 'Sharing with 2 gives larger pieces (1/2) than sharing with 4 (1/4).' },
    { g: 3, prompt: 'There are 8 apples in a basket. What is 1/2 of the apples?', options: ['4 apples', '2 apples', '6 apples', '8 apples'], answer: '4 apples', hint: 'Split 8 apples into 2 equal groups!', why: 'Half of 8 is 4 apples.' },
    { g: 3, prompt: 'There are 12 snowflakes. What is 1/4 of them?', options: ['3 snowflakes', '4 snowflakes', '6 snowflakes', '2 snowflakes'], answer: '3 snowflakes', hint: 'Share 12 equally into 4 groups!', why: '12 ÷ 4 = 3 snowflakes in each quarter!' },
    { g: 3, prompt: 'A pizza has 4 slices. Vaani ate 3. What fraction is LEFT?', options: ['1/4', '3/4', '1/2', '2/3'], answer: '1/4', hint: '4 slices minus 3 slices leaves 1 slice out of 4!', why: '1 out of 4 slices left = 1/4!' },
  ];
  const pool = bank.filter((b) => b.g <= g);
  const f = pick(pool.length ? pool : bank);
  return {
    subject: 'math', topicId: 'math_fractions', grade: f.g,
    badge: '🥧 Fractions', title: 'Fair Share Bakery',
    prompt: f.prompt, options: shuffle(f.options), answer: f.answer, hint: f.hint, why: f.why,
  };
}

function genTimeMeasure(g) {
  const bank = [
    { g: 2, prompt: 'Which metric unit is BEST to measure the length of a pencil?', options: ['centimetres (cm)', 'kilometres (km)', 'litres (L)', 'kilograms (kg)'], answer: 'centimetres (cm)', hint: 'A pencil is smaller than a metre stick!', why: 'Small lengths use centimetres (cm).' },
    { g: 2, prompt: 'The minute hand points straight at 6 and the hour hand is halfway between 3 and 4. What time is it?', options: ['3:30', '6:15', '3:00', '4:30'], answer: '3:30', hint: 'The 6 means half past (30 minutes)!', why: 'Half past 3 is 3:30!' },
    { g: 2, prompt: 'How many days are in 2 full weeks?', options: ['14 days', '10 days', '7 days', '21 days'], answer: '14 days', hint: '1 week has 7 days — double it!', why: '7 + 7 = 14 days!' },
    { g: 2, prompt: 'Which metric unit measures how tall a cedar cabin door is?', options: ['metres (m)', 'grams (g)', 'millilitres (mL)', 'minutes'], answer: 'metres (m)', hint: 'Doors are taller than 100 cm!', why: 'A typical door is about 2 metres (m) tall.' },
    { g: 3, prompt: 'A square garden has sides that are 5 m long. What is its PERIMETER (all 4 sides around)?', options: ['20 m', '10 m', '25 m', '15 m'], answer: '20 m', hint: 'Add all 4 sides: 5 + 5 + 5 + 5!', why: 'Perimeter = 4 × 5 m = 20 m.' },
    { g: 3, prompt: 'Which metric unit is BEST to measure a bottle of hot cocoa?', options: ['millilitres (mL) or litres (L)', 'metres (m)', 'grams (g)', 'minutes'], answer: 'millilitres (mL) or litres (L)', hint: 'Liquids are measured in capacity units!', why: 'Capacity uses mL and L (1,000 mL = 1 L).' },
    { g: 3, prompt: 'Which unit measures the mass of a heavy winter backpack?', options: ['kilograms (kg)', 'centimetres (cm)', 'litres (L)', 'hours'], answer: 'kilograms (kg)', hint: 'Heavy masses use kg (1,000 g = 1 kg)!', why: 'Mass uses grams (g) and kilograms (kg).' },
    { g: 3, prompt: 'Reading time starts at 4:15 and lasts 30 minutes. When does it end?', options: ['4:45', '4:30', '5:00', '5:15'], answer: '4:45', hint: 'Add 30 minutes to 15 minutes!', why: '15 + 30 = 45 minutes → 4:45!' },
  ];
  const pool = bank.filter((b) => b.g <= g);
  const q = pick(pool.length ? pool : bank);
  return {
    subject: 'math', topicId: 'math_time_measure', grade: q.g,
    badge: '⏰ Time & Metric', title: 'Cabin Ruler & Clock',
    prompt: q.prompt, options: shuffle(q.options), answer: q.answer, hint: q.hint, why: q.why,
  };
}

function genShapesData(g) {
  const bank = [
    { g: 2, prompt: 'How many sides and vertices (corners) does a hexagon have?', options: ['6 sides & 6 corners', '5 sides & 5 corners', '8 sides & 8 corners', '4 sides & 4 corners'], answer: '6 sides & 6 corners', hint: 'Think of a honeycomb cell — "hex" means 6!', why: 'A hexagon has 6 sides and 6 vertices!' },
    { g: 2, prompt: 'A bag has 8 blue marbles and 0 red marbles. Picking a red marble is:', options: ['Impossible', 'Certain', 'Likely', 'Equally likely'], answer: 'Impossible', hint: 'Are there ANY red marbles in the bag?', why: 'With 0 red marbles, picking red is IMPOSSIBLE!' },
    { g: 2, prompt: 'A pictograph shows 1 ⭐ = 2 books. If Vaani has ⭐⭐⭐, how many books did she read?', options: ['6 books', '3 books', '4 books', '8 books'], answer: '6 books', hint: 'Skip-count by 2s three times!', why: '3 × 2 = 6 books!' },
    { g: 2, prompt: 'Which 3D solid rolls easily AND has 2 flat circular faces?', options: ['Cylinder', 'Cube', 'Pyramid', 'Cone'], answer: 'Cylinder', hint: 'Think of a soup can!', why: 'A cylinder has 2 round flat ends and a curved side.' },
    { g: 3, prompt: 'How many flat faces does a cube have?', options: ['6 faces', '4 faces', '8 faces', '12 faces'], answer: '6 faces', hint: 'Picture a board-game die numbered 1 to 6!', why: 'Every cube has 6 square faces, 12 edges, and 8 vertices.' },
    { g: 3, prompt: 'On a bar graph, Math = 7 votes, Science = 9 votes, Art = 5 votes. How many more votes for Science than Art?', options: ['4 more votes', '2 more votes', '3 more votes', '14 more votes'], answer: '4 more votes', hint: 'Subtract Art (5) from Science (9)!', why: '9 − 5 = 4 more votes for Science!' },
    { g: 3, prompt: 'A jar has 7 pink gems and 1 blue gem. Pulling a pink gem is:', options: ['More likely', 'Impossible', 'Less likely', 'Unlikely'], answer: 'More likely', hint: 'There are way more pink gems than blue!', why: '7 out of 8 are pink, so pink is MORE likely!' },
    { g: 3, prompt: 'A square-based pyramid has how many triangular sides?', options: ['4 triangles', '3 triangles', '5 triangles', '6 triangles'], answer: '4 triangles', hint: 'One triangle rises from each edge of the square base!', why: 'A square has 4 edges, so 4 triangle faces meet at the tip!' },
  ];
  const pool = bank.filter((b) => b.g <= g);
  const q = pick(pool.length ? pool : bank);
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
