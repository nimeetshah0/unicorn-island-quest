/* =====================================================================
   Unicorn Island 3D — Shared Co-Play Presets (Browser & Worker Safe)
   Zero Cloudflare or DOM imports; single source of truth for themes,
   preset emote labels, judge vote stickers, ping targets, roles, and
   Dress-to-Impress theme outfit scoring.
   ===================================================================== */

export const THEME_DEFS = [
  {
    id: 'aurora_royalty',
    label: 'Aurora Royalty',
    emoji: '🌌',
    color: '#7c3aed',
    tip: 'Sparkly crowns, violet or glacier tones, royal tiara & aurora magic!',
    matchingItems: [
      'academyStarlight', 'crystalRoyal', 'auroraCloak', 'rainbowSundress',
      'starlightCrown', 'crystalCape', 'starlightViolet', 'glacierBlue',
      'lavenderMist', 'starlightGalaxy', 'northernLights', 'crystalSilver',
      'crystalSpiral', 'starlightHalo', 'royalTiara', 'pegasusWings',
      'auroraButterfly', 'moonCrescent',
    ],
  },
  {
    id: 'starlight_meadow',
    label: 'Starlight Meadow',
    emoji: '🌻',
    color: '#f59e0b',
    tip: 'Golden sunshine yellows, flower crowns, meadow garlands & warm cream!',
    matchingItems: [
      'sunshineTee', 'meadowSundress', 'cozyTeal', 'flowerGarland',
      'strawSunHat', 'goldenBlonde', 'warmCream', 'goldenSunset',
      'honeyGold', 'classicGold', 'flowerCrown', 'starBurst', 'mapleLeaf',
    ],
  },
  {
    id: 'glacier_sparkle',
    label: 'Glacier Sparkle',
    emoji: '🧊',
    color: '#0284c7',
    tip: 'Icy blues, snowy white, crystal capes & frosted snowflake marks!',
    matchingItems: [
      'alpineBlue', 'crystalRoyal', 'pacificBreezeTee', 'crystalCape',
      'coolSunglasses', 'oceanTeal', 'snowWhite', 'glacierBlue',
      'skyBlue', 'crystalSilver', 'crystalSpiral', 'starlightAnklets',
      'crystalSnowflake',
    ],
  },
  {
    id: 'sunny_blossom',
    label: 'Sunny Blossom',
    emoji: '🌸',
    color: '#ec4899',
    tip: 'Rosy pinks, twirly sundresses, sun hats, blossoms & rainbow hearts!',
    matchingItems: [
      'meadowSundress', 'berryParka', 'sunshineTee', 'pastelPink',
      'strawSunHat', 'flowerGarland', 'fairyWings', 'softBlush',
      'rosePink', 'berrySwirl', 'flowerCrown', 'rainbowHeart',
    ],
  },
  {
    id: 'rainbow_rider',
    label: 'Rainbow Rider',
    emoji: '🌈',
    color: '#8b5cf6',
    tip: 'Bold rainbow hues, prism manes, rainbow saddle & sparkle wings!',
    matchingItems: [
      'rainbowSundress', 'pacificBreezeTee', 'rainbowTips', 'rainbowVisor',
      'fairyWings', 'rainbowPrism', 'rainbowGem', 'rainbowSaddle',
      'rainbowHeart', 'lightningBolt', 'starBurst',
    ],
  },
  {
    id: 'cozy_cabin',
    label: 'Cozy Cabin',
    emoji: '🪵',
    color: '#b45309',
    tip: 'Warm parkas, cozy knit toques, trail scarves & autumn maple hues!',
    matchingItems: [
      'cozyTeal', 'berryParka', 'alpineBlue', 'knitBeanie',
      'chestnut', 'auburn', 'warmCream', 'snowWhite',
      'honeyGold', 'cozyScarf', 'mapleLeaf',
    ],
  },
];

export const ALLOWED_THEMES = new Set(THEME_DEFS.map((t) => t.id));

const THEME_MAP = new Map(THEME_DEFS.map((t) => [t.id, t]));

export function getThemeById(id) {
  return THEME_MAP.get(id) || null;
}

export function scoreOutfitForTheme(themeId, appearance) {
  const theme = getThemeById(themeId) || THEME_DEFS[0];
  const matchSet = new Set(theme.matchingItems || []);
  const av = appearance?.avatar || {};
  const uni = appearance?.unicorn || {};
  const slots = [
    av.outfit,
    av.accessory,
    av.hairColor,
    uni.coat,
    uni.mane,
    uni.horn,
    uni.accessory,
    uni.tattoo,
  ];
  const matchedIds = [];
  for (let i = 0; i < slots.length; i++) {
    const id = slots[i];
    if (id && matchSet.has(id)) matchedIds.push(id);
  }
  const matchCount = matchedIds.length;
  let stars = 3.0;
  let bonusGems = 10;
  let praise = 'Creative wild-card style!';
  if (matchCount === 1) {
    stars = 3.5;
    bonusGems = 14;
    praise = 'Cute theme accent!';
  } else if (matchCount === 2) {
    stars = 4.0;
    bonusGems = 18;
    praise = 'Fabulous match!';
  } else if (matchCount === 3) {
    stars = 4.5;
    bonusGems = 22;
    praise = 'Runway Superstar!';
  } else if (matchCount >= 4) {
    stars = 5.0;
    bonusGems = 28;
    praise = 'PERFECT 5-Star Dress-to-Impress Icon!';
  }
  return {
    themeId: theme.id,
    stars,
    matchCount,
    matchedIds,
    bonusGems,
    praise,
  };
}

export const EMOTE_LABELS = {
  '👋': 'Hi!',
  '❤️': 'Yay!',
  '🦄': 'Follow me!',
  '✨': 'Magic!',
  '🏁': 'Race me!',
  '🌸': 'Pick flowers!',
};

export const ALLOWED_EMOTES = new Set(Object.keys(EMOTE_LABELS));

export const VOTE_STICKERS = {
  star: { id: 'star', emoji: '🌟', label: 'Star!' },
  heart: { id: 'heart', emoji: '💖', label: 'Love!' },
  crown: { id: 'crown', emoji: '👑', label: 'Royal!' },
};

export const ALLOWED_VOTES = new Set(Object.keys(VOTE_STICKERS));

export const ALLOWED_PING_TARGETS = new Set(['gate', 'pedestal', 'station', 'runway']);

export const ALLOWED_ROLES = new Set(['explorer', 'helper']);
