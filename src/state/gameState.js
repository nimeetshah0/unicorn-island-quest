/* =====================================================================
   Unicorn Island 3D — Persistent Reactive State Store
   Storage key: unicorn_academy_3d_v1
   ===================================================================== */

import { BIOMES, BOND_LEVELS, findCatalogItem, getAllCatalogItems } from '../data/catalog.js';
import { getNextExplorerName } from '../data/names.js';
import {
  createEmptyFestivalCard,
  getLocalDateKey,
  isFestivalComplete,
  isValidFestivalSubject,
  normalizeFestivalCard,
} from './festivalLoop.js';

const STORAGE_KEY = 'unicorn_academy_3d_v1';
const MAX_PARKED_STABLES = 4;

const DEFAULT_UNICORN_APPEARANCE = {
  coat: 'snowWhite',
  mane: 'rosePink',
  horn: 'classicGold',
  accessory: 'cozyScarf',
  tattoo: 'none',
};

const DEFAULT_CARE = {
  hunger: 75,
  energy: 75,
  sparkle: 75,
  happiness: 75,
};

const DEFAULT_ADOPTED_CARE = {
  hunger: 85,
  energy: 85,
  sparkle: 85,
  happiness: 90,
};

export const MILESTONE_UNICORNS = [
  {
    day: 1,
    id: 'uni_maple',
    name: 'Maple',
    appearance: {
      coat: 'warmCream',
      mane: 'honeyGold',
      horn: 'classicGold',
      accessory: 'flowerCrown',
      tattoo: 'mapleLeaf',
    },
  },
  {
    day: 3,
    id: 'uni_aurora',
    name: 'Aurora',
    appearance: {
      coat: 'glacierBlue',
      mane: 'northernLights',
      horn: 'crystalSpiral',
      accessory: 'cozyScarf',
      tattoo: 'crystalSnowflake',
    },
  },
  {
    day: 6,
    id: 'uni_clover',
    name: 'Clover',
    appearance: {
      coat: 'softBlush',
      mane: 'berrySwirl',
      horn: 'rainbowGem',
      accessory: 'rainbowSaddle',
      tattoo: 'rainbowHeart',
    },
  },
  {
    day: 10,
    id: 'uni_comet_jr',
    name: 'Comet Jr.',
    appearance: {
      coat: 'starlightGalaxy',
      mane: 'crystalSilver',
      horn: 'starlightHalo',
      accessory: 'pegasusWings',
      tattoo: 'auroraButterfly',
    },
  },
];

function createDefaultState() {
  return {
    playerName: getNextExplorerName(),
    hasCustomPlayerName: false,
    activeUnicornId: 'uni_1',
    activeStallIndex: 0,
    parkedStables: [],
    unicornName: 'Starlight',
    onboardingComplete: false,
    tutorialComplete: false,
    gradeMode: 2,
    skyMode: 'day', // 'day' | 'sunset' | 'aurora'
    worldSeason: 'winter', // 'winter' | 'sunny'
    muted: false,
    narrationMuted: false,
    sessionFestival: createEmptyFestivalCard(getLocalDateKey()),
    festivalDaysCompleted: 0,
    gems: 20,
    bondLevel: 1,
    bondXp: 0,
    streak: 0,
    bestStreak: 0,
    questsCompleted: 0,
    stats: {
      math: 0,
      word: 0,
      science: 0,
      world: 0,
      adst: 0,
      artsPhe: 0,
    },
    topicStats: {},
    seenPrompts: [],
    miniGames: {
      raceBestSec: null,
      raceWins: 0,
      hoopsBest: 0,
      starsBest: 0,
      melodyBestRound: 0,
      flowersBest: 0,
      flowersBestSec: null,
      towerBestSec: null,
      towerWins: 0,
      totalPlayed: 0,
    },
    story: {
      completedChapters: [],
      introSeen: false,
      finaleCompleted: false,
      seenBriefings: [],
      clearedShrines: [],
    },
    care: { ...DEFAULT_CARE },
    careChecklist: {
      feed: false,
      brush: false,
      pet: false,
      rest: false,
    },
    appearance: {
      avatar: {
        skinTone: 'skinHoney',
        hairStyle: 'braids',
        hairColor: 'midnight',
        outfit: 'cozyTeal',
        accessory: 'knitBeanie',
      },
      unicorn: { ...DEFAULT_UNICORN_APPEARANCE },
    },
    unlockedItems: getAllCatalogItems()
      .filter((item) => item.unlockedByDefault)
      .map((item) => item.id),
    unlockedBiomes: ['sanctuary', 'meadow'],
  };
}

function sanitizeUnicornName(val, fallback = 'Unicorn') {
  const clean = typeof val === 'string' ? val.trim() : '';
  return clean ? clean.slice(0, 24) : fallback;
}

function clampStallIndex(val, fallback = 0) {
  if (val === null || val === undefined || val === '' || typeof val === 'boolean') return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(MAX_PARKED_STABLES, Math.round(n)));
}

function normalizeBondLevel(val) {
  const rawBondLvl = Number(val);
  return Number.isFinite(rawBondLvl) && rawBondLvl >= 1
    ? Math.max(1, Math.min(BOND_LEVELS.length, Math.round(rawBondLvl)))
    : 1;
}

function normalizeCare(careObj, fallback = DEFAULT_CARE) {
  const src = careObj && typeof careObj === 'object' ? careObj : {};
  return {
    hunger: clamp100(src.hunger ?? fallback.hunger),
    energy: clamp100(src.energy ?? fallback.energy),
    sparkle: clamp100(src.sparkle ?? fallback.sparkle),
    happiness: clamp100(src.happiness ?? fallback.happiness),
  };
}

