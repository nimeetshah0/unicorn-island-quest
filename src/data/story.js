/* =====================================================================
   Unicorn Island 3D — "The Legend of the Shattered Aurora Rainbow"
   Cohesive 8-chapter story weaving together BC Curriculum lands,
   all 4 live 3D mini-games, Unicorn Bonding, and Aurora Sapphires.
   Universal voice-over scripts synced with Gemini 3.8 Flash TTS clips.
   ===================================================================== */

export const CHARACTER_VOICES = {
  'Pip the Fairy': {
    voice: 'Leda',
    style: 'warm, cheerful, whimsical fairy storyteller speaking clearly to a 7-year-old',
  },
  'Professor Cedar': {
    voice: 'Sadaltager',
    style: 'gentle, wise, cozy snowy owl mentor speaking warmly and clearly to a child',
  },
  'Comet the Racer': {
    voice: 'Puck',
    style: 'playful, upbeat, friendly racing unicorn speaking energetically to a kid',
  },
};

export function formatStoryText(template, state = {}) {
  const playerName = state?.playerName || 'brave explorer';
  const unicornName = state?.unicornName || 'your unicorn';
  return String(template || '')
    .replaceAll('{playerName}', playerName)
    .replaceAll('{unicornName}', unicornName);
}

export const INTRO_SHOTS = [
  {
    id: 'intro_1',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    text: 'Oh, brave explorer! A swirling winter gust shattered the Great Aurora Rainbow into 8 sparkling sapphires across Unicorn Island!',
  },
  {
    id: 'intro_2',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    text: 'The sapphires landed on magical BC learning crystals and fun mini-games — like the Unicorn Race and Rainbow Melody Pads!',
  },
  {
    id: 'intro_3',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    text: 'Follow my glowing fairy path with your unicorn! Recover all 8 sapphires together to light up the Aurora Sky!',
  },
];

export const FINALE_OUTRO_SHOT = {
  id: 'finale_2',
  speaker: 'Professor Cedar',
  speakerEmoji: '🦉',
  text: 'Hoo-hoo! Look at the glowing Northern Lights — Unicorn Island will always remember our Aurora Island Guardians!',
};

