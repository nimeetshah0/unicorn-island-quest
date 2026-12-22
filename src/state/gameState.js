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
    gradeMode: 2,
    skyMode: 'day', // 'day' | 'sunset' | 'aurora'
    muted: false,
    gems: 20,
    bondXp: 0,
    streak: 0,
    bestStreak: 0,
    questsCompleted: 0,
    stats: {
      math: 0,
      word: 0,
      science: 0,
      world: 0,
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

  return {
    ...def,
    ...parsed,
    stats: { ...def.stats, ...(parsed.stats || {}) },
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

export function getBondLevel(xp = _state.bondXp) {
  let current = BOND_LEVELS[0];
  let next = BOND_LEVELS[1] || null;
  for (let i = 0; i < BOND_LEVELS.length; i++) {
    if (xp >= BOND_LEVELS[i].minXp) {
      current = BOND_LEVELS[i];
      next = BOND_LEVELS[i + 1] || null;
    }
  }
  const span = next ? Math.max(1, next.minXp - current.minXp) : 1;
  const progress = next ? Math.min(1, Math.max(0, (xp - current.minXp) / span)) : 1;
  return {
    ...current,
    xp,
    nextLevel: next,
    progress,
    xpIntoLevel: xp - current.minXp,
    xpForNext: next ? next.minXp : current.minXp,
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
  const prevBond = getBondLevel().level;
  if (type === 'feed') {
    _state.care.hunger = clamp100(_state.care.hunger + 22);
    _state.care.happiness = clamp100(_state.care.happiness + 8);
    _state.bondXp += 10;
  } else if (type === 'brush') {
    _state.care.sparkle = clamp100(_state.care.sparkle + 24);
    _state.care.happiness = clamp100(_state.care.happiness + 10);
    _state.bondXp += 10;
  } else if (type === 'pet') {
    _state.care.happiness = clamp100(_state.care.happiness + 20);
    _state.care.sparkle = clamp100(_state.care.sparkle + 6);
    _state.bondXp += 8;
  } else {
    return { ok: false };
  }
  const newlyUnlockedBiomes = autoUnlockEligibleBiomes();
  const nextBond = getBondLevel().level;
  const leveledUp = nextBond > prevBond;
  notify(leveledUp ? 'levelup' : 'care');
  return { ok: true, leveledUp, newBondLevel: nextBond, newlyUnlockedBiomes };
}

export function awardQuestWin(subject, gems = 10, bondXp = 18, unlockTargetId = null) {
  const prevBond = getBondLevel().level;
  _state.gems += Math.max(0, Math.round(gems));
  _state.bondXp += Math.max(0, Math.round(bondXp));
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
  const nextBond = getBondLevel().level;
  const leveledUp = nextBond > prevBond;
  notify(leveledUp ? 'levelup' : 'quest-win');
  return {
    gems: _state.gems,
    bondXp: _state.bondXp,
    leveledUp,
    newBondLevel: nextBond,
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
