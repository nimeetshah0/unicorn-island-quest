/* =====================================================================
   Unicorn Island 3D — Full BC Grade 2 & Grade 3 Curriculum Hub
   6 Official BC Pillars · 31 Curriculum Units · Anti-Repeat Adaptive Engine
   ===================================================================== */

import { MATH_TOPICS, MATH_BANKS, MATH_GENERATORS } from './curriculum/math.js';
import { ELA_TOPICS, ELA_DATA, getElaQuest } from './curriculum/ela.js';
import { SCIENCE_TOPICS, SCIENCE_DATA, getScienceQuest } from './curriculum/science.js';
import {
  SOCIAL_APPLIED_TOPICS,
  SOCIAL_APPLIED_DATA,
  getSocialAppliedQuest,
} from './curriculum/socialAndApplied.js';

export { MATH_BANKS, ELA_DATA, SCIENCE_DATA, SOCIAL_APPLIED_DATA };

export const CURRICULUM_PILLARS = [
  { id: 'math', emoji: '🔢', label: 'Math', fullLabel: 'Mathematics', biomeId: 'meadow', color: '#f59e0b' },
  { id: 'word', emoji: '📖', label: 'ELA', fullLabel: 'English Language Arts', biomeId: 'woods', color: '#10b981' },
  { id: 'science', emoji: '🔬', label: 'Science', fullLabel: 'Science', biomeId: 'glacier', color: '#38bdf8' },
  { id: 'world', emoji: '🌎', label: 'Social', fullLabel: 'Social Studies', biomeId: 'summit', color: '#ec4899' },
  { id: 'adst', emoji: '🛠️', label: 'ADST', fullLabel: 'ADST & Coding', biomeId: 'tinker', color: '#f97316' },
  { id: 'artsPhe', emoji: '🎨', label: 'Arts/PHE', fullLabel: 'Arts, PHE & Career', biomeId: 'glade', color: '#14b8a6' },
];

export const CURRICULUM_TOPICS = [
  ...MATH_TOPICS,
  ...ELA_TOPICS,
  ...SCIENCE_TOPICS,
  ...SOCIAL_APPLIED_TOPICS,
];

const TOPIC_MAP = new Map(CURRICULUM_TOPICS.map((t) => [t.id, t]));
const TOPICS_BY_SUBJECT = new Map();
for (const p of CURRICULUM_PILLARS) {
  TOPICS_BY_SUBJECT.set(
    p.id,
    CURRICULUM_TOPICS.filter((t) => t.subject === p.id)
  );
}

export function getTopicById(topicId) {
  return TOPIC_MAP.get(topicId) || null;
}

export function getTopicsForSubject(subject) {
  return TOPICS_BY_SUBJECT.get(subject) || [];
}

// Keep a rolling memory of the last 400 asked prompts so kids don't get repeats
const RECENT_PROMPTS = [];
const MAX_RECENT = 400;
const lastTopicBySubject = new Map();

function buildRecentRankMap(seenPrompts = null) {
  const map = new Map();
  let rank = 0;
  if (Array.isArray(seenPrompts)) {
    for (let i = 0; i < seenPrompts.length; i++) {
      const p = seenPrompts[i];
      if (typeof p === 'string' && p) {
        map.delete(p);
        map.set(p, rank++);
      }
    }
  }
  for (let i = 0; i < RECENT_PROMPTS.length; i++) {
    const p = RECENT_PROMPTS[i];
    if (typeof p === 'string' && p) {
      map.delete(p);
      map.set(p, rank++);
    }
  }
  return map;
}

export function pickLeastRecent(items, getKey, recentRankMap = null) {
  if (!Array.isArray(items) || items.length === 0) return null;
  if (!recentRankMap || recentRankMap.size === 0) {
    return items[Math.floor(Math.random() * items.length)];
  }
  const unseen = items.filter((it) => !recentRankMap.has(getKey(it)));
  if (unseen.length > 0) {
    return unseen[Math.floor(Math.random() * unseen.length)];
  }
  const sorted = [...items].sort(
    (a, b) => (recentRankMap.get(getKey(a)) ?? -1) - (recentRankMap.get(getKey(b)) ?? -1)
  );
  const poolSize = Math.max(1, Math.min(2, Math.ceil(sorted.length * 0.25)));
  return sorted[Math.floor(Math.random() * poolSize)];
}