function normalizeCareChecklist(listObj) {
  const src = listObj && typeof listObj === 'object' ? listObj : {};
  return {
    feed: Boolean(src.feed),
    brush: Boolean(src.brush),
    pet: Boolean(src.pet),
    rest: Boolean(src.rest),
  };
}

function normalizeUnicornAppearance(appObj, fallback = DEFAULT_UNICORN_APPEARANCE) {
  const src = appObj && typeof appObj === 'object' && !Array.isArray(appObj) ? appObj : {};
  return { ...fallback, ...src };
}

function findLowestUnusedStall(usedSet) {
  for (let i = 0; i <= MAX_PARKED_STABLES; i += 1) {
    if (!usedSet.has(i)) return i;
  }
  return -1;
}

function mergeWithDefaults(parsed) {
  const def = createDefaultState();
  if (!parsed || typeof parsed !== 'object') return def;

  const mergedUnlockedItems = new Set([
    ...def.unlockedItems,
    ...(Array.isArray(parsed.unlockedItems) ? parsed.unlockedItems : []),
  ]);
  const mergedUnlockedBiomes = new Set([
    ...def.unlockedBiomes,
    ...(Array.isArray(parsed.unlockedBiomes) ? parsed.unlockedBiomes : []),
  ]);

  const safeBondLevel = normalizeBondLevel(parsed.bondLevel);

  const rawActiveId = typeof parsed.activeUnicornId === 'string' ? parsed.activeUnicornId.trim() : '';
  const activeUnicornId = rawActiveId || 'uni_1';
  const activeStallIndex = clampStallIndex(parsed.activeStallIndex, 0);

  const usedIds = new Set([activeUnicornId]);
  const usedStalls = new Set([activeStallIndex]);
  const parkedStables = [];
  if (Array.isArray(parsed.parkedStables)) {
    for (const entry of parsed.parkedStables) {
      if (parkedStables.length >= MAX_PARKED_STABLES) break;
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const id = typeof entry.id === 'string' ? entry.id.trim() : '';
      if (!id || usedIds.has(id)) continue;

      const rawStall = entry.stallIndex;
      let stallIndex =
        typeof rawStall === 'number' && Number.isInteger(rawStall) && rawStall >= 0 && rawStall <= MAX_PARKED_STABLES
          ? rawStall
          : -1;
      if (stallIndex === -1 || usedStalls.has(stallIndex)) {
        stallIndex = findLowestUnusedStall(usedStalls);
      }
      if (stallIndex === -1) continue;

      usedIds.add(id);
      usedStalls.add(stallIndex);
      parkedStables.push({
        id,
        stallIndex,
        name: sanitizeUnicornName(entry.name, 'Unicorn'),
        appearance: normalizeUnicornAppearance(entry.appearance, def.appearance.unicorn),
        care: normalizeCare(entry.care, def.care),
        careChecklist: normalizeCareChecklist(entry.careChecklist),
        bondLevel: normalizeBondLevel(entry.bondLevel),
      });
    }
  }

  const hasExplicitTutorial = typeof parsed.tutorialComplete === 'boolean';
  const safeTutorialComplete = hasExplicitTutorial
    ? parsed.tutorialComplete
    : Boolean(parsed.questsCompleted && parsed.questsCompleted > 0);

  const legacyDefault = ['v', 'a', 'a', 'n', 'i'].join('');
  const rawName = typeof parsed.playerName === 'string' ? parsed.playerName.trim() : '';
  const hasCustom = Boolean(parsed.hasCustomPlayerName);
  const resolvedPlayerName =
    !rawName || (!hasCustom && rawName.toLowerCase() === legacyDefault)
      ? getNextExplorerName()
      : rawName.slice(0, 24);

  return {
    ...def,
    ...parsed,
    playerName: resolvedPlayerName,
    hasCustomPlayerName: hasCustom,
    activeUnicornId,
    activeStallIndex,
    parkedStables,
    unicornName: sanitizeUnicornName(parsed.unicornName, def.unicornName),
    bondLevel: safeBondLevel,
    tutorialComplete: safeTutorialComplete,
    worldSeason: parsed.worldSeason === 'sunny' ? 'sunny' : 'winter',
    narrationMuted: Boolean(parsed.narrationMuted),
    sessionFestival: normalizeFestivalCard(parsed.sessionFestival, getLocalDateKey()),
    festivalDaysCompleted: Math.max(0, Math.round(Number(parsed.festivalDaysCompleted) || 0)),
    stats: { ...def.stats, ...(parsed.stats || {}) },
    topicStats: { ...(parsed.topicStats || {}) },
    seenPrompts: Array.isArray(parsed.seenPrompts)
      ? parsed.seenPrompts.filter((p) => typeof p === 'string' && p).slice(-400)
      : [],
    miniGames: {
      raceBestSec:
        typeof parsed.miniGames?.raceBestSec === 'number' && Number.isFinite(parsed.miniGames.raceBestSec)
          ? parsed.miniGames.raceBestSec
          : null,
      raceWins: Math.max(0, Math.round(Number(parsed.miniGames?.raceWins) || 0)),
      hoopsBest: Math.max(0, Math.round(Number(parsed.miniGames?.hoopsBest) || 0)),
      starsBest: Math.max(0, Math.round(Number(parsed.miniGames?.starsBest) || 0)),
      melodyBestRound: Math.max(0, Math.round(Number(parsed.miniGames?.melodyBestRound) || 0)),
      flowersBest: Math.max(0, Math.round(Number(parsed.miniGames?.flowersBest) || 0)),
      flowersBestSec:
        typeof parsed.miniGames?.flowersBestSec === 'number' && Number.isFinite(parsed.miniGames.flowersBestSec)
          ? parsed.miniGames.flowersBestSec
          : null,
      towerBestSec:
        typeof parsed.miniGames?.towerBestSec === 'number' && Number.isFinite(parsed.miniGames.towerBestSec)
          ? parsed.miniGames.towerBestSec
          : null,
      towerWins: Math.max(0, Math.round(Number(parsed.miniGames?.towerWins) || 0)),
      totalPlayed: Math.max(0, Math.round(Number(parsed.miniGames?.totalPlayed) || 0)),
    },
    story: {
      completedChapters: Array.isArray(parsed.story?.completedChapters)
        ? [...new Set(parsed.story.completedChapters)]
        : [],
      introSeen: Boolean(parsed.story?.introSeen),
      finaleCompleted: Boolean(parsed.story?.finaleCompleted),
      seenBriefings: Array.isArray(parsed.story?.seenBriefings)
        ? [...new Set(parsed.story.seenBriefings)]
        : [],
      clearedShrines: Array.isArray(parsed.story?.clearedShrines)
        ? [...new Set(parsed.story.clearedShrines)]
        : [],
    },
    care: {
      hunger: clamp100(parsed.care?.hunger ?? def.care.hunger),
      energy: clamp100(parsed.care?.energy ?? def.care.energy),
      sparkle: clamp100(parsed.care?.sparkle ?? def.care.sparkle),
      happiness: clamp100(parsed.care?.happiness ?? def.care.happiness),
    },
    careChecklist: {
      feed: Boolean(parsed.careChecklist?.feed),
      brush: Boolean(parsed.careChecklist?.brush),
      pet: Boolean(parsed.careChecklist?.pet),
      rest: Boolean(parsed.careChecklist?.rest),
    },
    appearance: {
      avatar: { ...def.appearance.avatar, ...(parsed.appearance?.avatar || {}) },
      unicorn: { ...def.appearance.unicorn, ...(parsed.appearance?.unicorn || {}) },
    },
    unlockedItems: [...mergedUnlockedItems],
    unlockedBiomes: [...mergedUnlockedBiomes],
  };
}