export const STORY_CHAPTERS = [
  {
    id: 'ch1_sunbeam',
    num: 1,
    title: 'Ch 1: The Sunbeam Spark',
    shardName: 'Sunbeam Sapphire',
    shardEmoji: '💛',
    shardColor: '#fbbf24',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    introVoiceId: 'ch1_intro',
    outroVoiceId: 'ch1_outro',
    introText:
      'Brave explorer, a sneaky winter gust shattered the Great Aurora Rainbow into 8 sparkling sapphires! Solve your first BC learning crystal with your unicorn to wake the Sunbeam Sapphire!',
    outroText:
      'WHOOSH! The warm Sunbeam Sapphire is glowing again! Now follow me to the musical snow pads!',
    goalLabel: 'Solve 1 BC Quest',
    rewardGems: 20,
    rewardItemId: null,
    target: { kind: 'academy' },
    isRunComplete(run) {
      return Boolean(run && run.kind === 'quest' && !run.isBondMission);
    },
  },
  {
    id: 'ch2_melody',
    num: 2,
    title: 'Ch 2: Song of the Snow Pads',
    shardName: 'Songbird Sapphire',
    shardEmoji: '🎵',
    shardColor: '#14b8a6',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    introVoiceId: 'ch2_intro',
    outroVoiceId: 'ch2_outro',
    introText:
      'The chilly wind froze Unicorn Island’s music! Step on the glowing Rainbow Melody Pads and repeat the magical song to free the Songbird Sapphire!',
    outroText:
      'Listen to that sparkle! Music fills the valley again — and the Whispering Woods are waking up!',
    goalLabel: 'Clear Round 1 of Melody Steps',
    rewardGems: 25,
    rewardItemId: null,
    target: { kind: 'minigame', gameId: 'melody' },
    isRunComplete(run) {
      return Boolean(run && run.kind === 'minigame' && run.gameId === 'melody' && (run.score || 0) >= 1);
    },
  },
  {
    id: 'ch3_woods',
    num: 3,
    title: 'Ch 3: Secrets of Whispering Woods',
    shardName: 'Whispering Sapphire',
    shardEmoji: '📖',
    shardColor: '#10b981',
    speaker: 'Professor Cedar',
    speakerEmoji: '🦉',
    introVoiceId: 'ch3_intro',
    outroVoiceId: 'ch3_outro',
    introText:
      'Hoo-hoo, brave explorer! Your melody woke the ancient story trees. Crack a Reading crystal in Whispering Woods to recover the Whispering Sapphire!',
    outroText:
      'Magnificent reading! Hey — hear those hoofbeats? Comet zoomed away with the Rose Sapphire!',
    goalLabel: 'Solve 1 BC Reading Quest',
    rewardGems: 25,
    rewardItemId: null,
    target: { kind: 'biome', biomeId: 'woods', subject: 'word' },
    isRunComplete(run) {
      return Boolean(run && run.kind === 'quest' && !run.isBondMission && run.subject === 'word');
    },
  },
  {
    id: 'ch4_race',
    num: 4,
    title: 'Ch 4: Comet’s Starlight Race',
    shardName: 'Rose Sapphire',
    shardEmoji: '🏁',
    shardColor: '#ec4899',
    speaker: 'Comet the Racer',
    speakerEmoji: '🦄',
    introVoiceId: 'ch4_intro',
    outroVoiceId: 'ch4_outro',
    introText:
      'Catch me if you can, you and your unicorn! Gallop through all 8 rainbow gates around the South Oval — hit the glowing boost pads to zoom!',
    outroText:
      'Whoa, what an awesome ride! Here is the Rose Sapphire — you two make an unstoppable team!',
    goalLabel: 'Finish Starlight Unicorn Race',
    rewardGems: 25,
    rewardItemId: null,
    target: { kind: 'minigame', gameId: 'race' },
    isRunComplete(run) {
      return Boolean(run && run.kind === 'minigame' && run.gameId === 'race' && run.won);
    },
  },
  {
    id: 'ch5_maker',
    num: 5,
    title: 'Ch 5: Tinker & Glacier Bridge',
    shardName: 'Maker Sapphire',
    shardEmoji: '⚙️',
    shardColor: '#f97316',
    speaker: 'Professor Cedar',
    speakerEmoji: '🦉',
    introVoiceId: 'ch5_intro',
    outroVoiceId: 'ch5_outro',
    introText:
      'To rebuild the island’s rainbow bridge, we need clever engineering and science! Solve 1 BC ADST or Science crystal to forge the Maker Sapphire!',
    outroText:
      'Brilliant thinking! The bridge beams shimmer bright — and the Sky-Hoop Sapphire is floating high above the meadow!',
    goalLabel: 'Solve 1 BC ADST or Science Quest',
    rewardGems: 25,
    rewardItemId: null,
    target: { kind: 'biome', biomeId: 'tinker', subject: 'adst' },
    isRunComplete(run) {
      return Boolean(run && run.kind === 'quest' && !run.isBondMission && (run.subject === 'adst' || run.subject === 'science'));
    },
  },
  {
    id: 'ch6_hoops',
    num: 6,
    title: 'Ch 6: Soar Through Sky-Hoops',
    shardName: 'Sky-Hoop Sapphire',
    shardEmoji: '🌈',
    shardColor: '#8b5cf6',
    speaker: 'Comet the Racer',
    speakerEmoji: '🦄',
    introVoiceId: 'ch6_intro',
    outroVoiceId: 'ch6_outro',
    introText:
      'The Sky-Hoop Sapphire drifted up into the clouds! Bounce off the glowing Cloud Trampoline Pads with your unicorn and soar through 4 or more Rainbow Sky-Hoops!',
    outroText:
      'Pure sky magic! You flew like a true Unicorn Academy legend — look up at the northern stars!',
    goalLabel: 'Clear 4+ Rainbow Sky-Hoops',
    rewardGems: 30,
    rewardItemId: null,
    target: { kind: 'minigame', gameId: 'hoops' },
    isRunComplete(run) {
      return Boolean(run && run.kind === 'minigame' && run.gameId === 'hoops' && (run.score || 0) >= 4);
    },
  },
  {
    id: 'ch7_stars',
    num: 7,
    title: 'Ch 7: Alpine Starfall Catch',
    shardName: 'Starfall Sapphire',
    shardEmoji: '⭐',
    shardColor: '#38bdf8',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    introVoiceId: 'ch7_intro',
    outroVoiceId: 'ch7_outro',
    introText:
      'Look! A magical meteor shower is falling into the northern snow bowl! Catch falling stars, hearts, and super-stars to score 5 or more points and claim the Starfall Sapphire!',
    outroText:
      'Seven of eight sapphires shine together! One last grand step will light up the entire Aurora sky!',
    goalLabel: 'Score 5+ in Falling Starlight Catch',
    rewardGems: 30,
    rewardItemId: null,
    target: { kind: 'minigame', gameId: 'stars' },
    isRunComplete(run) {
      return Boolean(run && run.kind === 'minigame' && run.gameId === 'stars' && (run.score || 0) >= 5);
    },
  },
  {
    id: 'ch8_finale',
    num: 8,
    title: 'Ch 8: The Grand Aurora Finale',
    shardName: 'Aurora Crown Sapphire',
    shardEmoji: '👑',
    shardColor: '#a855f7',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    introVoiceId: 'ch8_intro',
    outroVoiceId: 'ch8_outro',
    introText:
      'It’s time for the Grand Aurora Festival, brave explorer! Reach Bond Level 2 with your unicorn and complete 1 Arts and PHE or Social Studies quest to unite all 8 sapphires!',
    outroText:
      'THE AURORA RAINBOW IS RESTORED! You saved Unicorn Island — enjoy your free Aurora Butterfly Tattoo and glowing northern lights sky!',
    goalLabel: 'Bond Lv 2 + 1 Arts/PHE or Social Quest',
    rewardGems: 50,
    rewardItemId: 'auroraButterfly',
    target: { kind: 'finale' },
    isRunComplete(run, state) {
      const bondOk = (state?.bondLevel || 1) >= 2;
      const questOk = Boolean(run && run.kind === 'quest' && !run.isBondMission && (run.subject === 'artsPhe' || run.subject === 'world'));
      return bondOk && questOk;
    },
  },
];

