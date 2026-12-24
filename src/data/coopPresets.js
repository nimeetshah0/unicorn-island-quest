/* =====================================================================
   Unicorn Island 3D — Shared Co-Play Presets (Browser & Worker Safe)
   Zero Cloudflare or DOM imports; single source of truth for themes,
   preset emote labels, judge vote stickers, ping targets, and roles.
   ===================================================================== */

export const THEME_DEFS = [
  { id: 'aurora_royalty', label: 'Aurora Royalty', emoji: '🌌', color: '#7c3aed' },
  { id: 'starlight_meadow', label: 'Starlight Meadow', emoji: '🌻', color: '#f59e0b' },
  { id: 'glacier_sparkle', label: 'Glacier Sparkle', emoji: '🧊', color: '#0284c7' },
  { id: 'sunny_blossom', label: 'Sunny Blossom', emoji: '🌸', color: '#ec4899' },
  { id: 'rainbow_rider', label: 'Rainbow Rider', emoji: '🌈', color: '#8b5cf6' },
  { id: 'cozy_cabin', label: 'Cozy Cabin', emoji: '🪵', color: '#b45309' },
];

export const ALLOWED_THEMES = new Set(THEME_DEFS.map((t) => t.id));

const THEME_MAP = new Map(THEME_DEFS.map((t) => [t.id, t]));

export function getThemeById(id) {
  return THEME_MAP.get(id) || null;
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