function clamp100(val) {
  const n = Number(val);
  if (Number.isNaN(n)) return 80;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return mergeWithDefaults(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

let _state = loadState();
const _listeners = new Set();

export function normalizeState(parsed) {
  return mergeWithDefaults(parsed);
}

export function reloadFromStorage() {
  _state = loadState();
  return _state;
}

export function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
    return true;
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
    return false;
  }
}

function emit(reason = 'update') {
  for (const fn of _listeners) {
    try {
      fn(_state, reason);
    } catch (err) {
      console.error('State subscriber error:', err);
    }
  }
}

function notify(reason = 'update') {
  persist();
  emit(reason);
}

export function getState() {
  return _state;
}

export function subscribe(fn) {
  if (typeof fn !== 'function') return () => {};
  _listeners.add(fn);
  return () => _listeners.delete(fn);
}

export function getBondLevel() {
  const lvl = Math.max(1, Math.min(BOND_LEVELS.length, Number(_state.bondLevel) || 1));
  const current = BOND_LEVELS[lvl - 1] || BOND_LEVELS[0];
  const next = BOND_LEVELS[lvl] || null;
  const progress = (lvl - 1) / Math.max(1, BOND_LEVELS.length - 1);

  const feedOk = Boolean(_state.careChecklist?.feed) && _state.care.hunger >= 60;
  const restOk = Boolean(_state.careChecklist?.rest) && _state.care.energy >= 60;
  const brushOk = Boolean(_state.careChecklist?.brush) && _state.care.sparkle >= 60;
  const petOk = Boolean(_state.careChecklist?.pet) && _state.care.happiness >= 60;

  const missingCare = [];
  if (!feedOk) missingCare.push(_state.care.hunger < 60 ? 'Feed 🍎 (hungry!)' : 'Feed 🍎');
  if (!restOk) missingCare.push(_state.care.energy < 60 ? 'Rest 😴 (sleepy!)' : 'Rest 😴');
  if (!brushOk) missingCare.push(_state.care.sparkle < 60 ? 'Brush 🪮 (dusty!)' : 'Brush 🪮');
  if (!petOk) missingCare.push(_state.care.happiness < 60 ? 'Pet 💖 (lonely!)' : 'Pet 💖');

  const careDoneCount = [feedOk, restOk, brushOk, petOk].filter(Boolean).length;
  const careTotal = 4;
  const careReady = careDoneCount === careTotal;

  return {
    ...current,
    xp: _state.bondXp,
    nextLevel: next,
    progress,
    xpIntoLevel: lvl - 1,
    xpForNext: BOND_LEVELS.length - 1,
    careStatus: {
      feed: feedOk,
      rest: restOk,
      brush: brushOk,
      pet: petOk,
    },
    careChecklist: {
      feed: Boolean(_state.careChecklist?.feed),
      brush: Boolean(_state.careChecklist?.brush),
      pet: Boolean(_state.careChecklist?.pet),
      rest: Boolean(_state.careChecklist?.rest),
    },
    careDoneCount,
    careTotal,
    careReady,
    missingCare,
  };
}

export function getUnlockedSet() {
  return new Set(_state.unlockedItems);
}