export const MISSION_BRIEFINGS = {
  meadow: {
    id: 'meadow',
    voiceId: 'brief_meadow',
    landmarkKey: 'meadow',
    title: 'Sunbeam Meadow Shrine',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    shortWhy: '🌻 Power up the golden number stones to brighten Sunbeam Meadow and earn sunny styles!',
    incentiveBadge: '✨ +22 First-Clear Gems · 🌻 Golden Styles & BC Math Mastery!',
    text: 'Welcome to Sunbeam Meadow! The winter gust scrambled the golden number stones and dimmed the meadow’s light. Solve Math quests here to power the crystals, earn Gems, and unlock sunny rainbow styles!',
  },
  woods: {
    id: 'woods',
    voiceId: 'brief_woods',
    landmarkKey: 'woods',
    title: 'Whispering Woods Shrine',
    speaker: 'Professor Cedar',
    speakerEmoji: '🦉',
    shortWhy: '🌲 Restore the lost storybook words to wake Whispering Woods and earn woodland styles!',
    incentiveBadge: '✨ +22 First-Clear Gems · 🧚 Fairy Wings & Woodland Styles!',
    text: 'Hoo-hoo! The ancient story trees in Whispering Woods lost their magical words in the frost! Solve Reading quests here to recover the Whispering Sapphire and unlock Fairy Wings and woodland styles!',
  },
  glacier: {
    id: 'glacier',
    voiceId: 'brief_glacier',
    landmarkKey: 'glacier',
    title: 'Glacier Cove Shrine',
    speaker: 'Professor Cedar',
    speakerEmoji: '🦉',
    shortWhy: '🧊 Melt the frozen waterfall to free Glacier Cove’s spring magic and earn glacier styles!',
    incentiveBadge: '✨ +22 First-Clear Gems · 🧊 Pegasus Wings & Glacier Styles!',
    text: 'Brrr — look at Glacier Cove! The frozen waterfall is blocking the island’s spring water and trapping magic inside the ice! Solve Science quests here to melt the freeze, forge the Maker Sapphire, and earn Pegasus Wings and Glacier styles!',
  },
  tinker: {
    id: 'tinker',
    voiceId: 'brief_tinker',
    landmarkKey: 'tinker',
    title: 'Tinker Timber Workshop',
    speaker: 'Professor Cedar',
    speakerEmoji: '🦉',
    shortWhy: '⚙️ Test clever BC engineering designs to rebuild the island’s broken rainbow bridge!',
    incentiveBadge: '✨ +22 First-Clear Gems · ⚙️ Bridge Rebuild & ADST Mastery!',
    text: 'Our wooden rainbow bridge broke in the winter storm! Help me test clever engineering designs at Tinker Timber Workshop to forge the Maker Sapphire and rebuild the island’s pathways!',
  },
  glade: {
    id: 'glade',
    voiceId: 'brief_glade',
    landmarkKey: 'glade',
    title: 'Rainbow Wellness Glade',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    shortWhy: '🎨 Brighten the island’s colour and music magic to earn aurora styles!',
    incentiveBadge: '✨ +22 First-Clear Gems · 🎨 Aurora Styles & Wellness Mastery!',
    text: 'Rainbow Wellness Glade gives every unicorn on the island its colour and sparkle! Complete Arts and Wellness quests here to brighten the glade and prepare for the Aurora Crown Sapphire!',
  },
  summit: {
    id: 'summit',
    voiceId: 'brief_summit',
    landmarkKey: 'summit',
    title: 'Aurora Summit Shrine',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    shortWhy: '🌌 Honour BC communities at the highest peak and unlock galaxy styles!',
    incentiveBadge: '✨ +22 First-Clear Gems · 🌌 Galaxy Styles & Social Studies!',
    text: 'We made it to Aurora Summit, the highest lookout on Unicorn Island! Solve Social Studies quests here to honour our communities, unite the Aurora Crown Sapphire, and unlock Starlight Galaxy styles!',
  },
  bond: {
    id: 'bond',
    voiceId: 'brief_bond',
    landmarkKey: 'bond',
    title: 'Rainbow Bond Fountain',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    shortWhy: '🌈 Complete this Bond Mission together to level up your unicorn bond and unlock new lands & superpowers!',
    incentiveBadge: '🌈 Bond Level Up! · +20 Gems · 🎁 New Superpower!',
    text: 'You took amazing care of your unicorn! Now complete this Rainbow Bond Mission to level up your bond, unlock brand-new magical lands, and earn awesome riding superpowers!',
  },
  flowers: {
    id: 'flowers',
    voiceId: null,
    landmarkKey: 'flowers',
    title: 'Blossom Rush Flower Quest',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    shortWhy: '🌸 Pick all 12 glowing meadow flowers before time runs out to weave a magical unicorn bouquet!',
    incentiveBadge: '⏱️ 45s Timed Quest · 🌸 Pick All 12 Flowers · +30 ✨ Gems!',
    text: 'Look at the glowing flower garden! Twelve magical blossoms just bloomed, and their sparkle fades in 45 seconds! Zoom through the garden on foot or on your unicorn to pick all 12 flowers before time runs out!',
  },
};

