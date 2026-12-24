import test from 'node:test';
import assert from 'node:assert/strict';
import { installLocalStorageStub } from './helpers/localStorageStub.mjs';

const ls = installLocalStorageStub();
const STORAGE_KEY = 'unicorn_academy_3d_v1';

const { findCatalogItem } = await import('../src/data/catalog.js');
const gameState = await import('../src/state/gameState.js');

test('MILESTONE_UNICORNS references only valid catalog IDs', () => {
  assert.deepEqual(
    gameState.MILESTONE_UNICORNS.map((u) => [u.day, u.id, u.name]),
    [
      [1, 'uni_maple', 'Maple'],
      [3, 'uni_aurora', 'Aurora'],
      [6, 'uni_clover', 'Clover'],
      [10, 'uni_comet_jr', 'Comet Jr.'],
    ]
  );
  for (const uni of gameState.MILESTONE_UNICORNS) {
    for (const [slot, itemId] of Object.entries(uni.appearance)) {
      assert.ok(findCatalogItem(itemId), `${uni.id}.${slot}=${itemId} must exist in catalog`);
    }
  }
});

test('v1 legacy save migrates cleanly into uni_1 / Stall 0 preserving gems, cosmetics, stats, and topicStats', () => {
  const legacy = {
    playerName: 'Maya',
    hasCustomPlayerName: true,
    unicornName: 'Comet',
    gems: 135,
    bondLevel: 3,
    bondXp: 2,
    unlockedItems: ['crystalSnowflake', 'flowerCrown', 'pegasusWings'],
    stats: { math: 7, word: 5, science: 4, world: 2, adst: 1, artsPhe: 3 },
    topicStats: { math_operations: 4, sci_matter: 2 },
    appearance: {
      unicorn: {
        coat: 'glacierBlue',
        mane: 'skyBlue',
        horn: 'crystalSpiral',
        accessory: 'pegasusWings',
        tattoo: 'crystalSnowflake',
      },
    },
    care: { hunger: 62, energy: 71, sparkle: 88, happiness: 93 },
    careChecklist: { feed: true, brush: true, pet: false, rest: true },
  };
  ls.setItem(STORAGE_KEY, JSON.stringify(legacy));
  const s = gameState.reloadFromStorage();

  assert.equal(s.activeUnicornId, 'uni_1');
  assert.equal(s.activeStallIndex, 0);
  assert.deepEqual(s.parkedStables, []);
  assert.equal(s.unicornName, 'Comet');
  assert.equal(s.gems, 135);
  assert.equal(s.bondLevel, 3);
  assert.ok(s.unlockedItems.includes('crystalSnowflake'));
  assert.ok(s.unlockedItems.includes('pegasusWings'));
  assert.equal(s.stats.math, 7);
  assert.equal(s.stats.word, 5);
  assert.equal(s.topicStats.math_operations, 4);
  assert.equal(s.topicStats.sci_matter, 2);
  assert.equal(s.appearance.unicorn.coat, 'glacierBlue');
  assert.equal(s.care.sparkle, 88);
  assert.equal(s.careChecklist.feed, true);
  assert.equal(s.careChecklist.pet, false);
});

test('adoptUnicorn assigns lowest unused stallIndex 0..4, rejects duplicates, and enforces 5-unicorn cap', () => {
  gameState.resetAll();
  const bad = gameState.adoptUnicorn({ id: '   ', name: 'Ghost' });
  assert.deepEqual(bad, { ok: false, reason: 'invalid' });

  const r1 = gameState.adoptUnicorn({ id: 'uni_a', name: 'A' });
  const r2 = gameState.adoptUnicorn({ id: 'uni_b', name: 'B' });
  const r3 = gameState.adoptUnicorn({ id: 'uni_c', name: 'C' });
  const r4 = gameState.adoptUnicorn({ id: 'uni_d', name: 'D' });

  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(r3.ok, true);
  assert.equal(r4.ok, true);
  assert.deepEqual(
    gameState.getState().parkedStables.map((u) => u.stallIndex),
    [1, 2, 3, 4]
  );
  assert.deepEqual(r1.unicorn.care, { hunger: 85, energy: 85, sparkle: 85, happiness: 90 });
  assert.deepEqual(r1.unicorn.careChecklist, { feed: false, brush: false, pet: false, rest: false });
  assert.equal(r1.unicorn.bondLevel, 1);

  assert.deepEqual(gameState.adoptUnicorn({ id: 'uni_1', name: 'Active Dup' }), {
    ok: false,
    reason: 'duplicate',
  });
  assert.deepEqual(gameState.adoptUnicorn({ id: 'uni_b', name: 'Parked Dup' }), {
    ok: false,
    reason: 'duplicate',
  });
  assert.deepEqual(gameState.adoptUnicorn({ id: 'uni_e', name: 'Too Many' }), {
    ok: false,
    reason: 'full',
  });

  // Ensure gap-filling assigns lowest unused stall index
  const gapState = gameState.normalizeState({
    activeUnicornId: 'uni_1',
    activeStallIndex: 2,
    parkedStables: [
      { id: 'uni_x', stallIndex: 0, name: 'X' },
      { id: 'uni_y', stallIndex: 3, name: 'Y' },
    ],
  });
  ls.setItem(STORAGE_KEY, JSON.stringify(gapState));
  gameState.reloadFromStorage();
  const rGap = gameState.adoptUnicorn({ id: 'uni_z', name: 'Z' });
  assert.equal(rGap.ok, true);
  assert.equal(rGap.unicorn.stallIndex, 1);
});