export function isItemUnlocked(id) {
  const item = findCatalogItem(id);
  if (item?.unlockedByDefault) return true;
  return _state.unlockedItems.includes(id);
}

export function isBiomeUnlocked(id) {
  const biome = BIOMES.find((b) => b.id === id);
  if (!biome) return false;
  if (biome.alwaysOpen) return true;
  if (_state.unlockedBiomes.includes(id)) return true;
  const bond = getBondLevel();
  if (bond.level >= biome.unlockRule.bondLevel) return true;
  if (_state.questsCompleted >= biome.unlockRule.questsCompleted) return true;
  return false;
}

function autoUnlockEligibleBiomes() {
  const newlyUnlocked = [];
  for (const biome of BIOMES) {
    if (!_state.unlockedBiomes.includes(biome.id) && isBiomeUnlocked(biome.id)) {
      _state.unlockedBiomes.push(biome.id);
      newlyUnlocked.push(biome.id);
    }
  }
  return newlyUnlocked;
}

export function careAction(type, opts = {}) {
  // Caring keeps Starlight energized for BC Curriculum Bond Missions —
  // it NEVER raises Bond Level or Bond XP on its own (prevents pet-spam!).
  if (!_state.careChecklist) {
    _state.careChecklist = { feed: false, brush: false, pet: false, rest: false };
  }
  const inStable = Boolean(opts.inStable);
  if (type === 'feed') {
    _state.care.hunger = clamp100(_state.care.hunger + 28);
    _state.care.energy = clamp100(_state.care.energy + 6);
    _state.care.happiness = clamp100(_state.care.happiness + 6);
    _state.careChecklist.feed = true;
  } else if (type === 'brush') {
    _state.care.sparkle = clamp100(_state.care.sparkle + 30);
    _state.care.happiness = clamp100(_state.care.happiness + 8);
    _state.careChecklist.brush = true;
  } else if (type === 'pet') {
    _state.care.happiness = clamp100(_state.care.happiness + 26);
    _state.care.sparkle = clamp100(_state.care.sparkle + 4);
    _state.careChecklist.pet = true;
  } else if (type === 'rest') {
    _state.care.energy = clamp100(_state.care.energy + (inStable ? 55 : 38));
    _state.care.happiness = clamp100(_state.care.happiness + 6);
    _state.careChecklist.rest = true;
  } else {
    return { ok: false };
  }
  const bond = getBondLevel();
  notify('care');
  return {
    ok: true,
    leveledUp: false,
    newBondLevel: bond.level,
    newlyUnlockedBiomes: [],
    careReady: bond.careReady,
    careDoneCount: bond.careDoneCount,
    inStable,
  };
}

export function completeBondMission(subjectsSolved = [], gems = 20, topicIds = []) {
  const prevLvl = Math.max(1, Math.min(BOND_LEVELS.length, Number(_state.bondLevel) || 1));
  const nextLvl = Math.min(BOND_LEVELS.length, prevLvl + 1);
  _state.bondLevel = nextLvl;
  _state.bondXp = nextLvl - 1;
  let bonusGems = 0;
  const masteredTopics = [];
  _state.questsCompleted += Math.max(1, subjectsSolved.length);
  _state.streak += Math.max(1, subjectsSolved.length);
  if (_state.streak > _state.bestStreak) _state.bestStreak = _state.streak;
  for (const subj of subjectsSolved) {
    if (subj && Object.prototype.hasOwnProperty.call(_state.stats, subj)) {
      _state.stats[subj] += 1;
    }
  }
  for (const tid of topicIds) {
    if (!tid) continue;
    const nextCnt = (_state.topicStats[tid] || 0) + 1;
    _state.topicStats[tid] = nextCnt;
    if (nextCnt === 3) {
      bonusGems += 25;
      masteredTopics.push(tid);
    }
  }
  _state.gems += Math.max(0, Math.round(gems)) + bonusGems;
  _state.care.energy = clamp100(_state.care.energy - 8);
  _state.care.hunger = clamp100(_state.care.hunger - 6);
  _state.care.happiness = clamp100(_state.care.happiness + 12);
  _state.careChecklist = { feed: false, brush: false, pet: false, rest: false };

  const newlyUnlockedBiomes = autoUnlockEligibleBiomes();
  notify('levelup');
  return {
    leveledUp: nextLvl > prevLvl,
    newBondLevel: nextLvl,
    gems: _state.gems,
    bonusGems,
    masteredTopics,
    newlyUnlockedBiomes,
  };
}

export function collectGem(value = 2) {
  _state.gems += Math.max(0, Math.round(value));
  notify('gem');
  return { gems: _state.gems };
}

export function getCurriculumProgress(topicsList = []) {
  const bySubject = {};
  let masteredTopics = 0;
  let totalSolved = 0;
  for (const t of topicsList) {
    const solved = _state.topicStats?.[t.id] || 0;
    const mastered = solved >= 3;
    totalSolved += solved;
    if (mastered) masteredTopics += 1;
    if (!bySubject[t.subject]) {
      bySubject[t.subject] = { total: 0, mastered: 0, solved: 0 };
    }
    bySubject[t.subject].total += 1;
    if (mastered) bySubject[t.subject].mastered += 1;
    bySubject[t.subject].solved += solved;
  }
  return {
    totalTopics: topicsList.length,
    masteredTopics,
    totalSolved,
    bySubject,
  };
}

