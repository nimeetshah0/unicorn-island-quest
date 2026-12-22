/* =====================================================================
   Vaani's Unicorn Island Quest — BC Grade 2 & Grade 3 Curriculum Data
   Canadian spelling, metric units, real Canadian coins (no penny).
   ===================================================================== */
window.BCQuestData = (function () {
  'use strict';

  const AVATARS = [
    { id: 'starlight', emoji: '🦄', name: 'Starlight', trait: 'Cloud Unicorn' },
    { id: 'aurora', emoji: '🌈', name: 'Aurora', trait: 'Rainbow Unicorn' },
    { id: 'frosty', emoji: '❄️', name: 'Frosty', trait: 'Snow Unicorn' },
    { id: 'coral', emoji: '🌊', name: 'Coral', trait: 'Sea Unicorn' },
    { id: 'bear', emoji: '🐻', name: 'Spirit Bear', trait: 'Kind & curious' },
    { id: 'owl', emoji: '🦉', name: 'Snowy Owl', trait: 'Wise observer' }
  ];

  const UNICORNS = [
    {
      id: 'starlight', name: 'Starlight', title: 'Cloud Unicorn',
      body: '#ffffff', mane: '#ec4899', mane2: '#a855f7', horn: '#fbbf24', wings: false,
      power: 'Paints silver star-paths across misty morning skies.',
      islandX: 196, islandY: 232, scale: 0.92
    },
    {
      id: 'maple', name: 'Maple', title: 'BC Forest Unicorn',
      body: '#fef3c7', mane: '#d97706', mane2: '#dc2626', horn: '#f59e0b', wings: false,
      power: 'Knows every secret cedar trail and cozy berry patch.',
      islandX: 526, islandY: 230, scale: 0.9
    },
    {
      id: 'frosty', name: 'Frosty', title: 'Glacier Winged Unicorn',
      body: '#e0f2fe', mane: '#0284c7', mane2: '#38bdf8', horn: '#e2e8f0', wings: true,
      power: 'Creates glittering snowflake bridges across alpine peaks.',
      islandX: 256, islandY: 112, scale: 0.78
    },
    {
      id: 'coral', name: 'Coral', title: 'Ocean Wave Unicorn',
      body: '#f0fdfa', mane: '#0d9488', mane2: '#2dd4bf', horn: '#fb7185', wings: false,
      power: 'Swims alongside coastal orcas and counts shimmering tidepools.',
      islandX: 120, islandY: 250, scale: 0.85
    },
    {
      id: 'ember', name: 'Ember', title: 'Campfire Cocoa Unicorn',
      body: '#ffedd5', mane: '#ea580c', mane2: '#fbbf24', horn: '#f97316', wings: false,
      power: 'Warms chilly mittens and turns cinnamon buns golden.',
      islandX: 590, islandY: 248, scale: 0.88
    },
    {
      id: 'berry', name: 'Berry', title: 'Huckleberry Unicorn',
      body: '#fce7f3', mane: '#be123c', mane2: '#c026d3', horn: '#fde047', wings: false,
      power: 'Bakes equal-slice berry pies and helps everyone share fairly.',
      islandX: 300, islandY: 254, scale: 0.86
    },
    {
      id: 'aurora', name: 'Aurora', title: 'Northern Lights Unicorn',
      body: '#f3e8ff', mane: '#7c3aed', mane2: '#2dd4bf', horn: '#fde047', wings: true,
      power: 'Dances through green and violet ribbons high above the island.',
      islandX: 530, islandY: 96, scale: 0.82
    },
    {
      id: 'crystal', name: 'Crystal', title: 'Queen of Unicorn Island',
      body: '#ffffff', mane: '#06b6d4', mane2: '#ec4899', horn: '#facc15', wings: true,
      power: 'Guards the sparkling Crystal Fountain and cheers for Vaani!',
      islandX: 660, islandY: 214, scale: 0.94
    }
  ];

  const TREATS = [
    { id: 'apple', emoji: '🍎', name: 'Starlight Apple', cost: 4, hearts: 1 },
    { id: 'carrot', emoji: '🥕', name: 'Maple Carrot', cost: 6, hearts: 1 },
    { id: 'cupcake', emoji: '🧁', name: 'Rainbow Cupcake', cost: 10, hearts: 2 }
  ];

  const LEVELS = [
    { level: 1, title: 'Sparkle Seeker', minGems: 0 },
    { level: 2, title: 'Foal Friend', minGems: 12 },
    { level: 3, title: 'Rainbow Rider', minGems: 28 },
    { level: 4, title: 'Crystal Keeper', minGems: 50 },
    { level: 5, title: 'Sky Protector', minGems: 80 },
    { level: 6, title: 'Grand Unicorn Hero', minGems: 120 }
  ];

  const DECORATIONS = [
    { id: 'fireplace', icon: '🔥', name: 'Warm Chimney Smoke', desc: 'Cozy hearth smoke drifting into the alpine air.', unlockType: 'free', unlockValue: 0, unlockLabel: 'Unlocked from Day 1!' },
    { id: 'lights', icon: '✨', name: 'Rainbow Roof Lights', desc: 'Twinkling pastel bulbs along the cabin roof.', unlockType: 'stars', unlockValue: 6, unlockLabel: 'Collect 6 Magic Gems' },
    { id: 'snowman', icon: '⛄', name: 'Unicorn Snowman', desc: 'A carrot-nosed neighbour with a berry scarf.', unlockType: 'stars', unlockValue: 12, unlockLabel: 'Collect 12 Magic Gems' },
    { id: 'cocoa', icon: '☕', name: 'Porch Hot Cocoa', desc: 'A steaming mug waiting after sledding.', unlockType: 'stat', statKey: 'mathCoins', unlockValue: 1, unlockLabel: 'Serve 1 order at Cocoa Shop' },
    { id: 'wreath', icon: '🎀', name: 'Cedar Door Wreath', desc: 'Evergreen boughs with a bright red bow.', unlockType: 'stars', unlockValue: 20, unlockLabel: 'Collect 20 Magic Gems' },
    { id: 'owl', icon: '🦉', name: 'Snowy Owl Perch', desc: 'A quiet snowy owl watching from the cedar tree.', unlockType: 'stat', statKey: 'wordStory', unlockValue: 1, unlockLabel: 'Save 1 story in Story Cabin' },
    { id: 'sled', icon: '🛷', name: 'Wooden Toboggan', desc: 'Ready for speedy snow-hill runs.', unlockType: 'stat', statKey: 'sciForces', unlockValue: 1, unlockLabel: 'Complete 1 Sled Forces quiz' },
    { id: 'canoe', icon: '🛶', name: 'Cedar Canoe', desc: 'Resting safely beside the island shoreline.', unlockType: 'stat', statKey: 'worldIndigenous', unlockValue: 1, unlockLabel: 'Match 1 Indigenous innovation' },
    { id: 'orca', icon: '🐋', name: 'Breaching Orca', desc: 'A friendly coastal orca waving from the inlet!', unlockType: 'stat', statKey: 'sciWater', unlockValue: 1, unlockLabel: 'Complete 1 Water Cycle quiz' },
    { id: 'bear', icon: '🐻‍❄️', name: 'Spirit Bear Cub', desc: 'BC’s rare white Kermode bear peeking by the pines.', unlockType: 'stars', unlockValue: 35, unlockLabel: 'Collect 35 Magic Gems' },
    { id: 'telescope', icon: '🔭', name: 'Star Telescope', desc: 'Pointed at winter constellations on the ridge.', unlockType: 'stat', statKey: 'worldAdst', unlockValue: 1, unlockLabel: 'Finish 1 Winter Inventor build' },
    { id: 'aurora', icon: '🌌', name: 'Northern Lights', desc: 'Shimmering green & violet ribbons in the sky.', unlockType: 'stars', unlockValue: 50, unlockLabel: 'Collect 50 Magic Gems' }
  ];

  const BADGES = [
    { id: 'first-gem', icon: '✨', name: 'First Sparkle', desc: 'Earn your very first Magic Gems!', check: (s) => s.stars >= 1 },
    { id: 'hatch-2', icon: '🥚', name: 'Egg Hatcher', desc: 'Hatch a 2nd unicorn friend!', check: (s) => (s.hatchedUnicorns || []).length >= 2 },
    { id: 'hatch-4', icon: '🦄', name: 'Unicorn Squad', desc: 'Welcome 4 unicorns to your island!', check: (s) => (s.hatchedUnicorns || []).length >= 4 },
    { id: 'heart-5', icon: '💖', name: 'Best Unicorn Friend', desc: 'Give any unicorn 5 friendship hearts!', check: (s) => Object.values(s.unicornHearts || {}).some((h) => h >= 5) },
    { id: 'streak-3', icon: '🌈', name: 'Rainbow Streak', desc: 'Get 3 answers right in a row!', check: (s) => (s.bestStreak || 0) >= 3 },
    { id: 'gem-50', icon: '👑', name: 'Crystal Keeper', desc: 'Collect 50 Magic Gems!', check: (s) => s.stars >= 50 },
    { id: 'math-mental', icon: '🧠', name: 'Number Wizard', desc: 'Solve 3 Number Magic puzzles.', check: (s) => s.stats.mathMental >= 3 },
    { id: 'math-coins', icon: '🪙', name: 'Treat Stand Star', desc: 'Serve 2 exact Canadian coin orders.', check: (s) => s.stats.mathCoins >= 2 },
    { id: 'math-pattern', icon: '⚖️', name: 'Pattern Balancer', desc: 'Solve 2 pattern or scale puzzles.', check: (s) => s.stats.mathPattern >= 2 },
    { id: 'math-fraction', icon: '🥧', name: 'Berry Pie Baker', desc: 'Solve 2 pie or cookie array orders.', check: (s) => s.stats.mathFraction >= 2 },
    { id: 'word-story', icon: '📚', name: 'Island Author', desc: 'Create and save a winter story.', check: (s) => s.stats.wordStory >= 1 },
    { id: 'word-detective', icon: '🕵️', name: 'Clue Detective', desc: 'Solve 2 Story Detective mysteries.', check: (s) => s.stats.wordDetective >= 2 },
    { id: 'sci-life', icon: '🐟', name: 'Salmon Steward', desc: 'Complete 1 Life Cycle wheel.', check: (s) => s.stats.sciLifecycle >= 1 },
    { id: 'sci-matter', icon: '🧪', name: 'Kitchen Chemist', desc: 'Complete 2 Kitchen Change or Heat labs.', check: (s) => s.stats.sciMatter >= 2 },
    { id: 'world-indig', icon: '🛶', name: 'Wisdom Listener', desc: 'Complete 1 Indigenous Innovation match.', check: (s) => s.stats.worldIndigenous >= 1 },
    { id: 'offscreen-3', icon: '🥾', name: 'Real-World Hero', desc: 'Finish 3 off-screen winter challenges!', check: (s) => s.completedOffscreen.length >= 3 }
  ];

  const DAILY_QUESTS = [
    {
      day: 1, title: 'Welcome to Unicorn Island!',
      tasks: [
        { id: 'd1-t1', label: 'Solve 1 Number Magic puzzle', lodge: 'math', subtab: 'mental', metricKey: 'mathMental', targetCount: 1 },
        { id: 'd1-t2', label: 'Save 1 story in Story Cabin', lodge: 'word', subtab: 'builder', metricKey: 'wordStory', targetCount: 1 }
      ],
      offscreen: { title: 'Sock Snowball Estimation', prompt: 'Gather 12–20 rolled-up socks. Ask your grown-up to guess how many, then group them by 2s, 5s, and 10s to count!', bcLink: 'Gr 2/3 Math: Estimation & Skip-Counting' }
    },
    {
      day: 2, title: 'Island Coin Market',
      tasks: [
        { id: 'd2-t1', label: 'Serve 1 order at Cocoa Shop', lodge: 'math', subtab: 'shop', metricKey: 'mathCoins', targetCount: 1 },
        { id: 'd2-t2', label: 'Try 1 Canada Postcards quiz', lodge: 'world', subtab: 'regions', metricKey: 'worldRegions', targetCount: 1 }
      ],
      offscreen: { title: 'Pocket Change Detective', prompt: 'Find 5 real Canadian coins at home (nickel, dime, quarter, loonie, toonie). Build 75¢ two different ways!', bcLink: 'Gr 2/3 Financial Literacy' }
    },
    {
      day: 3, title: 'Kitchen Science Day',
      tasks: [
        { id: 'd3-t1', label: 'Sort 2 Kitchen Changes', lodge: 'science', subtab: 'matter', metricKey: 'sciMatter', targetCount: 2 },
        { id: 'd3-t2', label: 'Solve 1 Word Snowflake', lodge: 'word', subtab: 'forge', metricKey: 'wordForge', targetCount: 1 }
      ],
      offscreen: { title: 'Ice Cube Melting Race', prompt: 'Put 1 ice cube in a sunny window, 1 near a mug, and 1 on a plate with salt. Predict which melts fastest!', bcLink: 'Gr 2 Physical Change / Gr 3 Thermal Energy' }
    },
    {
      day: 4, title: 'Pacific Salmon Trail',
      tasks: [
        { id: 'd4-t1', label: 'Complete 1 Animal Life Cycle', lodge: 'science', subtab: 'lifecycle', metricKey: 'sciLifecycle', targetCount: 1 },
        { id: 'd4-t2', label: 'Solve 1 Story Detective clue', lodge: 'word', subtab: 'detective', metricKey: 'wordDetective', targetCount: 1 }
      ],
      offscreen: { title: 'Draw a Baby & Parent', prompt: 'Draw a unicorn foal or baby bear beside its parent. Name 2 ways they look alike and 2 ways they differ!', bcLink: 'Gr 2 Life Cycles' }
    },
    {
      day: 5, title: 'Berry Pie Bakery',
      tasks: [
        { id: 'd5-t1', label: 'Serve 1 Berry Pie or Cookie Array', lodge: 'math', subtab: 'bakery', metricKey: 'mathFraction', targetCount: 1 },
        { id: 'd5-t2', label: 'Balance 1 Pattern or Scale', lodge: 'math', subtab: 'pattern', metricKey: 'mathPattern', targetCount: 1 }
      ],
      offscreen: { title: 'Snack Fraction Chef', prompt: 'Cut an apple or toast into 2 equal halves, then 4 equal quarters. Check: are all pieces equal sizes?', bcLink: 'Gr 2/3 Fractions' }
    },
    {
      day: 6, title: 'BC Coast & Waterfall',
      tasks: [
        { id: 'd6-t1', label: 'Play 1 Water Cycle quiz', lodge: 'science', subtab: 'water', metricKey: 'sciWater', targetCount: 1 },
        { id: 'd6-t2', label: 'Serve 2 Cocoa Shop orders total', lodge: 'math', subtab: 'shop', metricKey: 'mathCoins', targetCount: 2 }
      ],
      offscreen: { title: 'Follow a Raindrop', prompt: 'After rain or snow, trace where water runs from your roof or driveway toward a creek or storm drain!', bcLink: 'Gr 2 Watersheds / Gr 3 Erosion' }
    },
    {
      day: 7, title: 'Halfway Unicorn Party!',
      tasks: [
        { id: 'd7-t1', label: 'Match 1 Indigenous Innovation', lodge: 'world', subtab: 'indigenous', metricKey: 'worldIndigenous', targetCount: 1 },
        { id: 'd7-t2', label: 'Build 1 Winter Inventor mission', lodge: 'world', subtab: 'adst', metricKey: 'worldAdst', targetCount: 1 }
      ],
      offscreen: { title: 'Unicorn Reading Fort', prompt: 'Build a cozy pillow fort for reading. Test which roof shape holds up best — that’s ADST engineering!', bcLink: 'K–3 ADST Applied Design' }
    },
    {
      day: 8, title: 'Sled Forces & Magnets',
      tasks: [
        { id: 'd8-t1', label: 'Play 1 Sled Forces quiz', lodge: 'science', subtab: 'forces', metricKey: 'sciForces', targetCount: 1 },
        { id: 'd8-t2', label: 'Solve 2 Number Magic puzzles total', lodge: 'math', subtab: 'mental', metricKey: 'mathMental', targetCount: 2 }
      ],
      offscreen: { title: 'Fridge Magnet Safari', prompt: 'Test 6 kitchen objects with a fridge magnet. Which ones pull without touching?', bcLink: 'Gr 2 Forces' }
    },
    {
      day: 9, title: 'Storyteller’s Stable',
      tasks: [
        { id: 'd9-t1', label: 'Save 2 stories total', lodge: 'word', subtab: 'builder', metricKey: 'wordStory', targetCount: 2 },
        { id: 'd9-t2', label: 'Solve 2 Word Snowflakes total', lodge: 'word', subtab: 'forge', metricKey: 'wordForge', targetCount: 2 }
      ],
      offscreen: { title: 'Switch-Shoes Retelling', prompt: 'Retell a favourite story out loud from the sidekick’s or unicorn’s point of view!', bcLink: 'Gr 3 ELA Perspectives' }
    },
    {
      day: 10, title: 'Pattern & Balance Ridge',
      tasks: [
        { id: 'd10-t1', label: 'Solve 2 Pattern/Scale puzzles total', lodge: 'math', subtab: 'pattern', metricKey: 'mathPattern', targetCount: 2 },
        { id: 'd10-t2', label: 'Serve 2 Pies/Cookies total', lodge: 'math', subtab: 'bakery', metricKey: 'mathFraction', targetCount: 2 }
      ],
      offscreen: { title: 'Rainbow Pattern Line', prompt: 'Line up crayons or Lego bricks in an increasing pattern (1, 3, 5, 7…). Challenge someone to guess the rule!', bcLink: 'Gr 2/3 Patterns' }
    },
    {
      day: 11, title: 'Crystal Heat Science',
      tasks: [
        { id: 'd11-t1', label: 'Complete 2 Life Cycles total', lodge: 'science', subtab: 'lifecycle', metricKey: 'sciLifecycle', targetCount: 2 },
        { id: 'd11-t2', label: 'Finish 3 Matter/Heat labs total', lodge: 'science', subtab: 'matter', metricKey: 'sciMatter', targetCount: 3 }
      ],
      offscreen: { title: 'Warm Mug Heat Detective', prompt: 'Hold a warm mug carefully: feel heat move to your hands (conduction) and watch steam rise (convection)!', bcLink: 'Gr 3 Thermal Energy' }
    },
    {
      day: 12, title: 'Northern Neighbours',
      tasks: [
        { id: 'd12-t1', label: 'Solve 2 Canada Postcard quizzes total', lodge: 'world', subtab: 'regions', metricKey: 'worldRegions', targetCount: 2 },
        { id: 'd12-t2', label: 'Match 2 Indigenous Innovations total', lodge: 'world', subtab: 'indigenous', metricKey: 'worldIndigenous', targetCount: 2 }
      ],
      offscreen: { title: 'Map Your Fruit Bowl', prompt: 'Check stickers on 2 fruits at home. Where in Canada or the world did they grow?', bcLink: 'Gr 2 Global Communities' }
    },
    {
      day: 13, title: 'Mystery Reader’s Cove',
      tasks: [
        { id: 'd13-t1', label: 'Solve 2 Story Detective clues total', lodge: 'word', subtab: 'detective', metricKey: 'wordDetective', targetCount: 2 },
        { id: 'd13-t2', label: 'Play 2 Water quizzes total', lodge: 'science', subtab: 'water', metricKey: 'sciWater', targetCount: 2 }
      ],
      offscreen: { title: 'Measure in Centimetres', prompt: 'Use a metric ruler to measure 3 toys in cm!', bcLink: 'Gr 2/3 Metric Measurement' }
    },
    {
      day: 14, title: 'Grand Unicorn Island Finale!',
      tasks: [
        { id: 'd14-t1', label: 'Solve 3 Number Magic puzzles total', lodge: 'math', subtab: 'mental', metricKey: 'mathMental', targetCount: 3 },
        { id: 'd14-t2', label: 'Build 2 Winter Inventor missions total', lodge: 'world', subtab: 'adst', metricKey: 'worldAdst', targetCount: 2 }
      ],
      offscreen: { title: 'Unicorn Island Tour!', prompt: 'Give your family a 2-minute tour of all the unicorns you hatched and read your favourite saved story!', bcLink: 'Core Competency: Communication' }
    }
  ];

  const ELA_DATA = {
    storyTemplates: {
      characters: [
        { label: 'Vaani and Starlight the unicorn', perspective: 'I felt brave stepping onto the sparkling bridge with my best friend!' },
        { label: 'Aurora the rainbow unicorn', perspective: 'My mane glowed extra bright when we worked together!' },
        { label: 'Frosty the winged snow unicorn', perspective: 'From up in the clouds, the whole island looked like sugar.' },
        { label: 'Pip the curious sea otter', perspective: 'I loved spotting the shimmering rainbow reflection on the waves!' }
      ],
      settings: [
        'at the crystal waterfall on Unicorn Island',
        'inside the cozy misty Unicorn Stables',
        'along snowy Foggy Harbor beach',
        'under the glowing Northern Lights in BC'
      ],
      companions: [
        { label: 'a tiny foal named Sprinkle', perspective: 'I just wanted to share my secret starlight apples!' },
        { label: 'a playful spirit bear cub', perspective: 'Winter adventures are way more fun with unicorn friends!' },
        { label: 'a wise snowy owl', perspective: 'I spotted the twinkling clue from high in the cedar tree.' },
        { label: 'a friendly marmot in a knit scarf', perspective: 'My scarf kept fluttering in the island breeze!' }
      ],
      problems: [
        'found a lost mystery unicorn egg tucked in a snowbank',
        'saw the rainbow bridge dim behind a misty cloud',
        'lost the golden lantern needed for the walk back to the stables',
        'discovered scattered stardust apples blocking the cedar path'
      ],
      solutions: [
        'counted by fives to follow every glowing hoofprint',
        'worked as a team to build a cozy cedar-branch shelter',
        'shared kind ideas until the magic rainbow lit right back up',
        'measured the footsteps carefully to find the hidden clue'
      ],
      endings: [
        'celebrated with warm rainbow cocoa as the Northern Lights flickered overhead.',
        'tucked the unicorns into warm hay beds and smiled together.',
        'wrote the whole adventure in a fireside storybook to read again tomorrow.',
        'laughed as sparkling snowflakes landed softly on their noses.'
      ]
    },
    wordFamiliesGr2: [
      { prompt: 'Pick the word that rhymes with "light": "The unicorn’s horn shone ___ in the winter sky."', options: ['bright', 'boat', 'bake', 'band'], answer: 'bright', hint: 'Look for the -ight word family!' },
      { prompt: 'Pick the -ound word: "The lost golden horseshoe was ___ near the waterfall."', options: ['found', 'fast', 'fold', 'fawn'], answer: 'found', hint: 'Same ending as round and sound.' },
      { prompt: 'Pick the -ake word: "Starlight watched a rainbow shimmer on the ___."', options: ['lake', 'lock', 'lamp', 'leaf'], answer: 'lake', hint: 'Same ending as cake and make.' },
      { prompt: 'Pick the "sh-" word: "Slip into your warm ___ before walking through the snow."', options: ['shoes', 'sled', 'scarf', 'sock'], answer: 'shoes', hint: 'Listen for the quiet "sh" sound at the start.' },
      { prompt: 'Pick the -oat word: "The tiny cedar ___ floated calmly to Unicorn Island."', options: ['boat', 'bell', 'book', 'bird'], answer: 'boat', hint: 'Same ending as coat and goat.' },
      { prompt: 'Join this compound sentence: "It snowed all night, ___ we wore our warm boots."', options: ['so', 'or', 'if', 'at'], answer: 'so', hint: 'Which connecting word shows a result?' },
      { prompt: 'Join this compound sentence: "Aurora loves flying, ___ her hooves get chilly fast."', options: ['but', 'so', 'an', 'in'], answer: 'but', hint: 'Which word connects two different ideas?' },
      { prompt: 'Join this compound sentence: "We fed the unicorns apples ___ read a bedtime story."', options: ['and', 'but', 'or', 'no'], answer: 'and', hint: 'Which word adds two happy ideas together?' }
    ],
    wordAffixesGr3: [
      { prompt: 'Prefix "re-" means AGAIN. What does "rebuild" mean?', options: ['build again', 'never build', 'build too fast', 'before building'], answer: 'build again', hint: 're- + build = ?' },
      { prompt: 'Prefix "un-" means NOT. What does "unhappy" mean?', options: ['not happy', 'very happy', 'happy again', 'happy later'], answer: 'not happy', hint: 'un- flips a word to its opposite.' },
      { prompt: 'Prefix "pre-" means BEFORE. What does "preview" mean?', options: ['look before', 'look after', 'stop looking', 'look sadly'], answer: 'look before', hint: 'pre- happens before the main event!' },
      { prompt: 'Suffix "-ful" means FULL OF. What does "magical" / "helpful" mean?', options: ['full of help', 'without help', 'help again', 'tiny help'], answer: 'full of help', hint: 'Think of cheerful, thankful, colourful.' },
      { prompt: 'Suffix "-less" means WITHOUT. What does "fearless" mean?', options: ['without fear', 'full of fear', 'very tiny fear', 'fear before'], answer: 'without fear', hint: '-less means zero or none!' },
      { prompt: 'Pick the complex connector: "The salmon swim upriver ___ they need calm gravel for eggs."', options: ['because', 'unless', 'before', 'until'], answer: 'because', hint: 'Which word explains the REASON why?' },
      { prompt: 'Pick the complex connector: "___ it was foggy on Unicorn Island, Starlight found the path."', options: ['Although', 'Because', 'Then', 'So'], answer: 'Although', hint: 'Shows a surprising contrast right at the start.' },
      { prompt: 'Suffix "-ly" tells HOW. Pick the word meaning "in a gentle way":', options: ['gently', 'gentler', 'gentleful', 'ungentle'], answer: 'gently', hint: 'Add -ly to describe an action.' }
    ],
    microStories: [
      {
        grade: 2, title: 'The Missing Rainbow Saddle',
        text: 'One crisp morning on Unicorn Island, Starlight trotted into the stables and gasped. Her sparkly rainbow saddle was gone! She spotted glittering pink hoofprints leading right toward the cedar porch. Sure enough, baby foal Sprinkle had tucked the saddle onto a bench as a super-soft pillow for her nap.',
        clue: 'glittering pink hoofprints leading right toward the cedar porch',
        question: 'What clue helped Starlight find her rainbow saddle?',
        options: ['Glittering pink hoofprints leading to the porch', 'A loud storm cloud rolled in', 'An eagle flew over the ocean', 'The saddle was floating in a cup'],
        answer: 'Glittering pink hoofprints leading to the porch',
        why: 'Good detectives look for clues right inside the story!'
      },
      {
        grade: 2, title: 'The Missing Mitten',
        text: 'Amira stepped outside her cabin after a fresh snowfall. She pulled on her red toque and green jacket, then noticed one mitten was missing! She spotted tiny paw prints leading toward the porch swing. Sure enough, her puppy had tucked the warm wool mitten behind a pillow for a cozy nap.',
        clue: 'tiny paw prints leading toward the porch swing',
        question: 'What clue helped Amira find her missing mitten?',
        options: ['Tiny paw prints leading to the porch swing', 'A neighbour rang the doorbell', 'The mitten was floating in a puddle', 'An owl dropped it from a tree'],
        answer: 'Tiny paw prints leading to the porch swing',
        why: 'Story details tell us what happened step by step!'
      },
      {
        grade: 2, title: 'Raincoat Day in Tofino',
        text: 'In Tofino, winter brings singing rain! Leo zipped his yellow raincoat and stepped onto the misty beach. He counted seven shiny driftwood logs and spotted a bald eagle perched high in a Sitka spruce.',
        clue: 'stepped onto the misty beach',
        question: 'What is the main setting of this story?',
        options: ['A misty, rainy beach in Tofino', 'A hot desert canyon', 'A busy downtown subway', 'A frozen Arctic igloo'],
        answer: 'A misty, rainy beach in Tofino',
        why: 'The setting tells us WHERE and WHEN a story happens.'
      },
      {
        grade: 3, title: 'Two Views of the Crystal Apple',
        text: 'On Unicorn Island, Aurora spotted one last glowing Starlight Apple hanging high on a snowy branch. "Yay, a snack for my flight!" she neighed happily. Below, tiny Maple frowned. "My wings aren’t grown yet! How can I reach?" Aurora smiled, plucked the apple gently, and cut it into two exact halves to share.',
        clue: 'How can I reach?',
        question: 'How was Maple’s perspective different from Aurora’s?',
        options: ['Maple felt left out because she could not fly up to reach the apple', 'Maple did not like apples', 'Aurora wanted to hide the apple', 'Both unicorns were asleep'],
        answer: 'Maple felt left out because she could not fly up to reach the apple',
        why: 'Grade 3 readers think about how each character sees the same moment differently!'
      },
      {
        grade: 3, title: 'The Bentwood Story Box',
        text: 'Elder Margaret showed the class a smooth red-cedar bentwood box made without a single metal nail. Steam softens one plank so it bends into four crisp corners. "Our ancestors designed things to last for generations and respect the cedar tree," she said.',
        clue: 'Steam softens one plank so it bends into four crisp corners',
        question: 'What is the main idea of Elder Margaret’s lesson?',
        options: ['Careful steaming lets cedar last for generations', 'Cedar boxes need metal nails', 'Trees cannot bend when warmed', 'Boxes were only used in summer'],
        answer: 'Careful steaming lets cedar last for generations',
        why: 'Main idea captures the big message while details prove it!'
      }
    ]
  };

  const SCIENCE_DATA = {
    lifeCycles: [
      { id: 'salmon', name: 'BC Sockeye Salmon', icon: '🐟', type: 'non-metamorphic', stages: [{ label: 'Egg', icon: '🟠' }, { label: 'Alevin', icon: '🥚' }, { label: 'Fry', icon: '🐠' }, { label: 'Smolt', icon: '🐟' }, { label: 'Adult', icon: '🔴' }], explanation: 'BC classifies salmon as non-metamorphic because they grow bigger through recognizable fish stages!', fpplNote: 'First Peoples along BC rivers care for salmon streams because salmon feed eagles, bears, and forests.' },
      { id: 'frog', name: 'Pacific Tree Frog', icon: '🐸', type: 'metamorphic', stages: [{ label: 'Eggs', icon: '🫧' }, { label: 'Tadpole', icon: '〰️' }, { label: 'Froglet', icon: '🦎' }, { label: 'Adult Frog', icon: '🐸' }], explanation: 'A frog is METAMORPHIC — it transforms from a water tadpole into an air-breathing frog with legs!', fpplNote: 'Spring chorus frogs remind coastal communities that warmer seasons have arrived.' },
      { id: 'butterfly', name: 'Painted Lady Butterfly', icon: '🦋', type: 'metamorphic', stages: [{ label: 'Egg', icon: '⚪' }, { label: 'Caterpillar', icon: '🐛' }, { label: 'Chrysalis', icon: '🫘' }, { label: 'Butterfly', icon: '🦋' }], explanation: 'A butterfly is METAMORPHIC — inside the chrysalis it transforms completely into a winged pollinator!', fpplNote: 'Pollinators and wildflowers rely on each other in healthy BC meadows.' },
      { id: 'bear', name: 'BC Black Bear', icon: '🐻', type: 'non-metamorphic', stages: [{ label: 'Cub', icon: '🧸' }, { label: 'Yearling', icon: '🐾' }, { label: 'Adult Bear', icon: '🐻' }], explanation: 'A bear is NON-METAMORPHIC — cubs look like smaller versions of their parents!', fpplNote: 'Bears spread berry seeds and bring salmon nutrients into BC forests.' }
    ],
    materialChanges: [
      { item: 'Melting a snowman in the sun', icon: '⛄', answer: 'physical', why: 'It is still water! No new substance is created, and it can freeze again.' },
      { item: 'Baking rainbow unicorn cookies', icon: '🍪', answer: 'chemical', why: 'Heat changes dough into cookies — you cannot un-bake them!' },
      { item: 'Folding a paper snowflake', icon: '❄️', answer: 'physical', why: 'Only the shape changes — it is still paper!' },
      { item: 'Burning a campfire log', icon: '🪵', answer: 'chemical', why: 'Wood turns into ash, smoke, and heat — brand new materials!' },
      { item: 'Freezing water into icicles', icon: '🧊', answer: 'physical', why: 'Liquid water just changes state to solid ice — still water!' },
      { item: 'Toasting a marshmallow golden', icon: '🔥', answer: 'chemical', why: 'Sugar cooks and browns into a new flavour and colour!' },
      { item: 'Stirring cocoa powder into milk', icon: '☕', answer: 'physical', why: 'Dissolving mixes particles without creating a new chemical!' },
      { item: 'Baking soda + vinegar snow volcano', icon: '🌋', answer: 'chemical', why: 'Those fizzy bubbles are a brand new gas!' }
    ],
    forcesChallenges: [
      { item: 'Pushing a friend on a toboggan', icon: '🛷', answer: 'contact', why: 'Your hands touch the sled directly — that is a contact force!' },
      { item: 'A magnet pulling a paperclip', icon: '🧲', answer: 'distance', why: 'Magnetism pulls without touching — an at-a-distance force!' },
      { item: 'Static electricity lifting your hair', icon: '🧢', answer: 'distance', why: 'Static electric force works through the air without touching!' },
      { item: 'Gravity pulling snowflakes down', icon: '❄️', answer: 'distance', why: 'Earth’s gravity pulls everything downward from a distance!' },
      { item: 'Zipping up your winter coat', icon: '🧥', answer: 'contact', why: 'Your fingers physically pull the zipper teeth together!' },
      { item: 'Friction slowing boots on sand', icon: '🥾', answer: 'contact', why: 'Friction happens where two surfaces rub together!' }
    ],
    waterCycleStations: [
      { id: 'sun', icon: '☀️', title: '1. Sun’s Energy', info: 'The Sun warms ocean, lake, and river water across BC — powering the whole water cycle!' },
      { id: 'evap', icon: '🌫️', title: '2. Evaporation', info: 'Warm liquid water turns into invisible water vapour gas and rises into the sky.' },
      { id: 'cond', icon: '☁️', title: '3. Condensation', info: 'Cooler sky air turns water vapour back into tiny liquid droplets that make clouds.' },
      { id: 'precip', icon: '🌨️', title: '4. Precipitation', info: 'Heavy droplets fall back down as rain on the coast or fluffy snow in the mountains!' },
      { id: 'watershed', icon: '🏞️', title: '5. Watershed', info: 'All the land that funnels rain and snowmelt into creeks and oceans. Turn off taps to protect it!' }
    ],
    waterQuiz: [
      { q: 'What gives the water cycle the energy to keep moving?', opts: ['The Sun', 'Flashlights', 'Snow shovels', 'Traffic lights'], ans: 'The Sun', why: 'The Sun heats liquid water so it evaporates upward!' },
      { q: 'When invisible water vapour cools to form clouds, that is:', opts: ['Condensation', 'Melting', 'Friction', 'Magnetism'], ans: 'Condensation', why: 'Gas cooling into tiny liquid droplets makes clouds!' },
      { q: 'Rain, snow, sleet, and hail falling from clouds are:', opts: ['Precipitation', 'Evaporation', 'Conduction', 'Erosion'], ans: 'Precipitation', why: 'Think "P" for pouring down from clouds!' },
      { q: 'Which habit helps save clean BC watershed water?', opts: ['Turn off the tap while brushing', 'Leave hoses running', 'Drop litter in drains', 'Take extra-long hot showers'], ans: 'Turn off the tap while brushing', why: 'Small habits save dozens of litres every week!' }
    ],
    thermalChallenges: [
      { q: 'Warm cocoa mug heats your hands straight through your skin:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Conduction', why: 'Conduction moves heat by DIRECT touch!' },
      { q: 'Warm air rises from a heater vent, cools, and sinks in a loop:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Convection', why: 'Convection swirls heat through air or liquids!' },
      { q: 'Sunlight warms your cheeks outside without touching you:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Radiation', why: 'Radiation travels as invisible energy waves!' },
      { q: 'When ice melts at 0°C, tiny water particles:', opts: ['Speed up & slide past each other', 'Stop moving', 'Disappear', 'Turn to metal'], ans: 'Speed up & slide past each other', why: 'Heat gives particles more energy to move!' }
    ],
    landformsChallenges: [
      { q: 'How were BC’s U-shaped fjords carved?', opts: ['Moving glaciers (Ice)', 'Tiny ants', 'Lightning', 'Car tires'], ans: 'Moving glaciers (Ice)', why: 'Heavy ice glaciers scrape deep valleys over millennia!' }
    ]
  };

  const WORLD_DATA = {
    canadaRegions: [
      { id: 'bc', icon: '🏔️', name: 'BC Coast & Mountains', climate: 'Mild & rainy on the coast, snowy in peaks!', wildlife: 'Orcas, salmon, spirit bears, eagles', landforms: 'Fjords, rainforests, Coast Mountains' },
      { id: 'prairies', icon: '🌾', name: 'The Prairies', climate: 'Cold sunny winters, warm breezy summers', wildlife: 'Bison, prairie dogs, hawks', landforms: 'Wide flat grasslands & wheat farms' },
      { id: 'arctic', icon: '🐻‍❄️', name: 'The Arctic North', climate: 'Long icy winters, midnight sun in summer', wildlife: 'Polar bears, caribou, snowy owls', landforms: 'Tundra, sea ice, Northern Lights' },
      { id: 'shield', icon: '🛶', name: 'Canadian Shield', climate: 'Crisp snowy winters, warm lake summers', wildlife: 'Moose, loons, beavers', landforms: 'Ancient rock, sparkling lakes & forests' },
      { id: 'greatlakes', icon: '🏙️', name: 'Great Lakes–St. Lawrence', climate: 'Four snowy-to-sunny seasons', wildlife: 'Red foxes, squirrels, herons', landforms: 'Huge freshwater lakes & orchards' },
      { id: 'atlantic', icon: '🦞', name: 'Atlantic Coast', climate: 'Breezy ocean air & foggy mornings', wildlife: 'Puffins, lobsters, whales', landforms: 'Red cliffs, coves & lighthouses' }
    ],
    regionQuiz: [
      { q: 'Which region has wide flat grasslands, bison, and sunny skies?', ans: 'The Prairies', opts: ['The Prairies', 'The Arctic North', 'BC Coast & Mountains', 'Atlantic Coast'] },
      { q: 'Where would you spot puffins, red cliffs, and lighthouses?', ans: 'Atlantic Coast', opts: ['Atlantic Coast', 'Canadian Shield', 'The Prairies', 'BC Coast & Mountains'] },
      { q: 'Which northern region has tundra, polar bears, and sea ice?', ans: 'The Arctic North', opts: ['The Arctic North', 'Great Lakes–St. Lawrence', 'The Prairies', 'Atlantic Coast'] },
      { q: 'Which region has rainforests, mountains, and Pacific salmon?', ans: 'BC Coast & Mountains', opts: ['BC Coast & Mountains', 'The Prairies', 'Canadian Shield', 'Atlantic Coast'] }
    ],
    indigenousInnovations: [
      { id: 'canoe', icon: '🛶', name: 'Cedar Dugout Canoe', how: 'Carved from a single cedar log and steamed wide for balance.', connection: 'Travels smoothly across BC rivers and inlets for fishing and visiting communities.' },
      { id: 'bentwood', icon: '📦', name: 'Steamed Bentwood Box', how: 'One cedar board is softened with steam and folded tightly with no nails.', connection: 'Strong waterproof storage for dried salmon, berries, and family treasures.' },
      { id: 'snowshoes', icon: '❄️', name: 'Woven Snowshoes', how: 'Wide bentwood frames spread your weight across deep snow.', connection: 'Made winter travel possible across snowy northern lands.' },
      { id: 'sisters', icon: '🌽', name: 'Three Sisters Planting', how: 'Corn gives height, beans feed soil, and squash leaves shade the ground.', connection: 'A brilliant team where three plants help each other thrive.' },
      { id: 'inukshuk', icon: '🪨', name: 'Inukshuk Stone Markers', how: 'Balanced stone cairns stacked across wide Arctic tundra.', connection: 'Trusted landmarks guiding travellers safely through snow and fog.' },
      { id: 'oral', icon: '🗣️', name: 'Oral Storytelling', how: 'Laws, maps, science, and memories are shared aloud across generations.', connection: 'Keeps languages, Elders’ wisdom, and care for the land alive today.' }
    ],
    indigenousQuiz: [
      { q: 'Which invention uses wide woven frames so you don’t sink in deep snow?', ans: 'Woven Snowshoes', opts: ['Woven Snowshoes', 'Bentwood Box', 'Inukshuk Stone Markers', 'Cedar Dugout Canoe'] },
      { q: 'Which grows corn, beans, and squash together so each helps the others?', ans: 'Three Sisters Planting', opts: ['Three Sisters Planting', 'Oral Storytelling', 'Woven Snowshoes', 'Bentwood Box'] },
      { q: 'Which stone landmarks guide travellers across snowy Arctic tundra?', ans: 'Inukshuk Stone Markers', opts: ['Inukshuk Stone Markers', 'Cedar Dugout Canoe', 'Three Sisters Planting', 'Bentwood Box'] },
      { q: 'Which box is folded from a single steamed cedar plank with no nails?', ans: 'Steamed Bentwood Box', opts: ['Steamed Bentwood Box', 'Woven Snowshoes', 'Inukshuk Stone Markers', 'Oral Storytelling'] }
    ],
    adstChallenges: [
      {
        id: 'bridge', icon: '🌉', title: 'Unicorn Stream Bridge',
        goal: 'Help baby Sprinkle cross a 20 cm icy creek safely!',
        options: [
          { label: 'Single flat sheet of paper', result: 'Oops! Flat paper bent right into the creek.', good: false },
          { label: 'Folded accordion paper + sticks', result: 'Yay! Folded ridges and triangles hold tons of weight!', good: true },
          { label: 'Loose pile of dry leaves', result: 'Whoosh! The breeze blew the leaves away.', good: false }
        ]
      },
      {
        id: 'cocoa', icon: '☕', title: 'Cozy Cocoa Cup Sleeve',
        goal: 'Keep unicorn cocoa warm during a chilly walk!',
        options: [
          { label: 'Bare metal cup, no lid', result: 'Chilly! Metal lets heat escape fast.', good: false },
          { label: 'Wool sleeve + snug lid', result: 'Toasty! Wool traps air pockets and the lid keeps steam in!', good: true },
          { label: 'Wet cold paper towels', result: 'Brrr! Wet towels cooled it even faster.', good: false }
        ]
      },
      {
        id: 'feeder', icon: '🐦', title: 'Rain-Safe Bird Feeder',
        goal: 'Keep winter seeds dry for chickadees!',
        options: [
          { label: 'Open bowl on the ground', result: 'Rain soaked the seeds and squirrels gobbled them!', good: false },
          { label: 'Sloped cedar roof + wire perch', result: 'Awesome! Rain slides right off and birds perch easily!', good: true },
          { label: 'Closed jar with no hole', result: 'Dry seeds, but birds cannot reach them!', good: false }
        ]
      },
      {
        id: 'sled', icon: '🛷', title: 'Fast & Safe Toboggan',
        goal: 'Glide smoothly AND stop safely at the bottom!',
        options: [
          { label: 'Smooth waxed base + curved front + brakes', result: 'Woohoo! Low friction glides smoothly and brakes stop safely!', good: true },
          { label: 'Sandpaper glued underneath', result: 'Screech! Too much friction — barely moves!', good: false },
          { label: 'Flat square board', result: 'Plop! The front edge dug straight into the snow.', good: false }
        ]
      }
    ]
  };

  const PARENT_DATA = {
    proficiencyScale: [
      { level: 'Emerging', icon: '🌱', color: 'tag', meaning: 'Initial understanding — just meeting a concept and needing hands-on support.', sayAtHome: '“Your brain is growing a new pathway here! Let’s try it with blocks or drawings.”' },
      { level: 'Developing', icon: '🌿', color: 'tag', meaning: 'Partial understanding — familiar parts are clicking, consistency is growing.', sayAtHome: '“You’ve got the first step! What trick helped you last time?”' },
      { level: 'Proficient', icon: '🌲', color: 'tag-cedar', meaning: 'Complete grade-level understanding. This IS the provincial goal!', sayAtHome: '“I love how clearly you explained your thinking!”' },
      { level: 'Extending', icon: '🏔️', color: 'tag-cedar', meaning: 'Deep, flexible mastery — applies ideas creatively in new ways.', sayAtHome: '“Can you invent your own tricky puzzle using that same rule?”' }
    ],
    curriculumMap: [
      {
        subject: '🔢 Mathematics',
        gr2: ['Numbers to 100 decomposed into tens & ones', 'Skip-counting forward & backward by 2s, 5s, 10s', 'Facts to 20 with mental math (Make 10, Doubles ± 1)', 'Addition & subtraction to 100', 'Patterns & equality (= and ≠)', 'Metric measurement (cm, m)', 'Canadian coins to 100¢ (no penny)'],
        gr3: ['Numbers to 1,000 (100s, 10s & 1s)', 'Skip-counting by 3s, 4s, 25s, 100s', 'Addition & subtraction to 1,000 + estimation', 'Multiplication & division (arrays & equal groups)', 'Fractions (1/2, 1/3, 1/4, sets)', 'Decreasing patterns & one-step equations (□ + 5 = 12)', 'Time, mass, capacity & Canadian money to $100']
      },
      {
        subject: '📖 English Language Arts',
        gr2: ['Story elements (character, setting, plot, dialogue)', 'Phonics, word families & decoding', 'Predicting, rereading & retelling', 'Compound sentences (and, but, so)', 'Capitalization, punctuation & printing'],
        gr3: ['Stories from DIFFERENT perspectives', 'Prefixes, suffixes & multi-syllable words', 'Main ideas, supporting details & inferences', 'Paragraphs & complex sentences (because, although)', 'Revising & editing for an audience']
      },
      {
        subject: '🔬 Science',
        gr2: ['Metamorphic (frog, butterfly) vs non-metamorphic (salmon, bear) life cycles', 'Physical vs chemical changes', 'Forces: contact vs at-a-distance, balanced/unbalanced', 'Water cycle & BC watersheds'],
        gr3: ['Local biodiversity (producers, consumers, decomposers)', 'Particles in solids, liquids & gases', 'Thermal energy (conduction, convection, radiation)', 'Wind, water & ice changing landforms']
      },
      {
        subject: '🧭 Social Studies',
        gr2: ['Canada’s diverse regions & communities', 'Local actions have global consequences', 'Rights & responsibilities of citizens'],
        gr3: ['Global Indigenous peoples & BC First Peoples ways of life', 'Cultural & technological innovations', 'Oral history, stories & artifacts as evidence', 'Consensus governance & stewardship']
      },
      {
        subject: '💡 Core Competencies, ADST & PHE',
        gr2: ['Communication, Creative & Critical Thinking', 'ADST: Ideate → Make → Test → Share', 'PHE: movement, sleep, emotional self-regulation'],
        gr3: ['Reflecting on strengths & setting small goals', 'Connecting learning to land & community (FPPL)', 'Growth mindset after mistakes']
      }
    ],
    conversationPrompts: [
      { routine: 'car', routineLabel: '🚗 Car Ride', grade: 2, subject: 'Math', sayThis: '“We’re at 47. What’s the quickest jump to reach 50? What about 100?”', hiddenSkill: 'Make-10 / Friendly-Number bridging', followUp: 'Try it from 38 or 64 — notice how the ones always pair to 10!' },
      { routine: 'car', routineLabel: '🚗 Car Ride', grade: 2, subject: 'Math', sayThis: '“Let’s skip-count backwards by 5s from 60 before the next green light!”', hiddenSkill: 'Skip-counting forward & backward', followUp: 'Start on 23 and add 10s — what pattern do you hear?' },
      { routine: 'car', routineLabel: '🚗 Car Ride', grade: 3, subject: 'Math', sayThis: '“If 3 unicorns each carry 4 apples, how many apples altogether?”', hiddenSkill: 'Early multiplication as equal groups', followUp: 'If 20 apples arrived in bags of 4, how many bags? (Division!)' },
      { routine: 'grocery', routineLabel: '🛒 Grocery', grade: 2, subject: 'Math', sayThis: '“Which coins make 35¢? Can you make it with fewer coins?”', hiddenSkill: 'Canadian currency fluency (no penny!)', followUp: 'What does $1.98 round to when paying cash?' },
      { routine: 'grocery', routineLabel: '🛒 Grocery', grade: 3, subject: 'Math', sayThis: '“Cereal is $4.95 and milk is $5.10 — about how much together?”', hiddenSkill: 'Estimation & rounding to friendly dollars', followUp: 'Pay mentally with a $20 bill — roughly what change comes back?' },
      { routine: 'kitchen', routineLabel: '🍪 Kitchen', grade: 2, subject: 'Science', sayThis: '“Is melting butter a physical or chemical change? How can you tell?”', hiddenSkill: 'Physical vs chemical changes', followUp: 'Compare melted butter to baked cookies — can you un-bake a cookie?' },
      { routine: 'kitchen', routineLabel: '🍪 Kitchen', grade: 2, subject: 'Math', sayThis: '“Cut this toast into quarters — what if one slice is way bigger?”', hiddenSkill: 'Fractions need EQUAL parts', followUp: 'Show how 2 quarters equal 1 half!' },
      { routine: 'kitchen', routineLabel: '🍪 Kitchen', grade: 3, subject: 'Math', sayThis: '“Our muffin tin has 3 rows of 4 — how many WITHOUT counting one by one?”', hiddenSkill: 'Rectangular arrays & multiplication', followUp: 'Turn it sideways: is 4 rows of 3 the same?' },
      { routine: 'walk', routineLabel: '🌲 Walk', grade: 2, subject: 'Science', sayThis: '“Where does a raindrop landing here travel next toward the ocean?”', hiddenSkill: 'Local BC watersheds & water cycle', followUp: 'Spot cedars, ferns, or moss that share this water.' },
      { routine: 'walk', routineLabel: '🌲 Walk', grade: 3, subject: 'Science', sayThis: '“Spot 1 producer (plant), 1 consumer (animal), and 1 decomposer (moss/mushroom)!”', hiddenSkill: 'Ecosystem roles & biodiversity', followUp: 'What happens if there are no decomposers?' },
      { routine: 'bedtime', routineLabel: '🌙 Bedtime', grade: 2, subject: 'ELA', sayThis: '“Pause! What do you predict happens next — and which clue made you guess that?”', hiddenSkill: 'Predicting & using text clues', followUp: 'Check your prediction on the next page!' },
      { routine: 'bedtime', routineLabel: '🌙 Bedtime', grade: 3, subject: 'ELA', sayThis: '“How do you think the sidekick felt during that chapter?”', hiddenSkill: 'Understanding different perspectives', followUp: 'Unlocks empathy AND Grade 3 comprehension!' },
      { routine: 'play', routineLabel: '🎲 Play', grade: 2, subject: 'Math', sayThis: '“How did you figure out 8 + 5? Make 10 first, or a double?”', hiddenSkill: 'Explaining mental math strategies', followUp: 'Ask: “Ooh, I solved it another way — want to hear?”' },
      { routine: 'play', routineLabel: '🎲 Play', grade: 3, subject: 'Math', sayThis: '“My mystery number + 8 = 15 — what’s hiding in my hand?”', hiddenSkill: 'One-step equations with unknowns', followUp: 'Let Vaani make up the next mystery riddle for you!' }
    ]
  };

  return {
    AVATARS,
    UNICORNS,
    TREATS,
    LEVELS,
    DECORATIONS,
    BADGES,
    DAILY_QUESTS,
    ELA_DATA,
    SCIENCE_DATA,
    WORLD_DATA,
    PARENT_DATA
  };
})();