test('round-trip swapActiveUnicorn preserves name, appearance, care, careChecklist, bondLevel with zero duplicates', () => {
  gameState.resetAll();
  gameState.setOption('unicornName', 'Starlight');
  gameState.setAppearance('unicorn', {
    coat: 'starlightGalaxy',
    mane: 'rainbowPrism',
    horn: 'starlightHalo',
    accessory: 'royalTiara',
    tattoo: 'starBurst',
  });
  gameState.careAction('feed');
  gameState.careAction('pet');
  gameState.completeBondMission(['math', 'word'], 20);
  const sBefore = gameState.getState();
  const starSnapshot = {
    id: sBefore.activeUnicornId,
    stallIndex: sBefore.activeStallIndex,
    name: sBefore.unicornName,
    appearance: { ...sBefore.appearance.unicorn },
    care: { ...sBefore.care },
    careChecklist: { ...sBefore.careChecklist },
    bondLevel: sBefore.bondLevel,
  };

  const mapleSpec = gameState.MILESTONE_UNICORNS[0];
  const adoptRes = gameState.adoptUnicorn(mapleSpec);
  assert.equal(adoptRes.ok, true);
  const mapleSnapshot = {
    id: adoptRes.unicorn.id,
    stallIndex: adoptRes.unicorn.stallIndex,
    name: adoptRes.unicorn.name,
    appearance: { ...adoptRes.unicorn.appearance },
    care: { ...adoptRes.unicorn.care },
    careChecklist: { ...adoptRes.unicorn.careChecklist },
    bondLevel: adoptRes.unicorn.bondLevel,
  };

  const events = [];
  const unsub = gameState.subscribe((_, reason) => events.push(reason));

  const swap1 = gameState.swapActiveUnicorn(mapleSpec.id);
  assert.deepEqual(swap1, {
    ok: true,
    activeUnicornId: mapleSpec.id,
    activeStallIndex: 1,
    unicornName: 'Maple',
  });
  assert.equal(events.at(-1), 'unicorn-swap');

  const mid = gameState.getState();
  assert.equal(mid.activeUnicornId, mapleSnapshot.id);
  assert.equal(mid.activeStallIndex, mapleSnapshot.stallIndex);
  assert.equal(mid.unicornName, mapleSnapshot.name);
  assert.deepEqual(mid.appearance.unicorn, mapleSnapshot.appearance);
  assert.deepEqual(mid.care, mapleSnapshot.care);
  assert.deepEqual(mid.careChecklist, mapleSnapshot.careChecklist);
  assert.equal(mid.bondLevel, mapleSnapshot.bondLevel);
  assert.equal(mid.bondXp, 0);

  const idsAfter1 = [mid.activeUnicornId, ...mid.parkedStables.map((u) => u.id)];
  assert.equal(new Set(idsAfter1).size, idsAfter1.length);
  assert.deepEqual(mid.parkedStables[0], starSnapshot);

  // Swap back to Starlight
  const swap2 = gameState.swapActiveUnicorn('uni_1');
  assert.deepEqual(swap2, {
    ok: true,
    activeUnicornId: 'uni_1',
    activeStallIndex: 0,
    unicornName: 'Starlight',
  });
  const back = gameState.getState();
  assert.equal(back.activeUnicornId, starSnapshot.id);
  assert.equal(back.activeStallIndex, starSnapshot.stallIndex);
  assert.equal(back.unicornName, starSnapshot.name);
  assert.deepEqual(back.appearance.unicorn, starSnapshot.appearance);
  assert.deepEqual(back.care, starSnapshot.care);
  assert.deepEqual(back.careChecklist, starSnapshot.careChecklist);
  assert.equal(back.bondLevel, starSnapshot.bondLevel);
  assert.equal(back.bondXp, starSnapshot.bondLevel - 1);
  assert.deepEqual(back.parkedStables[0], mapleSnapshot);

  unsub();
});

test('swapActiveUnicorn handles unknown and already_active with zero mutation', () => {
  gameState.resetAll();
  gameState.adoptUnicorn(gameState.MILESTONE_UNICORNS[0]);
  const before = structuredClone(gameState.getState());
  const events = [];
  const unsub = gameState.subscribe((_, reason) => events.push(reason));

  assert.deepEqual(gameState.swapActiveUnicorn('uni_1'), {
    ok: false,
    reason: 'already_active',
  });
  assert.deepEqual(gameState.swapActiveUnicorn('uni_nope'), {
    ok: false,
    reason: 'missing',
  });
  assert.deepEqual(gameState.getState(), before);
  assert.equal(events.length, 0);

  unsub();
});