export function awardQuestWin(subject, gems = 12, _bondXp = 0, unlockTargetId = null, topicId = null) {
  // Single BC quests reward Gems, per-unit mastery & unlocks; Bond Leveling is
  // exclusively earned via dedicated BC Curriculum Bond Missions.
  let masteredTopicId = null;
  let bonusGems = 0;
  if (topicId) {
    const nextCnt = (_state.topicStats[topicId] || 0) + 1;
    _state.topicStats[topicId] = nextCnt;
    if (nextCnt === 3) {
      masteredTopicId = topicId;
      bonusGems = 25;
    }
  }
  _state.gems += Math.max(0, Math.round(gems)) + bonusGems;
  _state.questsCompleted += 1;
  _state.streak += 1;
  if (_state.streak > _state.bestStreak) _state.bestStreak = _state.streak;
  if (subject && Object.prototype.hasOwnProperty.call(_state.stats, subject)) {
    _state.stats[subject] += 1;
  }
  _state.care.hunger = clamp100(_state.care.hunger - 4);
  _state.care.energy = clamp100(_state.care.energy - 4);
  _state.care.sparkle = clamp100(_state.care.sparkle - 2);
  _state.care.happiness = clamp100(_state.care.happiness + 6);

  let unlockedItem = null;
  if (unlockTargetId && !isItemUnlocked(unlockTargetId) && findCatalogItem(unlockTargetId)) {
    _state.unlockedItems.push(unlockTargetId);
    unlockedItem = unlockTargetId;
  }

  const newlyUnlockedBiomes = autoUnlockEligibleBiomes();
  const currBond = getBondLevel().level;
  notify('quest-win');
  return {
    gems: _state.gems,
    bonusGems,
    masteredTopicId,
    bondXp: _state.bondXp,
    leveledUp: false,
    newBondLevel: currBond,
    unlockedItem,
    newlyUnlockedBiomes,
  };
}

export function unlockItem(id, cost = null) {
  const item = findCatalogItem(id);
  if (!item) return { ok: false, reason: 'unknown' };
  if (isItemUnlocked(id)) return { ok: true, alreadyUnlocked: true };
  const price = cost !== null ? Number(cost) : item.unlockCost;
  if (_state.gems < price) return { ok: false, reason: 'gems', needed: price - _state.gems };
  _state.gems -= price;
  _state.unlockedItems.push(id);
  notify('unlock-item');
  return { ok: true, item };
}

export function unlockBiome(id) {
  const biome = BIOMES.find((b) => b.id === id);
  if (!biome) return false;
  if (!_state.unlockedBiomes.includes(id)) {
    _state.unlockedBiomes.push(id);
    notify('unlock-biome');
    return true;
  }
  return false;
}

export function setAppearance(target, patch) {
  if (target !== 'avatar' && target !== 'unicorn') return false;
  if (!patch || typeof patch !== 'object') return false;
  _state.appearance[target] = {
    ..._state.appearance[target],
    ...patch,
  };
  notify('appearance');
  return true;
}

export function setOption(key, val) {
  const allowed = new Set([
    'playerName',
    'hasCustomPlayerName',
    'unicornName',
    'onboardingComplete',
    'tutorialComplete',
    'gradeMode',
    'skyMode',
    'worldSeason',
    'muted',
    'narrationMuted',
  ]);
  if (!allowed.has(key)) return false;
  if (key === 'playerName') {
    const clean = typeof val === 'string' ? val.trim().slice(0, 24) : '';
    _state.playerName = clean || getNextExplorerName(_state.playerName);
    _state.hasCustomPlayerName = Boolean(clean);
  } else if (key === 'unicornName') {
    const clean = typeof val === 'string' ? val.trim().slice(0, 24) : '';
    _state.unicornName = clean || 'Starlight';
  } else if (key === 'narrationMuted') {
    _state.narrationMuted = Boolean(val);
  } else {
    _state[key] = val;
  }
  notify(`option:${key}`);
  return true;
}

export function adoptUnicorn(spec) {
  const id = spec && typeof spec === 'object' && typeof spec.id === 'string' ? spec.id.trim() : '';
  if (!id) return { ok: false, reason: 'invalid' };
  if (!Array.isArray(_state.parkedStables)) _state.parkedStables = [];
  if (id === _state.activeUnicornId || _state.parkedStables.some((u) => u.id === id)) {
    return { ok: false, reason: 'duplicate' };
  }
  if (_state.parkedStables.length >= MAX_PARKED_STABLES) {
    return { ok: false, reason: 'full' };
  }
  const usedStalls = new Set([
    _state.activeStallIndex,
    ..._state.parkedStables.map((u) => u.stallIndex),
  ]);
  const stallIndex = findLowestUnusedStall(usedStalls);
  if (stallIndex === -1) {
    return { ok: false, reason: 'full' };
  }

  const record = {
    id,
    stallIndex,
    name: sanitizeUnicornName(spec.name, 'Unicorn'),
    appearance: normalizeUnicornAppearance(spec.appearance, DEFAULT_UNICORN_APPEARANCE),
    care: { ...DEFAULT_ADOPTED_CARE },
    careChecklist: { feed: false, brush: false, pet: false, rest: false },
    bondLevel: 1,
  };

  const snapshotParked = _state.parkedStables.map((u) => ({
    ...u,
    appearance: { ...u.appearance },
    care: { ...u.care },
    careChecklist: { ...u.careChecklist },
  }));
  _state.parkedStables.push(record);
  if (!persist()) {
    _state.parkedStables = snapshotParked;
    return { ok: false, reason: 'persist_failed' };
  }
  emit('unicorn-adopted');
  return { ok: true, unicorn: record };
}