export function getStoryChapterById(chapterId, state = {}) {
  if (!chapterId) return null;
  const done = new Set(state?.story?.completedChapters || []);
  return STORY_CHAPTERS.find((ch) => ch.id === chapterId && !done.has(ch.id)) || null;
}

export function getStoryChapterForMission({ storyChapterId = null } = {}, state = {}) {
  if (!storyChapterId) return null;
  return getStoryChapterById(storyChapterId, state);
}

export const CUTSCENE_VOICE_SCRIPTS = [
  ...INTRO_SHOTS.map((s) => ({
    id: s.id,
    speaker: s.speaker,
    ...CHARACTER_VOICES[s.speaker],
    text: s.text,
  })),
  ...STORY_CHAPTERS.flatMap((ch) => [
    {
      id: ch.introVoiceId,
      speaker: ch.speaker,
      ...CHARACTER_VOICES[ch.speaker],
      text: ch.introText,
    },
    {
      id: ch.outroVoiceId,
      speaker: ch.speaker,
      ...CHARACTER_VOICES[ch.speaker],
      text: ch.outroText,
    },
  ]),
  {
    id: FINALE_OUTRO_SHOT.id,
    speaker: FINALE_OUTRO_SHOT.speaker,
    ...CHARACTER_VOICES[FINALE_OUTRO_SHOT.speaker],
    text: FINALE_OUTRO_SHOT.text,
  },
  ...Object.values(MISSION_BRIEFINGS).map((b) => ({
    id: b.voiceId,
    speaker: b.speaker,
    ...CHARACTER_VOICES[b.speaker],
    text: b.text,
  })),
];

export function getActiveChapter(state) {
  const done = new Set(state?.story?.completedChapters || []);
  return STORY_CHAPTERS.find((ch) => !done.has(ch.id)) || null;
}