test('persist failure rolls back swapActiveUnicorn and adoptUnicorn without firing subscribers', () => {
  gameState.resetAll();
  gameState.setOption('unicornName', 'Starlight');
  gameState.completeBondMission(['math', 'word'], 10);
  gameState.adoptUnicorn(gameState.MILESTONE_UNICORNS[0]);

  const beforeSwap = structuredClone(gameState.getState());
  const events = [];
  const unsub = gameState.subscribe((_, reason) => events.push(reason));

  ls._setFailWrites(true);
  try {
    const swapRes = gameState.swapActiveUnicorn('uni_maple');
    assert.deepEqual(swapRes, { ok: false, reason: 'persist_failed' });
    assert.deepEqual(gameState.getState(), beforeSwap);
    assert.equal(events.length, 0);

    const adoptRes = gameState.adoptUnicorn(gameState.MILESTONE_UNICORNS[1]);
    assert.deepEqual(adoptRes, { ok: false, reason: 'persist_failed' });
    assert.deepEqual(gameState.getState(), beforeSwap);
    assert.equal(events.length, 0);
  } finally {
    ls._setFailWrites(false);
    unsub();
  }
});

test('normalizeState repairs duplicate stallIndex, duplicate id, out-of-range stalls, malformed entries, and >4 cap', () => {
  const dirty = {
    activeUnicornId: '  uni_main  ',
    activeStallIndex: 99,
    unicornName: '   ',
    parkedStables: [
      null,
      'not-an-object',
      [],
      { id: '', name: 'EmptyId', stallIndex: 0 },
      { id: 'uni_main', name: 'DupActive', stallIndex: 1 },
      { id: 'uni_a', name: '  Avery very very very long unicorn name!  ', stallIndex: 4, bondLevel: 999, care: { hunger: -5, energy: 150, sparkle: 'bad', happiness: 40 }, careChecklist: { feed: 1, brush: 0 } },
      { id: 'uni_a', name: 'DupParked', stallIndex: 2 },
      { id: 'uni_b', name: 'B', stallIndex: 4 }, // collides with activeStallIndex=4
      { id: 'uni_c', name: 'C', stallIndex: -3 }, // out-of-range
      { id: 'uni_d', name: 'D', stallIndex: 12 }, // out-of-range
      { id: 'uni_e', name: 'E', stallIndex: 1 }, // collides with repaired stall
      { id: 'uni_f', name: 'OverCap', stallIndex: 2 }, // exceeds max 4 parked
    ],
  };

  const clean = gameState.normalizeState(dirty);
  assert.equal(clean.activeUnicornId, 'uni_main');
  assert.equal(clean.activeStallIndex, 4);
  assert.equal(clean.unicornName, 'Starlight');
  assert.equal(clean.parkedStables.length, 4);
  assert.deepEqual(
    clean.parkedStables.map((u) => u.id),
    ['uni_a', 'uni_b', 'uni_c', 'uni_d']
  );
  assert.deepEqual(
    clean.parkedStables.map((u) => u.stallIndex),
    [0, 1, 2, 3]
  );
  assert.equal(clean.parkedStables[0].name.length, 24);
  assert.equal(clean.parkedStables[0].bondLevel, 7);
  assert.deepEqual(clean.parkedStables[0].care, { hunger: 0, energy: 100, sparkle: 80, happiness: 40 });
  assert.deepEqual(clean.parkedStables[0].careChecklist, {
    feed: true,
    brush: false,
    pet: false,
    rest: false,
  });
});

test('checkMilestoneUnicorns unlocks Day 1 Maple when festivalDaysCompleted reaches 1', () => {
  gameState.resetAll();
  assert.deepEqual(gameState.checkMilestoneUnicorns(), []);

  const subjects = ['math', 'word', 'science', 'world', 'adst', 'artsPhe'];
  let lastRes = null;
  for (const sid of subjects) {
    lastRes = gameState.completeDiegeticChallenge({
      quest: { subject: sid, topicId: `${sid}_u`, prompt: `MilestoneQ-${sid}` },
      awardFestivalStamp: true,
    });
  }
  assert.equal(lastRes.festivalJustCompleted, true);
  assert.equal(gameState.getState().festivalDaysCompleted, 1);
  assert.equal(lastRes.adoptedUnicorns.length, 1);
  assert.equal(lastRes.adoptedUnicorns[0].id, 'uni_maple');
  assert.equal(lastRes.adoptedUnicorns[0].stallIndex, 1);

  // Calling again is idempotent
  assert.deepEqual(gameState.checkMilestoneUnicorns(), []);
});