export function swapActiveUnicorn(targetId) {
  if (targetId === _state.activeUnicornId) {
    return { ok: false, reason: 'already_active' };
  }
  if (!Array.isArray(_state.parkedStables)) {
    return { ok: false, reason: 'missing' };
  }
  const idx = _state.parkedStables.findIndex((u) => u.id === targetId);
  if (idx === -1) {
    return { ok: false, reason: 'missing' };
  }

  const snapshot = {
    activeUnicornId: _state.activeUnicornId,
    activeStallIndex: _state.activeStallIndex,
    unicornName: _state.unicornName,
    unicornAppearance: { ..._state.appearance.unicorn },
    care: { ..._state.care },
    careChecklist: { ..._state.careChecklist },
    bondLevel: _state.bondLevel,
    bondXp: _state.bondXp,
    parkedStables: _state.parkedStables.map((u) => ({
      ...u,
      appearance: { ...u.appearance },
      care: { ...u.care },
      careChecklist: { ...u.careChecklist },
    })),
  };

  const target = _state.parkedStables[idx];
  const outgoing = {
    id: snapshot.activeUnicornId,
    stallIndex: snapshot.activeStallIndex,
    name: snapshot.unicornName,
    appearance: { ...snapshot.unicornAppearance },
    care: { ...snapshot.care },
    careChecklist: { ...snapshot.careChecklist },
    bondLevel: normalizeBondLevel(snapshot.bondLevel),
  };
  const incomingBondLevel = normalizeBondLevel(target.bondLevel);

  _state.activeUnicornId = target.id;
  _state.activeStallIndex = target.stallIndex;
  _state.unicornName = sanitizeUnicornName(target.name, 'Unicorn');
  _state.appearance.unicorn = normalizeUnicornAppearance(target.appearance, DEFAULT_UNICORN_APPEARANCE);
  _state.care = normalizeCare(target.care, DEFAULT_CARE);
  _state.careChecklist = normalizeCareChecklist(target.careChecklist);
  _state.bondLevel = incomingBondLevel;
  _state.bondXp = Math.max(0, incomingBondLevel - 1);
  _state.parkedStables[idx] = outgoing;

  if (!persist()) {
    _state.activeUnicornId = snapshot.activeUnicornId;
    _state.activeStallIndex = snapshot.activeStallIndex;
    _state.unicornName = snapshot.unicornName;
    _state.appearance.unicorn = snapshot.unicornAppearance;
    _state.care = snapshot.care;
    _state.careChecklist = snapshot.careChecklist;
    _state.bondLevel = snapshot.bondLevel;
    _state.bondXp = snapshot.bondXp;
    _state.parkedStables = snapshot.parkedStables;
    return { ok: false, reason: 'persist_failed' };
  }

  emit('unicorn-swap');
  return {
    ok: true,
    activeUnicornId: _state.activeUnicornId,
    activeStallIndex: _state.activeStallIndex,
    unicornName: _state.unicornName,
  };
}

export function checkMilestoneUnicorns() {
  const daysCompleted = Math.max(0, Math.round(Number(_state.festivalDaysCompleted) || 0));
  const adoptedUnicorns = [];
  for (const entry of MILESTONE_UNICORNS) {
    if (entry.day > daysCompleted) continue;
    const owned =
      _state.activeUnicornId === entry.id ||
      (Array.isArray(_state.parkedStables) && _state.parkedStables.some((u) => u.id === entry.id));
    if (owned) continue;
    const res = adoptUnicorn(entry);
    if (res.ok) {
      adoptedUnicorns.push(res.unicorn);
    } else if (res.reason === 'full') {
      break;
    }
  }
  return adoptedUnicorns;
}

const _completedChallenges = new Set();
const MAX_COMPLETED_CHALLENGES = 64;

export function getSessionFestival(now = new Date()) {
  const todayKey = getLocalDateKey(now);
  if (!_state.sessionFestival || _state.sessionFestival.dateKey !== todayKey) {
    _state.sessionFestival = createEmptyFestivalCard(todayKey);
    persist();
  }
  return _state.sessionFestival;
}

export function recordFestivalStamp(subject, now = new Date()) {
  const card = getSessionFestival(now);
  if (!isValidFestivalSubject(subject)) {
    return {
      festivalCard: card,
      newlyStamped: false,
      festivalJustCompleted: false,
      bonusGems: 0,
      adoptedUnicorns: [],
    };
  }
  const newlyStamped = !card.stamps[subject];
  card.stamps[subject] = true;
  let festivalJustCompleted = false;
  let bonusGems = 0;
  let adoptedUnicorns = [];

  if (isFestivalComplete(card) && !card.bonusClaimed) {
    card.bonusClaimed = true;
    _state.festivalDaysCompleted = Math.max(0, Math.round(Number(_state.festivalDaysCompleted) || 0)) + 1;
    bonusGems = 40;
    _state.gems += bonusGems;
    festivalJustCompleted = true;
    notify('festival-complete');
    adoptedUnicorns = checkMilestoneUnicorns();
  } else if (newlyStamped) {
    notify('festival-stamp');
  }

  return {
    festivalCard: card,
    newlyStamped,
    festivalJustCompleted,
    bonusGems,
    adoptedUnicorns,
  };
}

/**
 * Unified single-quest completion path shared by diegetic 3D stations
 * (awardFestivalStamp: true) and manual Atlas quizzes (awardFestivalStamp: false).
 * Deduplicates rapid double-triggers when a non-null challengeId is supplied.
 */
