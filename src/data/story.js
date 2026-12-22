/* =====================================================================
   Unicorn Island 3D — "The Legend of the Shattered Aurora Rainbow"
   Cohesive 8-chapter story weaving together BC Curriculum lands,
   all 4 live 3D mini-games, Unicorn Bonding, and Aurora Shards.
   ===================================================================== */

export function formatStoryText(template, state = {}) {
  const playerName = state?.playerName || 'Vaani';
  const unicornName = state?.unicornName || 'Starlight';
  return String(template || '')
    .replaceAll('{playerName}', playerName)
    .replaceAll('{unicornName}', unicornName);
}

export const STORY_CHAPTERS = [
  {
    id: 'ch1_sunbeam',
    num: 1,
    title: 'Ch 1: The Sunbeam Spark',
    shardName: 'Sunbeam Shard',
    shardEmoji: '💛',
    shardColor: '#fbbf24',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    introText:
      'Oh {playerName}, a sneaky winter gust shattered the Great Aurora Rainbow into 8 sparkling shards! Solve your first BC learning crystal with {unicornName} to wake the Sunbeam Shard!',
    outroText:
      'WHOOSH! The warm Sunbeam Shard is glowing again! Now follow me to the musical snow pads!',
    goalLabel: 'Solve 1 BC Quest',
    rewardGems: 20,
    rewardItemId: null,
    target: { kind: 'academy' },
    isComplete(state) {
      return (state?.questsCompleted || 0) >= 1;
    },
  },
  {
    id: 'ch2_melody',
    num: 2,
    title: 'Ch 2: Song of the Snow Pads',
    shardName: 'Songbird Shard',
    shardEmoji: '🎵',
    shardColor: '#14b8a6',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    introText:
      'The chilly wind froze Unicorn Island’s music! Step on the glowing Rainbow Melody Pads and repeat the magical song to free the Songbird Shard!',
    outroText:
      'Listen to that sparkle! Music fills the valley again — and the Whispering Woods are waking up!',
    goalLabel: 'Clear Round 1 of Melody Steps',
    rewardGems: 25,
    rewardItemId: null,
    target: { kind: 'minigame', gameId: 'melody' },
    isComplete(state) {
      return (state?.miniGames?.melodyBestRound || 0) >= 1;
    },
  },
  {
    id: 'ch3_woods',
    num: 3,
    title: 'Ch 3: Secrets of Whispering Woods',
    shardName: 'Whispering Shard',
    shardEmoji: '📖',
    shardColor: '#10b981',
    speaker: 'Professor Cedar',
    speakerEmoji: '🦉',
    introText:
      'Hoo-hoo, brave {playerName}! Your melody woke the ancient story trees. Crack a Reading crystal in Whispering Woods to recover the Whispering Shard!',
    outroText:
      'Magnificent reading! Hey — hear those hoofbeats? Comet zoomed away with the Rose Shard!',
    goalLabel: 'Solve 1 BC Reading Quest',
    rewardGems: 25,
    rewardItemId: null,
    target: { kind: 'biome', biomeId: 'woods', subject: 'word' },
    isComplete(state) {
      return (state?.stats?.word || 0) >= 1;
    },
  },
  {
    id: 'ch4_race',
    num: 4,
    title: 'Ch 4: Comet’s Starlight Race',
    shardName: 'Rose Shard',
    shardEmoji: '🏁',
    shardColor: '#ec4899',
    speaker: 'Comet the Racer',
    speakerEmoji: '🦄',
    introText:
      'Catch me if you can, {playerName} and {unicornName}! Gallop through all 8 rainbow gates around the South Oval — hit the glowing boost pads to zoom!',
    outroText:
      'Whoa, what an awesome ride! Here is the Rose Shard — you two make an unstoppable team!',
    goalLabel: 'Finish Starlight Unicorn Race',
    rewardGems: 25,
    rewardItemId: null,
    target: { kind: 'minigame', gameId: 'race' },
    isComplete(state) {
      return state?.miniGames?.raceBestSec !== null && state?.miniGames?.raceBestSec !== undefined;
    },
  },
  {
    id: 'ch5_maker',
    num: 5,
    title: 'Ch 5: Tinker & Glacier Bridge',
    shardName: 'Maker Shard',
    shardEmoji: '⚙️',
    shardColor: '#f97316',
    speaker: 'Professor Cedar',
    speakerEmoji: '🦉',
    introText:
      'To rebuild the island’s rainbow bridge, we need clever engineering and science! Solve 1 BC ADST or Science crystal to forge the Maker Shard!',
    outroText:
      'Brilliant thinking! The bridge beams shimmer bright — and the Sky-Hoop Shard is floating high above the meadow!',
    goalLabel: 'Solve 1 BC ADST or Science Quest',
    rewardGems: 25,
    rewardItemId: null,
    target: { kind: 'biome', biomeId: 'tinker', subject: 'adst' },
    isComplete(state) {
      return (state?.stats?.adst || 0) + (state?.stats?.science || 0) >= 1;
    },
  },
  {
    id: 'ch6_hoops',
    num: 6,
    title: 'Ch 6: Soar Through Sky-Hoops',
    shardName: 'Sky-Hoop Shard',
    shardEmoji: '🌈',
    shardColor: '#8b5cf6',
    speaker: 'Comet the Racer',
    speakerEmoji: '🦄',
    introText:
      'The Sky-Hoop Shard drifted up into the clouds! Bounce off the glowing Cloud Trampoline Pads with {unicornName} and soar through 4 or more Rainbow Sky-Hoops!',
    outroText:
      'Pure sky magic! You flew like a true Unicorn Academy legend — look up at the northern stars!',
    goalLabel: 'Clear 4+ Rainbow Sky-Hoops',
    rewardGems: 30,
    rewardItemId: null,
    target: { kind: 'minigame', gameId: 'hoops' },
    isComplete(state) {
      return (state?.miniGames?.hoopsBest || 0) >= 4;
    },
  },
  {
    id: 'ch7_stars',
    num: 7,
    title: 'Ch 7: Alpine Starfall Catch',
    shardName: 'Starfall Shard',
    shardEmoji: '⭐',
    shardColor: '#38bdf8',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    introText:
      'Look! A magical meteor shower is falling into the northern snow bowl! Catch falling stars, hearts, and super-stars to score 5+ points and claim the Starfall Shard!',
    outroText:
      'Seven of eight shards shine together! One last grand step will light up the entire Aurora sky!',
    goalLabel: 'Score 5+ in Falling Starlight Catch',
    rewardGems: 30,
    rewardItemId: null,
    target: { kind: 'minigame', gameId: 'stars' },
    isComplete(state) {
      return (state?.miniGames?.starsBest || 0) >= 5;
    },
  },
  {
    id: 'ch8_finale',
    num: 8,
    title: 'Ch 8: The Grand Aurora Finale',
    shardName: 'Aurora Crown',
    shardEmoji: '👑',
    shardColor: '#a855f7',
    speaker: 'Pip the Fairy',
    speakerEmoji: '🧚',
    introText:
      'It’s time for the Grand Aurora Festival, {playerName}! Reach Bond Level 2 with {unicornName} and complete 1 Arts/PHE or Social Studies quest to unite all 8 shards!',
    outroText:
      'THE AURORA RAINBOW IS RESTORED!! You saved Unicorn Island, {playerName} & {unicornName} — enjoy your free Aurora Butterfly Tattoo & glowing northern lights sky!',
    goalLabel: 'Bond Lv 2 + 1 Arts/PHE or Social Quest',
    rewardGems: 50,
    rewardItemId: 'auroraButterfly',
    target: { kind: 'finale' },
    isComplete(state) {
      const bondOk = (state?.bondLevel || 1) >= 2;
      const questOk = (state?.stats?.artsPhe || 0) + (state?.stats?.world || 0) >= 1;
      return bondOk && questOk;
    },
  },
];

export function getActiveChapter(state) {
  const done = new Set(state?.story?.completedChapters || []);
  return STORY_CHAPTERS.find((ch) => !done.has(ch.id)) || null;
}