function getOrderedTopics(subject, topicStats = null) {
  const list = getTopicsForSubject(subject);
  if (!list.length) return [CURRICULUM_TOPICS[0]];
  const lastId = lastTopicBySubject.get(subject) || null;
  const stats = topicStats && typeof topicStats === 'object' ? topicStats : {};

  // Shuffle first for variety within same mastery tier
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.sort((a, b) => {
    // Avoid repeating the exact same topic back-to-back when alternatives exist
    const aLast = list.length > 1 && a.id === lastId ? 1 : 0;
    const bLast = list.length > 1 && b.id === lastId ? 1 : 0;
    if (aLast !== bLast) return aLast - bLast;

    // Prefer unmastered (< 3 solved) over mastered topics
    const aCount = stats[a.id] || 0;
    const bCount = stats[b.id] || 0;
    const aMast = aCount >= 3 ? 1 : 0;
    const bMast = bCount >= 3 ? 1 : 0;
    if (aMast !== bMast) return aMast - bMast;

    // Lowest solved count first
    return aCount - bCount;
  });
}

function buildQuestForTopic(topicId, grade, recentRankMap = null) {
  const g = grade === 3 ? 3 : 2;
  if (topicId.startsWith('math_')) {
    const gen = MATH_GENERATORS[topicId] || MATH_GENERATORS.math_operations;
    return gen(g, recentRankMap);
  }
  if (topicId.startsWith('ela_')) {
    return getElaQuest(topicId, g, recentRankMap);
  }
  if (topicId.startsWith('sci_')) {
    return getScienceQuest(topicId, g, recentRankMap);
  }
  return getSocialAppliedQuest(topicId, g, recentRankMap);
}

/**
 * Generates a BC Grade 2 or 3 quest with persistent LRU anti-repeat memory & adaptive unit selection.
 * @param {string} subject - 'math' | 'word' | 'science' | 'world' | 'adst' | 'artsPhe'
 * @param {number} grade - 2 or 3
 * @param {string|null} topicId - optional specific BC curriculum unit id
 * @param {object|null} topicStats - optional { [topicId]: solvedCount }
 * @param {string[]|null} seenPrompts - optional persisted LRU array of seen prompt strings
 */
export function getRandomQuest(subject = 'math', grade = 2, topicId = null, topicStats = null, seenPrompts = null) {
  const g = grade === 3 ? 3 : 2;
  const recentRankMap = buildRecentRankMap(seenPrompts);
  const pinnedTopic = topicId && TOPIC_MAP.has(topicId) ? TOPIC_MAP.get(topicId) : null;
  const candidateTopics = pinnedTopic ? [pinnedTopic] : getOrderedTopics(subject, topicStats);

  let bestQuest = null;
  let bestTopic = candidateTopics[0];
  let bestRank = Infinity;

  for (let tIdx = 0; tIdx < candidateTopics.length; tIdx++) {
    const topic = candidateTopics[tIdx];
    const isProcedural = topic.id.startsWith('math_');
    const maxAttempts = isProcedural ? 24 : 3;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const candidate = buildQuestForTopic(topic.id, g, recentRankMap);
      const rank = recentRankMap.has(candidate.prompt) ? recentRankMap.get(candidate.prompt) : -1;
      if (rank === -1) {
        bestQuest = candidate;
        bestTopic = topic;
        bestRank = -1;
        break;
      }
      if (rank < bestRank) {
        bestQuest = candidate;
        bestTopic = topic;
        bestRank = rank;
      }
    }
    if (bestRank === -1) break;
  }

  const existingIdx = RECENT_PROMPTS.indexOf(bestQuest.prompt);
  if (existingIdx !== -1) RECENT_PROMPTS.splice(existingIdx, 1);
  RECENT_PROMPTS.push(bestQuest.prompt);
  if (RECENT_PROMPTS.length > MAX_RECENT) RECENT_PROMPTS.shift();
  lastTopicBySubject.set(subject, bestTopic.id);

  return {
    ...bestQuest,
    topicId: bestTopic.id,
    topicName: bestTopic.name,
    topicEmoji: bestTopic.emoji,
  };
}

export const PEDESTAL_TOPIC_IDS = new Set([
  'ela_stories',
  'soc_citizenship',
  'soc_indigenous_cultures',
  'phe_feelings_mindset',
]);

export const META_OPTION_RE = /all of the above|both .* and|none of the above/i;

/**
 * Determine whether a BC curriculum quest should play on kinetic 3D arches
 * ('kinetic') or on a stationary in-world Clue Pedestal ('pedestal').
 * Must run BEFORE option trimming so routing is deterministic across runs.
 */
export function classifyPresentationMode(quest) {
  if (!quest || typeof quest !== 'object') return 'kinetic';
  if (PEDESTAL_TOPIC_IDS.has(quest.topicId)) return 'pedestal';
  if (quest.story && String(quest.story).trim().length > 0) return 'pedestal';
  if (String(quest.prompt || '').length > 78) return 'pedestal';
  const opts = Array.isArray(quest.options) ? quest.options : [];
  for (let i = 0; i < opts.length; i++) {
    const label = String(opts[i] ?? '');
    if (label.length > 16 || META_OPTION_RE.test(label)) return 'pedestal';
  }
  return 'kinetic';
}

