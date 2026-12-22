/* =====================================================================
   Unicorn Island 3D — Persistent Reactive State Store
   Storage key: unicorn_academy_3d_v1
   ===================================================================== */

import { BIOMES, BOND_LEVELS, findCatalogItem, getAllCatalogItems } from '../data/catalog.js';

const STORAGE_KEY = 'unicorn_academy_3d_v1';

function createDefaultState() {
  return {
    playerName: 'Vaani',
    unicornName: 'Starlight',
    onboardingComplete: false,
    tutorialComplete: false,
    gradeMode: 2,
    skyMode: 'day', // 'day' | 'sunset' | 'aurora'
    muted: false,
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
    miniGames: {
      raceBestSec: null,
      raceWins: 0,
      hoopsBest: 0,
      starsBest: 0,
      melodyBestRound: 0,
      totalPlayed: 0,
    },
    story: {
      completedChapters: [],
      introSeen: false,
      finaleCompleted: false,
    },
    care: {
      hunger: 85,
      happiness: 85,
      sparkle: 85,
    },
    appearance: {
      avatar: {
        skinTone: 'skinHoney',
        hairStyle: 'braids',
        hairColor: 'midnight',
        outfit: 'cozyTeal',
        accessory: 'knitBeanie',
      },
      unicorn: {
        coat: 'snowWhite',
        mane: 'rosePink',
        horn: 'classicGold',
        accessory: 'cozyScarf',
        tattoo: 'none',
      },
    },
    unlockedItems: getAllCatalogItems()
      .filter((item) => item.unlockedByDefault)
      .map((item) => item.id),
    unlockedBiomes: ['sanctuary', 'meadow'],
  };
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

  const rawBondLvl = Number(parsed.bondLevel);
  const safeBondLevel =
    Number.isFinite(rawBondLvl) && rawBondLvl >= 1
      ? Math.max(1, Math.min(BOND_LEVELS.length, Math.round(rawBondLvl)))
      : 1;

  const hasExplicitTutorial = typeof parsed.tutorialComplete === 'boolean';
  const safeTutorialComplete = hasExplicitTutorial
    ? parsed.tutorialComplete
    : Boolean(parsed.questsCompleted && parsed.questsCompleted > 0);

  return {
    ...def,
    ...parsed,
    bondLevel: safeBondLevel,
    tutorialComplete: safeTutorialComplete,
    stats: { ...def.stats, ...(parsed.stats || {}) },
    topicStats: { ...(parsed.topicStats || {}) },
    miniGames: {
      raceBestSec:
        typeof parsed.miniGames?.raceBestSec === 'number' && Number.isFinite(parsed.miniGames.raceBestSec)
          ? parsed.miniGames.raceBestSec
          : null,
      raceWins: Math.max(0, Math.round(Number(parsed.miniGames?.raceWins) || 0)),
      hoopsBest: Math.max(0, Math.round(Number(parsed.miniGames?.hoopsBest) || 0)),
      starsBest: Math.max(0, Math.round(Number(parsed.miniGames?.starsBest) || 0)),
      melodyBestRound: Math.max(0, Math.round(Number(parsed.miniGames?.melodyBestRound) || 0)),
      totalPlayed: Math.max(0, Math.round(Number(parsed.miniGames?.totalPlayed) || 0)),
    },
    story: {
      completedChapters: Array.isArray(parsed.story?.completedChapters)
        ? [...new Set(parsed.story.completedChapters)]
        : [],
      introSeen: Boolean(parsed.story?.introSeen),
      finaleCompleted: Boolean(parsed.story?.finaleCompleted),
    },
    care: {
      hunger: clamp100(parsed.care?.hunger ?? def.care.hunger),
      happiness: clamp100(parsed.care?.happiness ?? def.care.happiness),
      sparkle: clamp100(parsed.care?.sparkle ?? def.care.sparkle),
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

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
  }
}

function notify(reason = 'update') {
  persist();
  for (const fn of _listeners) {
    try {
      fn(_state, reason);
    } catch (err) {
      console.error('State subscriber error:', err);
    }
  }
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

  const missingCare = [];
  if (_state.care.hunger < 60) missingCare.push('Feed 🍎');
  if (_state.care.sparkle < 60) missingCare.push('Brush 🪮');
  if (_state.care.happiness < 60) missingCare.push('Pet 💖');
  const careReady = missingCare.length === 0;

  return {
    ...current,
    xp: _state.bondXp,
    nextLevel: next,
    progress,
    xpIntoLevel: lvl - 1,
    xpForNext: BOND_LEVELS.length - 1,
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

export function careAction(type) {
  // Caring keeps Starlight energized for BC Curriculum Bond Missions —
  // it NEVER raises Bond Level or Bond XP on its own (prevents pet-spam!).
  if (type === 'feed') {
    _state.care.hunger = clamp100(_state.care.hunger + 22);
    _state.care.happiness = clamp100(_state.care.happiness + 8);
  } else if (type === 'brush') {
    _state.care.sparkle = clamp100(_state.care.sparkle + 24);
    _state.care.happiness = clamp100(_state.care.happiness + 10);
  } else if (type === 'pet') {
    _state.care.happiness = clamp100(_state.care.happiness + 20);
    _state.care.sparkle = clamp100(_state.care.sparkle + 6);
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
  _state.care.happiness = clamp100(_state.care.happiness + 12);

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
    'unicornName',
    'onboardingComplete',
    'tutorialComplete',
    'gradeMode',
    'skyMode',
    'muted',
  ]);
  if (!allowed.has(key)) return false;
  _state[key] = val;
  notify(`option:${key}`);
  return true;
}

export function resetAll() {
  _state = createDefaultState();
  notify('reset');
  return _state;
}

export function tickCareDecay() {
  const nextHunger = clamp100(_state.care.hunger - 1);
  const nextHappiness = clamp100(_state.care.happiness - 1);
  const nextSparkle = clamp100(_state.care.sparkle - 1);
  if (
    nextHunger === _state.care.hunger &&
    nextHappiness === _state.care.happiness &&
    nextSparkle === _state.care.sparkle
  ) {
    return false;
  }
  _state.care.hunger = nextHunger;
  _state.care.happiness = nextHappiness;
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
  }

  const gemsEarned = Math.max(0, Math.round(gems));
  _state.gems += gemsEarned;
  _state.care.happiness = clamp100(_state.care.happiness + 10);
  _state.care.sparkle = clamp100(_state.care.sparkle + 4);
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
