import test from 'node:test';
import assert from 'node:assert/strict';
import { installLocalStorageStub } from './helpers/localStorageStub.mjs';

const ls = installLocalStorageStub();

const {
  classifyPresentationMode,
  prepareDiegeticQuest,
  CURRICULUM_PILLARS,
  getRandomQuest,
} = await import('../src/data/curriculum.js');
const {
  FESTIVAL_SUBJECTS,
  FESTIVAL_CLEARING,
  getLocalDateKey,
  createEmptyFestivalCard,
  getNextUnstampedSubject,
  isFestivalComplete,
  resolveStationAnchor,
  computeArchAnchors,
} = await import('../src/state/festivalLoop.js');
const gameState = await import('../src/state/gameState.js');
const {
  ALLOWED_THEMES,
  ALLOWED_EMOTES,
  EMOTE_LABELS,
  THEME_DEFS,
  VOTE_STICKERS,
} = await import('../src/data/coopPresets.js');
const sound = await import('../src/audio/sound.js');

test('coopPresets exports consistent browser/worker allowlists', () => {
  assert.equal(THEME_DEFS.length, 6);
  assert.equal(ALLOWED_THEMES.size, 6);
  assert.equal(ALLOWED_EMOTES.size, 6);
  for (const emoji of ALLOWED_EMOTES) {
    assert.ok(typeof EMOTE_LABELS[emoji] === 'string' && EMOTE_LABELS[emoji].length > 0);
  }
  assert.deepEqual(Object.keys(VOTE_STICKERS).sort(), ['crown', 'heart', 'star']);
});

test('classifyPresentationMode handles kinetic short numeric & pedestal story/long/meta items', () => {
  assert.equal(
    classifyPresentationMode({
      topicId: 'math_operations',
      prompt: 'What is 14 + 9?',
      options: [21, 22, 23, 24],
      answer: 23,
    }),
    'kinetic'
  );
  assert.equal(
    classifyPresentationMode({
      topicId: 'ela_stories',
      prompt: 'Short?',
      options: ['A', 'B', 'C'],
      answer: 'A',
    }),
    'pedestal'
  );
  assert.equal(
    classifyPresentationMode({
      topicId: 'sci_matter',
      prompt: 'Which answer fits?',
      options: ['Ice', 'Water', 'Steam', 'All of the above'],
      answer: 'All of the above',
    }),
    'pedestal'
  );
  assert.equal(
    classifyPresentationMode({
      topicId: 'sci_matter',
      prompt: 'Short prompt?',
      options: ['A very long option exceeding sixteen chars', 'Short'],
      answer: 'Short',
    }),
    'pedestal'
  );
  assert.equal(
    classifyPresentationMode({
      topicId: 'sci_matter',
      prompt: 'x'.repeat(79),
      options: ['Yes', 'No'],
      answer: 'Yes',
    }),
    'pedestal'
  );
});

test('prepareDiegeticQuest preserves prompt/options immutability, answer, and META_OPTION_RE items', () => {
  const original = {
    topicId: 'math_operations',
    prompt: 'What is 5 + 7?',
    options: [10, 11, 12, 13],
    answer: 12,
  };
  const copyBefore = [...original.options];
  const prepared = prepareDiegeticQuest(original, 3);
  assert.deepEqual(original.options, copyBefore);
  assert.equal(prepared.mode, 'kinetic');
  assert.equal(prepared.displayOptions.length, 3);
  assert.ok(prepared.displayOptions.includes(12));

  const metaQ = {
    topicId: 'sci_matter',
    prompt: 'Which is water?',
    options: ['Ice', 'Steam', 'Liquid', 'All of the above'],
    answer: 'All of the above',
  };
  const preparedMeta = prepareDiegeticQuest(metaQ, 3);
  assert.equal(preparedMeta.mode, 'pedestal');
  assert.equal(preparedMeta.displayOptions.length, 4);
  assert.ok(preparedMeta.displayOptions.includes('All of the above'));
});

test('kinetic coverage across sampled BC Grade 2/3 quests', () => {
  let kinetic = 0;
  const total = 120;
  for (let i = 0; i < total; i++) {
    const pillar = CURRICULUM_PILLARS[i % CURRICULUM_PILLARS.length];
    const q = getRandomQuest(pillar.id, i % 2 === 0 ? 2 : 3);
    if (classifyPresentationMode(q) === 'kinetic') kinetic += 1;
  }
  assert.ok(kinetic > 0, `expected some kinetic quests, got ${kinetic}/${total}`);
});