function shuffleCopy(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Prepare a quest for diegetic 3D presentation without mutating quest.options or quest.prompt.
 * - Preserves all options on items with <= maxChoices options or containing META_OPTION_RE.
 * - Trims 4+ option non-meta items to quest.answer + (maxChoices - 1) shuffled distractors.
 */
export function prepareDiegeticQuest(quest, maxChoices = 3) {
  const mode = classifyPresentationMode(quest);
  const rawOpts = Array.isArray(quest?.options) ? quest.options : [];
  const hasMeta = rawOpts.some((opt) => META_OPTION_RE.test(String(opt ?? '')));
  const cap = Math.max(2, Math.round(Number(maxChoices) || 3));

  let displayOptions;
  if (hasMeta || rawOpts.length <= cap) {
    displayOptions = shuffleCopy(rawOpts);
  } else {
    const ansStr = String(quest.answer ?? '').trim().toLowerCase();
    const answerOpt = rawOpts.find((opt) => String(opt ?? '').trim().toLowerCase() === ansStr) ?? quest.answer;
    const distractors = shuffleCopy(
      rawOpts.filter((opt) => String(opt ?? '').trim().toLowerCase() !== ansStr)
    ).slice(0, cap - 1);
    displayOptions = shuffleCopy([answerOpt, ...distractors]);
  }

  return {
    ...quest,
    mode,
    displayOptions,
  };
}

export const PARENT_DATA = {
  proficiencyScale: [
    { level: 'Emerging', icon: '🌱', meaning: 'Initial understanding — just meeting a concept and needing hands-on support.', sayAtHome: '“Your brain is growing a new pathway here! Let’s try it with blocks or drawings.”' },
    { level: 'Developing', icon: '🌿', meaning: 'Partial understanding — familiar parts are clicking, consistency is growing.', sayAtHome: '“You’ve got the first step! What trick helped you last time?”' },
    { level: 'Proficient', icon: '🌲', meaning: 'Complete grade-level understanding. This IS the provincial goal!', sayAtHome: '“I love how clearly you explained your thinking!”' },
    { level: 'Extending', icon: '🏔️', meaning: 'Deep, flexible mastery — applies ideas creatively in new ways.', sayAtHome: '“Can you invent your own tricky puzzle using that same rule?”' },
  ],
  curriculumMap: [
    {
      subject: '🔢 Mathematics (8 Units)',
      gr2: ['Numbers to 100 (tens/ones, odd/even, comparing)', 'Skip-counting forward & backward (2s, 5s, 10s)', 'Facts to 20 (Make-10, Doubles ± 1) & Add/Sub to 100', 'Repeating/increasing patterns & = vs ≠', 'Metric length (cm, m), clocks & calendars', '2D polygons, 3D solids, pictographs & probability', 'Canadian coins to 100¢ (no penny!) & saving'],
      gr3: ['Numbers to 1,000 (100s/10s/1s, expanded, rounding)', 'Skip-counting (3s, 4s, 25s, 100s), arrays, × & ÷', 'Add/Sub to 1,000 & estimation', 'Decreasing patterns & one-step equations (□ + 5 = 12)', 'Fractions (1/2, 1/3, 1/4, sets, comparing)', 'Perimeter, mass (g/kg), capacity (mL/L), elapsed time', '3D faces/edges/vertices, bar graphs & likelihood'],
    },
    {
      subject: '📖 English Language Arts (5 Units)',
      gr2: ['Phonics, digraphs, silent letters & word families', 'Compound words, synonyms, antonyms & -ful', 'Compound sentences (and, but, so), verbs & punctuation', 'Story elements, setting, predicting & sequencing', 'Alliteration, onomatopoeia & expressive reading'],
      gr3: ['Homophones (there/their/they’re, see/sea, two/to/too)', 'Prefixes (re-, un-, pre-, dis-) & suffixes (-less, -ly)', 'Complex sentences (because, although), contractions & quotes', 'Different perspectives, main idea, fact vs opinion & theme', 'Similes, poetry rhythm & respectful oral storytelling'],
    },
    {
      subject: '🔬 Science (7 Units)',
      gr2: ['Metamorphic (frog, butterfly) vs non-metamorphic (salmon, bear) cycles', 'Physical vs chemical changes & material properties', 'Contact vs at-a-distance forces', 'Water cycle & BC watershed stewardship'],
      gr3: ['Biodiversity: producers, consumers, decomposers & pollinators', 'Particles in solids, liquids & gases', 'Thermal energy (conduction, convection, radiation) & °C', 'Weathering, erosion, deposition & glacial fjords'],
    },
    {
      subject: '🌎 Social Studies (4 Units)',
      gr2: ['Canada’s 6 regions, BC/Canada capitals & compass rose', 'Rights, responsibilities & local → global impact', 'Community helpers & fair neighbourhoods'],
      gr3: ['Living BC First Nations, Inuit & Métis cultures today', 'Oral history, artifacts & consensus decision-making', 'Indigenous innovations (canoes, bentwood boxes, snowshoes, weirs)'],
    },
    {
      subject: '🛠️ ADST & Coding (3 Units)',
      gr2: ['Design cycle: understand → ideate → prototype → test → improve', 'Choosing strong, waterproof & insulating materials', 'Step-by-step instructions (algorithms)'],
      gr3: ['Strong structures (triangles, arches, wide bases)', 'Simple machines (ramps, levers, gears)', 'Coding loops, debugging & digital safety/kindness'],
    },
    {
      subject: '🎨 Arts Education, PHE & Career (4 Units)',
      gr2: ['Primary/secondary colours, warm vs cool moods & symmetry', 'Beat, tempo, pitch, dynamics & instrument families', 'Canada’s Food Guide, water, sleep & winter/street safety'],
      gr3: ['Tint/shade, foreground vs background & expressive drama', 'Calming strategies (belly breathing) & peaceful conflict resolution', 'Growth mindset (“yet!”), teamwork & goal setting'],
    },
  ],
  conversationPrompts: [
    { routine: 'car', routineLabel: '🚗 Car Ride', grade: 2, subject: 'Math', sayThis: '“We’re at 47. What’s the quickest jump to reach 50? What about 100?”', hiddenSkill: 'Make-10 / Friendly-Number bridging', followUp: 'Try it from 38 or 64 — notice how the ones always pair to 10!' },
    { routine: 'car', routineLabel: '🚗 Car Ride', grade: 3, subject: 'Math', sayThis: '“If 3 unicorns each carry 4 apples, how many apples altogether?”', hiddenSkill: 'Early multiplication as equal groups', followUp: 'If 20 apples arrived in bags of 4, how many bags? (Division!)' },
    { routine: 'grocery', routineLabel: '🛒 Grocery', grade: 2, subject: 'Math', sayThis: '“Which coins make 35¢? Remember: Canada has no 1¢ penny!”', hiddenSkill: 'Canadian currency fluency', followUp: 'What does $1.98 round to when paying cash?' },
    { routine: 'grocery', routineLabel: '🛒 Grocery', grade: 3, subject: 'Math', sayThis: '“Cereal is $4.95 and milk is $5.10 — about how much together?”', hiddenSkill: 'Estimation & rounding to friendly dollars', followUp: 'Pay mentally with a $20 bill — roughly what change comes back?' },
    { routine: 'kitchen', routineLabel: '🍪 Kitchen', grade: 2, subject: 'Science', sayThis: '“Is melting butter a physical or chemical change? How can you tell?”', hiddenSkill: 'Physical vs chemical changes', followUp: 'Compare melted butter to baked cookies — can you un-bake a cookie?' },
    { routine: 'kitchen', routineLabel: '🍪 Kitchen', grade: 2, subject: 'Arts/PHE', sayThis: '“What half of our plate in Canada’s Food Guide should be colourful?”', hiddenSkill: 'Healthy eating & nutrition', followUp: 'Spot one fruit/veggie, one whole grain, and one protein!' },
    { routine: 'walk', routineLabel: '🌲 Walk', grade: 3, subject: 'Science', sayThis: '“Spot 1 producer (plant), 1 consumer (animal), and 1 decomposer (moss/mushroom)!”', hiddenSkill: 'Biodiversity & ecosystems', followUp: 'What happens if there are no decomposers?' },
    { routine: 'walk', routineLabel: '🌲 Walk', grade: 3, subject: 'ADST', sayThis: '“Where can you spot triangle braces holding up a bridge or roof?”', hiddenSkill: 'Structural engineering', followUp: 'Try folding paper flat vs accordion — which holds more coins?' },
    { routine: 'bedtime', routineLabel: '🌙 Bedtime', grade: 3, subject: 'ELA', sayThis: '“How do you think the sidekick felt during that chapter?”', hiddenSkill: 'Understanding different perspectives', followUp: 'Builds empathy AND Grade 3 comprehension!' },
    { routine: 'play', routineLabel: '🎲 Play', grade: 2, subject: 'Arts/PHE', sayThis: '“What can we say instead of ‘I can’t do this’?”', hiddenSkill: 'Growth mindset (“yet!”)', followUp: 'Add YET and take 3 slow belly breaths!' },
    { routine: 'play', routineLabel: '🎲 Play', grade: 3, subject: 'ADST', sayThis: '“Can you give me a 4-step ‘robot algorithm’ to walk to the fridge?”', hiddenSkill: 'Coding algorithms & debugging', followUp: 'If I bump into a chair, let’s DEBUG your instructions!' },
  ],
};
