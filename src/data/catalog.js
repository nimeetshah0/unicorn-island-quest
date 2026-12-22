/* =====================================================================
   Unicorn Island 3D — Catalog of Appearance Items, Biomes & Bond Levels
   Every catalog item includes:
   { id, name, category, color, hex, emoji, unlockedByDefault, unlockCost, questSubject, desc }
   ===================================================================== */

export const SKIN_TONES = [
  { id: 'skinPorcelain', name: 'Warm Porcelain', category: 'skinTone', color: '#fce3d2', hex: 0xfce3d2, emoji: '🏻', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Soft fair warm tone.' },
  { id: 'skinPeach', name: 'Sunlit Peach', category: 'skinTone', color: '#f3c6a5', hex: 0xf3c6a5, emoji: '🏼', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Bright peachy glow.' },
  { id: 'skinHoney', name: 'Honey Gold', category: 'skinTone', color: '#dba174', hex: 0xdba174, emoji: '🏽', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Warm golden honey tone.' },
  { id: 'skinCaramel', name: 'Rich Caramel', category: 'skinTone', color: '#b97a4e', hex: 0xb97a4e, emoji: '🏽', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Cozy toasted caramel tone.' },
  { id: 'skinCocoa', name: 'Deep Cocoa', category: 'skinTone', color: '#8a5534', hex: 0x8a5534, emoji: '🏾', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Smooth warm cocoa tone.' },
  { id: 'skinEspresso', name: 'Espresso Glow', category: 'skinTone', color: '#5c3620', hex: 0x5c3620, emoji: '🏿', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Rich deep espresso tone.' },
];

export const HAIR_STYLES = [
  { id: 'braids', name: 'Twin Braids', category: 'hairStyle', color: '#6b4226', hex: 0x6b4226, emoji: '👧', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Classic academy braids ready for riding.' },
  { id: 'pigtails', name: 'Bouncy Pigtails', category: 'hairStyle', color: '#6b4226', hex: 0x6b4226, emoji: '🎀', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Playful twin puffs that bob when you run.' },
  { id: 'long', name: 'Flowing Waves', category: 'hairStyle', color: '#6b4226', hex: 0x6b4226, emoji: '✨', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Long shimmering hair for windy flights.' },
  { id: 'curly', name: 'Cloud Curls', category: 'hairStyle', color: '#6b4226', hex: 0x6b4226, emoji: '☁️', unlockedByDefault: false, unlockCost: 15, questSubject: 'word', desc: 'Bouncy spiral curls unlocked in Whispering Woods or for 15 gems.' },
  { id: 'bob', name: 'Starlight Bob', category: 'hairStyle', color: '#6b4226', hex: 0x6b4226, emoji: '💫', unlockedByDefault: false, unlockCost: 15, questSubject: 'math', desc: 'Crisp explorer bob unlocked in Sunbeam Meadow or for 15 gems.' },
];

export const HAIR_COLORS = [
  { id: 'midnight', name: 'Midnight Black', category: 'hairColor', color: '#221f26', hex: 0x221f26, emoji: '🖤', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Shiny starry-night black.' },
  { id: 'chestnut', name: 'Chestnut Brown', category: 'hairColor', color: '#6b4226', hex: 0x6b4226, emoji: '🤎', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Warm BC cedar brown.' },
  { id: 'goldenBlonde', name: 'Honey Blonde', category: 'hairColor', color: '#d4a353', hex: 0xd4a353, emoji: '💛', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Sunlit meadow gold.' },
  { id: 'auburn', name: 'Maple Auburn', category: 'hairColor', color: '#9c4221', hex: 0x9c4221, emoji: '🍁', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Autumn maple leaf shimmer.' },
  { id: 'pastelPink', name: 'Pastel Blossom', category: 'hairColor', color: '#f472b6', hex: 0xf472b6, emoji: '🌸', unlockedByDefault: false, unlockCost: 18, questSubject: 'word', desc: 'Cherry-blossom pink magic dye.' },
  { id: 'starlightViolet', name: 'Starlight Violet', category: 'hairColor', color: '#a78bfa', hex: 0xa78bfa, emoji: '💜', unlockedByDefault: false, unlockCost: 22, questSubject: 'science', desc: 'Twilight crystal violet.' },
  { id: 'oceanTeal', name: 'Pacific Teal', category: 'hairColor', color: '#2dd4bf', hex: 0x2dd4bf, emoji: '🌊', unlockedByDefault: false, unlockCost: 22, questSubject: 'world', desc: 'Glowing coastal seafoam teal.' },
  { id: 'rainbowTips', name: 'Rainbow Tips', category: 'hairColor', color: '#ec4899', hex: 0xec4899, emoji: '🌈', unlockedByDefault: false, unlockCost: 35, questSubject: 'math', desc: 'Prism-dipped rainbow ends!' },
];

export const OUTFITS = [
  { id: 'cozyTeal', name: 'Cozy Teal Jacket', category: 'outfit', color: '#0d9488', hex: 0x0d9488, emoji: '🧥', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Warm rain-ready BC coastal jacket.' },
  { id: 'berryParka', name: 'Berry Parka', category: 'outfit', color: '#be123c', hex: 0xbe123c, emoji: '🍓', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Huckleberry red explorer coat.' },
  { id: 'alpineBlue', name: 'Alpine Blue Tunic', category: 'outfit', color: '#2563eb', hex: 0x2563eb, emoji: '🏔️', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Crisp mountain-sky rider tunic.' },
  { id: 'academyStarlight', name: 'Academy Starlight', category: 'outfit', color: '#7c3aed', hex: 0x7c3aed, emoji: '🎓', unlockedByDefault: false, unlockCost: 25, questSubject: 'word', desc: 'Official Unicorn Academy violet crest coat.' },
  { id: 'crystalRoyal', name: 'Crystal Royal', category: 'outfit', color: '#38bdf8', hex: 0x38bdf8, emoji: '💎', unlockedByDefault: false, unlockCost: 30, questSubject: 'science', desc: 'Glittering ice-palace tunic with silver trim.' },
  { id: 'auroraCloak', name: 'Aurora Cloak', category: 'outfit', color: '#10b981', hex: 0x10b981, emoji: '🌌', unlockedByDefault: false, unlockCost: 40, questSubject: 'world', desc: 'Shimmering Northern Lights rider cloak.' },
  { id: 'sunshineTee', name: 'Sunshine Explorer Tee', category: 'outfit', color: '#f59e0b', hex: 0xf59e0b, style: 'summerTee', shortsHex: 0x2563eb, trimHex: 0xfef08a, sneakerHex: 0xf8fafc, emoji: '☀️', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Golden summer t-shirt, denim adventure shorts & sneakers.' },
  { id: 'meadowSundress', name: 'Daisy Sundress', category: 'outfit', color: '#f472b6', hex: 0xf472b6, style: 'summerDress', shortsHex: 0xfbcfe8, trimHex: 0xfef08a, sneakerHex: 0xfef3c7, emoji: '🌼', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Breezy coral-pink twirly sundress with a sunny ribbon sash.' },
  { id: 'pacificBreezeTee', name: 'Pacific Breeze Set', category: 'outfit', color: '#06b6d4', hex: 0x06b6d4, style: 'summerTee', shortsHex: 0x0f766e, trimHex: 0xfde68a, sneakerHex: 0xe0f2fe, emoji: '🌊', unlockedByDefault: false, unlockCost: 16, questSubject: 'artsPhe', desc: 'Bright ocean-aqua summer camp tee & trail shorts.' },
  { id: 'rainbowSundress', name: 'Rainbow Meadow Dress', category: 'outfit', color: '#a855f7', hex: 0xa855f7, style: 'summerDress', shortsHex: 0xddd6fe, trimHex: 0x38bdf8, sneakerHex: 0xfdf4ff, emoji: '🌈', unlockedByDefault: false, unlockCost: 24, questSubject: 'math', desc: 'Flowing violet summer festival sundress with sky-blue sash.' },
];

export const AVATAR_ACCESSORIES = [
  { id: 'none', name: 'None', category: 'avatarAccessory', color: '#94a3b8', hex: 0x94a3b8, emoji: '➖', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Simple & breezy.' },
  { id: 'knitBeanie', name: 'Cozy Knit Toque', category: 'avatarAccessory', color: '#f43f5e', hex: 0xf43f5e, emoji: '🧶', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Warm pom-pom toque for breezy BC mornings.' },
  { id: 'starlightCrown', name: 'Starlight Crown', category: 'avatarAccessory', color: '#fbbf24', hex: 0xfbbf24, emoji: '👑', unlockedByDefault: false, unlockCost: 25, questSubject: 'math', desc: 'Golden twinkling academy crown.' },
  { id: 'crystalCape', name: 'Crystal Cape', category: 'avatarAccessory', color: '#67e8f9', hex: 0x67e8f9, emoji: '🧊', unlockedByDefault: false, unlockCost: 30, questSubject: 'science', desc: 'Translucent shimmering glacier cape.' },
  { id: 'fairyWings', name: 'Fairy Wings', category: 'avatarAccessory', color: '#f0abfc', hex: 0xf0abfc, emoji: '🧚', unlockedByDefault: false, unlockCost: 40, questSubject: 'word', desc: 'Iridescent sparkle wings that flutter.' },
  { id: 'flowerGarland', name: 'Meadow Garland', category: 'avatarAccessory', color: '#4ade80', hex: 0x4ade80, emoji: '🌺', unlockedByDefault: false, unlockCost: 20, questSubject: 'world', desc: 'Woven wildflower crown from Sunbeam Meadow.' },
  { id: 'strawSunHat', name: 'Sunny Straw Hat', category: 'avatarAccessory', color: '#facc15', hex: 0xfacc15, emoji: '👒', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Wide-brimmed golden straw sun hat with a coral ribbon bow.' },
  { id: 'coolSunglasses', name: 'Starlight Shades', category: 'avatarAccessory', color: '#0ea5e9', hex: 0x0ea5e9, emoji: '🕶️', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Glossy ocean-blue summer sunglasses.' },
  { id: 'rainbowVisor', name: 'Rainbow Sun Cap', category: 'avatarAccessory', color: '#ec4899', hex: 0xec4899, emoji: '🧢', unlockedByDefault: false, unlockCost: 18, questSubject: 'adst', desc: 'Sporty summer sun cap with a golden star crest.' },
];

export const UNICORN_COATS = [
  { id: 'snowWhite', name: 'Snow White', category: 'unicornCoat', color: '#f8fafc', hex: 0xf8fafc, emoji: '🤍', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Pure sparkling winter pearl coat.' },
  { id: 'warmCream', name: 'Warm Cream', category: 'unicornCoat', color: '#fef3c7', hex: 0xfef3c7, emoji: '🍦', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Soft vanilla-sunbeam coat.' },
  { id: 'softBlush', name: 'Soft Blush', category: 'unicornCoat', color: '#fce7f3', hex: 0xfce7f3, emoji: '🌸', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Delicate rose-petal shimmer.' },
  { id: 'glacierBlue', name: 'Glacier Blue', category: 'unicornCoat', color: '#bae6fd', hex: 0xbae6fd, emoji: '❄️', unlockedByDefault: false, unlockCost: 22, questSubject: 'science', desc: 'Frosted alpine glacier coat.' },
  { id: 'lavenderMist', name: 'Lavender Mist', category: 'unicornCoat', color: '#e9d5ff', hex: 0xe9d5ff, emoji: '💜', unlockedByDefault: false, unlockCost: 24, questSubject: 'word', desc: 'Dreamy twilight lavender.' },
  { id: 'goldenSunset', name: 'Golden Sunset', category: 'unicornCoat', color: '#fde68a', hex: 0xfde68a, emoji: '🌅', unlockedByDefault: false, unlockCost: 30, questSubject: 'math', desc: 'Radiant coastal sunset gold.' },
  { id: 'starlightGalaxy', name: 'Starlight Galaxy', category: 'unicornCoat', color: '#312e81', hex: 0x312e81, emoji: '🌌', unlockedByDefault: false, unlockCost: 45, questSubject: 'world', desc: 'Deep midnight sky twinkling with stars.' },
];

export const UNICORN_MANES = [
  { id: 'rosePink', name: 'Rose Pink', category: 'unicornMane', color: '#ec4899', hex: 0xec4899, emoji: '💗', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Bright berry-pink flowing mane.' },
  { id: 'skyBlue', name: 'Sky Blue', category: 'unicornMane', color: '#38bdf8', hex: 0x38bdf8, emoji: '💙', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Clear Pacific sky mane.' },
  { id: 'honeyGold', name: 'Honey Gold', category: 'unicornMane', color: '#f59e0b', hex: 0xf59e0b, emoji: '💛', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Warm golden sunbeam locks.' },
  { id: 'rainbowPrism', name: 'Rainbow Prism', category: 'unicornMane', color: '#f472b6', hex: 0xf472b6, emoji: '🌈', unlockedByDefault: false, unlockCost: 28, questSubject: 'math', desc: 'Multi-hue shimmering rainbow mane.' },
  { id: 'northernLights', name: 'Northern Lights', category: 'unicornMane', color: '#2dd4bf', hex: 0x2dd4bf, emoji: '✨', unlockedByDefault: false, unlockCost: 32, questSubject: 'science', desc: 'Aurora teal & violet flowing strands.' },
  { id: 'berrySwirl', name: 'Berry Swirl', category: 'unicornMane', color: '#a855f7', hex: 0xa855f7, emoji: '🍇', unlockedByDefault: false, unlockCost: 20, questSubject: 'word', desc: 'Plum, magenta, and rose swirl.' },
  { id: 'crystalSilver', name: 'Crystal Silver', category: 'unicornMane', color: '#cbd5e1', hex: 0xcbd5e1, emoji: '🤍', unlockedByDefault: false, unlockCost: 35, questSubject: 'world', desc: 'Luminous frosted silver mane.' },
];

export const UNICORN_HORNS = [
  { id: 'classicGold', name: 'Classic Gold', category: 'unicornHorn', color: '#fbbf24', hex: 0xfbbf24, emoji: '✨', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Timeless polished gold spiral horn.' },
  { id: 'crystalSpiral', name: 'Crystal Spiral', category: 'unicornHorn', color: '#7dd3fc', hex: 0x7dd3fc, emoji: '💎', unlockedByDefault: false, unlockCost: 22, questSubject: 'science', desc: 'Glowing translucent ice-crystal horn.' },
  { id: 'rainbowGem', name: 'Rainbow Gem', category: 'unicornHorn', color: '#f472b6', hex: 0xf472b6, emoji: '🌈', unlockedByDefault: false, unlockCost: 30, questSubject: 'math', desc: 'Prism horn radiating soft rainbow light.' },
  { id: 'starlightHalo', name: 'Starlight Halo', category: 'unicornHorn', color: '#fde047', hex: 0xfde047, emoji: '🌟', unlockedByDefault: false, unlockCost: 42, questSubject: 'world', desc: 'Radiant horn crowned with a floating star halo.' },
];

export const UNICORN_ACCESSORIES = [
  { id: 'none', name: 'None', category: 'unicornAccessory', color: '#94a3b8', hex: 0x94a3b8, emoji: '➖', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Natural & free-spirited.' },
  { id: 'cozyScarf', name: 'Cozy Scarf', category: 'unicornAccessory', color: '#ef4444', hex: 0xef4444, emoji: '🧣', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Soft woven red trail scarf.' },
  { id: 'pegasusWings', name: 'Pegasus Wings', category: 'unicornAccessory', color: '#e0f2fe', hex: 0xe0f2fe, emoji: '🪽', unlockedByDefault: false, unlockCost: 35, questSubject: 'science', desc: 'Feathered sky-glide wings!' },
  { id: 'rainbowSaddle', name: 'Rainbow Saddle', category: 'unicornAccessory', color: '#a855f7', hex: 0xa855f7, emoji: '🌈', unlockedByDefault: false, unlockCost: 28, questSubject: 'math', desc: 'Jeweled riding saddle with rainbow trim.' },
  { id: 'flowerCrown', name: 'Flower Crown', category: 'unicornAccessory', color: '#fb7185', hex: 0xfb7185, emoji: '🌸', unlockedByDefault: false, unlockCost: 20, questSubject: 'word', desc: 'Fresh daisy & rose wreath.' },
  { id: 'royalTiara', name: 'Royal Tiara', category: 'unicornAccessory', color: '#facc15', hex: 0xfacc15, emoji: '👑', unlockedByDefault: false, unlockCost: 32, questSubject: 'world', desc: 'Academy champion golden tiara.' },
  { id: 'starlightAnklets', name: 'Starlight Anklets', category: 'unicornAccessory', color: '#38bdf8', hex: 0x38bdf8, emoji: '💫', unlockedByDefault: false, unlockCost: 24, questSubject: 'math', desc: 'Glittering hoof anklets that leave sparkles.' },
];

export const UNICORN_TATTOOS = [
  { id: 'none', name: 'None', category: 'unicornTattoo', color: '#94a3b8', hex: 0x94a3b8, emoji: '➖', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Pure natural unicorn coat.' },
  { id: 'starBurst', name: 'Golden Starburst', category: 'unicornTattoo', color: '#fbbf24', hex: 0xfbbf24, emoji: '⭐', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Radiant golden shooting star crest.' },
  { id: 'rainbowHeart', name: 'Rainbow Heart', category: 'unicornTattoo', color: '#ec4899', hex: 0xec4899, emoji: '💖', unlockedByDefault: true, unlockCost: 0, questSubject: null, desc: 'Joyful berry-pink heart with a rainbow arc.' },
  { id: 'crystalSnowflake', name: 'Glacier Snowflake', category: 'unicornTattoo', color: '#38bdf8', hex: 0x38bdf8, emoji: '❄️', unlockedByDefault: false, unlockCost: 18, questSubject: 'science', desc: 'Frosted alpine snowflake crystal mark.' },
  { id: 'moonCrescent', name: 'Starlight Moon', category: 'unicornTattoo', color: '#a78bfa', hex: 0xa78bfa, emoji: '🌙', unlockedByDefault: false, unlockCost: 22, questSubject: 'word', desc: 'Dreamy violet crescent moon surrounded by stars.' },
  { id: 'mapleLeaf', name: 'BC Maple Magic', category: 'unicornTattoo', color: '#ef4444', hex: 0xef4444, emoji: '🍁', unlockedByDefault: false, unlockCost: 20, questSubject: 'world', desc: 'Proud Canadian crimson-gold maple emblem.' },
  { id: 'lightningBolt', name: 'Prism Lightning', category: 'unicornTattoo', color: '#facc15', hex: 0xfacc15, emoji: '⚡', unlockedByDefault: false, unlockCost: 26, questSubject: 'math', desc: 'Electric golden-cyan academy speed crest.' },
  { id: 'auroraButterfly', name: 'Aurora Butterfly', category: 'unicornTattoo', color: '#2dd4bf', hex: 0x2dd4bf, emoji: '🦋', unlockedByDefault: false, unlockCost: 34, questSubject: 'artsPhe', desc: 'Iridescent teal-violet Northern Lights butterfly.' },
];

export const BIOMES = [
  {
    id: 'sanctuary',
    name: 'Crystal Sanctuary',
    emoji: '🏰',
    x: 0,
    z: 0,
    subject: null,
    alwaysOpen: true,
    unlockRule: { bondLevel: 1, questsCompleted: 0 },
    color: '#a855f7',
    hex: 0xa855f7,
    desc: 'Your cozy home plaza, wardrobe crystal, and care meadow.',
  },
  {
    id: 'meadow',
    name: 'Sunbeam Meadow',
    emoji: '🌻',
    x: -54,
    z: 34,
    subject: 'math',
    alwaysOpen: true,
    unlockRule: { bondLevel: 1, questsCompleted: 0 },
    color: '#f59e0b',
    hex: 0xf59e0b,
    desc: 'Solve BC Grade 2/3 Math crystals, Canadian coins & fractions!',
  },
  {
    id: 'woods',
    name: 'Whispering Woods',
    emoji: '🌲',
    x: 56,
    z: 28,
    subject: 'word',
    alwaysOpen: false,
    unlockRule: { bondLevel: 2, questsCompleted: 2 },
    color: '#10b981',
    hex: 0x10b981,
    desc: 'Crack story clues, word families, prefixes & suffixes!',
  },
  {
    id: 'glacier',
    name: 'Glacier Cove',
    emoji: '🧊',
    x: -44,
    z: -62,
    subject: 'science',
    alwaysOpen: false,
    unlockRule: { bondLevel: 3, questsCompleted: 4 },
    color: '#38bdf8',
    hex: 0x38bdf8,
    desc: 'Explore BC life cycles, matter changes, forces & water!',
  },
  {
    id: 'summit',
    name: 'Aurora Summit',
    emoji: '🌌',
    x: 44,
    z: -64,
    subject: 'world',
    alwaysOpen: false,
    unlockRule: { bondLevel: 4, questsCompleted: 6 },
    color: '#ec4899',
    hex: 0xec4899,
    desc: 'Discover Canada regions, citizenship & Indigenous innovations!',
  },
  {
    id: 'tinker',
    name: 'Tinker Timber Workshop',
    emoji: '⚙️',
    x: -68,
    z: -14,
    subject: 'adst',
    alwaysOpen: false,
    unlockRule: { bondLevel: 2, questsCompleted: 2 },
    color: '#f97316',
    hex: 0xf97316,
    desc: 'Build strong bridges, test designs, coding loops & digital safety!',
  },
  {
    id: 'glade',
    name: 'Rainbow Wellness Glade',
    emoji: '🎨',
    x: 68,
    z: -16,
    subject: 'artsPhe',
    alwaysOpen: false,
    unlockRule: { bondLevel: 3, questsCompleted: 4 },
    color: '#14b8a6',
    hex: 0x14b8a6,
    desc: 'Explore visual art, music, healthy living & growth mindset!',
  },
];

export const BOND_LEVELS = [
  { level: 1, minXp: 0, title: 'Sparkle Seeker', perk: 'Feed, Brush, Pet & Ride your unicorn!', unlockBiome: 'meadow' },
  {
    level: 2, minXp: 1, title: 'Rainbow Rider',
    perk: 'Turbo Gallop + Woods & Tinker Workshop open!',
    unlockBiome: 'woods',
    missionTitle: 'Bond Mission: Lv 1 → 2',
    missionSubjects: ['math', 'word'],
  },
  {
    level: 3, minXp: 2, title: 'Sky Glider',
    perk: 'Sky Glide Wings + Glacier Cove & Wellness Glade open!',
    unlockBiome: 'glacier',
    missionTitle: 'Bond Mission: Lv 2 → 3',
    missionSubjects: ['math', 'word', 'science'],
  },
  {
    level: 4, minXp: 3, title: 'Aurora Guardian',
    perk: 'Rainbow Burst + Aurora Summit opens!',
    unlockBiome: 'summit',
    missionTitle: 'Bond Mission: Lv 3 → 4',
    missionSubjects: ['math', 'science', 'world'],
  },
  {
    level: 5, minXp: 4, title: 'Trailblazer Scholar',
    perk: 'Starlight Maker Badge (ADST + Arts)!',
    unlockBiome: 'tinker',
    missionTitle: 'Bond Mission: Lv 4 → 5',
    missionSubjects: ['adst', 'artsPhe', 'math', 'science'],
  },
  {
    level: 6, minXp: 5, title: 'BC Master Explorer',
    perk: 'Shimmering Master Aura!',
    unlockBiome: 'glade',
    missionTitle: 'Bond Mission: Lv 5 → 6',
    missionSubjects: ['math', 'word', 'science', 'world', 'adst'],
  },
  {
    level: 7, minXp: 6, title: 'BC Curriculum Champion',
    perk: 'Golden Royal Halo & Full Island Mastery!',
    unlockBiome: null,
    missionTitle: 'Champion Mission: Lv 6 → 7',
    missionSubjects: ['math', 'word', 'science', 'world', 'adst', 'artsPhe'],
  },
];

export function getAllCatalogItems() {
  return [
    ...SKIN_TONES,
    ...HAIR_STYLES,
    ...HAIR_COLORS,
    ...OUTFITS,
    ...AVATAR_ACCESSORIES,
    ...UNICORN_COATS,
    ...UNICORN_MANES,
    ...UNICORN_HORNS,
    ...UNICORN_ACCESSORIES,
    ...UNICORN_TATTOOS,
  ];
}

const _ITEM_MAP = new Map(getAllCatalogItems().map((item) => [item.id, item]));

export function findCatalogItem(id) {
  return _ITEM_MAP.get(id) || null;
}