test('festivalLoop derives from CURRICULUM_PILLARS and resolves locked biomes to Festival Clearing', () => {
  assert.equal(FESTIVAL_SUBJECTS.length, 6);
  const mathUnlocked = resolveStationAnchor('math', ['sanctuary', 'meadow']);
  assert.equal(mathUnlocked.inClearing, false);
  assert.equal(mathUnlocked.x, -54);

  const summitLocked = resolveStationAnchor('world', ['sanctuary', 'meadow']);
  assert.equal(summitLocked.inClearing, true);
  assert.equal(summitLocked.x, FESTIVAL_CLEARING.x);
  assert.equal(summitLocked.z, FESTIVAL_CLEARING.z);

  const arches = computeArchAnchors({ x: 0, z: 0, yaw: 0 }, 4.2);
  assert.equal(arches.length, 3);
  assert.equal(arches[0].x, -4.2);
  assert.equal(arches[1].x, 0);
  assert.equal(arches[2].x, 4.2);

  const empty = createEmptyFestivalCard(getLocalDateKey());
  assert.equal(getNextUnstampedSubject(empty), 'math');
  assert.equal(isFestivalComplete(empty), false);
});

test('gameState completeDiegeticChallenge defaults awardFestivalStamp=false, enforces challengeId idempotency, and grants +40 bonus on 6/6', () => {
  gameState.resetAll();
  const q1 = { subject: 'math', topicId: 'math_operations', prompt: '1+1?', why: '2!' };
  const rLegacy = gameState.completeDiegeticChallenge({ quest: q1, challengeId: 'c1' });
  assert.equal(rLegacy.duplicate, false);
  assert.equal(rLegacy.newlyStamped, false);
  assert.equal(gameState.getSessionFestival().stamps.math, false);
  assert.equal(gameState.getState().stats.math, 1);

  const rDup = gameState.completeDiegeticChallenge({ quest: q1, challengeId: 'c1' });
  assert.equal(rDup.duplicate, true);
  assert.equal(gameState.getState().stats.math, 1);

  const gemsBefore = gameState.getState().gems;
  const unlockRes = gameState.completeDiegeticChallenge({
    quest: { subject: 'science', topicId: 'sci_matter', prompt: '2+2?' },
    unlockItemId: 'crystalSnowflake',
    awardFestivalStamp: false,
  });
  assert.equal(typeof unlockRes.unlockedItem, 'object');
  assert.equal(unlockRes.unlockedItem.id, 'crystalSnowflake');
  assert.ok(gameState.getState().gems >= gemsBefore + 8);

  const subjects = ['math', 'word', 'science', 'world', 'adst', 'artsPhe'];
  let lastRes = null;
  for (const sid of subjects) {
    lastRes = gameState.completeDiegeticChallenge({
      quest: { subject: sid, topicId: `${sid}_u`, prompt: `Q-${sid}` },
      awardFestivalStamp: true,
    });
  }
  assert.equal(lastRes.festivalJustCompleted, true);
  assert.equal(gameState.getState().festivalDaysCompleted, 1);
  assert.ok(lastRes.gemsEarned >= 52); // 12 + 40 festival bonus
});

test('narrationMuted coerces boolean and stops speech/voice while leaving muted=false for chimes', () => {
  gameState.resetAll();
  gameState.setOption('narrationMuted', 1);
  assert.equal(gameState.getState().narrationMuted, true);
  assert.equal(gameState.getState().muted, false);

  let ended = false;
  const okVoice = sound.playVoiceClip('intro_1', 'hello', { onEnd: () => { ended = true; } });
  assert.equal(okVoice, false);
  assert.equal(ended, true);

  let ttsEnded = false;
  const okTts = sound.speakText('hello', { onEnd: () => { ttsEnded = true; } });
  assert.equal(okTts, false);
  assert.equal(ttsEnded, true);

  assert.equal(gameState.persist(), true);
  ls._setFailWrites(true);
  assert.equal(gameState.persist(), false);
  ls._setFailWrites(false);
});