export function completeDiegeticChallenge({
  quest,
  biomeId = null,
  unlockItemId = null,
  gems = null,
  storyChapterId = null,
  challengeId = null,
  awardFestivalStamp = false,
} = {}) {
  if (!quest || typeof quest !== 'object') {
    return { duplicate: true, festivalCard: getSessionFestival(), festivalJustCompleted: false, adoptedUnicorns: [] };
  }
  if (challengeId !== null && challengeId !== undefined) {
    const cid = String(challengeId);
    if (_completedChallenges.has(cid)) {
      return {
        duplicate: true,
        festivalCard: getSessionFestival(),
        festivalJustCompleted: false,
        newlyStamped: false,
        adoptedUnicorns: [],
      };
    }
    _completedChallenges.add(cid);
    while (_completedChallenges.size > MAX_COMPLETED_CHALLENGES) {
      const oldest = _completedChallenges.values().next().value;
      _completedChallenges.delete(oldest);
    }
  }

  if (quest.prompt) {
    recordSeenPrompt(quest.prompt);
  }
  const baseGems = gems !== null && gems !== undefined ? Math.max(0, Math.round(Number(gems))) : (unlockItemId ? 8 : 12);
  const win = awardQuestWin(quest.subject, baseGems, 0, unlockItemId, quest.topicId || null);
  const shrineClear = biomeId ? markShrineCleared(biomeId, 10) : { newlyCleared: false, bonusGems: 0 };

  const unlockedBiomeNames = [];
  if (biomeId) {
    const opened = unlockBiome(biomeId);
    if (opened) {
      const b = BIOMES.find((item) => item.id === biomeId);
      if (b) unlockedBiomeNames.push(`${b.emoji} ${b.name}`);
    }
  }
  for (const bid of win.newlyUnlockedBiomes || []) {
    const b = BIOMES.find((item) => item.id === bid);
    const label = b ? `${b.emoji} ${b.name}` : bid;
    if (!unlockedBiomeNames.includes(label)) unlockedBiomeNames.push(label);
  }

  const stampRes = awardFestivalStamp ? recordFestivalStamp(quest.subject) : null;
  const resolvedItem = win.unlockedItem ? findCatalogItem(win.unlockedItem) : null;

  return {
    duplicate: false,
    isBondMission: false,
    gemsEarned: baseGems + (win.bonusGems || 0) + (shrineClear.bonusGems || 0) + (stampRes?.bonusGems || 0),
    bonusGems: (win.bonusGems || 0) + (stampRes?.bonusGems || 0),
    shrineFirstClearBonus: shrineClear.bonusGems || 0,
    leveledUp: false,
    newBondLevel: win.newBondLevel,
    unlockedItem: resolvedItem,
    unlockedBiomeNames,
    masteredTopicId: win.masteredTopicId || null,
    xpEarned: 0,
    why: quest.why || 'Awesome thinking!',
    subject: quest.subject,
    topicName: quest.topicName,
    storyChapterId,
    biomeId,
    festivalCard: stampRes?.festivalCard || getSessionFestival(),
    festivalJustCompleted: Boolean(stampRes?.festivalJustCompleted),
    newlyStamped: Boolean(stampRes?.newlyStamped),
    adoptedUnicorns: stampRes?.adoptedUnicorns || [],
  };
}

export function resetAll() {
  _state = createDefaultState();
  notify('reset');
  return _state;
}

export function tickCareDecay(isRiding = false) {
  const nextHunger = clamp100(_state.care.hunger - (isRiding ? 3 : 2));
  const nextEnergy = clamp100(_state.care.energy - (isRiding ? 3 : 2));
  const nextSparkle = clamp100(_state.care.sparkle - 1);
  const nextHappiness = clamp100(_state.care.happiness - 1);
  if (
    nextHunger === _state.care.hunger &&
    nextEnergy === _state.care.energy &&
    nextSparkle === _state.care.sparkle &&
    nextHappiness === _state.care.happiness
  ) {
    return false;
  }
  _state.care.hunger = nextHunger;
  _state.care.energy = nextEnergy;
  _state.care.sparkle = nextSparkle;
  _state.care.happiness = nextHappiness;
  notify('care-decay');
  return true;
}

export function drainCareForActivity(kind) {
  if (kind !== 'ride') return false;
  const nextEnergy = clamp100(_state.care.energy - 3);
  const nextHunger = clamp100(_state.care.hunger - 2);
  const nextSparkle = clamp100(_state.care.sparkle - 1);
  if (
    nextEnergy === _state.care.energy &&
    nextHunger === _state.care.hunger &&
    nextSparkle === _state.care.sparkle
  ) {
    return false;
  }
  _state.care.energy = nextEnergy;
  _state.care.hunger = nextHunger;
  _state.care.sparkle = nextSparkle;
  notify('care-decay');
  return true;
}

