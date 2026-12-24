/* =====================================================================
   Unicorn Island 3D — Daily 6-Subject Festival Day Coordinator
   Pure ESM (zero Three.js or DOM imports) for Node unit testing.
   Derives pillar labels, emojis, colours & biome anchors from canonical
   CURRICULUM_PILLARS and BIOMES exports.
   ===================================================================== */

import { CURRICULUM_PILLARS } from '../data/curriculum.js';
import { BIOMES } from '../data/catalog.js';

export const FESTIVAL_CLEARING = { x: -16, z: 18, yaw: 0.4 };

const BIOME_MAP = new Map(BIOMES.map((b) => [b.id, b]));

const STATION_YAWS = {
  math: 0.35,
  word: -0.45,
  science: 0.2,
  world: -0.2,
  adst: 0.6,
  artsPhe: -0.6,
};

export const FESTIVAL_SUBJECTS = CURRICULUM_PILLARS.map((p) => {
  const biome = BIOME_MAP.get(p.biomeId) || null;
  return {
    id: p.id,
    emoji: p.emoji,
    label: p.label,
    fullLabel: p.fullLabel,
    color: p.color,
    biomeId: p.biomeId,
    biomeName: biome?.name || p.fullLabel,
    alwaysOpen: Boolean(biome?.alwaysOpen),
    x: biome?.x ?? FESTIVAL_CLEARING.x,
    z: biome?.z ?? FESTIVAL_CLEARING.z,
    yaw: STATION_YAWS[p.id] ?? 0,
  };
});

export const FESTIVAL_SUBJECT_IDS = FESTIVAL_SUBJECTS.map((s) => s.id);
const FESTIVAL_SUBJECT_MAP = new Map(FESTIVAL_SUBJECTS.map((s) => [s.id, s]));

export function isValidFestivalSubject(subjectId) {
  return FESTIVAL_SUBJECT_MAP.has(subjectId);
}

export function getFestivalSubject(subjectId) {
  return FESTIVAL_SUBJECT_MAP.get(subjectId) || null;
}

export function getLocalDateKey(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createEmptyFestivalCard(dateKey = getLocalDateKey()) {
  return {
    dateKey: typeof dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : getLocalDateKey(),
    stamps: {
      math: false,
      word: false,
      science: false,
      world: false,
      adst: false,
      artsPhe: false,
    },
    bonusClaimed: false,
  };
}

export function normalizeFestivalCard(raw, fallbackDateKey = getLocalDateKey()) {
  const base = createEmptyFestivalCard(fallbackDateKey);
  if (!raw || typeof raw !== 'object') return base;
  const dateKey =
    typeof raw.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dateKey)
      ? raw.dateKey
      : fallbackDateKey;
  const stamps = {};
  for (let i = 0; i < FESTIVAL_SUBJECT_IDS.length; i++) {
    const id = FESTIVAL_SUBJECT_IDS[i];
    stamps[id] = Boolean(raw.stamps?.[id]);
  }
  return {
    dateKey,
    stamps,
    bonusClaimed: Boolean(raw.bonusClaimed),
  };
}

export function getFestivalStampCount(card) {
  if (!card?.stamps) return 0;
  let count = 0;
  for (let i = 0; i < FESTIVAL_SUBJECT_IDS.length; i++) {
    if (card.stamps[FESTIVAL_SUBJECT_IDS[i]]) count += 1;
  }
  return count;
}

export function isFestivalComplete(card) {
  return getFestivalStampCount(card) === FESTIVAL_SUBJECT_IDS.length;
}

export function getNextUnstampedSubject(card) {
  const stamps = card?.stamps || {};
  for (let i = 0; i < FESTIVAL_SUBJECT_IDS.length; i++) {
    const id = FESTIVAL_SUBJECT_IDS[i];
    if (!stamps[id]) return id;
  }
  return null;
}

/**
 * Resolve where a Festival station sits for the current save.
 * Unlocked biomes host their own subject station; locked biomes temporarily
 * place the active pooled station at the open Festival Clearing so a fresh
 * player can still earn all 6 daily stamps without bypassing biome locks.
 */
export function resolveStationAnchor(subjectId, unlockedBiomes = []) {
  const entry = FESTIVAL_SUBJECT_MAP.get(subjectId) || FESTIVAL_SUBJECTS[0];
  const unlockedSet = unlockedBiomes instanceof Set ? unlockedBiomes : new Set(Array.isArray(unlockedBiomes) ? unlockedBiomes : []);
  const isOpen = entry.alwaysOpen || unlockedSet.has(entry.biomeId);
  if (isOpen) {
    return {
      ...entry,
      inClearing: false,
    };
  }
  return {
    ...entry,
    x: FESTIVAL_CLEARING.x,
    z: FESTIVAL_CLEARING.z,
    yaw: FESTIVAL_CLEARING.yaw,
    inClearing: true,
  };
}

/**
 * Compute 3 side-by-side arch positions laterally spaced perpendicular to yaw.
 */
export function computeArchAnchors(anchor, laneSpacing = 4.2) {
  const cx = Number(anchor?.x) || 0;
  const cz = Number(anchor?.z) || 0;
  const yaw = Number(anchor?.yaw) || 0;
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const offsets = [-laneSpacing, 0, laneSpacing];
  return offsets.map((off) => ({
    x: Math.round((cx + rightX * off) * 100) / 100,
    z: Math.round((cz + rightZ * off) * 100) / 100,
    yaw,
  }));
}