export function recordMiniGameResult(gameId, { score = 0, timeSec = null, won = false, gems = 15 } = {}) {
  if (!_state.miniGames) {
    _state.miniGames = createDefaultState().miniGames;
  }
  const mg = _state.miniGames;
  mg.totalPlayed = (mg.totalPlayed || 0) + 1;
  let isNewBest = false;

  if (gameId === 'race') {
    if (won) mg.raceWins = (mg.raceWins || 0) + 1;
    if (typeof timeSec === 'number' && Number.isFinite(timeSec) && timeSec > 0) {
      const rounded = Math.round(timeSec * 10) / 10;
      if (mg.raceBestSec === null || rounded < mg.raceBestSec) {
        mg.raceBestSec = rounded;
        isNewBest = true;
      }
    }
  } else if (gameId === 'hoops') {
    const sc = Math.max(0, Math.round(score));
    if (sc > (mg.hoopsBest || 0)) {
      mg.hoopsBest = sc;
      isNewBest = true;
    }
  } else if (gameId === 'stars') {
    const sc = Math.max(0, Math.round(score));
    if (sc > (mg.starsBest || 0)) {
      mg.starsBest = sc;
      isNewBest = true;
    }
  } else if (gameId === 'melody') {
    const rnd = Math.max(0, Math.round(score));
    if (rnd > (mg.melodyBestRound || 0)) {
      mg.melodyBestRound = rnd;
      isNewBest = true;
    }
  } else if (gameId === 'flowers') {
    const sc = Math.max(0, Math.round(score));
    if (sc > (mg.flowersBest || 0)) {
      mg.flowersBest = sc;
      isNewBest = true;
    }
    if (won && typeof timeSec === 'number' && Number.isFinite(timeSec) && timeSec > 0) {
      const rounded = Math.round(timeSec * 10) / 10;
      if (mg.flowersBestSec === null || rounded < mg.flowersBestSec) {
        mg.flowersBestSec = rounded;
        isNewBest = true;
      }
    }
  } else if (gameId === 'tower') {
    if (won) mg.towerWins = (mg.towerWins || 0) + 1;
    if (won && typeof timeSec === 'number' && Number.isFinite(timeSec) && timeSec > 0) {
      const rounded = Math.round(timeSec * 10) / 10;
      if (mg.towerBestSec === null || rounded < mg.towerBestSec) {
        mg.towerBestSec = rounded;
        isNewBest = true;
      }
    }
  }

  const gemsEarned = Math.max(0, Math.round(gems));
  _state.gems += gemsEarned;
  _state.care.energy = clamp100(_state.care.energy - 14);
  _state.care.hunger = clamp100(_state.care.hunger - 10);
  _state.care.sparkle = clamp100(_state.care.sparkle - 6);
  _state.care.happiness = clamp100(_state.care.happiness + 10);
  notify('minigame-win');
  return { isNewBest, gemsEarned, miniGames: { ...mg } };
}

export function markStoryIntroSeen() {
  if (!_state.story) _state.story = createDefaultState().story;
  if (_state.story.introSeen) return false;
  _state.story.introSeen = true;
  notify('story-intro');
  return true;
}

const MAIN_SHRINE_IDS = new Set(['meadow', 'woods', 'glacier', 'tinker', 'glade', 'summit']);

export function hasSeenBriefing(id) {
  if (!id) return false;
  return Boolean(_state.story?.seenBriefings?.includes(id));
}

export function markBriefingSeen(id) {
  if (!id) return false;
  if (!_state.story) _state.story = createDefaultState().story;
  if (!Array.isArray(_state.story.seenBriefings)) _state.story.seenBriefings = [];
  if (_state.story.seenBriefings.includes(id)) return false;
  _state.story.seenBriefings.push(id);
  notify('story-briefing');
  return true;
}

export function hasClearedShrine(biomeId) {
  if (!biomeId) return false;
  return Boolean(_state.story?.clearedShrines?.includes(biomeId));
}

export function markShrineCleared(biomeId, bonusGems = 10) {
  if (!MAIN_SHRINE_IDS.has(biomeId)) return { newlyCleared: false, bonusGems: 0 };
  if (!_state.story) _state.story = createDefaultState().story;
  if (!Array.isArray(_state.story.clearedShrines)) _state.story.clearedShrines = [];
  if (_state.story.clearedShrines.includes(biomeId)) {
    return { newlyCleared: false, bonusGems: 0 };
  }
  _state.story.clearedShrines.push(biomeId);
  const bonus = Math.max(0, Math.round(Number(bonusGems) || 0));
  _state.gems += bonus;
  notify('shrine-clear');
  return { newlyCleared: true, bonusGems: bonus };
}

export function completeStoryChapter(chapterId, rewardGems = 20, rewardItemId = null, { silent = false } = {}) {
  if (!_state.story) _state.story = createDefaultState().story;
  if (_state.story.completedChapters.includes(chapterId)) {
    return { newlyCompleted: false, gemsEarned: 0, unlockedItemId: null };
  }
  _state.story.completedChapters.push(chapterId);
  if (_state.story.completedChapters.length >= 8) {
    _state.story.finaleCompleted = true;
  }
  let gemsEarned = 0;
  let unlockedItemId = null;
  if (!silent) {
    gemsEarned = Math.max(0, Math.round(Number(rewardGems) || 0));
    _state.gems += gemsEarned;
    if (rewardItemId && !isItemUnlocked(rewardItemId) && findCatalogItem(rewardItemId)) {
      _state.unlockedItems.push(rewardItemId);
      unlockedItemId = rewardItemId;
    }
  }
  notify('story-progress');
  return { newlyCompleted: true, gemsEarned, unlockedItemId };
}

export function getSeenPrompts() {
  return Array.isArray(_state.seenPrompts) ? _state.seenPrompts : [];
}

export function recordSeenPrompt(promptKey) {
  if (typeof promptKey !== 'string') return;
  const key = promptKey.trim();
  if (!key) return;
  if (!Array.isArray(_state.seenPrompts)) _state.seenPrompts = [];
  const existing = _state.seenPrompts.indexOf(key);
  if (existing !== -1) _state.seenPrompts.splice(existing, 1);
  _state.seenPrompts.push(key);
  if (_state.seenPrompts.length > 400) {
    _state.seenPrompts.splice(0, _state.seenPrompts.length - 400);
  }
  persist();
}
